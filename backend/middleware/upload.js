const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const dir = path.join(__dirname, "..", "uploads");
fs.mkdirSync(dir, { recursive: true });

const storage = multer.diskStorage({
  destination: dir,
  filename: (req, file, cb) =>
    cb(null, crypto.randomBytes(12).toString("hex") + path.extname(file.originalname).toLowerCase())
});

module.exports = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/\.(jpe?g|png|webp|gif)$/i.test(file.originalname) && file.mimetype.startsWith("image/")) {
      return cb(null, true);
    }
    const err = new Error("Only images (jpg, png, webp) are allowed");
    err.isUpload = true;
    cb(err);
  }
});