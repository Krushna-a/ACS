const express = require("express");
const axios = require("axios");
const { body, validationResult } = require("express-validator");
const Application = require("../models/Application");
const { protect, requireRole } = require("../middleware/auth");
const logger = require("../config/logger");

const router = express.Router();
const ML_URL = process.env.ML_SERVICE_URL || "http://localhost:8000";

// POST /api/applications — submit new application
router.post(
  "/",
  protect,
  [
    body("AMT_INCOME_TOTAL")
      .isFloat({ min: 0 })
      .withMessage("Income must be positive"),
    body("AMT_CREDIT")
      .isFloat({ min: 0 })
      .withMessage("Credit amount must be positive"),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    try {
      const financialData = req.body;

      // Create application record
      const application = await Application.create({
        userId: req.user._id,
        financialData,
        status: "processing",
      });

      // Call ML service
      const mlResponse = await axios.post(`${ML_URL}/predict`, financialData, {
        timeout: 30000,
      });

      application.scoreResult = mlResponse.data;
      application.status = "scored";
      await application.save();

      res.status(201).json({ application });
    } catch (err) {
      logger.error(`Application error: ${err.message}`);
      if (err.code === "ECONNREFUSED") {
        return res.status(503).json({ error: "ML service unavailable" });
      }
      res.status(500).json({ error: err.message });
    }
  },
);

// GET /api/applications — list user's applications
router.get("/", protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const query = req.user.role === "admin" ? {} : { userId: req.user._id };
    const [applications, total] = await Promise.all([
      Application.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("userId", "name email"),
      Application.countDocuments(query),
    ]);

    res.json({ applications, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/applications/:id
router.get("/:id", protect, async (req, res) => {
  try {
    const application = await Application.findById(req.params.id).populate(
      "userId",
      "name email",
    );
    if (!application)
      return res.status(404).json({ error: "Application not found" });

    // Users can only see their own; admins/lenders see all
    if (
      req.user.role === "user" &&
      application.userId._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ error: "Access denied" });
    }

    res.json({ application });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/applications/:id/decision — lender/admin decision
router.patch(
  "/:id/decision",
  protect,
  requireRole("admin", "lender"),
  [body("decision").isIn(["approved", "rejected", "review"])],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    try {
      const application = await Application.findByIdAndUpdate(
        req.params.id,
        {
          "lenderDecision.decision": req.body.decision,
          "lenderDecision.decidedBy": req.user._id,
          "lenderDecision.decidedAt": new Date(),
          "lenderDecision.remarks": req.body.remarks,
          status: req.body.decision === "approved" ? "approved" : "rejected",
        },
        { new: true },
      );

      if (!application)
        return res.status(404).json({ error: "Application not found" });
      res.json({ application });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },
);

module.exports = router;
