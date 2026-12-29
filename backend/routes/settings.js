const router = require("express").Router();
const Setting = require("../models/Setting");
const { protect, adminOnly } = require("../middleware/auth");

router.get("/", async (req, res) => {
  res.json(await Setting.getSingle());
});

router.put("/", protect, adminOnly, async (req, res) => {
  try {
    const s = await Setting.getSingle();
    const b = req.body;
    ["shopName", "announcement", "heroTitle", "heroSubtitle", "phone", "email", "address", "whatsapp", "paymentInfo"].forEach(k => {
      if (b[k] !== undefined) s[k] = String(b[k]);
    });
    if (b.deliveryCharge !== undefined) s.deliveryCharge = Math.max(Number(b.deliveryCharge) || 0, 0);
    if (b.freeDeliveryAbove !== undefined) s.freeDeliveryAbove = Math.max(Number(b.freeDeliveryAbove) || 0, 0);
    if (b.categories !== undefined) {
      const arr = (Array.isArray(b.categories) ? b.categories : String(b.categories).split(","))
        .map(x => String(x).trim().toLowerCase())
        .filter(Boolean);
      if (arr.length) s.categories = [...new Set(arr)];
    }
    await s.save();
    res.json(s);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

module.exports = router;