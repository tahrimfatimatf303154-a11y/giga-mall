const router = require("express").Router();
const mongoose = require("mongoose");
const Product = require("../models/Product");
const { protect, adminOnly } = require("../middleware/auth");

const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const pick = b => ({
  name: String(b.name || "").trim(),
  category: String(b.category || "").trim().toLowerCase(),
  price: Number(b.price),
  salePrice: Number(b.salePrice) || 0,
  description: b.description || "",
  emoji: b.emoji || "🛍️",
  image: b.image || "",
  stock: Number(b.stock) || 0,
  featured: !!b.featured,
  active: b.active !== false
});

// Public: list products (filters, search, sort, sale, featured, load more)
router.get("/", async (req, res) => {
  try {
    const { category, search, sort, featured, sale, ids, limit, skip } = req.query;
    const q = { active: true };
    if (category && category !== "all") q.category = String(category).toLowerCase();
    if (search) q.name = { $regex: escRe(String(search)), $options: "i" };
    if (featured === "1") q.featured = true;
    if (sale === "1") q.$expr = { $lt: ["$finalPrice", "$price"] };
    if (ids) q._id = { $in: String(ids).split(",").filter(x => mongoose.isValidObjectId(x)) };

    const sorts = { "price-asc": { finalPrice: 1 }, "price-desc": { finalPrice: -1 }, newest: { createdAt: -1 } };
    const list = await Product.find(q)
      .sort(sorts[sort] || sorts.newest)
      .skip(Math.max(parseInt(skip) || 0, 0))
      .limit(Math.min(parseInt(limit) || 100, 100));
    res.json(list);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// Admin: all products (including hidden ones)
router.get("/admin/all", protect, adminOnly, async (req, res) => {
  res.json(await Product.find().sort({ createdAt: -1 }));
});

// Admin: bulk sale (percent 0 = remove sale)
router.post("/bulk-sale", protect, adminOnly, async (req, res) => {
  try {
    const percent = Number(req.body.percent);
    if (!(percent >= 0 && percent <= 90)) return res.status(400).json({ message: "Percent must be between 0 and 90" });
    const q = req.body.category && req.body.category !== "all" ? { category: String(req.body.category).toLowerCase() } : {};
    const list = await Product.find(q);
    for (const p of list) {
      p.salePrice = percent > 0 ? Math.round(p.price * (1 - percent / 100)) : 0;
      await p.save();
    }
    res.json({
      message: percent > 0
        ? `${percent}% sale applied to ${list.length} products`
        : `Sale removed from ${list.length} products`
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.get("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Product not found" });
  const p = await Product.findOne({ _id: req.params.id, active: true });
  p ? res.json(p) : res.status(404).json({ message: "Product not found" });
});

router.post("/", protect, adminOnly, async (req, res) => {
  try {
    res.status(201).json(await Product.create(pick(req.body)));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put("/:id", protect, adminOnly, async (req, res) => {
  try {
    const p = await Product.findById(req.params.id);
    if (!p) return res.status(404).json({ message: "Product not found" });
    Object.assign(p, pick(req.body));
    await p.save();
    res.json(p);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    const p = await Product.findByIdAndDelete(req.params.id);
    p ? res.json({ message: "Deleted" }) : res.status(404).json({ message: "Product not found" });
  } catch {
    res.status(400).json({ message: "Invalid product id" });
  }
});

module.exports = router;