'use strict';

const crypto = require('crypto');
const Razorpay = require('razorpay');

const SIMULATION_SECRET = 'vkf-local-simulation-secret-not-for-production';

function createPaymentService(config) {
  const client = config.razorpayConfigured
    ? new Razorpay({
        key_id: config.razorpayKeyId,
        key_secret: config.razorpayKeySecret
      })
    : null;

  async function createOrder({ project, amountInr, amountPaise }) {
    const receipt = `vkf_${project.id}_${Date.now()}`.slice(0, 40);
    const notes = {
      project_id: String(project.id),
      project_code: project.code,
      project_title: project.title,
      project_theme: project.theme,
      project_theme_label: project.themeLabel,
      amount_inr: String(amountInr)
    };

    if (client) {
      const order = await client.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt,
        notes
      });
      return {
        orderId: order.id,
        amountPaise: order.amount,
        currency: order.currency || 'INR',
        keyId: config.razorpayKeyId,
        mode: 'razorpay'
      };
    }

    if (config.simulationMode) {
      const suffix = crypto.randomBytes(6).toString('hex');
      return {
        orderId: `order_sim_${suffix}`,
        amountPaise,
        currency: 'INR',
        keyId: 'rzp_test_simulation',
        mode: 'simulation'
      };
    }

    const err = new Error(
      'Online payment gateway credentials are not configured on the server.'
    );
    err.statusCode = 503;
    throw err;
  }

  const tokenSecret =
    config.razorpayKeySecret || config.supabaseKey || SIMULATION_SECRET;

  function signPayload(orderId, paymentId, secret) {
    return crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
  }

  function safeEqualHex(expected, actual) {
    const expectedBuf = Buffer.from(expected, 'utf8');
    const actualBuf = Buffer.from(String(actual || '').trim(), 'utf8');
    if (expectedBuf.length !== actualBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(expectedBuf, actualBuf);
  }

  function verifySignature({ orderId, paymentId, signature, paymentMode }) {
    if (!orderId || !paymentId || !signature) {
      return false;
    }

    let secret = '';
    if (paymentMode === 'simulation' && config.simulationMode) {
      secret = SIMULATION_SECRET;
    } else if (config.razorpayConfigured) {
      secret = config.razorpayKeySecret;
    } else {
      return false;
    }

    const expected = signPayload(orderId, paymentId, secret);
    return safeEqualHex(expected, signature);
  }

  async function verifyGatewayPayment({
    orderId,
    paymentId,
    expectedAmountPaise,
    paymentMode
  }) {
    if (paymentMode === 'simulation') {
      return config.simulationMode;
    }
    if (!client) {
      return false;
    }
    const payment = await client.payments.fetch(paymentId);
    if (!payment || payment.order_id !== orderId) {
      return false;
    }
    if (Number(payment.amount) !== Number(expectedAmountPaise)) {
      return false;
    }
    return payment.status === 'captured' || payment.status === 'authorized';
  }

  function createSubmissionToken({ orderId, paymentId }) {
    return crypto
      .createHmac('sha256', tokenSecret)
      .update(`donor-submit:${orderId}|${paymentId}`)
      .digest('hex');
  }

  function verifySubmissionToken({ orderId, paymentId, token }) {
    if (!orderId || !paymentId || !token) {
      return false;
    }
    const expected = createSubmissionToken({ orderId, paymentId });
    return safeEqualHex(expected, token);
  }

  function createSimulationPayment({ orderId }) {
    if (!config.simulationMode) {
      const err = new Error('Simulation mode is disabled.');
      err.statusCode = 403;
      throw err;
    }
    const paymentId = `pay_sim_${crypto.randomBytes(6).toString('hex')}`;
    const signature = signPayload(orderId, paymentId, SIMULATION_SECRET);
    return {
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: signature
    };
  }

  return {
    createOrder,
    verifySignature,
    verifyGatewayPayment,
    createSubmissionToken,
    verifySubmissionToken,
    createSimulationPayment
  };
}

module.exports = { createPaymentService };
