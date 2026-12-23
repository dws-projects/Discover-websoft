const mongoose = require("mongoose");

const sitePricingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "shop-services" },
    prices: { type: mongoose.Schema.Types.Mixed, default: {} },
    serviceEdits: { type: mongoose.Schema.Types.Mixed, default: {} },
    customServices: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SitePricing", sitePricingSchema);
