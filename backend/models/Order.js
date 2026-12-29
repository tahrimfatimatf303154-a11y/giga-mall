const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        name: String,
        price: Number,
        qty: Number,
        emoji: String,
        image: String
      }
    ],
    subtotal: Number,
    discount: { type: Number, default: 0 },
    couponCode: { type: String, default: "" },
    deliveryCharge: { type: Number, default: 0 },
    total: { type: Number, required: true },
    shipping: { name: String, phone: String, address: String, city: String },
    paymentMethod: { type: String, enum: ["COD", "Transfer"], default: "COD" },
    transactionId: { type: String, default: "" },
    paymentStatus: { type: String, enum: ["Unpaid", "Paid"], default: "Unpaid" },
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"],
      default: "Pending"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);