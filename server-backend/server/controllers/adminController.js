const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { timingSafeEqual } = require("crypto");
const Admin = require("../models/Admin");
const SubAdmin = require("../models/SubAdmin");
const { ALL_PERMISSIONS } = SubAdmin;

// POST /api/admin/login -- supports:
// 1. Primary Super Admin: { securityKey }
// 2. Sub-User: { email, password }
async function adminLogin(req, res) {
  try {
    const { securityKey, email, password } = req.body;

    // Sub-User login via email + password
    if (email && password) {
      const normalizedEmail = String(email).trim().toLowerCase();
      const sub = await SubAdmin.findOne({ email: normalizedEmail });
      if (!sub) {
        return res.status(401).json({ message: "Invalid email or password" });
      }
      if (!sub.isActive) {
        return res.status(403).json({ message: "Your sub-user account is currently disabled." });
      }
      const ok = await bcrypt.compare(String(password), sub.passwordHash);
      if (!ok) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const token = jwt.sign(
        {
          id: sub._id,
          isAdmin: true,
          isSuperAdmin: false,
          role: "sub_admin",
          name: sub.name,
          email: sub.email,
          permissions: sub.permissions,
        },
        process.env.ADMIN_JWT_SECRET,
        { expiresIn: "12h" }
      );

      return res.json({
        token,
        admin: {
          id: sub._id,
          name: sub.name,
          email: sub.email,
          role: "sub_admin",
          isSuperAdmin: false,
          permissions: sub.permissions,
        },
      });
    }

    if (!securityKey) {
      return res.status(400).json({ message: "Security key or email & password are required" });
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
      { id: matchedAdmin._id, isAdmin: true, isSuperAdmin: true, role: "super_admin" },
      process.env.ADMIN_JWT_SECRET,
      { expiresIn: "12h" }
    );

    res.json({
      token,
      admin: {
        id: matchedAdmin._id,
        name: "Primary Admin",
        role: "super_admin",
        isSuperAdmin: true,
        permissions: ALL_PERMISSIONS,
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Admin login failed", error: err.message });
  }
}

// GET /api/admin/me
async function getAdminProfile(req, res) {
  res.json({ admin: req.admin });
}

// GET /api/admin/sub-users (super admin only)
async function listSubAdmins(req, res) {
  try {
    const subUsers = await SubAdmin.find()
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ subUsers });
  } catch (err) {
    res.status(500).json({ message: "Could not load sub-users", error: err.message });
  }
}

// POST /api/admin/sub-users (super admin only)
async function createSubAdmin(req, res) {
  try {
    const { name, email, password, permissions } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: "Name, email, and password are required." });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters." });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await SubAdmin.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: "A sub-user with this email already exists." });
    }

    const validPerms = Array.isArray(permissions)
      ? permissions.filter((p) => ALL_PERMISSIONS.includes(p))
      : ["view_quotations"];
    if (validPerms.length === 0) {
      return res.status(400).json({ message: "Select at least one permission." });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const created = await SubAdmin.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      permissions: validPerms,
      isActive: true,
    });

    res.status(201).json({
      subUser: {
        _id: created._id,
        name: created.name,
        email: created.email,
        permissions: created.permissions,
        isActive: created.isActive,
        createdAt: created.createdAt,
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Could not create sub-user", error: err.message });
  }
}

// PATCH /api/admin/sub-users/:id (super admin only)
async function updateSubAdmin(req, res) {
  try {
    const { name, permissions, isActive, password } = req.body;
    const sub = await SubAdmin.findById(req.params.id);
    if (!sub) {
      return res.status(404).json({ message: "Sub-user not found." });
    }

    if (name !== undefined && name.trim()) sub.name = name.trim();
    if (Array.isArray(permissions)) {
      const validPerms = permissions.filter((p) => ALL_PERMISSIONS.includes(p));
      if (validPerms.length === 0) {
        return res.status(400).json({ message: "Select at least one permission." });
      }
      sub.permissions = validPerms;
    }
    if (typeof isActive === "boolean") sub.isActive = isActive;
    if (password && String(password).length >= 6) {
      sub.passwordHash = await bcrypt.hash(String(password), 10);
    }

    await sub.save();
    res.json({
      subUser: {
        _id: sub._id,
        name: sub.name,
        email: sub.email,
        permissions: sub.permissions,
        isActive: sub.isActive,
        createdAt: sub.createdAt,
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Could not update sub-user", error: err.message });
  }
}

// DELETE /api/admin/sub-users/:id (super admin only)
async function deleteSubAdmin(req, res) {
  try {
    const deleted = await SubAdmin.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Sub-user not found." });
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: "Could not delete sub-user", error: err.message });
  }
}

module.exports = {
  adminLogin,
  getAdminProfile,
  listSubAdmins,
  createSubAdmin,
  updateSubAdmin,
  deleteSubAdmin,
};
