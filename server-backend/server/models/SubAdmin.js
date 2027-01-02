const mongoose = require("mongoose");

const ALL_PERMISSIONS = [
  "view_quotations",
  "create_quotations",
  "send_quotations",
  "view_reports",
  "manage_content",
];

const subAdminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    permissions: {
      type: [String],
      enum: ALL_PERMISSIONS,
      default: ["view_quotations"],
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SubAdmin", subAdminSchema);
module.exports.ALL_PERMISSIONS = ALL_PERMISSIONS;
