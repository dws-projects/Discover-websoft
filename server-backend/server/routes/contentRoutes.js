const express = require("express");
const router = express.Router();
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const { requireAdmin, requirePermission } = require("../middleware/adminMiddleware");
const requireContentAccess = [requireAdmin, requirePermission("manage_content")];
const {
  publicPosts,
  publicPost,
  adminPosts,
  adminPost,
  createPost,
  upsertPostBySlug,
  updatePost,
  deletePost,
  publicPricing,
  savePricing,
  listAdminTerms,
  saveAdminTerms,
  deleteAdminTerms,
} = require("../controllers/contentController");

router.get("/blog", asyncRoute(publicPosts));
router.get("/blog/:slug", asyncRoute(publicPost));
router.get("/pricing", asyncRoute(publicPricing));
router.get("/admin/blog", ...requireContentAccess, asyncRoute(adminPosts));
router.get("/admin/blog/:id", ...requireContentAccess, asyncRoute(adminPost));
router.post("/admin/blog", ...requireContentAccess, asyncRoute(createPost));
router.put("/admin/blog/slug/:slug", ...requireContentAccess, asyncRoute(upsertPostBySlug));
router.put("/admin/blog/:id", ...requireContentAccess, asyncRoute(updatePost));
router.delete("/admin/blog/:id", ...requireContentAccess, asyncRoute(deletePost));
router.put("/admin/pricing", ...requireContentAccess, asyncRoute(savePricing));
router.get("/admin/terms", ...requireContentAccess, asyncRoute(listAdminTerms));
router.put("/admin/terms/:serviceSlug", ...requireContentAccess, asyncRoute(saveAdminTerms));
router.delete("/admin/terms/:serviceSlug", ...requireContentAccess, asyncRoute(deleteAdminTerms));

module.exports = router;
