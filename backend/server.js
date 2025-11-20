// backend/server.js
import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

// ---- Mock "database" ----
const STATE = {
  userId: 'demo-user',
  salary: 100000,          // yearly salary
  paychecksPerYear: 24,
  currentAge: 30,
  retirementAge: 65,
  currentBalance: 15000,  // current 401(k) balance

  // contribution settings
  contributionType: 'percent',  // 'percent' | 'dollar'
  contributionValue: 10,        // 10% of paycheck
};

// ---- Helpers ----
function computeYtd(state) {
  const { salary, paychecksPerYear, contributionType, contributionValue } = state;
  const grossPerPaycheck = salary / paychecksPerYear;

  const perPaycheck =
    contributionType === 'percent'
      ? grossPerPaycheck * (contributionValue / 100)
      : contributionValue;

  // For realism: assume half the year has passed
  const numPaychecksSoFar = Math.floor(paychecksPerYear * 0.5);
  const ytd = perPaycheck * numPaychecksSoFar;

  return {
    grossPerPaycheck,
    perPaycheck,
    ytd,
    numPaychecksSoFar,
  };
}

function projectBalanceWith(state, effectivePercentOfSalary) {
  // Simple compound interest projection
  const r = 0.07; // 7% annual return (mock)
  const years = state.retirementAge - state.currentAge;

  const annualContribution = state.salary * (effectivePercentOfSalary / 100);
  const factor = Math.pow(1 + r, years);

  const projected =
    state.currentBalance * factor +
    annualContribution * ((factor - 1) / r);

  return projected;
}

function computeProjection(state) {
  // 1) figure out current effective % of salary
  let effectivePercent;
  if (state.contributionType === 'percent') {
    effectivePercent = state.contributionValue;
  } else {
    // dollar per paycheck -> annual -> percent of salary
    const annual = state.contributionValue * state.paychecksPerYear;
    effectivePercent = (annual / state.salary) * 100;
  }

  const projected = projectBalanceWith(state, effectivePercent);
  const projectedPlus = projectBalanceWith(state, effectivePercent + 1);

  return {
    effectivePercent,
    projected,
    projectedPlus,
  };
}

// ---- Routes ----
// Get current contribution info + mock YTD + projections
app.get('/api/contribution', (req, res) => {
  const ytd = computeYtd(STATE);
  const projection = computeProjection(STATE);

  res.json({
    ...STATE,
    ytd,
    projection,
  });
});

// Save updated contribution selection
app.post('/api/contribution', (req, res) => {
  const { contributionType, contributionValue } = req.body || {};

  if (!['percent', 'dollar'].includes(contributionType)) {
    return res.status(400).json({ error: 'contributionType must be "percent" or "dollar"' });
  }

  const numericValue = Number(contributionValue);
  if (!Number.isFinite(numericValue) || numericValue < 0) {
    return res.status(400).json({ error: 'contributionValue must be a non-negative number' });
  }

  STATE.contributionType = contributionType;
  STATE.contributionValue = numericValue;

  const ytd = computeYtd(STATE);
  const projection = computeProjection(STATE);

  res.json({
    ...STATE,
    ytd,
    projection,
  });
});

const PORT = 4000;
app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`);
});
