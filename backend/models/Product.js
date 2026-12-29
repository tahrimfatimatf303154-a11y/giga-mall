const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, lowercase: true },
    price: { type: Number, required: true, min: 0 },
    salePrice: { type: Number, default: 0, min: 0 },
    finalPrice: { type: Number, default: 0 },
    description: { type: String, default: "" },
    emoji: { type: String, default: "🛍️" },
    image: { type: String, default: "" },
    stock: { type: Number, default: 0, min: 0 },
    featured: { type: Boolean, default: false },
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

// finalPrice hamesha khud nikalta hai: sale ho to sale price, warna asli price
productSchema.pre("save", async function () {
  this.finalPrice = this.salePrice > 0 && this.salePrice < this.price ? this.salePrice : this.price;
});

module.exports = mongoose.model("Product", productSchema);