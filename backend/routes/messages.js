const router = require("express").Router();
const Message = require("../models/Message");
const { protect, adminOnly } = require("../middleware/auth");

// Public: contact form
router.post("/", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const text = String(req.body.text || "").trim();
    if (!name || !text) return res.status(400).json({ message: "Name and message are required" });
    await Message.create({
      name,
      text: text.slice(0, 2000),
      email: String(req.body.email || "").trim(),
      phone: String(req.body.phone || "").trim(),
      subject: String(req.body.subject || "").trim()
    });
    res.status(201).json({ message: "Your message has been received. We will contact you soon." });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.get("/", protect, adminOnly, async (req, res) => {
  res.json(await Message.find().sort({ createdAt: -1 }));
});

router.put("/:id/read", protect, adminOnly, async (req, res) => {
  res.json(await Message.findByIdAndUpdate(req.params.id, { read: true }, { new: true }));
});

router.delete("/:id", protect, adminOnly, async (req, res) => {
  await Message.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted" });
});

module.exports = router;