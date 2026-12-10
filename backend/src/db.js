'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');

function createDonationRepository(config) {
  const useSupabase = config.supabaseConfigured;

  if (!useSupabase && !config.allowLocalFallback) {
    throw new Error(
      'Supabase is not configured (set SUPABASE_PROJECT_ID or SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY).'
    );
  }

  const supabase = useSupabase
    ? createClient(config.supabaseUrl, config.supabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false }
      })
    : null;

  const storageMode = useSupabase ? 'supabase' : 'local_fallback';

  function readLocalRows() {
    if (!fs.existsSync(config.localDbPath)) {
      return [];
    }
    const raw = fs.readFileSync(config.localDbPath, 'utf8').trim();
    if (!raw) {
      return [];
    }
    return JSON.parse(raw);
  }

  function writeLocalRows(rows) {
    fs.mkdirSync(path.dirname(config.localDbPath), { recursive: true });
    const tmpPath = `${config.localDbPath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(rows, null, 2), 'utf8');
    fs.renameSync(tmpPath, config.localDbPath);
  }

  async function createOrderRecord(record) {
    const now = new Date().toISOString();
    const row = {
      project_id: record.projectId,
      project_code: record.projectCode,
      project_title: record.projectTitle,
      project_name: record.projectName,
      project_theme: record.projectTheme,
      project_theme_label: record.projectThemeLabel,
      amount_inr: record.amountInr,
      amount_paise: record.amountPaise,
      currency: record.currency || 'INR',
      allocation_direct_inr: record.allocationDirectInr,
      allocation_coordination_inr: record.allocationCoordinationInr,
      allocation_opex_inr: record.allocationOpexInr,
      razorpay_order_id: record.razorpayOrderId,
      razorpay_payment_id: null,
      razorpay_signature: null,
      payment_mode: record.paymentMode || 'razorpay',
      payment_status: 'created',
      donor_name: null,
      donor_phone: null,
      donor_email: null,
      company_name: null,
      paid_at: null,
      donor_details_submitted_at: null
    };

    if (useSupabase) {
      const { data, error } = await supabase
        .from('donations')
        .insert(row)
        .select('*')
        .single();
      if (error) {
        throw new Error(`Supabase insert failed: ${error.message}`);
      }
      return data;
    }

    const rows = readLocalRows();
    const localRow = {
      id: crypto.randomUUID(),
      ...row,
      created_at: now,
      updated_at: now
    };
    rows.push(localRow);
    writeLocalRows(rows);
    return localRow;
  }

  async function findOrderByRazorpayOrderId(orderId) {
    if (useSupabase) {
      const { data, error } = await supabase
        .from('donations')
        .select('*')
        .eq('razorpay_order_id', orderId)
        .maybeSingle();
      if (error) {
        throw new Error(`Supabase query failed: ${error.message}`);
      }
      return data;
    }

    const rows = readLocalRows();
    return rows.find((r) => r.razorpay_order_id === orderId) || null;
  }

  async function markPaymentVerified({ orderId, paymentId, signature }) {
    const now = new Date().toISOString();

    if (useSupabase) {
      const { data, error } = await supabase
        .from('donations')
        .update({
          razorpay_payment_id: paymentId,
          razorpay_signature: signature,
          payment_status: 'paid',
          paid_at: now
        })
        .eq('razorpay_order_id', orderId)
        .select('*')
        .maybeSingle();
      if (error) {
        throw new Error(`Supabase payment update failed: ${error.message}`);
      }
      return data;
    }

    const rows = readLocalRows();
    const index = rows.findIndex((r) => r.razorpay_order_id === orderId);
    if (index === -1) {
      return null;
    }
    rows[index] = {
      ...rows[index],
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
      payment_status: 'paid',
      paid_at: now,
      updated_at: now
    };
    writeLocalRows(rows);
    return rows[index];
  }

  async function saveDonorDetails({
    orderId,
    paymentId,
    donorName,
    donorPhone,
    donorEmail,
    companyName
  }) {
    const now = new Date().toISOString();

    if (useSupabase) {
      const { data, error } = await supabase
        .from('donations')
        .update({
          donor_name: donorName,
          donor_phone: donorPhone,
          donor_email: donorEmail,
          company_name: companyName || null,
          donor_details_submitted_at: now
        })
        .eq('razorpay_order_id', orderId)
        .eq('razorpay_payment_id', paymentId)
        .eq('payment_status', 'paid')
        .is('donor_details_submitted_at', null)
        .select('*')
        .maybeSingle();
      if (error) {
        throw new Error(`Supabase donor update failed: ${error.message}`);
      }
      return data;
    }

    const rows = readLocalRows();
    const index = rows.findIndex(
      (r) =>
        r.razorpay_order_id === orderId &&
        r.razorpay_payment_id === paymentId &&
        r.payment_status === 'paid' &&
        !r.donor_details_submitted_at
    );
    if (index === -1) {
      return null;
    }
    rows[index] = {
      ...rows[index],
      donor_name: donorName,
      donor_phone: donorPhone,
      donor_email: donorEmail,
      company_name: companyName || null,
      donor_details_submitted_at: now,
      updated_at: now
    };
    writeLocalRows(rows);
    return rows[index];
  }

  return {
    storageMode,
    createOrderRecord,
    findOrderByRazorpayOrderId,
    markPaymentVerified,
    saveDonorDetails
  };
}

module.exports = { createDonationRepository };
