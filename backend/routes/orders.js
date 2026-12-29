const router = require("express").Router();
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");
const Setting = require("../models/Setting");
const { protect, adminOnly } = require("../middleware/auth");
const { applyCoupon, deliveryFor } = require("../utils/pricing");

const STATUSES = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"];

async function restock(order) {
  for (const i of order.items) {
    if (i.product) await Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } });
  }
}

// Place an order (all prices and totals are calculated by the server)
router.post("/", protect, async (req, res) => {
  try {
    const { items, shipping, couponCode } = req.body;
    const paymentMethod = req.body.paymentMethod === "Transfer" ? "Transfer" : "COD";
    const transactionId = String(req.body.transactionId || "").trim();

    if (!Array.isArray(items) || !items.length) return res.status(400).json({ message: "Your cart is empty" });
    const { name, phone, address, city } = shipping || {};
    if (!name || !phone || !address || !city) return res.status(400).json({ message: "Please fill in all the delivery details" });
    if (paymentMethod === "Transfer" && !transactionId) return res.status(400).json({ message: "Please enter the transaction ID" });

    const lines = [];
    let subtotal = 0;
    for (const it of items) {
      const qty = parseInt(it.qty, 10);
      if (!mongoose.isValidObjectId(it.id) || !(qty > 0)) return res.status(400).json({ message: "Your cart contains an invalid item" });
      const p = await Product.findOne({ _id: it.id, active: true });
      if (!p) return res.status(400).json({ message: "A product is no longer available, please check your cart" });
      if (p.stock < qty) return res.status(400).json({ message: `Not enough stock for ${p.name} (available: ${p.stock})` });
      lines.push({ product: p._id, name: p.name, price: p.finalPrice, qty, emoji: p.emoji, image: p.image });
      subtotal += p.finalPrice * qty;
    }

    let discount = 0;
    let code = "";
    if (couponCode) {
      try {
        const r = await applyCoupon(couponCode, subtotal);
        discount = r.discount;
        code = r.code;
      } catch (e) {
        return res.status(400).json({ message: e.message });
      }
    }

    const settings = await Setting.getSingle();
    const deliveryCharge = deliveryFor(subtotal - discount, settings);
    const total = subtotal - discount + deliveryCharge;

    // Reduce stock (if any line fails, restore the earlier ones)
    const done = [];
    for (const l of lines) {
      const r = await Product.updateOne({ _id: l.product, stock: { $gte: l.qty } }, { $inc: { stock: -l.qty } });
      if (r.modifiedCount === 0) {
        for (const d of done) await Product.updateOne({ _id: d.product }, { $inc: { stock: d.qty } });
        return res.status(400).json({ message: `${l.name} just went out of stock` });
      }
      done.push(l);
    }

    const order = await Order.create({
      orderNumber: "GM" + Date.now().toString().slice(-8),
      user: req.user._id,
      items: lines,
      subtotal,
      discount,
      couponCode: code,
      deliveryCharge,
      total,
      shipping: { name, phone, address, city },
      paymentMethod,
      transactionId
    });
    res.status(201).json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// Track an order (order number + phone, no login needed)
router.post("/track", async (req, res) => {
  try {
    const num = String(req.body.orderNumber || "").trim().toUpperCase();
    const phone = String(req.body.phone || "").replace(/\D/g, "");
    const o = await Order.findOne({ orderNumber: num });
    if (!o || !phone || String(o.shipping.phone).replace(/\D/g, "") !== phone)
      return res.status(404).json({ message: "Order not found. Please check the order number and phone number" });
    res.json({
      orderNumber: o.orderNumber,
      status: o.status,
      paymentStatus: o.paymentStatus,
      total: o.total,
      createdAt: o.createdAt,
      items: o.items.map(i => ({ name: i.name, qty: i.qty }))
    });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// My orders
router.get("/my", protect, async (req, res) => {
  res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }));
});

// Admin: all orders
router.get("/", protect, adminOnly, async (req, res) => {
  res.json(await Order.find().sort({ createdAt: -1 }));
});

// Customer: cancel own pending order
router.put("/:id/cancel", protect, async (req, res) => {
  try {
    const o = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!o) return res.status(404).json({ message: "Order not found" });
    if (o.status !== "Pending") return res.status(400).json({ message: "This order can no longer be cancelled" });
    await restock(o);
    o.status = "Cancelled";
    await o.save();
    res.json(o);
  } catch {
    res.status(400).json({ message: "Invalid order id" });
  }
});

// Admin: change order status / payment status
router.put("/:id", protect, adminOnly, async (req, res) => {
  try {
    const o = await Order.findById(req.params.id);
    if (!o) return res.status(404).json({ message: "Order not found" });
    const { status, paymentStatus } = req.body;

    if (status) {
      if (!STATUSES.includes(status)) return res.status(400).json({ message: "Invalid status" });
      if (o.status === "Cancelled" && status !== "Cancelled")
        return res.status(400).json({ message: "A cancelled order cannot be reactivated" });
      if (status === "Cancelled" && o.status !== "Cancelled") await restock(o);
      o.status = status;
      if (status === "Delivered" && o.paymentMethod === "COD") o.paymentStatus = "Paid";
    }
    if (paymentStatus) {
      if (!["Unpaid", "Paid"].includes(paymentStatus)) return res.status(400).json({ message: "Invalid payment status" });
      o.paymentStatus = paymentStatus;
    }
    await o.save();
    res.json(o);
  } catch {
    res.status(400).json({ message: "Invalid order id" });
  }
});

module.exports = router;