const express = require("express");
const router = express.Router();
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const { requireAdmin } = require("../middleware/adminMiddleware");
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
router.get("/admin/blog", requireAdmin, asyncRoute(adminPosts));
router.get("/admin/blog/:id", requireAdmin, asyncRoute(adminPost));
router.post("/admin/blog", requireAdmin, asyncRoute(createPost));
router.put("/admin/blog/slug/:slug", requireAdmin, asyncRoute(upsertPostBySlug));
router.put("/admin/blog/:id", requireAdmin, asyncRoute(updatePost));
router.delete("/admin/blog/:id", requireAdmin, asyncRoute(deletePost));
router.put("/admin/pricing", requireAdmin, asyncRoute(savePricing));
router.get("/admin/terms", requireAdmin, asyncRoute(listAdminTerms));
router.put("/admin/terms/:serviceSlug", requireAdmin, asyncRoute(saveAdminTerms));
router.delete("/admin/terms/:serviceSlug", requireAdmin, asyncRoute(deleteAdminTerms));

module.exports = router;
