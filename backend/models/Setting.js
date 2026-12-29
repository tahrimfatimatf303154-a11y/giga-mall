const mongoose = require("mongoose");

const settingSchema = new mongoose.Schema({
  shopName: { type: String, default: "Giga Shopping Mall" },
  announcement: { type: String, default: "Free delivery on orders above Rs 5000!" },
  heroTitle: { type: String, default: "Giga Shopping Mall" },
  heroSubtitle: { type: String, default: "Clothes, cosmetics, shoes and bags - everything in one place" },
  phone: { type: String, default: "0300-0000000" },
  email: { type: String, default: "info@gigamall.com" },
  address: { type: String, default: "Lahore, Pakistan" },
  whatsapp: { type: String, default: "" },
  deliveryCharge: { type: Number, default: 250 },
  freeDeliveryAbove: { type: Number, default: 5000 },
  categories: { type: [String], default: ["clothes", "cosmetics", "shoes", "bags"] },
  paymentInfo: {
    type: String,
    default: "JazzCash / Easypaisa: 0300-0000000 (Giga Mall)\nBank: Meezan Bank, Account No: 0000-0000000"
  }
});

// There is only ever one settings record
settingSchema.statics.getSingle = async function () {
  return (await this.findOne()) || this.create({});
};

module.exports = mongoose.model("Setting", settingSchema);