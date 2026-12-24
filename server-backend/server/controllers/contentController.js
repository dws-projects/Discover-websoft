const BlogPost = require("../models/BlogPost");
const SitePricing = require("../models/SitePricing");
const ServiceTerms = require("../models/ServiceTerms");

const postFields = ["title", "slug", "category", "date", "readTime", "image", "imageAlt", "imageCaption", "imageDescription", "imageLocation", "imageLink", "excerpt", "pageTitle", "pageDescription", "paragraphs", "contentBlocks", "published"];

function cleanPost(body = {}) {
  const post = {};
  for (const field of postFields) {
    if (body[field] !== undefined) post[field] = body[field];
  }
  if (typeof post.slug === "string") {
    post.slug = post.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  }
  if (post.paragraphs !== undefined) {
    if (!Array.isArray(post.paragraphs)) throw new Error("Article paragraphs must be a list.");
    post.paragraphs = post.paragraphs.map((paragraph) => String(paragraph).trim()).filter(Boolean);
  }
  if (post.contentBlocks !== undefined) {
    if (!Array.isArray(post.contentBlocks)) throw new Error("Article content blocks must be a list.");
    post.contentBlocks = post.contentBlocks.map((block) => {
      if (block?.type === "image") {
        return {
          type: "image",
          imageUrl: String(block.imageUrl || "").trim(),
          alt: String(block.alt || "").trim(),
          caption: String(block.caption || "").trim(),
          description: String(block.description || "").trim(),
          location: String(block.location || "").trim(),
          link: String(block.link || "").trim(),
        };
      }
      return { type: "paragraph", text: String(block?.text || "").trim() };
    }).filter((block) => block.type === "image" ? block.imageUrl : block.text);
  }
  return post;
}

async function publicPosts(req, res) {
  res.set("Cache-Control", "no-store");
  const [posts, managed] = await Promise.all([
    BlogPost.find({ published: true, deleted: false }).select("-paragraphs -contentBlocks -imageDescription").sort({ createdAt: -1 }).lean(),
    BlogPost.exists({}),
  ]);
  res.json({ posts, managed: Boolean(managed) });
}

async function publicPost(req, res) {
  res.set("Cache-Control", "no-store");
  const [post, managed] = await Promise.all([
    BlogPost.findOne({ slug: req.params.slug, published: true, deleted: false }).lean(),
    BlogPost.exists({}),
  ]);
  if (!post) return res.status(404).json({ message: "Article not found.", managed: Boolean(managed) });
  return res.json({ post, managed: Boolean(managed) });
}

async function adminPosts(req, res) {
  const [posts, managed] = await Promise.all([
    BlogPost.find({ deleted: false }).select("-image -paragraphs -contentBlocks -imageDescription").sort({ updatedAt: -1 }).lean(),
    BlogPost.exists({}),
  ]);
  res.json({ posts, managed: Boolean(managed) });
}

async function adminPost(req, res) {
  const post = await BlogPost.findOne({ _id: req.params.id, deleted: false }).lean();
  if (!post) return res.status(404).json({ message: "Article not found." });
  return res.json({ post });
}

async function createPost(req, res) {
  try {
    const post = await BlogPost.create(cleanPost(req.body));
    return res.status(201).json({ post });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "That URL slug is already in use." });
    if (error.name === "ValidationError" || error.message.includes("paragraphs") || error.message.includes("content blocks")) {
      return res.status(400).json({ message: error.message });
    }
    throw error;
  }
}

async function upsertPostBySlug(req, res) {
  try {
    const payload = cleanPost({ ...req.body, slug: req.params.slug });
    const { slug, ...initialFields } = payload;
    const post = await BlogPost.findOneAndUpdate(
      { slug },
      { $setOnInsert: initialFields },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
    return res.json({ post });
  } catch (error) {
    if (error.name === "ValidationError" || error.message.includes("paragraphs") || error.message.includes("content blocks")) {
      return res.status(400).json({ message: error.message });
    }
    throw error;
  }
}

async function updatePost(req, res) {
  try {
    const post = await BlogPost.findByIdAndUpdate(req.params.id, cleanPost(req.body), { new: true, runValidators: true });
    if (!post) return res.status(404).json({ message: "Article not found." });
    return res.json({ post });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "That URL slug is already in use." });
    if (error.name === "ValidationError" || error.message.includes("paragraphs") || error.message.includes("content blocks")) {
      return res.status(400).json({ message: error.message });
    }
    throw error;
  }
}

async function deletePost(req, res) {
  const post = await BlogPost.findByIdAndUpdate(req.params.id, { $set: { deleted: true, published: false } }, { new: true });
  if (!post) return res.status(404).json({ message: "Article not found." });
  res.json({ success: true });
}

async function publicPricing(req, res) {
  res.set("Cache-Control", "no-store");
  const doc = await SitePricing.findOne({ key: "shop-services" }).lean();
  res.json({
    prices: doc?.prices || {},
    serviceEdits: doc?.serviceEdits || {},
    customServices: Array.isArray(doc?.customServices) ? doc.customServices : [],
  });
}

async function savePricing(req, res) {
  const incoming = req.body?.prices;
  if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) {
    return res.status(400).json({ message: "A service-to-price map is required." });
  }
  const prices = {};
  for (const [slug, price] of Object.entries(incoming)) {
    if (price === "" || price === null || price === undefined) continue;
    if (!/^[a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+)?(?:::[a-zA-Z0-9_.-]+)?$/.test(slug) || !Number.isFinite(Number(price)) || Number(price) < 0) {
      return res.status(400).json({ message: `Invalid price for "${slug}".` });
    }
    prices[slug] = Number(price);
  }

  const updateFields = { prices };
  if (req.body?.serviceEdits && typeof req.body.serviceEdits === "object" && !Array.isArray(req.body.serviceEdits)) {
    updateFields.serviceEdits = req.body.serviceEdits;
  }
  if (Array.isArray(req.body?.customServices)) {
    updateFields.customServices = req.body.customServices;
  }

  const doc = await SitePricing.findOneAndUpdate(
    { key: "shop-services" },
    { $set: updateFields },
    { upsert: true, new: true, runValidators: true }
  ).lean();
  res.json({
    prices: doc.prices || {},
    serviceEdits: doc.serviceEdits || {},
    customServices: Array.isArray(doc.customServices) ? doc.customServices : [],
  });
}

async function listAdminTerms(req, res) {
  const docs = await ServiceTerms.find({}, { serviceSlug: 1, filename: 1, updatedAt: 1, _id: 0 }).lean();
  const terms = {};
  for (const doc of docs) {
    terms[doc.serviceSlug] = { filename: doc.filename, updatedAt: doc.updatedAt };
  }
  res.json({ terms });
}

async function saveAdminTerms(req, res) {
  const serviceSlug = String(req.params.serviceSlug || "").trim().toLowerCase();
  if (!/^[a-z0-9-]+$/.test(serviceSlug)) {
    return res.status(400).json({ message: "Invalid service slug." });
  }
  const filename = String(req.body?.filename || `${serviceSlug}-terms.pdf`).trim();
  const rawBase64 = String(req.body?.pdfBase64 || "").trim();
  const pdfBase64 = rawBase64.includes(",") ? rawBase64.split(",").pop() : rawBase64;
  if (!pdfBase64) {
    return res.status(400).json({ message: "PDF file content is required." });
  }
  const buffer = Buffer.from(pdfBase64, "base64");
  if (buffer.length < 4 || buffer.subarray(0, 4).toString("utf8") !== "%PDF") {
    return res.status(400).json({ message: "Please upload a valid PDF file." });
  }
  if (buffer.length > 5 * 1024 * 1024) {
    return res.status(400).json({ message: "Terms PDF must be smaller than 5 MB." });
  }
  const doc = await ServiceTerms.findOneAndUpdate(
    { serviceSlug },
    { $set: { serviceSlug, filename, pdfBase64 } },
    { upsert: true, new: true, runValidators: true }
  ).lean();
  res.json({ serviceSlug: doc.serviceSlug, filename: doc.filename, updatedAt: doc.updatedAt });
}

async function deleteAdminTerms(req, res) {
  const serviceSlug = String(req.params.serviceSlug || "").trim().toLowerCase();
  await ServiceTerms.deleteOne({ serviceSlug });
  res.json({ ok: true, serviceSlug });
}

module.exports = { publicPosts, publicPost, adminPosts, adminPost, createPost, upsertPostBySlug, updatePost, deletePost, publicPricing, savePricing, listAdminTerms, saveAdminTerms, deleteAdminTerms };
