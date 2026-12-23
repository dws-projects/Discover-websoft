// Create or reset the admin login record using ADMIN_SECURITY_KEY.
require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Admin = require("../models/Admin");

async function seed() {
  await connectDB();

  const key = process.env.ADMIN_SECURITY_KEY;
  if (!key) {
    console.error("ADMIN_SECURITY_KEY is not set in .env");
    process.exit(1);
  }

  const securityKeyHash = await bcrypt.hash(key, 10);
  const existingAdmins = await Admin.find();
  if (existingAdmins.length) {
    await Admin.updateMany({}, { $set: { securityKeyHash } });
    console.log("Admin security key updated for existing admin records.");
  } else {
    await Admin.create({ securityKeyHash });
    console.log("Admin record created.");
  }
  console.log("You can now log in with ADMIN_SECURITY_KEY.");
  process.exit(0);
}

seed();
