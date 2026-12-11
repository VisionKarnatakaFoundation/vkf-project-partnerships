'use strict';

const nodemailer = require('nodemailer');

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[ch]);
}

function formatInr(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(Number(amount));
}

function buildDonationEmail(donation) {
  const amountFormatted = formatInr(donation.amountInr);
  const directFormatted = formatInr(donation.allocationDirectInr);
  const coordFormatted = formatInr(donation.allocationCoordinationInr);
  const opexFormatted = formatInr(donation.allocationOpexInr);
  const companyLineText = donation.companyName
    ? `Company / Organisation: ${donation.companyName}\n`
    : '';
  const companyRowHtml = donation.companyName
    ? `<tr><td style="padding:8px 0;color:#65736b;border-bottom:1px solid #e6eadf;">Company / Organisation</td><td style="padding:8px 0;font-weight:600;text-align:right;border-bottom:1px solid #e6eadf;">${escapeHtml(donation.companyName)}</td></tr>`
    : '';

  const subject = `Thank you for supporting ${donation.projectCode}: ${donation.projectTitle} — Vision Karnataka Foundation`;

  const text = [
    `Dear ${donation.donorName},`,
    '',
    `Thank you for your contribution of ${amountFormatted} to Vision Karnataka Foundation in support of ${donation.projectCode} — ${donation.projectTitle} (${donation.projectTheme}).`,
    '',
    'CONTRIBUTION SUMMARY',
    `Project: ${donation.projectCode} — ${donation.projectTitle}`,
    `Project Area: ${donation.projectTheme}`,
    `Contribution Amount: ${amountFormatted}`,
    `  - Project delivery (80%): ${directFormatted}`,
    `  - Coordination & monitoring (10%): ${coordFormatted}`,
    `  - VKF shared operations (10%): ${opexFormatted}`,
    `Payment Reference: ${donation.paymentId}`,
    `Order Reference: ${donation.orderId}`,
    '',
    'CONTRIBUTOR DETAILS RECORDED',
    `Name: ${donation.donorName}`,
    `Phone: ${donation.donorPhone}`,
    `Email: ${donation.donorEmail}`,
    companyLineText.trimEnd(),
    '',
    'Our team will use these details for acknowledgement, scope coordination, and project reporting.',
    'If you have any questions, reply to this email or reach us at contact@vkfoundations.org / +91 9743003942.',
    '',
    'Warm regards,',
    'Vision Karnataka Foundation',
    'https://vkfoundations.org'
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');

  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:0;background:#f7f7f0;font-family:Arial,Helvetica,sans-serif;color:#1b3029;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f7f7f0;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#ffffff;border:1px solid #dce2d8;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background:#164d3d;padding:24px 28px;color:#ffffff;">
              <div style="font-size:11px;letter-spacing:1.8px;text-transform:uppercase;color:#edc768;font-weight:700;">Vision Karnataka Foundation</div>
              <h1 style="margin:8px 0 0;font-size:22px;line-height:1.3;font-weight:700;color:#ffffff;">Thank you for your contribution</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px;font-size:14px;line-height:1.7;color:#1b3029;">
              <p style="margin:0 0 14px;">Dear ${escapeHtml(donation.donorName)},</p>
              <p style="margin:0 0 20px;">Thank you for backing <strong>${escapeHtml(donation.projectCode)} · ${escapeHtml(donation.projectTitle)}</strong> (${escapeHtml(donation.projectTheme)}) with a contribution of <strong>${escapeHtml(amountFormatted)}</strong>.</p>

              <div style="background:#f7f7f0;border:1px solid #dce2d8;border-radius:8px;padding:16px 18px;margin-bottom:20px;">
                <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#164d3d;font-weight:700;margin-bottom:10px;">Contribution &amp; Allocation Summary</div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;">
                  <tr><td style="padding:7px 0;color:#65736b;border-bottom:1px solid #e6eadf;">Project</td><td style="padding:7px 0;font-weight:600;text-align:right;border-bottom:1px solid #e6eadf;">${escapeHtml(donation.projectCode)} · ${escapeHtml(donation.projectTitle)}</td></tr>
                  <tr><td style="padding:7px 0;color:#65736b;border-bottom:1px solid #e6eadf;">Contribution amount</td><td style="padding:7px 0;font-weight:700;color:#164d3d;text-align:right;border-bottom:1px solid #e6eadf;">${escapeHtml(amountFormatted)}</td></tr>
                  <tr><td style="padding:7px 0;color:#65736b;border-bottom:1px solid #e6eadf;">Project delivery (80%)</td><td style="padding:7px 0;text-align:right;border-bottom:1px solid #e6eadf;">${escapeHtml(directFormatted)}</td></tr>
                  <tr><td style="padding:7px 0;color:#65736b;border-bottom:1px solid #e6eadf;">Coordination &amp; monitoring (10%)</td><td style="padding:7px 0;text-align:right;border-bottom:1px solid #e6eadf;">${escapeHtml(coordFormatted)}</td></tr>
                  <tr><td style="padding:7px 0;color:#65736b;border-bottom:1px solid #e6eadf;">VKF shared operations (10%)</td><td style="padding:7px 0;text-align:right;border-bottom:1px solid #e6eadf;">${escapeHtml(opexFormatted)}</td></tr>
                  <tr><td style="padding:7px 0;color:#65736b;border-bottom:1px solid #e6eadf;">Payment ID</td><td style="padding:7px 0;font-family:monospace;font-size:12px;text-align:right;border-bottom:1px solid #e6eadf;">${escapeHtml(donation.paymentId)}</td></tr>
                  <tr><td style="padding:7px 0;color:#65736b;">Order ID</td><td style="padding:7px 0;font-family:monospace;font-size:12px;text-align:right;">${escapeHtml(donation.orderId)}</td></tr>
                </table>
              </div>

              <div style="background:#ffffff;border:1px solid #dce2d8;border-radius:8px;padding:16px 18px;margin-bottom:20px;">
                <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#164d3d;font-weight:700;margin-bottom:10px;">Recorded Contributor Details</div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;">
                  <tr><td style="padding:8px 0;color:#65736b;border-bottom:1px solid #e6eadf;">Name</td><td style="padding:8px 0;font-weight:600;text-align:right;border-bottom:1px solid #e6eadf;">${escapeHtml(donation.donorName)}</td></tr>
                  <tr><td style="padding:8px 0;color:#65736b;border-bottom:1px solid #e6eadf;">Phone</td><td style="padding:8px 0;font-weight:600;text-align:right;border-bottom:1px solid #e6eadf;">${escapeHtml(donation.donorPhone)}</td></tr>
                  <tr><td style="padding:8px 0;color:#65736b;border-bottom:1px solid #e6eadf;">Email</td><td style="padding:8px 0;font-weight:600;text-align:right;border-bottom:1px solid #e6eadf;">${escapeHtml(donation.donorEmail)}</td></tr>
                  ${companyRowHtml}
                </table>
              </div>

              <p style="margin:0 0 12px;color:#65736b;font-size:13px;">Our team has recorded your details for acknowledgement and project updates. Final pilot scope and reporting milestones are coordinated directly with Vision Karnataka Foundation.</p>
              <p style="margin:0;color:#65736b;font-size:13px;">Questions? Contact us at <a href="mailto:contact@vkfoundations.org" style="color:#164d3d;">contact@vkfoundations.org</a> or <strong>+91 9743003942</strong>.</p>
            </td>
          </tr>
          <tr>
            <td style="background:#e9eee4;padding:16px 28px;font-size:12px;color:#526a55;">
              Warm regards,<br>
              <strong style="color:#164d3d;">Vision Karnataka Foundation</strong> · <a href="https://vkfoundations.org" style="color:#164d3d;">vkfoundations.org</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}

function createMailerService(config, customTransport = null) {
  const enabled = Boolean(customTransport || config.smtpConfigured);

  const transporter = customTransport
    ? customTransport
    : config.smtpConfigured
      ? nodemailer.createTransport({
          host: config.smtpHost,
          port: config.smtpPort,
          secure: config.smtpSecure,
          auth: {
            user: config.smtpUser,
            pass: config.smtpPass
          },
          connectionTimeout: 10000,
          greetingTimeout: 10000,
          socketTimeout: 15000
        })
      : null;

  async function verifyConnection() {
    if (!transporter) {
      return { ok: false, reason: 'SMTP is not configured.' };
    }
    await transporter.verify();
    return { ok: true };
  }

  async function sendDonationConfirmation(donation) {
    if (!transporter) {
      return { sent: false, reason: 'smtp_unconfigured' };
    }

    const fromEmail = config.smtpFromEmail || config.smtpUser;
    const fromName = config.smtpFromName || 'Vision Karnataka Foundation';
    const { subject, text, html } = buildDonationEmail(donation);

    const mailOptions = {
      from: `"${fromName.replace(/"/g, '')}" <${fromEmail}>`,
      to: donation.donorEmail,
      replyTo: fromEmail,
      subject,
      text,
      html
    };

    if (config.smtpBcc) {
      mailOptions.bcc = config.smtpBcc;
    }

    const info = await transporter.sendMail(mailOptions);
    return {
      sent: true,
      messageId: info?.messageId || null
    };
  }

  return {
    enabled,
    verifyConnection,
    sendDonationConfirmation
  };
}

module.exports = {
  createMailerService,
  buildDonationEmail,
  escapeHtml
};
