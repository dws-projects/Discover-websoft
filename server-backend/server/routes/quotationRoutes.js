const express = require("express");
const router = express.Router();
const {
  createQuotation,
  createAdminQuotation,
  listQuotations,
  getQuotation,
  updateQuotationStatus,
  downloadQuotationPdf,
  downloadUserQuotationPdf,
  sendQuotationToCustomer,
  getQuotationReports,
} = require("../controllers/quotationController");
const { requireAdmin, requirePermission } = require("../middleware/adminMiddleware");
const { attachUserIfPresent } = require("../middleware/optionalAuthMiddleware");

// Public -- guests and logged-in users can both submit a quote request.
// attachUserIfPresent links it to the account when a valid token is sent,
// without ever blocking a guest who has none.
router.post("/", attachUserIfPresent, createQuotation);
router.get("/:id/user-pdf", attachUserIfPresent, downloadUserQuotationPdf);

// Admin & Sub-Admin (granular permissions)
router.get("/reports", requireAdmin, requirePermission("view_reports"), getQuotationReports);
router.post("/admin", requireAdmin, requirePermission("create_quotations"), createAdminQuotation);
router.get("/", requireAdmin, requirePermission("view_quotations"), listQuotations);
router.get("/:id", requireAdmin, requirePermission("view_quotations"), getQuotation);
router.patch("/:id/status", requireAdmin, requirePermission("send_quotations"), updateQuotationStatus);
router.get("/:id/pdf", requireAdmin, requirePermission("send_quotations"), downloadQuotationPdf);
router.post("/:id/send", requireAdmin, requirePermission("send_quotations"), sendQuotationToCustomer);

module.exports = router;
