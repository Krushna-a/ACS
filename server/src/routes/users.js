const express = require("express");
const { body, validationResult } = require("express-validator");
const User = require("../models/User");
const { protect, requireRole } = require("../middleware/auth");

const router = express.Router();

// GET /api/users/profile
router.get("/profile", protect, (req, res) => {
  res.json({ user: req.user.toSafeObject() });
});

// PATCH /api/users/profile
router.patch(
  "/profile",
  protect,
  [body("name").optional().trim().notEmpty(), body("phone").optional().trim()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    try {
      const updates = {};
      if (req.body.name) updates.name = req.body.name;
      if (req.body.phone) updates.phone = req.body.phone;

      const user = await User.findByIdAndUpdate(req.user._id, updates, {
        new: true,
      }).select("-password");
      res.json({ user });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },
);

// GET /api/users — admin only
router.get("/", protect, requireRole("admin"), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const users = await User.find()
      .select("-password")
      .skip((page - 1) * limit)
      .limit(limit)
      .sort({ createdAt: -1 });
    const total = await User.countDocuments();
    res.json({ users, total, page });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
