'use strict';

const fs = require('fs');
const express = require('express');
const cors = require('cors');
const { loadConfig } = require('./config');
const {
  loadCatalog,
  getProjectById,
  parseValidAmount,
  computeAllocation
} = require('./catalog');
const { createDonationRepository } = require('./db');
const { createPaymentService } = require('./razorpay');
const { createMailerService } = require('./mailer');

function validateDonorInput(body) {
  const errors = {};
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const phone = typeof body?.phone === 'string' ? body.phone.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  const companyRaw =
    typeof body?.companyName === 'string' ? body.companyName.trim() : '';

  if (name.length < 2 || name.length > 120) {
    errors.name = 'Enter your full name (2 to 120 characters).';
  }

  const digits = phone.replace(/\D/g, '');
  if (!phone || digits.length < 7 || digits.length > 15 || !/^[+\d\s().-]+$/.test(phone)) {
    errors.phone = 'Enter a valid phone number (7 to 15 digits).';
  }

  if (!email || email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (companyRaw.length > 160) {
    errors.companyName = 'Company name must be 160 characters or fewer.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values: {
      name,
      phone,
      email: email.toLowerCase(),
      companyName: companyRaw || null
    }
  };
}

function createApp(configOverrides = {}, options = {}) {
  const config = loadConfig(configOverrides);
  const catalog = loadCatalog();
  const repo = createDonationRepository(config);
  const payments = createPaymentService(config);
  const mailer = createMailerService(config, options.customMailTransport || null);

  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const corsOptions = config.corsOrigins.length
    ? { origin: config.corsOrigins }
    : { origin: false };
  app.use(cors(corsOptions));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      razorpayConfigured: config.razorpayConfigured,
      razorpayMode: config.razorpayConfigured
        ? 'razorpay'
        : config.simulationMode
          ? 'simulation'
          : 'unconfigured',
      supabaseConfigured: config.supabaseConfigured,
      storageMode: repo.storageMode,
      emailConfigured: mailer.enabled,
      projectCount: catalog.projects.length
    });
  });

  app.get('/api/projects', (req, res) => {
    const theme = typeof req.query.theme === 'string' ? req.query.theme.trim() : '';
    const filtered = theme
      ? catalog.projects.filter((p) => p.theme === theme)
      : catalog.projects;

    res.json({
      themes: catalog.themes,
      projects: filtered
    });
  });

  app.post('/api/orders', async (req, res, next) => {
    try {
      const project = getProjectById(req.body?.projectId);
      if (!project) {
        return res.status(400).json({
          error: 'Invalid project selected. Choose a valid VKF project.'
        });
      }

      const parsedAmount = parseValidAmount(req.body?.amount);
      if (!parsedAmount) {
        return res.status(400).json({
          error:
            'Minimum donation is ₹1,000. Enter a valid amount from ₹1,000 to ₹10 crore (up to 2 decimal places).'
        });
      }

      const allocation = computeAllocation(parsedAmount.amountInr);
      const order = await payments.createOrder({
        project,
        amountInr: parsedAmount.amountInr,
        amountPaise: parsedAmount.amountPaise
      });

      await repo.createOrderRecord({
        projectId: project.id,
        projectCode: project.code,
        projectTitle: project.title,
        projectName: project.project,
        projectTheme: project.theme,
        projectThemeLabel: project.themeLabel,
        amountInr: parsedAmount.amountInr,
        amountPaise: parsedAmount.amountPaise,
        currency: order.currency,
        allocationDirectInr: allocation.directInr,
        allocationCoordinationInr: allocation.coordinationInr,
        allocationOpexInr: allocation.opexInr,
        razorpayOrderId: order.orderId,
        paymentMode: order.mode
      });

      return res.status(201).json({
        orderId: order.orderId,
        amount: parsedAmount.amountInr,
        amountPaise: order.amountPaise,
        currency: order.currency,
        keyId: order.keyId,
        mode: order.mode,
        project: {
          id: project.id,
          code: project.code,
          title: project.title,
          project: project.project,
          theme: project.theme,
          themeLabel: project.themeLabel
        },
        allocation: {
          direct: allocation.directInr,
          coordination: allocation.coordinationInr,
          opex: allocation.opexInr
        }
      });
    } catch (err) {
      return next(err);
    }
  });

  app.post('/api/payments/simulate-success', async (req, res, next) => {
    try {
      if (!config.simulationMode) {
        return res.status(403).json({
          error: 'Simulation mode is disabled when live/test Razorpay keys are active.'
        });
      }
      const orderId =
        typeof req.body?.orderId === 'string' ? req.body.orderId.trim() : '';
      if (!orderId) {
        return res.status(400).json({ error: 'orderId is required.' });
      }
      const existing = await repo.findOrderByRazorpayOrderId(orderId);
      if (!existing || existing.payment_mode !== 'simulation') {
        return res.status(404).json({ error: 'Simulated order not found.' });
      }
      const simulated = payments.createSimulationPayment({ orderId });
      return res.json(simulated);
    } catch (err) {
      return next(err);
    }
  });

  app.post('/api/payments/verify', async (req, res, next) => {
    try {
      const orderId =
        typeof req.body?.razorpay_order_id === 'string'
          ? req.body.razorpay_order_id.trim()
          : '';
      const paymentId =
        typeof req.body?.razorpay_payment_id === 'string'
          ? req.body.razorpay_payment_id.trim()
          : '';
      const signature =
        typeof req.body?.razorpay_signature === 'string'
          ? req.body.razorpay_signature.trim()
          : '';

      if (!orderId || !paymentId || !signature) {
        return res.status(400).json({
          error:
            'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.'
        });
      }

      const existing = await repo.findOrderByRazorpayOrderId(orderId);
      if (!existing) {
        return res.status(404).json({ error: 'Donation order not found.' });
      }

      if (
        existing.payment_status === 'paid' &&
        existing.razorpay_payment_id &&
        existing.razorpay_payment_id !== paymentId
      ) {
        return res.status(409).json({
          error: 'This order has already been paid with another payment.'
        });
      }

      const isValid = payments.verifySignature({
        orderId,
        paymentId,
        signature,
        paymentMode: existing.payment_mode
      });

      if (!isValid) {
        return res.status(400).json({
          error: 'Payment signature verification failed.'
        });
      }

      const gatewayOk = await payments.verifyGatewayPayment({
        orderId,
        paymentId,
        expectedAmountPaise: existing.amount_paise,
        paymentMode: existing.payment_mode
      });
      if (!gatewayOk) {
        return res.status(400).json({
          error: 'Payment has not been authorized or captured for this order.'
        });
      }

      const updated =
        existing.payment_status === 'paid'
          ? existing
          : await repo.markPaymentVerified({
              orderId,
              paymentId,
              signature
            });

      const submissionToken = payments.createSubmissionToken({
        orderId: updated.razorpay_order_id,
        paymentId: updated.razorpay_payment_id
      });

      return res.json({
        verified: true,
        orderId: updated.razorpay_order_id,
        paymentId: updated.razorpay_payment_id,
        submissionToken,
        donorDetailsSubmitted: Boolean(updated.donor_details_submitted_at),
        amountInr: Number(updated.amount_inr),
        currency: updated.currency,
        project: {
          id: updated.project_id,
          code: updated.project_code,
          title: updated.project_title,
          project: updated.project_name,
          theme: updated.project_theme,
          themeLabel: updated.project_theme_label
        }
      });
    } catch (err) {
      return next(err);
    }
  });

  app.post('/api/donations/donor-details', async (req, res, next) => {
    try {
      const orderId =
        typeof req.body?.orderId === 'string' ? req.body.orderId.trim() : '';
      const paymentId =
        typeof req.body?.paymentId === 'string' ? req.body.paymentId.trim() : '';
      const submissionToken =
        typeof req.body?.submissionToken === 'string'
          ? req.body.submissionToken.trim()
          : '';

      if (!orderId || !paymentId) {
        return res.status(400).json({
          error: 'Verified orderId and paymentId are required.'
        });
      }

      if (!payments.verifySubmissionToken({ orderId, paymentId, token: submissionToken })) {
        return res.status(403).json({
          error: 'Invalid or missing payment verification token.'
        });
      }

      const existing = await repo.findOrderByRazorpayOrderId(orderId);
      if (
        !existing ||
        existing.payment_status !== 'paid' ||
        existing.razorpay_payment_id !== paymentId
      ) {
        return res.status(400).json({
          error:
            'Payment must be verified before submitting donor details.'
        });
      }

      if (existing.donor_details_submitted_at) {
        return res.status(409).json({
          error: 'Donor details have already been submitted for this payment.'
        });
      }

      const validation = validateDonorInput(req.body);
      if (!validation.valid) {
        return res.status(400).json({
          error: 'Please check the donor details fields.',
          fieldErrors: validation.errors
        });
      }

      const saved = await repo.saveDonorDetails({
        orderId,
        paymentId,
        donorName: validation.values.name,
        donorPhone: validation.values.phone,
        donorEmail: validation.values.email,
        companyName: validation.values.companyName
      });

      if (!saved) {
        return res.status(409).json({
          error: 'Donor details have already been submitted or record is unavailable.'
        });
      }

      const donationPayload = {
        id: saved.id,
        orderId: saved.razorpay_order_id,
        paymentId: saved.razorpay_payment_id,
        projectCode: saved.project_code,
        projectTitle: saved.project_title,
        projectTheme: saved.project_theme_label,
        amountInr: Number(saved.amount_inr),
        allocationDirectInr: Number(saved.allocation_direct_inr),
        allocationCoordinationInr: Number(saved.allocation_coordination_inr),
        allocationOpexInr: Number(saved.allocation_opex_inr),
        donorName: saved.donor_name,
        donorPhone: saved.donor_phone,
        donorEmail: saved.donor_email,
        companyName: saved.company_name,
        submittedAt: saved.donor_details_submitted_at
      };

      let emailSent = false;
      try {
        const mailResult = await mailer.sendDonationConfirmation(donationPayload);
        emailSent = Boolean(mailResult?.sent);
      } catch (mailErr) {
        console.error('[VKF Mail Error]', mailErr?.message || mailErr);
      }

      return res.json({
        saved: true,
        storage: repo.storageMode,
        emailSent,
        donation: {
          id: donationPayload.id,
          orderId: donationPayload.orderId,
          paymentId: donationPayload.paymentId,
          projectCode: donationPayload.projectCode,
          projectTitle: donationPayload.projectTitle,
          projectTheme: donationPayload.projectTheme,
          amountInr: donationPayload.amountInr,
          donorName: donationPayload.donorName,
          donorPhone: donationPayload.donorPhone,
          donorEmail: donationPayload.donorEmail,
          companyName: donationPayload.companyName,
          submittedAt: donationPayload.submittedAt
        }
      });
    } catch (err) {
      return next(err);
    }
  });

  if (fs.existsSync(config.websiteDir)) {
    app.use((req, res, next) => {
      const p = req.path.toLowerCase();
      if (
        p === '/backend' ||
        p.startsWith('/backend/') ||
        p.startsWith('/.git') ||
        p.startsWith('/.env') ||
        p === '/scripts' ||
        p.startsWith('/scripts/')
      ) {
        return res.status(404).end();
      }
      return next();
    });
    app.use(express.static(config.websiteDir));
  }

  app.use((err, _req, res, _next) => {
    const status = err.statusCode || 500;
    if (status >= 500) {
      console.error('[VKF Backend Error]', err);
    }
    const message =
      status >= 500 && config.nodeEnv === 'production'
        ? 'An unexpected server error occurred.'
        : err?.error?.description ||
          err?.message ||
          'An unexpected server error occurred.';
    res.status(status).json({ error: message });
  });

  return { app, config, repo, catalog };
}

if (require.main === module) {
  const { app, config, repo } = createApp();
  app.listen(config.port, () => {
    console.log(`VKF Donation server listening on http://localhost:${config.port}`);
    console.log(
      `Storage mode: ${repo.storageMode}${
        config.supabaseConfigured ? ` (${config.supabaseUrl})` : ''
      }`
    );
    console.log(
      `Payment mode: ${
        config.razorpayConfigured
          ? 'Razorpay configured'
          : config.simulationMode
            ? 'Local Razorpay simulation mode (add keys in backend/.env for live/test Razorpay)'
            : 'Unconfigured'
      }`
    );
  });
}

module.exports = { createApp };
