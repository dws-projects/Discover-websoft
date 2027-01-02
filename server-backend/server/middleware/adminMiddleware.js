const jwt = require("jsonwebtoken");
const SubAdmin = require("../models/SubAdmin");
const { ALL_PERMISSIONS } = SubAdmin;

// Protects admin-only routes -- verifies against ADMIN_JWT_SECRET
// Supports both the Primary Super Admin (security key login) and
// Sub-Users (email + password login with granular permissions).
async function requireAdmin(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const decoded = jwt.verify(token, process.env.ADMIN_JWT_SECRET);

    if (!decoded.isAdmin) {
      return res.status(403).json({ message: "Admin access required" });
    }

    if (decoded.isSuperAdmin !== false) {
      req.admin = {
        id: decoded.id,
        isAdmin: true,
        isSuperAdmin: true,
        role: "super_admin",
        name: "Primary Admin",
        permissions: ALL_PERMISSIONS,
      };
      return next();
    }

    const sub = await SubAdmin.findById(decoded.id).lean();
    if (!sub || !sub.isActive) {
      return res.status(403).json({ message: "Sub-user access has been disabled or removed" });
    }

    req.admin = {
      id: sub._id,
      isAdmin: true,
      isSuperAdmin: false,
      role: "sub_admin",
      name: sub.name,
      email: sub.email,
      permissions: Array.isArray(sub.permissions) ? sub.permissions : [],
    };
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired admin token" });
  }
}

function requirePermission(permission) {
  return (req, res, next) => {
    if (req.admin?.isSuperAdmin) return next();
    if (Array.isArray(req.admin?.permissions) && req.admin.permissions.includes(permission)) {
      return next();
    }
    return res.status(403).json({
      message: `Permission denied: "${permission}" access required.`,
    });
  };
}

function requireSuperAdmin(req, res, next) {
  if (req.admin?.isSuperAdmin) return next();
  return res.status(403).json({
    message: "Only the Primary Admin can manage sub-user access.",
  });
}

module.exports = { requireAdmin, requirePermission, requireSuperAdmin };
