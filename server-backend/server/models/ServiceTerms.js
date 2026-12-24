const mongoose = require("mongoose");

const serviceTermsSchema = new mongoose.Schema(
  {
    serviceSlug: { type: String, required: true, unique: true, trim: true },
    filename: { type: String, required: true, trim: true },
    pdfBase64: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ServiceTerms", serviceTermsSchema);
