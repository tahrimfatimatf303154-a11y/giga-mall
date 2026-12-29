const Coupon = require("../models/Coupon");

exports.applyCoupon = async (code, subtotal) => {
  code = String(code || "").trim().toUpperCase();
  if (!code) return { discount: 0, code: "" };

  const c = await Coupon.findOne({ code, active: true });
  if (!c) throw new Error("Invalid coupon code");
  if (c.expiresAt && c.expiresAt < new Date()) throw new Error("This coupon has expired");
  if (subtotal < c.minOrder) throw new Error(`A minimum order of Rs ${c.minOrder} is required for this coupon`);

  let discount = c.type === "percent" ? Math.round((subtotal * c.value) / 100) : c.value;
  discount = Math.min(discount, subtotal);
  return { discount, code: c.code };
};

exports.deliveryFor = (amount, settings) =>
  settings.freeDeliveryAbove > 0 && amount >= settings.freeDeliveryAbove ? 0 : settings.deliveryCharge;