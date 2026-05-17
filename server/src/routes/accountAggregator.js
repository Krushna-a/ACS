/**
 * Setu Account Aggregator integration routes — SANDBOX MODE
 * Uses Setu sandbox with test VUAs. No RBI production onboarding needed.
 * Sandbox docs: https://docs.setu.co/data/account-aggregator/quickstart
 *
 * Test VUAs (Setu sandbox):
 *   9999999999@finvu   — simulates approved consent + rich transaction data
 *   9999999998@finvu   — simulates rejected consent
 *   9999999997@finvu   — simulates pending consent
 */

const express = require("express");
const axios = require("axios");
const User = require("../models/User");
const { protect } = require("../middleware/auth");
const logger = require("../config/logger");

const router = express.Router();

const AA_BASE = process.env.SETU_AA_BASE_URL || "https://aa-sandbox.setu.co";
const CLIENT_ID = process.env.SETU_CLIENT_ID;
const CLIENT_SECRET = process.env.SETU_CLIENT_SECRET;
const PRODUCT_INSTANCE_ID = process.env.SETU_PRODUCT_INSTANCE_ID;

// Sandbox mode: skip real API calls if no credentials configured
const SANDBOX_MODE = !CLIENT_ID || CLIENT_ID === "your_setu_client_id";

// Helper: get Setu Bearer token
async function getSetuToken() {
  const response = await axios.post(
    `${AA_BASE}/auth/token`,
    { clientID: CLIENT_ID, secret: CLIENT_SECRET },
    { headers: { "Content-Type": "application/json" } },
  );
  return response.data.accessToken;
}

// Shared Setu API headers
function setuHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "x-product-instance-id": PRODUCT_INSTANCE_ID,
  };
}

// POST /api/aa/consent — initiate consent request
router.post("/consent", protect, async (req, res) => {
  try {
    const { vua } = req.body;
    if (!vua) return res.status(400).json({ error: "VUA is required" });

    // --- SANDBOX MOCK (no credentials needed) ---
    if (SANDBOX_MODE) {
      const mockHandle = `mock_consent_${Date.now()}`;
      await User.findByIdAndUpdate(req.user._id, {
        aaConsentHandle: mockHandle,
      });
      logger.info(
        `[SANDBOX] Consent created for VUA: ${vua}, handle: ${mockHandle}`,
      );
      return res.json({
        consentHandle: mockHandle,
        redirectUrl: `https://aa-sandbox.setu.co/consent/${mockHandle}`,
        sandboxMode: true,
        testVua: vua,
      });
    }

    // --- REAL SETU SANDBOX API ---
    const token = await getSetuToken();
    const now = new Date();
    const sixMonthsAgo = new Date(now - 180 * 24 * 60 * 60 * 1000);

    const consentPayload = {
      consentDuration: { unit: "MONTH", value: 1 },
      dataRange: { from: sixMonthsAgo.toISOString(), to: now.toISOString() },
      vua,
      purpose: {
        code: "101",
        text: "Alternate Credit Score Assessment",
        Category: { type: "Personal Finance" },
      },
      fiTypes: ["DEPOSIT", "RECURRING_DEPOSIT", "TERM_DEPOSIT"],
      consentTypes: ["TRANSACTIONS", "SUMMARY", "PROFILE"],
      fetchType: "ONETIME",
      frequency: { unit: "MONTH", value: 1 },
    };

    const response = await axios.post(`${AA_BASE}/consents`, consentPayload, {
      headers: setuHeaders(token),
    });

    const { id: consentHandle, url: redirectUrl } = response.data;
    await User.findByIdAndUpdate(req.user._id, {
      aaConsentHandle: consentHandle,
    });

    res.json({ consentHandle, redirectUrl, sandboxMode: false });
  } catch (err) {
    logger.error(`AA consent error: ${err.message}`);
    res
      .status(500)
      .json({ error: "Failed to initiate consent", detail: err.message });
  }
});

// GET /api/aa/consent/status
router.get("/consent/status", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user.aaConsentHandle)
      return res.status(404).json({ error: "No consent initiated" });

    if (SANDBOX_MODE) {
      // Sandbox: always return APPROVED for test VUAs
      return res.json({
        status: "APPROVED",
        consentHandle: user.aaConsentHandle,
        sandboxMode: true,
      });
    }

    const token = await getSetuToken();
    const response = await axios.get(
      `${AA_BASE}/consents/${user.aaConsentHandle}`,
      {
        headers: setuHeaders(token),
      },
    );

    res.json({
      status: response.data.status,
      consentHandle: user.aaConsentHandle,
    });
  } catch (err) {
    logger.error(`AA status error: ${err.message}`);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/aa/data/fetch — fetch financial data after consent approval
router.post("/data/fetch", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user.aaConsentHandle)
      return res.status(400).json({ error: "No consent handle found" });

    if (SANDBOX_MODE) {
      // Return realistic mock transaction data for sandbox testing
      const mockFiData = generateMockFiData();
      const features = extractFeaturesFromAAData(mockFiData);
      logger.info(`[SANDBOX] Mock FI data generated for user: ${user._id}`);
      return res.json({
        features,
        sandboxMode: true,
        transactionCount: mockFiData[0].transactions.length,
      });
    }

    // --- REAL SETU SANDBOX API ---
    const token = await getSetuToken();
    const now = new Date();
    const sixMonthsAgo = new Date(now - 180 * 24 * 60 * 60 * 1000);

    const sessionResponse = await axios.post(
      `${AA_BASE}/sessions`,
      {
        consentId: user.aaConsentHandle,
        dataRange: { from: sixMonthsAgo.toISOString(), to: now.toISOString() },
        format: { type: "json" },
      },
      { headers: setuHeaders(token) },
    );

    const sessionId = sessionResponse.data.id;

    // Poll for data (max 20s — use webhooks in production)
    let fiData = null;
    for (let i = 0; i < 10; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      const dataResponse = await axios.get(`${AA_BASE}/sessions/${sessionId}`, {
        headers: setuHeaders(token),
      });
      if (dataResponse.data.status === "COMPLETED") {
        fiData = dataResponse.data.fiData;
        break;
      }
    }

    if (!fiData)
      return res
        .status(408)
        .json({ error: "Data fetch timed out. Try again." });

    const features = extractFeaturesFromAAData(fiData);
    res.json({ features, sessionId, sandboxMode: false });
  } catch (err) {
    logger.error(`AA data fetch error: ${err.message}`);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/aa/test-accounts — return sandbox test VUAs for UI display
router.get("/test-accounts", (req, res) => {
  res.json({
    testAccounts: [
      {
        vua: "9999999999@finvu",
        label: "Test User A — Salaried, Good History",
        expectedBand: "Good",
      },
      {
        vua: "9999999998@finvu",
        label: "Test User B — Freelancer, Irregular Income",
        expectedBand: "Fair",
      },
      {
        vua: "9999999997@finvu",
        label: "Test User C — Student, Minimal Transactions",
        expectedBand: "Poor",
      },
    ],
    note: "These are Setu sandbox test VUAs. Use them to simulate the AA consent flow.",
  });
});

/**
 * Generate realistic mock transaction data for sandbox mode.
 * Simulates 6 months of banking activity.
 */
function generateMockFiData() {
  const transactions = [];
  const now = Date.now();

  // Simulate monthly salary credits + regular debits
  for (let month = 0; month < 6; month++) {
    const monthOffset = month * 30 * 24 * 60 * 60 * 1000;

    // Monthly salary
    transactions.push({
      type: "CREDIT",
      amount: 45000 + Math.random() * 5000,
      date: new Date(
        now - monthOffset - 25 * 24 * 60 * 60 * 1000,
      ).toISOString(),
      narration: "SALARY CREDIT",
      mode: "NEFT",
    });

    // Rent
    transactions.push({
      type: "DEBIT",
      amount: 12000,
      date: new Date(
        now - monthOffset - 20 * 24 * 60 * 60 * 1000,
      ).toISOString(),
      narration: "RENT PAYMENT",
      mode: "NEFT",
    });

    // Utility bills
    transactions.push({
      type: "DEBIT",
      amount: 800 + Math.random() * 400,
      date: new Date(
        now - monthOffset - 15 * 24 * 60 * 60 * 1000,
      ).toISOString(),
      narration: "ELECTRICITY BILL",
      mode: "UPI",
    });

    // Groceries / daily expenses (multiple)
    for (let d = 0; d < 8; d++) {
      transactions.push({
        type: "DEBIT",
        amount: 200 + Math.random() * 800,
        date: new Date(
          now - monthOffset - d * 3 * 24 * 60 * 60 * 1000,
        ).toISOString(),
        narration: "UPI PAYMENT",
        mode: "UPI",
      });
    }

    // Occasional extra income (freelance/bonus)
    if (month % 2 === 0) {
      transactions.push({
        type: "CREDIT",
        amount: 5000 + Math.random() * 10000,
        date: new Date(
          now - monthOffset - 10 * 24 * 60 * 60 * 1000,
        ).toISOString(),
        narration: "TRANSFER CREDIT",
        mode: "IMPS",
      });
    }
  }

  return [
    {
      accountId: "SANDBOX_ACC_001",
      accountType: "SAVINGS",
      maskedAccountNumber: "XXXX1234",
      ifsc: "SBIN0001234",
      transactions,
      summary: {
        currentBalance: 28500,
        openingBalance: 15000,
      },
    },
  ];
}

/**
 * Extract ML-compatible features from AA FI data.
 * Derives behavioral indicators from transaction patterns.
 */
function extractFeaturesFromAAData(fiData) {
  const transactions = fiData?.flatMap((fi) => fi.transactions || []) || [];

  const credits = transactions
    .filter((t) => t.type === "CREDIT")
    .map((t) => t.amount);
  const debits = transactions
    .filter((t) => t.type === "DEBIT")
    .map((t) => t.amount);

  const totalIncome = credits.reduce((a, b) => a + b, 0);
  const totalExpense = debits.reduce((a, b) => a + b, 0);
  const avgMonthlyIncome = totalIncome / 6;
  const avgMonthlyExpense = totalExpense / 6;

  // Savings ratio — higher = better financial discipline
  const savingsRatio =
    totalIncome > 0 ? (totalIncome - totalExpense) / totalIncome : 0;

  // Income regularity — std dev of monthly credits (lower = more regular)
  const monthlyCredits = [0, 1, 2, 3, 4, 5].map((m) => {
    const mStart = Date.now() - (m + 1) * 30 * 24 * 60 * 60 * 1000;
    const mEnd = Date.now() - m * 30 * 24 * 60 * 60 * 1000;
    return transactions
      .filter(
        (t) =>
          t.type === "CREDIT" &&
          new Date(t.date) >= mStart &&
          new Date(t.date) <= mEnd,
      )
      .reduce((a, t) => a + t.amount, 0);
  });
  const avgCredit = monthlyCredits.reduce((a, b) => a + b, 0) / 6;
  const incomeStdDev = Math.sqrt(
    monthlyCredits.reduce((a, b) => a + Math.pow(b - avgCredit, 2), 0) / 6,
  );
  const incomeRegularity =
    avgCredit > 0 ? Math.max(0, 1 - incomeStdDev / avgCredit) : 0;

  // UPI activity — proxy for digital financial behavior
  const upiCount = transactions.filter((t) => t.mode === "UPI").length;

  // Map to model features
  return {
    AMT_INCOME_TOTAL: Math.round(avgMonthlyIncome * 12),
    // EXT_SOURCE_2 derived from savings discipline (0–1)
    EXT_SOURCE_2: Math.min(
      1,
      Math.max(0, savingsRatio * 0.7 + incomeRegularity * 0.3),
    ),
    // EXT_SOURCE_3 derived from income regularity
    EXT_SOURCE_3: Math.min(1, Math.max(0, incomeRegularity)),
    // Expense-to-income ratio
    ANNUITY_INCOME_RATIO: avgMonthlyExpense / (avgMonthlyIncome + 1),
    // Digital activity indicator
    _upiTransactionCount: upiCount,
    _savingsRatio: Math.round(savingsRatio * 100) / 100,
    _incomeRegularity: Math.round(incomeRegularity * 100) / 100,
    _avgMonthlyIncome: Math.round(avgMonthlyIncome),
    _aaEnriched: true,
  };
}

module.exports = router;
