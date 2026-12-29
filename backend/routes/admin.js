const router = require("express").Router();
const User = require("../models/User");
const Order = require("../models/Order");
const Product = require("../models/Product");
const Message = require("../models/Message");
const { protect, adminOnly } = require("../middleware/auth");

router.use(protect, adminOnly);

router.get("/stats", async (req, res) => {
  try {
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - 6);
    since.setUTCHours(0, 0, 0, 0);

    const [orders, pending, users, products, unread, rev, lowStock, recent, daily] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ status: "Pending" }),
      User.countDocuments({ role: "user" }),
      Product.countDocuments(),
      Message.countDocuments({ read: false }),
      Order.aggregate([{ $match: { status: { $ne: "Cancelled" } } }, { $group: { _id: null, t: { $sum: "$total" } } }]),
      Product.find({ stock: { $lte: 5 } }).sort({ stock: 1 }).limit(10).select("name stock"),
      Order.find().sort({ createdAt: -1 }).limit(5).select("orderNumber total status shipping createdAt"),
      Order.aggregate([
        { $match: { createdAt: { $gte: since }, status: { $ne: "Cancelled" } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, total: { $sum: "$total" }, count: { $sum: 1 } } }
      ])
    ]);

    res.json({ orders, pending, users, products, unread, revenue: rev[0] ? rev[0].t : 0, lowStock, recent, daily });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/users", async (req, res) => {
  res.json(await User.find().sort({ createdAt: -1 }));
});

router.put("/users/:id/role", async (req, res) => {
  if (String(req.user._id) === req.params.id) return res.status(400).json({ message: "You cannot change your own role" });
  const role = req.body.role === "admin" ? "admin" : "user";
  const u = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
  u ? res.json(u) : res.status(404).json({ message: "User not found" });
});

module.exports = router;