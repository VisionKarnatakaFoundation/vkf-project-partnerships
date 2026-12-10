'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

function resolveDataFile() {
  const nested = path.resolve(__dirname, '..', '..', 'website', 'data.js');
  if (fs.existsSync(nested)) {
    return nested;
  }
  const repoRoot = path.resolve(__dirname, '..', '..', 'data.js');
  if (fs.existsSync(repoRoot)) {
    return repoRoot;
  }
  return nested;
}

let cachedCatalog = null;

function loadCatalog() {
  if (cachedCatalog) {
    return cachedCatalog;
  }

  const rawCode = fs.readFileSync(resolveDataFile(), 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(rawCode, sandbox, { filename: 'data.js' });

  const data = sandbox.window && sandbox.window.VKFData;
  if (!data || !Array.isArray(data.projects) || !Array.isArray(data.themes)) {
    throw new Error('Failed to load VKFData from website/data.js');
  }

  const themeMap = new Map(data.themes.map((t) => [t.id, t]));
  const projects = data.projects.map((p) => {
    const themeObj = themeMap.get(p.theme);
    return {
      ...p,
      code: `VKF-${String(p.id).padStart(2, '0')}`,
      themeLabel: themeObj ? themeObj.label : p.theme
    };
  });

  cachedCatalog = {
    themes: data.themes,
    projects,
    projectMap: new Map(projects.map((p) => [p.id, p]))
  };

  return cachedCatalog;
}

function getProjectById(projectId) {
  const id = Number(projectId);
  if (!Number.isInteger(id)) {
    return null;
  }
  return loadCatalog().projectMap.get(id) || null;
}

const MIN_DONATION_INR = 1000;

function parseValidAmount(rawAmount) {
  if (rawAmount === null || rawAmount === undefined || rawAmount === '') {
    return null;
  }
  const num = Number(rawAmount);
  if (!Number.isFinite(num) || num < MIN_DONATION_INR || num > 100000000) {
    return null;
  }
  const paise = Math.round(num * 100);
  if (Math.abs(num * 100 - paise) > 0.00001) {
    return null;
  }
  return {
    amountInr: paise / 100,
    amountPaise: paise
  };
}

function computeAllocation(amountInr) {
  const paise = Math.round(Number(amountInr) * 100);
  const coordinationPaise = Math.round(paise * 0.1);
  const opexPaise = Math.round(paise * 0.1);
  const directPaise = paise - coordinationPaise - opexPaise;

  return {
    directInr: directPaise / 100,
    coordinationInr: coordinationPaise / 100,
    opexInr: opexPaise / 100
  };
}

module.exports = {
  loadCatalog,
  getProjectById,
  parseValidAmount,
  computeAllocation
};
