const router = require("express").Router();
const upload = require("../middleware/upload");
const { protect, adminOnly } = require("../middleware/auth");

router.post("/", protect, adminOnly, upload.single("image"), (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Please select an image" });
  res.json({ url: "/uploads/" + req.file.filename });
});

module.exports = router;