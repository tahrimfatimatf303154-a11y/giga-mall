require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Product = require("./models/Product");
const User = require("./models/User");
const Setting = require("./models/Setting");
const Coupon = require("./models/Coupon");

const P = (category, name, price, emoji, description, extra = {}) => ({
  category, name, price, emoji, description, stock: 25, ...extra
});

const products = [
  P("clothes", "Cotton Kurta", 2500, "👘", "Soft cotton, comfortable for everyday wear", { featured: true }),
  P("clothes", "Denim Jacket", 4500, "🧥", "Classic denim for every season", { salePrice: 3600 }),
  P("clothes", "Summer Dress", 3200, "👗", "Light and elegant summer dress", { featured: true }),
  P("clothes", "Printed T-Shirt", 1200, "👕", "Premium cotton printed t-shirt"),
  P("cosmetics", "Matte Lipstick", 1500, "💄", "Long-lasting matte finish", { featured: true }),
  P("cosmetics", "Perfume 50ml", 5500, "🧴", "A beautiful fragrance that lasts all day", { salePrice: 4400 }),
  P("cosmetics", "Face Cream", 1800, "🧼", "Everyday moisturizing face cream"),
  P("cosmetics", "Nail Polish Set", 900, "💅", "Set of 6 beautiful colors"),
  P("shoes", "Running Sneakers", 6500, "👟", "Light and comfortable sports shoes", { featured: true }),
  P("shoes", "High Heels", 4800, "👠", "Perfect for parties and functions", { salePrice: 3840 }),
  P("shoes", "Leather Boots", 7200, "🥾", "Genuine leather, strong and stylish"),
  P("shoes", "Casual Sandals", 2200, "🩴", "Comfortable sandals for daily use"),
  P("bags", "Leather Handbag", 8500, "👜", "Premium leather handbag", { featured: true }),
  P("bags", "School Backpack", 3500, "🎒", "Strong and spacious backpack"),
  P("bags", "Travel Bag", 9500, "🧳", "Large and durable bag for trips"),
  P("bags", "Mini Clutch", 2800, "👝", "Ideal for weddings and parties")
];

(async () => {
  await connectDB();

  // "npm run seed:reset" clears old products and settings first
  if (process.argv.includes("--reset")) {
    await Product.deleteMany({});
    await Setting.deleteMany({});
    console.log("Old products and settings removed");
  }

  if ((await Product.countDocuments()) === 0) {
    for (const p of products) await Product.create(p);
    console.log("Products added:", products.length);
  } else {
    console.log("Products already exist, skipped");
  }

  await Setting.getSingle();

  if (!(await Coupon.findOne({ code: "WELCOME10" }))) {
    await Coupon.create({ code: "WELCOME10", type: "percent", value: 10, minOrder: 1000 });
    console.log("Coupon WELCOME10 created");
  }

  const email = (process.env.ADMIN_EMAIL || "admin@gigamall.com").toLowerCase();
  if (!(await User.findOne({ email }))) {
    await User.create({
      name: process.env.ADMIN_NAME || "Admin",
      email,
      password: process.env.ADMIN_PASSWORD || "Admin@12345",
      role: "admin"
    });
    console.log("Admin created:", email);
  } else {
    console.log("Admin already exists");
  }

  await mongoose.disconnect();
})();