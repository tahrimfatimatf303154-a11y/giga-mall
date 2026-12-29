const router = require("express").Router();
const Coupon = require("../models/Coupon");
const { protect, adminOnly } = require("../middleware/auth");
const { applyCoupon } = require("../utils/pricing");

// Customer: check a coupon
router.post("/validate", protect, async (req, res) => {
  try {
    const r = await applyCoupon(req.body.code, Number(req.body.subtotal) || 0);
    res.json(r);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// Admin
router.get("/", protect, adminOnly, async (req, res) => {
  res.json(await Coupon.find().sort({ createdAt: -1 }));
});

router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const { code, type, value, minOrder, expiresAt } = req.body;
    const c = await Coupon.create({
      code,
      type: type === "fixed" ? "fixed" : "percent",
      value: Number(value),
      minOrder: Number(minOrder) || 0,
      expiresAt: expiresAt || undefined
    });
    res.status(201).json(c);
  } catch (e) {
    res.status(400).json({ message: e.code === 11000 ? "This coupon code already exists" : e.message });
  }
});

router.put("/:id", protect, adminOnly, async (req, res) => {
  const c = await Coupon.findById(req.params.id);
  if (!c) return res.status(404).json({ message: "Coupon not found" });
  c.active = !!req.body.active;
  await c.save();
  res.json(c);
});

router.delete("/:id", protect, adminOnly, async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted" });
});

module.exports = router;