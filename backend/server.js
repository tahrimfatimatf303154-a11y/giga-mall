require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const path = require("path");
const connectDB = require("./config/db");

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.error("MONGO_URI and JWT_SECRET are required in the .env file");
  process.exit(1);
}

process.on("unhandledRejection", err => console.error("Unhandled error:", err));

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        "img-src": ["'self'", "data:", "https:"],
        "upgrade-insecure-requests": null
      }
    }
  })
);
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

const limiter = (max, minutes = 15) =>
  rateLimit({ windowMs: minutes * 60 * 1000, max, message: { message: "Too many attempts, please try again later" } });

app.use("/api/auth", limiter(60));
app.use("/api/messages", limiter(20));
app.use("/api/orders/track", limiter(30));

app.use("/api/auth", require("./routes/auth"));
app.use("/api/products", require("./routes/products"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api/coupons", require("./routes/coupons"));
app.use("/api/messages", require("./routes/messages"));
app.use("/api/settings", require("./routes/settings"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api/upload", require("./routes/upload"));

app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use(express.static(path.join(__dirname, "..", "frontend")));

app.use("/api", (req, res) => res.status(404).json({ message: "API route not found" }));

app.use((err, req, res, next) => {
  if (err.isUpload || err.name === "MulterError") return res.status(400).json({ message: err.message });
  console.error(err);
  res.status(500).json({ message: "Server error" });
});

const PORT = process.env.PORT || 3000;
connectDB().then(() => app.listen(PORT, () => console.log(`Giga Mall is running: http://localhost:${PORT}`)));