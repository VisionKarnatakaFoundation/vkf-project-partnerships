'use strict';

const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

function resolveWebsiteDir() {
  const nested = path.resolve(__dirname, '..', '..', 'website');
  if (fs.existsSync(path.join(nested, 'data.js'))) {
    return nested;
  }
  const repoRoot = path.resolve(__dirname, '..', '..');
  if (fs.existsSync(path.join(repoRoot, 'data.js'))) {
    return repoRoot;
  }
  return nested;
}

function loadConfig(overrides = {}) {
  dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

  const env = { ...process.env, ...overrides };

  const supabaseProjectId = (env.SUPABASE_PROJECT_ID || '').trim();
  const rawSupabaseUrl = (env.SUPABASE_URL || '').trim();
  const supabaseUrl =
    rawSupabaseUrl ||
    (supabaseProjectId ? `https://${supabaseProjectId}.supabase.co` : '');

  const supabaseKey = (
    env.SUPABASE_SERVICE_ROLE_KEY ||
    env.SUPABASE_KEY ||
    env.SUPABASE_ANON_KEY ||
    ''
  ).trim();

  const razorpayKeyId = (env.RAZORPAY_KEY_ID || '').trim();
  const razorpayKeySecret = (env.RAZORPAY_KEY_SECRET || '').trim();
  const razorpayConfigured = Boolean(razorpayKeyId && razorpayKeySecret);
  const simulationMode =
    !razorpayConfigured &&
    String(env.RAZORPAY_SIMULATION_MODE || '').toLowerCase() === 'true';

  const supabaseConfigured = Boolean(supabaseUrl && supabaseKey);
  const allowLocalFallback =
    String(env.ALLOW_LOCAL_DB_FALLBACK ?? 'true').toLowerCase() !== 'false';

  const corsOrigins = (env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const smtpHost = (env.SMTP_HOST || 'smtp.zoho.in').trim();
  const smtpPort = Number(env.SMTP_PORT) || 465;
  const smtpSecure =
    env.SMTP_SECURE !== undefined && env.SMTP_SECURE !== ''
      ? String(env.SMTP_SECURE).toLowerCase() === 'true'
      : smtpPort === 465;
  const smtpUser = (env.SMTP_USER || '').trim();
  const smtpPass = (env.SMTP_PASS || '').trim();
  const smtpFromName = (
    env.SMTP_FROM_NAME || 'Vision Karnataka Foundation'
  ).trim();
  const smtpFromEmail = (env.SMTP_FROM_EMAIL || smtpUser).trim();
  const smtpBcc = (env.SMTP_BCC || '').trim();
  const smtpConfigured = Boolean(smtpHost && smtpUser && smtpPass);

  return {
    port: Number(env.PORT) || 8000,
    nodeEnv: env.NODE_ENV || 'development',
    corsOrigins,
    razorpayKeyId,
    razorpayKeySecret,
    razorpayConfigured,
    simulationMode,
    supabaseProjectId,
    supabaseUrl,
    supabaseKey,
    supabaseConfigured,
    allowLocalFallback,
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpUser,
    smtpPass,
    smtpFromName,
    smtpFromEmail,
    smtpBcc,
    smtpConfigured,
    localDbPath:
      env.LOCAL_DB_PATH ||
      path.resolve(__dirname, '..', 'data', 'local-donations.json'),
    websiteDir: resolveWebsiteDir()
  };
}

module.exports = { loadConfig };
