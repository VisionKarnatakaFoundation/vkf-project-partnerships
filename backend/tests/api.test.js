'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { createApp } = require('../src/server');
const { createPaymentService } = require('../src/razorpay');
const { loadConfig } = require('../src/config');
const { buildDonationEmail } = require('../src/mailer');

async function startTestServer(customMailTransport = null) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vkf-test-'));
  const localDbPath = path.join(tmpDir, 'donations.json');

  const { app } = createApp(
    {
      PORT: '0',
      RAZORPAY_KEY_ID: '',
      RAZORPAY_KEY_SECRET: '',
      RAZORPAY_SIMULATION_MODE: 'true',
      SUPABASE_PROJECT_ID: '',
      SUPABASE_URL: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
      ALLOW_LOCAL_DB_FALLBACK: 'true',
      LOCAL_DB_PATH: localDbPath,
      SMTP_USER: 'contact@vkfoundations.org',
      SMTP_PASS: 'test-app-password',
      SMTP_FROM_NAME: 'Vision Karnataka Foundation'
    },
    { customMailTransport }
  );

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    baseUrl,
    localDbPath,
    cleanup: async () => {
      await new Promise((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  };
}

test('VKF donation backend full order -> verify -> donor details -> automated email flow', async (t) => {
  const sentEmails = [];
  const mockTransport = {
    verify: async () => true,
    sendMail: async (mailOptions) => {
      sentEmails.push(mailOptions);
      return { messageId: '<test-msg-1@vkfoundations.org>' };
    }
  };
  const ctx = await startTestServer(mockTransport);
  t.after(ctx.cleanup);

  // 1. Health & security headers + CORS check
  const healthRes = await fetch(`${ctx.baseUrl}/api/health`, {
    headers: { Origin: 'https://evil.example' }
  });
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.headers.get('x-powered-by'), null);
  assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(healthRes.headers.get('x-frame-options'), 'DENY');
  assert.equal(healthRes.headers.get('access-control-allow-origin'), null);
  const health = await healthRes.json();
  assert.equal(health.ok, true);
  assert.equal(health.projectCount, 50);
  assert.equal(health.razorpayMode, 'simulation');
  assert.equal(health.storageMode, 'local_fallback');

  const womenRes = await fetch(`${ctx.baseUrl}/api/projects?theme=women`);
  assert.equal(womenRes.status, 200);
  const womenData = await womenRes.json();
  assert.ok(womenData.projects.length > 0);
  assert.ok(womenData.projects.every((p) => p.theme === 'women'));

  // 2. Reject invalid project and invalid amounts
  const badProject = await fetch(`${ctx.baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId: 999, amount: 5000 })
  });
  assert.equal(badProject.status, 400);

  const badAmount = await fetch(`${ctx.baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId: 1, amount: 0 })
  });
  assert.equal(badAmount.status, 400);

  const belowMinimumAmount = await fetch(`${ctx.baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId: 1, amount: 999 })
  });
  assert.equal(belowMinimumAmount.status, 400);

  const exactMinimumOrder = await fetch(`${ctx.baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId: 1, amount: 1000 })
  });
  assert.equal(exactMinimumOrder.status, 201);

  const badDecimals = await fetch(`${ctx.baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId: 1, amount: 100.123 })
  });
  assert.equal(badDecimals.status, 400);

  // 3. Create valid order
  const orderRes = await fetch(`${ctx.baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId: 1, amount: 5000 })
  });
  assert.equal(orderRes.status, 201);
  const order = await orderRes.json();
  assert.ok(order.orderId.startsWith('order_sim_'));
  assert.equal(order.amount, 5000);
  assert.equal(order.amountPaise, 500000);
  assert.equal(order.currency, 'INR');
  assert.equal(order.project.code, 'VKF-01');
  assert.equal(order.project.themeLabel, 'Women & enterprise');
  assert.deepEqual(order.allocation, { direct: 4000, coordination: 500, opex: 500 });

  // 4. Reject donor submission without valid verification token
  const prematureDonor = await fetch(`${ctx.baseUrl}/api/donations/donor-details`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: order.orderId,
      paymentId: 'pay_fake',
      submissionToken: 'invalid_token',
      name: 'Asha Rao',
      phone: '+91 9876543210',
      email: 'asha@example.com'
    })
  });
  assert.equal(prematureDonor.status, 403);

  // 5. Simulate payment & reject tampered signature
  const simRes = await fetch(`${ctx.baseUrl}/api/payments/simulate-success`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId: order.orderId })
  });
  assert.equal(simRes.status, 200);
  const simPayment = await simRes.json();

  const tamperedRes = await fetch(`${ctx.baseUrl}/api/payments/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...simPayment,
      razorpay_signature: 'tampered_signature'
    })
  });
  assert.equal(tamperedRes.status, 400);

  // 6. Verify valid payment
  const verifyRes = await fetch(`${ctx.baseUrl}/api/payments/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(simPayment)
  });
  assert.equal(verifyRes.status, 200);
  const verified = await verifyRes.json();
  assert.equal(verified.verified, true);
  assert.equal(verified.orderId, order.orderId);
  assert.equal(verified.paymentId, simPayment.razorpay_payment_id);
  assert.ok(verified.submissionToken);

  // 7. Reject invalid donor fields
  const badDonorRes = await fetch(`${ctx.baseUrl}/api/donations/donor-details`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: verified.orderId,
      paymentId: verified.paymentId,
      submissionToken: verified.submissionToken,
      name: 'A',
      phone: '123',
      email: 'not-an-email'
    })
  });
  assert.equal(badDonorRes.status, 400);
  const badDonor = await badDonorRes.json();
  assert.ok(badDonor.fieldErrors.name);
  assert.ok(badDonor.fieldErrors.phone);
  assert.ok(badDonor.fieldErrors.email);

  // 8. Save valid donor details with company name
  const saveRes = await fetch(`${ctx.baseUrl}/api/donations/donor-details`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: verified.orderId,
      paymentId: verified.paymentId,
      submissionToken: verified.submissionToken,
      name: 'Asha Rao',
      phone: '+91 98765 43210',
      email: 'Asha@Example.com',
      companyName: 'Karnataka Social Ventures Pvt Ltd'
    })
  });
  assert.equal(saveRes.status, 200);
  const saved = await saveRes.json();
  assert.equal(saved.saved, true);
  assert.equal(saved.emailSent, true);
  assert.equal(saved.donation.donorName, 'Asha Rao');
  assert.equal(saved.donation.donorEmail, 'asha@example.com');
  assert.equal(saved.donation.companyName, 'Karnataka Social Ventures Pvt Ltd');
  assert.equal(saved.donation.projectCode, 'VKF-01');
  assert.equal(saved.donation.amountInr, 5000);

  assert.equal(sentEmails.length, 1);
  assert.equal(sentEmails[0].to, 'asha@example.com');
  assert.match(sentEmails[0].from, /contact@vkfoundations\.org/);
  assert.match(sentEmails[0].subject, /VKF-01/);
  assert.match(sentEmails[0].html, /Karnataka Social Ventures Pvt Ltd/);
  assert.match(sentEmails[0].text, /5,000/);

  // 9. Prevent overwriting already-submitted donor details
  const overwriteRes = await fetch(`${ctx.baseUrl}/api/donations/donor-details`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: verified.orderId,
      paymentId: verified.paymentId,
      submissionToken: verified.submissionToken,
      name: 'Attacker Name',
      phone: '+91 99999 99999',
      email: 'attacker@example.com'
    })
  });
  assert.equal(overwriteRes.status, 409);

  const storedRows = JSON.parse(fs.readFileSync(ctx.localDbPath, 'utf8'));
  assert.equal(storedRows.length, 2);
  const paidRow = storedRows.find((r) => r.razorpay_order_id === order.orderId);
  assert.ok(paidRow);
  assert.equal(paidRow.payment_status, 'paid');
  assert.equal(paidRow.company_name, 'Karnataka Social Ventures Pvt Ltd');
});

test('Razorpay HMAC-SHA256 verification works for real key secret', () => {
  const secret = 'rzp_test_secret_12345';
  const cfg = loadConfig({
    RAZORPAY_KEY_ID: 'rzp_test_key_12345',
    RAZORPAY_KEY_SECRET: secret,
    RAZORPAY_SIMULATION_MODE: 'false'
  });
  const svc = createPaymentService(cfg);
  const orderId = 'order_Real123';
  const paymentId = 'pay_Real456';
  const validSig = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  assert.equal(
    svc.verifySignature({
      orderId,
      paymentId,
      signature: validSig,
      paymentMode: 'razorpay'
    }),
    true
  );
  assert.equal(
    svc.verifySignature({
      orderId,
      paymentId,
      signature: '0'.repeat(validSig.length),
      paymentMode: 'razorpay'
    }),
    false
  );
});

test('Donation saves cleanly even if SMTP fails, and email HTML escapes user input', async (t) => {
  const failingTransport = {
    verify: async () => true,
    sendMail: async () => {
      throw new Error('SMTP auth failed');
    }
  };
  const ctx = await startTestServer(failingTransport);
  t.after(ctx.cleanup);

  const order = await (
    await fetch(`${ctx.baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: 2, amount: 2000 })
    })
  ).json();

  const sim = await (
    await fetch(`${ctx.baseUrl}/api/payments/simulate-success`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: order.orderId })
    })
  ).json();

  const ver = await (
    await fetch(`${ctx.baseUrl}/api/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sim)
    })
  ).json();

  const saveRes = await fetch(`${ctx.baseUrl}/api/donations/donor-details`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: ver.orderId,
      paymentId: ver.paymentId,
      submissionToken: ver.submissionToken,
      name: 'Meera <script>alert(1)</script>',
      phone: '+91 9876543210',
      email: 'meera@example.com'
    })
  });
  assert.equal(saveRes.status, 200);
  const saved = await saveRes.json();
  assert.equal(saved.saved, true);
  assert.equal(saved.emailSent, false);

  const email = buildDonationEmail({
    ...saved.donation,
    allocationDirectInr: 1600,
    allocationCoordinationInr: 200,
    allocationOpexInr: 200
  });
  assert.ok(!email.html.includes('<script>'));
  assert.ok(email.html.includes('&lt;script&gt;'));
});
