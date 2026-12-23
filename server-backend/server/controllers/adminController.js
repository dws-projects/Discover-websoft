const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { timingSafeEqual } = require("crypto");
const Admin = require("../models/Admin");

// POST /api/admin/login  -- body: { securityKey }
// Matches the Figma "Admin Login" panel's single Security Key field.
async function adminLogin(req, res) {
  try {
    const { securityKey } = req.body;

    if (!securityKey) {
      return res.status(400).json({ message: "Security key is required" });
    }

    let matchedAdmin = null;
    const configuredKey = process.env.ADMIN_SECURITY_KEY;

    if (configuredKey) {
      const supplied = Buffer.from(String(securityKey));
      const configured = Buffer.from(configuredKey);
      const matchesConfiguredKey = supplied.length === configured.length && timingSafeEqual(supplied, configured);

      if (!matchesConfiguredKey) {
        return res.status(401).json({ message: "Invalid security key" });
      }

      const admins = await Admin.find();
      if (admins.length === 0) {
        matchedAdmin = await Admin.create({ securityKeyHash: await bcrypt.hash(configuredKey, 10) });
      } else {
        matchedAdmin = admins[0];
        for (const admin of admins) {
          const alreadySynced = await bcrypt.compare(configuredKey, admin.securityKeyHash);
          if (!alreadySynced) {
            admin.securityKeyHash = await bcrypt.hash(configuredKey, 10);
            await admin.save();
          }
        }
      }
    } else {
      const admins = await Admin.find();
      for (const admin of admins) {
        if (await bcrypt.compare(securityKey, admin.securityKeyHash)) {
          matchedAdmin = admin;
          break;
        }
      }
    }

    if (!matchedAdmin) {
      return res.status(401).json({ message: "Invalid security key" });
    }

    const token = jwt.sign(
      { id: matchedAdmin._id, isAdmin: true },
      process.env.ADMIN_JWT_SECRET,
      { expiresIn: "12h" }
    );

    res.json({ token });
  } catch (err) {
    res.status(500).json({ message: "Admin login failed", error: err.message });
  }
}

module.exports = { adminLogin };
