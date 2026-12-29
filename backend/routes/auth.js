const router = require("express").Router();
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { protect } = require("../middleware/auth");

const sign = user =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || "7d" });

const publicUser = u => ({
  _id: u._id, name: u.name, email: u.email, role: u.role,
  phone: u.phone, address: u.address, city: u.city
});

router.post("/register", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!name || !email || !password) return res.status(400).json({ message: "Please fill in all the details" });
    if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: "Email address is not valid" });
    if (password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters" });
    if (await User.findOne({ email })) return res.status(400).json({ message: "This email is already registered" });

    const user = await User.create({ name, email, password });
    res.status(201).json({ token: sign(user), user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ message: "Incorrect email or password" });
    res.json({ token: sign(user), user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/me", protect, (req, res) => res.json(publicUser(req.user)));

router.put("/profile", protect, async (req, res) => {
  try {
    const u = req.user;
    const name = String(req.body.name || "").trim();
    if (!name) return res.status(400).json({ message: "Please enter your name" });
    u.name = name;
    u.phone = String(req.body.phone || "").trim();
    u.address = String(req.body.address || "").trim();
    u.city = String(req.body.city || "").trim();
    await u.save();
    res.json(publicUser(u));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put("/password", protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || String(newPassword).length < 6)
      return res.status(400).json({ message: "New password must be at least 6 characters" });
    const user = await User.findById(req.user._id).select("+password");
    if (!(await user.matchPassword(String(currentPassword || ""))))
      return res.status(400).json({ message: "Current password is incorrect" });
    user.password = String(newPassword);
    await user.save();
    res.json({ message: "Password changed" });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;