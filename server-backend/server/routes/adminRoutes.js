const express = require("express");
const router = express.Router();
const {
  adminLogin,
  getAdminProfile,
  listSubAdmins,
  createSubAdmin,
  updateSubAdmin,
  deleteSubAdmin,
} = require("../controllers/adminController");
const { requireAdmin, requireSuperAdmin } = require("../middleware/adminMiddleware");

router.post("/login", adminLogin);
router.get("/me", requireAdmin, getAdminProfile);
router.get("/sub-users", requireAdmin, requireSuperAdmin, listSubAdmins);
router.post("/sub-users", requireAdmin, requireSuperAdmin, createSubAdmin);
router.patch("/sub-users/:id", requireAdmin, requireSuperAdmin, updateSubAdmin);
router.delete("/sub-users/:id", requireAdmin, requireSuperAdmin, deleteSubAdmin);

module.exports = router;
