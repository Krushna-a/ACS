const express = require("express");
const Application = require("../models/Application");
const { protect } = require("../middleware/auth");

const router = express.Router();

// GET /api/scores/latest — get user's latest score
router.get("/latest", protect, async (req, res) => {
  try {
    const application = await Application.findOne({
      userId: req.user._id,
      status: "scored",
    }).sort({ createdAt: -1 });

    if (!application) return res.status(404).json({ error: "No score found" });
    res.json({
      scoreResult: application.scoreResult,
      applicationId: application._id,
      createdAt: application.createdAt,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/scores/history — score history for charts
router.get("/history", protect, async (req, res) => {
  try {
    const applications = await Application.find({
      userId: req.user._id,
      status: { $in: ["scored", "approved", "rejected"] },
    })
      .select("scoreResult createdAt status")
      .sort({ createdAt: 1 })
      .limit(20);

    const history = applications.map((a) => ({
      date: a.createdAt,
      score: a.scoreResult?.score,
      band: a.scoreResult?.band,
      status: a.status,
    }));

    res.json({ history });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/scores/stats — admin stats
router.get("/stats", protect, async (req, res) => {
  try {
    const stats = await Application.aggregate([
      { $match: { status: { $in: ["scored", "approved", "rejected"] } } },
      {
        $group: {
          _id: "$scoreResult.band",
          count: { $sum: 1 },
          avgScore: { $avg: "$scoreResult.score" },
          avgDefaultProb: { $avg: "$scoreResult.default_probability" },
        },
      },
    ]);

    const total = await Application.countDocuments();
    const approved = await Application.countDocuments({ status: "approved" });
    const rejected = await Application.countDocuments({ status: "rejected" });

    res.json({ bandDistribution: stats, total, approved, rejected });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
