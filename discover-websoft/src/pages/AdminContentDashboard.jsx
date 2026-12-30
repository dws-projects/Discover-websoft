import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { HiOutlineDocumentText, HiOutlineCurrencyDollar, HiOutlinePlus, HiOutlineTrash, HiOutlinePencil, HiOutlineLogout } from "react-icons/hi";
import { services } from "../data/services";
import {
  initialPricingValues,
  planPriceKey,
  pricingEntriesForService,
  servicePriceKey,
  subServicePriceKey,
} from "../data/pricing";
import { initialBlogPosts } from "../data/blogPosts";
import {
  clearAdminToken,
  createAdminBlogPost,
  deleteAdminBlogPost,
  fetchAdminBlogPost,
  fetchAdminBlogPosts,
  fetchAdminTerms,
  resetAdminServiceTerms,
  saveAdminServiceTerms,
  saveAdminShopPrices,
  upsertAdminBlogPost,
  updateAdminBlogPost,
} from "../api/admin";
import { fetchShopConfig } from "../api/content";
import {
  BUSINESS_EMAIL_TIERS,
  DOMAIN_DURATIONS,
  ECOMMERCE_HOSTING_PLANS,
  WEBSITE_HOSTING_DURATIONS,
  resolveAddonPricing,
} from "../data/domainPricing";
import CustomSelect from "../components/plans/quotation/CustomSelect";

function LivePlanPreview({ name, tag, price, description, image, imageTitle, imageAlt, deliverables = [] }) {
  return (
    <div className="rounded-2xl border border-[#E7CF99] bg-[#FDF6E8] p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <span className="rounded-full bg-[#202020] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F5C15C]">
          Live Single Product Preview
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-[160px_1fr] sm:items-center">
        <div className="overflow-hidden rounded-xl border border-[#E7CF99] bg-white">
          {image ? (
            <img src={image} alt={imageAlt || name} title={imageTitle || name} className="h-36 w-full object-cover" />
          ) : (
            <div className="flex h-36 items-center justify-center text-xs text-black">No image</div>
          )}
        </div>
        <div className="space-y-1.5">
          {tag && (
            <span className="inline-block rounded-md bg-[#F5A623] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#202020]">
              {tag}
            </span>
          )}
          <h4 className="text-base font-extrabold text-[#202020]">{name || "Plan Name"}</h4>
          <p className="text-lg font-extrabold text-[#F5A623]">₹{(Number(price) || 0).toLocaleString()}/-</p>
          {description && <p className="line-clamp-2 text-xs text-black">{description}</p>}
          {deliverables.length > 0 && (
            <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1">
              {deliverables.slice(0, 4).map((d, i) => (
                <span key={i} className="text-[11px] font-medium text-[#202020]">✓ {d}</span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function featuresToText(val) {
  if (Array.isArray(val)) return val.join("\n");
  if (typeof val === "string") return val;
  if (val && typeof val === "object") {
    return Object.entries(val)
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : String(v)}`)
      .join("\n");
  }
  return "";
}

const newPost = () => ({
  title: "",
  slug: "",
  category: "",
  date: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
  readTime: "5 min read",
  image: "",
  imageAlt: "",
  imageCaption: "",
  imageDescription: "",
  imageLocation: "",
  imageLink: "",
  excerpt: "",
  pageTitle: "",
  pageDescription: "",
  contentBlocks: [{ type: "paragraph", text: "" }],
  published: false,
});

function postToForm(post) {
  const contentBlocks = post.contentBlocks?.length
    ? post.contentBlocks
    : (post.paragraphs || []).map((text) => ({ type: "paragraph", text }));
  return { ...newPost(), ...post, contentBlocks };
}

function formToPost(form) {
  const slug = form.slug.trim() || form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return {
    title: form.title.trim(),
    slug,
    category: form.category.trim(),
    date: form.date.trim(),
    readTime: form.readTime.trim(),
    image: form.image.trim(),
    imageAlt: form.imageAlt.trim(),
    imageCaption: form.imageCaption.trim(),
    imageDescription: form.imageDescription.trim(),
    imageLocation: form.imageLocation.trim(),
    imageLink: form.imageLink.trim(),
    excerpt: form.excerpt.trim(),
    pageTitle: form.pageTitle.trim(),
    pageDescription: form.pageDescription.trim(),
    contentBlocks: form.contentBlocks,
    paragraphs: [],
    published: Boolean(form.published),
  };
}

function postListItem(post) {
  const { paragraphs, contentBlocks, imageDescription, ...summary } = post;
  return { ...summary, image: summary.image?.startsWith("data:image/") ? "" : summary.image };
}

function getAdminLoadError(err) {
  if (!err.response) {
    return "Cannot reach the backend API. Check that the backend is deployed and VITE_API_URL points to its /api URL.";
  }
  if (err.response.status === 404) {
    return "The deployed backend is missing the content and pricing API routes. Deploy the latest server-backend code.";
  }
  if (err.response.status >= 500) {
    return "The backend or its database is unavailable. Check the backend deployment logs and MongoDB connection.";
  }
  return err.response.data?.message || "Could not load the admin content.";
}

function readImageFile(file, onLoad, setError) {
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    setError("Choose an image file.");
    return;
  }
  if (file.size > 15 * 1024 * 1024) {
    setError("Choose an image smaller than 15 MB.");
    return;
  }
  const saveBlob = (blob) => {
    if (!blob || blob.size > 2 * 1024 * 1024) {
      setError("Could not compress this image below 2 MB. Choose a smaller image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onLoad(String(reader.result || ""));
    reader.onerror = () => setError("Could not read that image file.");
    reader.readAsDataURL(blob);
  };
  if (!window.createImageBitmap) {
    if (file.size > 2 * 1024 * 1024) {
      setError("This browser cannot resize images. Choose an image smaller than 2 MB.");
      return;
    }
    saveBlob(file);
    return;
  }

  const TARGET_BYTES = 150 * 1024;
  const MIN_Q = 0.4;
  const MAX_Q = 0.85;
  const MAX_DIM = 1600;

  window.createImageBitmap(file).then(async (bitmap) => {
    const scale = Math.min(1, MAX_DIM / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const encode = (q) =>
      new Promise((resolve) => canvas.toBlob(resolve, "image/webp", q));

    let bestBlob = await encode(MAX_Q);
    if (!bestBlob) {
      saveBlob(file);
      return;
    }

    if (bestBlob.size > TARGET_BYTES) {
      let lo = MIN_Q;
      let hi = MAX_Q;
      let minBlob = await encode(MIN_Q);
      if (minBlob && minBlob.size > TARGET_BYTES) {
        bestBlob = minBlob;
      } else if (minBlob) {
        bestBlob = minBlob;
        for (let step = 0; step < 6 && hi - lo > 0.03; step++) {
          const mid = (lo + hi) / 2;
          const candidate = await encode(mid);
          if (!candidate) break;
          if (candidate.size <= TARGET_BYTES) {
            lo = mid;
            bestBlob = candidate;
          } else {
            hi = mid;
          }
        }
      }
    }

    // Keep original if already WebP/smaller than compressed output
    if (file.size <= bestBlob.size && file.type === "image/webp") {
      saveBlob(file);
      return;
    }
    saveBlob(bestBlob);
  }).catch(() => {
    if (file.size <= 2 * 1024 * 1024) saveBlob(file);
    else setError("Could not process that image file.");
  });
}

export default function AdminContentDashboard() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") === "pricing" ? "pricing" : "blog";
  const [posts, setPosts] = useState([]);
  const [prices, setPrices] = useState(() => {
    try {
      const cached = JSON.parse(window.localStorage.getItem("dws_shop_config_v1") || "null");
      return { ...initialPricingValues(services), ...(cached?.prices || {}) };
    } catch {
      return initialPricingValues(services);
    }
  });
  const [serviceEdits, setServiceEdits] = useState(() => {
    try {
      const cached = JSON.parse(window.localStorage.getItem("dws_shop_config_v1") || "null");
      return cached?.serviceEdits || {};
    } catch {
      return {};
    }
  });
  const [customServices, setCustomServices] = useState(() => {
    try {
      const cached = JSON.parse(window.localStorage.getItem("dws_shop_config_v1") || "null");
      return Array.isArray(cached?.customServices) ? cached.customServices : [];
    } catch {
      return [];
    }
  });
  const [expandedService, setExpandedService] = useState(services[0]?.slug || "");
  const [shopSubTab, setShopSubTab] = useState("overview");
  const [selectedPlanKey, setSelectedPlanKey] = useState("");
  const [selectedSubKey, setSelectedSubKey] = useState("");
  const [selectedSubPlanKey, setSelectedSubPlanKey] = useState("");
  const [pricingSearch, setPricingSearch] = useState("");
  const [customTerms, setCustomTerms] = useState({});
  const [termsUploadingSlug, setTermsUploadingSlug] = useState("");
  const addedPlansRef = useRef(null);
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(() => {
    try {
      return !window.localStorage.getItem("dws_shop_config_v1");
    } catch {
      return true;
    }
  });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    fetchShopConfig()
      .then((shopConfig) => {
        if (!active) return;
        setPrices((current) => ({ ...current, ...(shopConfig.prices || {}) }));
        setServiceEdits(shopConfig.serviceEdits || {});
        setCustomServices(Array.isArray(shopConfig.customServices) ? shopConfig.customServices : []);
      })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 401) navigate("/admin/login");
        setError(getAdminLoadError(err));
      })
      .finally(() => active && setLoading(false));

    fetchAdminBlogPosts()
      .then(async (blogData) => {
        let allPosts = blogData.posts;
        if (!blogData.managed) {
          try {
            await Promise.all(initialBlogPosts.map((post) => upsertAdminBlogPost(post)));
            allPosts = (await fetchAdminBlogPosts()).posts;
          } catch {
            allPosts = (await fetchAdminBlogPosts()).posts;
          }
        }
        if (active) setPosts(allPosts);
      })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 401) navigate("/admin/login");
      });

    fetchAdminTerms()
      .then((termsData) => {
        if (active) setCustomTerms(termsData || {});
      })
      .catch(() => {});

    return () => { active = false; };
  }, [navigate]);

  const publishedCount = useMemo(() => posts.filter((post) => post.published).length, [posts]);

  async function handleTermsUpload(serviceSlug, file) {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid PDF file for Terms & Conditions.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Terms & Conditions PDF must be smaller than 5 MB.");
      return;
    }
    setTermsUploadingSlug(serviceSlug);
    setError("");
    setNotice("");
    try {
      const pdfBase64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Could not read PDF file."));
        reader.readAsDataURL(file);
      });
      const saved = await saveAdminServiceTerms(serviceSlug, file.name, pdfBase64);
      setCustomTerms((current) => ({
        ...current,
        [serviceSlug]: { filename: saved.filename, updatedAt: saved.updatedAt },
      }));
      setNotice(`Terms & Conditions PDF updated for ${serviceSlug} (${saved.filename}).`);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Could not upload Terms & Conditions PDF.");
    } finally {
      setTermsUploadingSlug("");
    }
  }

  async function handleTermsReset(serviceSlug) {
    setTermsUploadingSlug(serviceSlug);
    setError("");
    setNotice("");
    try {
      await resetAdminServiceTerms(serviceSlug);
      setCustomTerms((current) => {
        const next = { ...current };
        delete next[serviceSlug];
        return next;
      });
      setNotice(`Terms & Conditions PDF reset to default for ${serviceSlug}.`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not reset Terms & Conditions PDF.");
    } finally {
      setTermsUploadingSlug("");
    }
  }

  async function savePost(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const payload = formToPost(form);
    const hasBody = payload.contentBlocks.some((block) => block.type === "image" ? block.imageUrl?.trim() : block.text?.trim());
    if (!hasBody) {
      setError("Add at least one paragraph or image to the article body.");
      setSaving(false);
      return;
    }
    const embeddedImageBytes = [payload.image, ...payload.contentBlocks.map((block) => block.imageUrl || "")]
      .filter((image) => image.startsWith("data:image/"))
      .reduce((total, image) => total + image.length, 0);
    if (embeddedImageBytes > 12 * 1024 * 1024) {
      setError("This post has too many large images. Keep the total uploaded image size below 9 MB.");
      setSaving(false);
      return;
    }
    try {
      const saved = form._id
        ? await updateAdminBlogPost(form._id, payload)
        : await createAdminBlogPost(payload);
      setPosts((current) => [postListItem(saved), ...current.filter((post) => post._id !== saved._id)]);
      setForm(null);
      setNotice(payload.published ? "Post saved and published." : "Draft saved.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not save this post.");
    } finally {
      setSaving(false);
    }
  }

  async function editPost(post) {
    setEditingId(post._id);
    setError("");
    try {
      setForm(postToForm(await fetchAdminBlogPost(post._id)));
    } catch (err) {
      if (err.response?.status === 401) navigate("/admin/login");
      setError(err.response?.data?.message || "Could not load this post for editing.");
    } finally {
      setEditingId("");
    }
  }

  async function removePost(post) {
    if (!window.confirm(`Delete “${post.title}”? This removes it from the blog.`)) return;
    try {
      await deleteAdminBlogPost(post._id);
      setPosts((current) => current.filter((item) => item._id !== post._id));
      setNotice("Post deleted.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete this post.");
    }
  }

  async function savePrices(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const cleanPrices = Object.fromEntries(
        Object.entries(prices)
          .filter(([, val]) => val !== "" && val !== null && val !== undefined && Number.isFinite(Number(val)))
          .map(([k, val]) => [k, Number(val)])
      );
      const updated = await saveAdminShopPrices(cleanPrices, serviceEdits, customServices);
      setPrices((current) => ({ ...current, ...(updated.prices || {}) }));
      setServiceEdits(updated.serviceEdits || {});
      setCustomServices(Array.isArray(updated.customServices) ? updated.customServices : []);
      setNotice("Shop services & prices updated and published.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not save shop changes.");
    } finally {
      setSaving(false);
    }
  }

  function updateServiceField(serviceSlug, field, value) {
    setServiceEdits((prev) => ({
      ...prev,
      [serviceSlug]: {
        ...(prev[serviceSlug] || {}),
        [field]: value,
      },
    }));
  }

  function updatePlanField(serviceSlug, planKey, field, value) {
    setServiceEdits((prev) => ({
      ...prev,
      [serviceSlug]: {
        ...(prev[serviceSlug] || {}),
        plans: {
          ...(prev[serviceSlug]?.plans || {}),
          [planKey]: {
            ...(prev[serviceSlug]?.plans?.[planKey] || {}),
            [field]: value,
          },
        },
      },
    }));
  }

  function addPlanToService(serviceSlug) {
    const slug = `plan-${Date.now()}`;
    const newPlan = {
      slug,
      name: "New Plan",
      tag: "CUSTOM",
      price: 0,
      priceUnit: "",
      description: "",
      deliverables: [],
      features: [],
      readMore: [],
      quotation: { extraPagePrice: 0, values: {} },
    };
    setServiceEdits((prev) => ({
      ...prev,
      [serviceSlug]: {
        ...(prev[serviceSlug] || {}),
        addedPlans: [...(prev[serviceSlug]?.addedPlans || []), newPlan],
      },
    }));
    setSelectedPlanKey(`added::${slug}`);
    setNotice("New plan created and selected above — edit its details and click Save & Publish.");
  }

  function updateAddedPlan(serviceSlug, idx, field, value) {
    setServiceEdits((prev) => {
      const list = [...(prev[serviceSlug]?.addedPlans || [])];
      list[idx] = { ...list[idx], [field]: value };
      return {
        ...prev,
        [serviceSlug]: { ...(prev[serviceSlug] || {}), addedPlans: list },
      };
    });
  }

  function removeAddedPlan(serviceSlug, idx) {
    setServiceEdits((prev) => ({
      ...prev,
      [serviceSlug]: {
        ...(prev[serviceSlug] || {}),
        addedPlans: (prev[serviceSlug]?.addedPlans || []).filter((_, i) => i !== idx),
      },
    }));
  }

  function addCustomService() {
    const slug = `custom-service-${Date.now()}`;
    setCustomServices((prev) => [
      ...prev,
      {
        slug,
        title: "New Service",
        category: "Website Designing",
        price: 0,
        priceUnit: "",
        description: "",
        image: "",
        hidden: false,
        plans: [{ slug: `plan-${Date.now()}`, name: "Starter Plan", price: 0, description: "", features: [] }],
      },
    ]);
    setExpandedService(slug);
  }

  function logout() {
    clearAdminToken();
    navigate("/admin/login");
  }

  return (
    <main className="min-h-screen bg-[#FDF6E8] px-4 py-5 text-[#202020] sm:px-7 sm:py-8 lg:px-10">
      <div className="mx-auto max-w-[1320px]">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E7CF99] bg-white p-4 shadow-sm sm:p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.14em] text-[#A66A0A]">Discover Websoft Admin</p>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Website Content</h1>
            <p className="mt-1 text-sm text-black">Manage blog posts and Shop service prices.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/dashboard" className="rounded-lg border border-[#E7CF99] px-4 py-2 text-sm font-semibold hover:bg-[#FDF6E8]">Quote requests</Link>
            <button type="button" onClick={logout} className="inline-flex items-center gap-2 rounded-lg bg-[#202020] px-4 py-2 text-sm font-semibold text-[#F5C15C] hover:bg-black"><HiOutlineLogout />Sign out</button>
          </div>
        </header>

        <nav className="mt-5 flex gap-2 overflow-x-auto rounded-xl border border-[#E7CF99] bg-white p-2">
          <button type="button" onClick={() => setSearchParams({ tab: "blog" })} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-4 py-3 text-sm font-bold ${tab === "blog" ? "bg-[#FFE9B9] text-[#202020]" : "text-black hover:bg-[#FDF6E8]"}`}><HiOutlineDocumentText />Blog posts <span className="rounded-full bg-white px-2 py-0.5 text-xs">{publishedCount} live</span></button>
          <button type="button" onClick={() => setSearchParams({ tab: "pricing" })} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-4 py-3 text-sm font-bold ${tab === "pricing" ? "bg-[#FFE9B9] text-[#202020]" : "text-black hover:bg-[#FDF6E8]"}`}><HiOutlineCurrencyDollar />Shop &amp; services</button>
        </nav>

        {notice && <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{notice}</p>}
        {error && <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{error}</p>}

        {loading ? <div className="mt-5 rounded-2xl bg-white p-10 text-center text-slate-500">Loading admin content…</div> : tab === "blog" ? (
          <section className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(360px,.85fr)]">
            <div className="min-w-0 rounded-2xl border border-[#E0E6EF] bg-white p-4 shadow-sm sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div><h2 className="text-xl font-extrabold">Articles</h2><p className="mt-1 text-sm text-slate-500">{posts.length} posts and drafts</p></div>
                <button type="button" onClick={() => setForm(newPost())} className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#FF5722] px-3 py-2.5 text-sm font-bold text-white hover:bg-[#e94a18]"><HiOutlinePlus />New post</button>
              </div>
              <div className="space-y-3">
                {posts.map((post) => (
                  <article key={post._id} className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-100 p-3 sm:gap-4">
                    <div className="flex h-12 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#FFF0CF] text-[#A66A0A] sm:h-14 sm:w-16">
                      {post.image ? (
                        <img
                          src={post.image}
                          alt=""
                          onError={(e) => { e.currentTarget.style.display = "none"; }}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <HiOutlineDocumentText className="text-xl" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-bold">{post.title}</h3>
                      <p className="mt-1 truncate text-xs text-slate-500">{post.category} · {post.published ? "Published" : "Draft"}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button type="button" aria-label={`Edit ${post.title}`} disabled={editingId === post._id} onClick={() => editPost(post)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"><HiOutlinePencil /></button>
                      <button type="button" aria-label={`Delete ${post.title}`} onClick={() => removePost(post)} className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"><HiOutlineTrash /></button>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="min-w-0 rounded-2xl border border-[#E0E6EF] bg-white p-4 shadow-sm sm:p-6">
              {form ? (
                <form onSubmit={savePost} className="space-y-3">
                  <div className="flex items-center justify-between"><h2 className="text-xl font-extrabold">{form._id ? "Edit article" : "New article"}</h2><button type="button" onClick={() => setForm(null)} className="text-sm font-semibold text-slate-500">Cancel</button></div>
                  <label className="block text-xs font-bold text-slate-600">Title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-orange-400" /></label>
                  <label className="block text-xs font-bold text-slate-600">Page URL slug<input required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="leave blank to create from title" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-orange-400" /></label>
                  <div className="grid grid-cols-2 gap-3"><label className="block text-xs font-bold text-slate-600">Category<input required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900" /></label><label className="block text-xs font-bold text-slate-600">Read time<input required value={form.readTime} onChange={(e) => setForm({ ...form, readTime: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900" /></label></div>
                  <label className="block text-xs font-bold text-slate-600">Date shown<input required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900" /></label>
                  <label className="block text-xs font-bold text-slate-600">Cover image URL<input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="https://…" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900" /></label>
                  <label className="block text-xs font-bold text-slate-600">Or choose an image from this device<input type="file" accept="image/*" onChange={(event) => readImageFile(event.target.files?.[0], (image) => setForm((current) => ({ ...current, image })), setError)} className="mt-1 block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#FFF0E7] file:px-3 file:py-2 file:font-bold file:text-[#E85B22]" /></label>
                  {form.image && <img src={form.image} alt="Cover preview" className="max-h-40 rounded-lg object-contain" />}
                  <label className="block text-xs font-bold text-slate-600">Short excerpt<textarea required rows="2" value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900" /></label>
                  <div className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
                    <label className="block text-xs font-bold text-slate-600">Cover image alt text<input value={form.imageAlt} onChange={(e) => setForm({ ...form, imageAlt: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900" /></label>
                    <label className="block text-xs font-bold text-slate-600">Image geo-location tag<input value={form.imageLocation} onChange={(e) => setForm({ ...form, imageLocation: e.target.value })} placeholder="e.g. Indore, India" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900" /></label>
                    <label className="block text-xs font-bold text-slate-600">Cover image caption<input value={form.imageCaption} onChange={(e) => setForm({ ...form, imageCaption: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900" /></label>
                    <label className="block text-xs font-bold text-slate-600">Image click-through link<input type="url" value={form.imageLink} onChange={(e) => setForm({ ...form, imageLink: e.target.value })} placeholder="https://…" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900" /></label>
                    <label className="block text-xs font-bold text-slate-600 sm:col-span-2">Cover image description<textarea rows="2" value={form.imageDescription} onChange={(e) => setForm({ ...form, imageDescription: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900" /></label>
                  </div>
                  <div className="grid gap-3 rounded-xl border border-slate-200 p-4">
                    <h3 className="font-bold">Page title and description</h3>
                    <label className="block text-xs font-bold text-slate-600">SEO page title<input value={form.pageTitle} onChange={(e) => setForm({ ...form, pageTitle: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900" /></label>
                    <label className="block text-xs font-bold text-slate-600">SEO page description<textarea rows="2" value={form.pageDescription} onChange={(e) => setForm({ ...form, pageDescription: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900" /></label>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">Article body blocks</h3><div className="flex gap-2"><button type="button" onClick={() => setForm({ ...form, contentBlocks: [...form.contentBlocks, { type: "paragraph", text: "" }] })} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold">Add paragraph</button><button type="button" onClick={() => setForm({ ...form, contentBlocks: [...form.contentBlocks, { type: "image", imageUrl: "", alt: "", caption: "", description: "", location: "", link: "" }] })} className="rounded-lg bg-[#FFF0E7] px-3 py-2 text-xs font-bold text-[#E85B22]">Add inline image</button></div></div>
                    <div className="mt-3 space-y-3">
                      {form.contentBlocks.map((block, index) => (
                        <div key={`block-${index}`} className="rounded-lg bg-slate-50 p-3">
                          <div className="mb-2 flex items-center justify-between"><span className="text-xs font-bold uppercase text-slate-500">{block.type === "image" ? "Article image" : "Paragraph"}</span><div className="flex gap-1"><button type="button" disabled={index === 0} onClick={() => { const next = [...form.contentBlocks]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; setForm({ ...form, contentBlocks: next }); }} className="rounded px-2 py-1 text-xs disabled:opacity-30">↑</button><button type="button" disabled={index === form.contentBlocks.length - 1} onClick={() => { const next = [...form.contentBlocks]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; setForm({ ...form, contentBlocks: next }); }} className="rounded px-2 py-1 text-xs disabled:opacity-30">↓</button><button type="button" onClick={() => setForm({ ...form, contentBlocks: form.contentBlocks.filter((_, i) => i !== index) })} className="rounded px-2 py-1 text-xs font-bold text-rose-600">Remove</button></div></div>
                          {block.type === "image" ? <div className="space-y-2">
                            <input value={block.imageUrl || ""} onChange={(e) => { const next = [...form.contentBlocks]; next[index] = { ...block, imageUrl: e.target.value }; setForm({ ...form, contentBlocks: next }); }} placeholder="Image URL" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" />
                            <label className="block text-xs text-slate-500">Or upload an image<input type="file" accept="image/*" onChange={(event) => readImageFile(event.target.files?.[0], (imageUrl) => { const next = [...form.contentBlocks]; next[index] = { ...block, imageUrl }; setForm((current) => ({ ...current, contentBlocks: next })); }, setError)} className="mt-1 block w-full text-sm" /></label>
                            {block.imageUrl && <img src={block.imageUrl} alt={block.alt || "Inline preview"} className="max-h-36 rounded-lg object-contain" />}
                            <input value={block.alt || ""} onChange={(e) => { const next = [...form.contentBlocks]; next[index] = { ...block, alt: e.target.value }; setForm({ ...form, contentBlocks: next }); }} placeholder="Alt text" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" />
                            <div className="grid gap-2 sm:grid-cols-2"><input value={block.caption || ""} onChange={(e) => { const next = [...form.contentBlocks]; next[index] = { ...block, caption: e.target.value }; setForm({ ...form, contentBlocks: next }); }} placeholder="Caption" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" /><input value={block.location || ""} onChange={(e) => { const next = [...form.contentBlocks]; next[index] = { ...block, location: e.target.value }; setForm({ ...form, contentBlocks: next }); }} placeholder="Geo-location tag" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" /></div>
                            <textarea rows="2" value={block.description || ""} onChange={(e) => { const next = [...form.contentBlocks]; next[index] = { ...block, description: e.target.value }; setForm({ ...form, contentBlocks: next }); }} placeholder="Image description" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" />
                            <input type="url" value={block.link || ""} onChange={(e) => { const next = [...form.contentBlocks]; next[index] = { ...block, link: e.target.value }; setForm({ ...form, contentBlocks: next }); }} placeholder="Image link (optional)" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" />
                          </div> : <textarea rows="4" value={block.text || ""} onChange={(e) => { const next = [...form.contentBlocks]; next[index] = { ...block, text: e.target.value }; setForm({ ...form, contentBlocks: next }); }} placeholder="Write a paragraph" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm leading-6" />}
                        </div>
                      ))}
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} className="h-4 w-4 accent-[#FF5722]" />Publish this post on the live blog</label>
                  <button disabled={saving} className="w-full rounded-lg bg-[#101B31] px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{saving ? "Saving…" : "Save post"}</button>
                </form>
              ) : <div className="flex min-h-52 flex-col items-center justify-center text-center"><HiOutlineDocumentText className="text-4xl text-slate-300" /><h2 className="mt-3 font-bold">Edit a post or create one</h2><p className="mt-1 max-w-xs text-sm text-slate-500">Changes you publish are available on the live blog at their own article URL.</p></div>}
            </div>
          </section>
        ) : (
          <form onSubmit={savePrices} className="mt-5 grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
            {/* LEFT SIDEBAR: Brand-matched dark charcoal + gold */}
            <aside className="flex flex-col rounded-2xl bg-[#202020] p-4 text-white shadow-sm lg:sticky lg:top-5 lg:max-h-[calc(100vh-3rem)]">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#F5C15C]">All Services</span>
                <button type="button" onClick={addCustomService} className="inline-flex items-center gap-1 rounded-lg bg-[#F5A623] px-2.5 py-1.5 text-xs font-bold text-[#202020] hover:bg-[#F7C66F]">
                  <HiOutlinePlus />New
                </button>
              </div>
              {/* Compact mobile dropdown selector so admin doesn't scroll past all services */}
              <div className="lg:hidden">
                <CustomSelect
                  ariaLabel="Select service"
                  value={expandedService || services[0]?.slug || ""}
                  onChange={(val) => {
                    setExpandedService(val);
                    setSelectedPlanKey("");
                    setSelectedSubKey("");
                  }}
                  options={[
                    ...services.map((service) => ({
                      value: service.slug,
                      label: serviceEdits[service.slug]?.title ?? service.title,
                    })),
                    ...customServices.map((cs) => ({
                      value: cs.slug,
                      label: `${cs.title || "New Service"} (Custom)`,
                    })),
                  ]}
                  buttonClassName="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-white/20 bg-[#2D2C2C] px-3 text-left text-sm font-semibold text-white outline-none"
                />
              </div>
              <input
                value={pricingSearch}
                onChange={(event) => setPricingSearch(event.target.value)}
                placeholder="Search services..."
                className="mb-3 hidden h-9 w-full rounded-lg border border-white/15 bg-white/10 px-3 text-xs text-white placeholder:text-white/60 outline-none focus:border-[#F5A623] lg:block"
              />
              <div className="hidden flex-1 space-y-1 overflow-y-auto pr-1 lg:block">
                {services
                  .filter((s) => {
                    const t = serviceEdits[s.slug]?.title ?? s.title;
                    return `${t} ${s.category}`.toLowerCase().includes(pricingSearch.trim().toLowerCase());
                  })
                  .map((service) => {
                    const t = serviceEdits[service.slug]?.title ?? service.title;
                    const active = (expandedService || services[0]?.slug) === service.slug;
                    return (
                      <button
                        key={service.slug}
                        type="button"
                        onClick={() => {
                          setExpandedService(service.slug);
                          setSelectedPlanKey("");
                          setSelectedSubKey("");
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                          active ? "bg-[#F5A623] text-[#202020] font-bold" : "text-white/85 hover:bg-white/10"
                        }`}
                      >
                        <span className="truncate">{t}</span>
                        {serviceEdits[service.slug]?.hidden && (
                          <span className="ml-2 rounded bg-black/30 px-1.5 py-0.5 text-[10px] text-white">Hidden</span>
                        )}
                      </button>
                    );
                  })}
                {customServices
                  .filter((cs) => `${cs.title} ${cs.category}`.toLowerCase().includes(pricingSearch.trim().toLowerCase()))
                  .map((cs) => {
                    const active = expandedService === cs.slug;
                    return (
                      <button
                        key={cs.slug}
                        type="button"
                        onClick={() => {
                          setExpandedService(cs.slug);
                          setSelectedPlanKey("");
                          setSelectedSubKey("");
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                          active ? "bg-[#F5A623] text-[#202020] font-bold" : "text-white/85 hover:bg-white/10"
                        }`}
                      >
                        <span className="truncate">{cs.title || "New Service"}</span>
                        <span className="ml-2 rounded bg-white/15 px-1.5 py-0.5 text-[10px]">Custom</span>
                      </button>
                    );
                  })}
              </div>
            </aside>

            {/* RIGHT PANEL: Clean tabbed editor for active service */}
            <div className="min-w-0 rounded-2xl border border-[#E7CF99] bg-white p-5 shadow-sm sm:p-6">
              {(() => {
                const activeSlug = expandedService || services[0]?.slug;
                const service = services.find((s) => s.slug === activeSlug);
                if (service) {
                  const edit = serviceEdits[service.slug] || {};
                  const serviceTitle = edit.title ?? service.title;
                  const entries = pricingEntriesForService(service);
                  const basePlans = service.plans || [];
                  const addedPlans = edit.addedPlans || [];
                  const subServices = service.subServices || [];

                  const isAddedSelected = selectedPlanKey.startsWith("added::");
                  const activeAddedIdx = isAddedSelected
                    ? addedPlans.findIndex((p) => `added::${p.slug}` === selectedPlanKey)
                    : -1;
                  const activePlanKey =
                    !isAddedSelected && selectedPlanKey && basePlans.some((p) => planPriceKey(service, p) === selectedPlanKey)
                      ? selectedPlanKey
                      : basePlans[0] && activeAddedIdx === -1
                      ? planPriceKey(service, basePlans[0])
                      : "";
                  const activePlan = activePlanKey
                    ? basePlans.find((p) => planPriceKey(service, p) === activePlanKey)
                    : null;
                  const activeAddedPlan = activeAddedIdx !== -1 ? addedPlans[activeAddedIdx] : null;

                  const activeSubKey =
                    selectedSubKey && subServices.some((sub) => subServicePriceKey(service, sub) === selectedSubKey)
                      ? selectedSubKey
                      : subServices[0]
                      ? subServicePriceKey(service, subServices[0])
                      : "";
                  const activeSub = subServices.find((sub) => subServicePriceKey(service, sub) === activeSubKey);

                  return (
                    <div className="space-y-5">
                      {/* Header + Publish + Delete */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7CF99] pb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-xl font-extrabold text-[#202020]">{serviceTitle}</h2>
                            {edit.hidden && <span className="rounded-full bg-[#FFE9B9] px-2.5 py-0.5 text-xs font-bold text-[#202020]">Removed from Shop</span>}
                          </div>
                          <p className="mt-0.5 text-xs text-black">{edit.category ?? service.category}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="flex items-center gap-2 rounded-xl border border-[#E7CF99] bg-[#FDF6E8] px-3 py-1 text-xs font-bold text-[#202020]">
                            <span>GST:</span>
                            <CustomSelect
                              ariaLabel="GST display mode"
                              value={serviceEdits._gstMode || "exclusive"}
                              onChange={(val) =>
                                setServiceEdits((prev) => ({
                                  ...prev,
                                  _gstMode: val,
                                }))
                              }
                              options={[
                                { value: "exclusive", label: "Exclusive (+ GST)" },
                                { value: "inclusive", label: "Inclusive (Incl. GST)" },
                              ]}
                              buttonClassName="flex h-7 items-center gap-1.5 bg-transparent text-xs font-bold text-[#A66A0A] outline-none"
                              menuClassName="min-w-[185px]"
                            />
                          </div>
                          {edit.hidden ? (
                            <button type="button" onClick={() => updateServiceField(service.slug, "hidden", false)} className="rounded-xl border border-[#E7CF99] bg-[#FDF6E8] px-3.5 py-2 text-xs font-bold text-[#202020] hover:bg-[#FFE9B9]">
                              Restore Service
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Remove "${serviceTitle}" from the live Shop?`)) {
                                  updateServiceField(service.slug, "hidden", true);
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                            >
                              <HiOutlineTrash />Delete Service
                            </button>
                          )}
                          <button disabled={saving} className="rounded-xl bg-[#202020] px-5 py-2.5 text-sm font-bold text-[#F5C15C] hover:bg-black disabled:opacity-60">
                            {saving ? "Saving…" : "Save & Publish"}
                          </button>
                        </div>
                      </div>

                      {/* Clean sub-tabs */}
                      <div className="flex flex-wrap gap-2 border-b border-[#E7CF99] pb-3">
                        <button
                          type="button"
                          onClick={() => setShopSubTab("overview")}
                          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                            shopSubTab === "overview"
                              ? "bg-[#FFE9B9] text-[#202020]"
                              : "bg-[#FDF6E8] text-black hover:bg-[#FFE9B9]/60"
                          }`}
                        >
                          Overview &amp; Prices
                        </button>
                        {(basePlans.length > 0 || addedPlans.length > 0) && (
                          <button
                            type="button"
                            onClick={() => setShopSubTab("plans")}
                            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                              shopSubTab === "plans"
                                ? "bg-[#FFE9B9] text-[#202020]"
                                : "bg-[#FDF6E8] text-black hover:bg-[#FFE9B9]/60"
                            }`}
                          >
                            Plans &amp; Single Product Page ({basePlans.length + addedPlans.length})
                          </button>
                        )}
                        {subServices.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setShopSubTab("subservices")}
                            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                              shopSubTab === "subservices"
                                ? "bg-[#FFE9B9] text-[#202020]"
                                : "bg-[#FDF6E8] text-black hover:bg-[#FFE9B9]/60"
                            }`}
                          >
                            Sub-Services ({subServices.length})
                          </button>
                        )}
                      </div>

                      {/* SUB-TAB 1: Overview & Prices + Live Visual Card Preview */}
                      {shopSubTab === "overview" && (
                        <div className="space-y-6">
                          <div className="grid gap-5 lg:grid-cols-[1fr_240px]">
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              {entries.map((entry) => (
                                <label key={entry.key} className="rounded-xl border border-[#E7CF99] bg-[#FDF6E8] p-3">
                                  <span className="block text-xs font-bold text-[#202020]">{entry.label}</span>
                                  <span className="mt-0.5 block text-[11px] text-black">{entry.kind}{entry.priceUnit ? ` · ${entry.priceUnit}` : ""}</span>
                                  <span className="mt-2 flex items-center gap-2 rounded-lg border border-[#E7CF99] bg-white px-3">
                                    <span className="text-xs font-bold text-[#202020]">₹</span>
                                    <input
                                      type="number"
                                      min="0"
                                      step="1"
                                      required
                                      value={prices[entry.key] ?? entry.price}
                                      onChange={(event) => setPrices((current) => ({ ...current, [entry.key]: event.target.value === "" ? "" : Number(event.target.value) }))}
                                      className="h-9 min-w-0 flex-1 bg-transparent text-sm font-bold text-[#202020] outline-none"
                                    />
                                  </span>
                                </label>
                              ))}
                            </div>

                            {/* Live Shop Card Preview */}
                            <div className="flex flex-col items-center rounded-[18px] border border-white bg-gradient-to-b from-[#FFEFCF] to-[#FFE2A7] p-4 text-center shadow-sm">
                              <span className="mb-2 rounded-full bg-[#202020] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F5C15C]">Live Card Preview</span>
                              <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-[#E5E5E5] bg-white">
                                {(edit.image || service.image) && (
                                  <img src={edit.image || service.image} alt={edit.imageAlt || serviceTitle} title={edit.imageTitle || serviceTitle} className="h-11 w-11 object-contain" />
                                )}
                              </div>
                              <p className="mt-3 text-sm font-bold text-[#202020]">{serviceTitle}</p>
                              <p className="mt-1 line-clamp-2 text-[11px] text-black">{edit.description ?? service.description}</p>
                              <span className="mt-3 inline-block rounded-lg border border-white bg-gradient-to-b from-[#FFE6AF] to-[#FFD488] px-4 py-1.5 text-xs font-semibold text-[#202020]">View Plans</span>
                            </div>
                          </div>

                          <div className="grid gap-4 rounded-xl border border-[#E7CF99] bg-[#FFFDF9] p-4 sm:grid-cols-2 lg:grid-cols-3">
                            <label className="block text-xs font-bold text-[#202020]">Service title<input value={edit.title ?? service.title} onChange={(e) => updateServiceField(service.slug, "title", e.target.value)} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm" /></label>
                            <label className="block text-xs font-bold text-[#202020]">Category<input value={edit.category ?? service.category} onChange={(e) => updateServiceField(service.slug, "category", e.target.value)} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm" /></label>
                            <label className="flex items-center gap-2 self-end pb-2 text-xs font-bold text-[#202020]"><input type="checkbox" checked={Boolean(edit.hidden)} onChange={(e) => updateServiceField(service.slug, "hidden", e.target.checked)} className="h-4 w-4 accent-[#F5A623]" />Hide service from Shop</label>
                            <label className="block text-xs font-bold text-[#202020] sm:col-span-2 lg:col-span-3">Short description<input value={edit.description ?? (service.description || "")} onChange={(e) => updateServiceField(service.slug, "description", e.target.value)} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm" /></label>
                            <label className="block text-xs font-bold text-[#202020]">Custom image URL (optional)<input value={edit.image?.startsWith("data:") ? "" : (edit.image || "")} onChange={(e) => updateServiceField(service.slug, "image", e.target.value)} placeholder={edit.image?.startsWith("data:") ? "WebP image active" : "Leave blank for default"} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm" /></label>
                            <label className="block text-xs font-bold text-[#202020]">Image Title<input value={edit.imageTitle || ""} onChange={(e) => updateServiceField(service.slug, "imageTitle", e.target.value)} placeholder="Image title attribute" className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm" /></label>
                            <label className="block text-xs font-bold text-[#202020]">Image Alt Tag<input value={edit.imageAlt || ""} onChange={(e) => updateServiceField(service.slug, "imageAlt", e.target.value)} placeholder="SEO alt text" className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm" /></label>
                            <div className="block text-xs font-bold text-[#202020] sm:col-span-3">Upload image (Auto-compressed to WebP)
                              <div className="mt-1 flex items-center gap-2">
                                <input type="file" accept="image/*" onChange={(e) => readImageFile(e.target.files?.[0], (img) => updateServiceField(service.slug, "image", img), setError)} className="block w-full text-xs file:mr-2 file:rounded-lg file:border-0 file:bg-[#FFE9B9] file:px-3 file:py-1.5 file:font-bold file:text-[#202020]" />
                                {edit.image && <button type="button" onClick={() => updateServiceField(service.slug, "image", "")} className="shrink-0 text-[11px] font-bold text-rose-600">Reset</button>}
                              </div>
                            </div>
                          </div>

                          {/* Conditional Discount Rule */}
                          <div className="grid gap-3 rounded-xl border border-[#E7CF99] bg-[#FDF6E8] p-4 sm:grid-cols-3">
                            <div className="sm:col-span-3 text-xs font-bold text-[#202020]">Conditional Discount Rule (for Customised Quotation)</div>
                            <label className="block text-xs font-semibold text-[#202020]">Min Subtotal (₹)<input type="number" min="0" value={edit.discountRule?.minAmount ?? ""} onChange={(e) => updateServiceField(service.slug, "discountRule", { ...(edit.discountRule || {}), minAmount: e.target.value === "" ? "" : Number(e.target.value) })} placeholder="e.g. 25000" className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-1.5 text-xs" /></label>
                            <div className="block text-xs font-semibold text-[#202020]">Discount Type
                              <CustomSelect
                                ariaLabel="Discount type"
                                value={edit.discountRule?.discountType || "percent"}
                                onChange={(val) => updateServiceField(service.slug, "discountRule", { ...(edit.discountRule || {}), discountType: val })}
                                options={[
                                  { value: "percent", label: "% Off" },
                                  { value: "flat", label: "Flat ₹ Off" },
                                ]}
                                className="mt-1"
                                buttonClassName="flex h-8 w-full items-center justify-between gap-2 rounded-lg border border-[#E7CF99] bg-white px-3 text-left text-xs font-semibold text-[#202020]"
                              />
                            </div>
                            <label className="block text-xs font-semibold text-[#202020]">Discount Value<input type="number" min="0" value={edit.discountRule?.discountValue ?? ""} onChange={(e) => updateServiceField(service.slug, "discountRule", { ...(edit.discountRule || {}), discountValue: e.target.value === "" ? "" : Number(e.target.value) })} placeholder="e.g. 10" className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-1.5 text-xs" /></label>
                          </div>

                          {(service.slug === "website-designing" || service.slug === "ecommerce-website") && (() => {
                            const addon = resolveAddonPricing(serviceEdits._addonPricing);
                            const updateAddon = (group, key, val) => {
                              setServiceEdits((prev) => {
                                const current = resolveAddonPricing(prev._addonPricing);
                                return {
                                  ...prev,
                                  _addonPricing: {
                                    ...current,
                                    [group]: { ...current[group], [key]: val === "" ? 0 : Number(val) },
                                  },
                                };
                              });
                            };
                            const updateNestedAddon = (group, subKey, yr, val) => {
                              setServiceEdits((prev) => {
                                const current = resolveAddonPricing(prev._addonPricing);
                                return {
                                  ...prev,
                                  _addonPricing: {
                                    ...current,
                                    [group]: {
                                      ...current[group],
                                      [subKey]: { ...current[group][subKey], [yr]: val === "" ? 0 : Number(val) },
                                    },
                                  },
                                };
                              });
                            };
                            return (
                              <div className="space-y-4 rounded-xl border border-[#E7CF99] bg-[#FDF6E8] p-4">
                                <div className="text-xs font-bold text-[#202020]">Domain, Hosting &amp; Business Email Pricing (₹)</div>
                                <div>
                                  <p className="text-[11px] font-bold text-[#A66A0A]">Domain Pricing (1–5 Years)</p>
                                  <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                                    {DOMAIN_DURATIONS.map((d) => (
                                      <label key={d.years} className="block text-[11px] font-semibold text-[#202020]">
                                        {d.label}
                                        <input type="number" min="0" value={addon.domain[d.years]} onChange={(e) => updateAddon("domain", d.years, e.target.value)} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-2.5 py-1.5 text-xs font-bold" />
                                      </label>
                                    ))}
                                  </div>
                                </div>

                                {service.slug === "website-designing" ? (
                                  <div className="space-y-3">
                                    <div>
                                      <p className="text-[11px] font-bold text-[#A66A0A]">Website Hosting Pricing (1–4 Years)</p>
                                      <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                                        {WEBSITE_HOSTING_DURATIONS.map((h) => (
                                          <label key={h.years} className="block text-[11px] font-semibold text-[#202020]">
                                            {h.label}
                                            <input type="number" min="0" value={addon.websiteHosting[h.years]} onChange={(e) => updateAddon("websiteHosting", h.years, e.target.value)} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-2.5 py-1.5 text-xs font-bold" />
                                          </label>
                                        ))}
                                      </div>
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-bold text-[#A66A0A]">
                                        Hosting Specification (one per line)
                                        <textarea
                                          rows={4}
                                          value={(addon.websiteHostingSpecs || []).join("\n")}
                                          onChange={(e) =>
                                            setServiceEdits((prev) => {
                                              const current = resolveAddonPricing(prev._addonPricing);
                                              return {
                                                ...prev,
                                                _addonPricing: {
                                                  ...current,
                                                  websiteHostingSpecs: e.target.value.split("\n"),
                                                },
                                              };
                                            })
                                          }
                                          className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-2.5 py-1.5 text-xs font-medium text-[#202020]"
                                        />
                                      </label>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="space-y-2.5">
                                    <p className="text-[11px] font-bold text-[#A66A0A]">E-Commerce Hosting Pricing &amp; Specification (Plan 1–4 × Year 1–4)</p>
                                    {ECOMMERCE_HOSTING_PLANS.map((hp) => (
                                      <div key={hp.id} className="rounded-lg border border-[#E7CF99] bg-white/80 p-2.5 space-y-2">
                                        <span className="text-[11px] font-bold text-[#202020]">{hp.name} [{hp.limitLabel}]</span>
                                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                          {[1, 2, 3, 4].map((yr) => (
                                            <label key={yr} className="block text-[10px] font-semibold text-[#202020]">
                                              Year {yr}
                                              <input type="number" min="0" value={addon.ecommerceHosting[hp.id][yr]} onChange={(e) => updateNestedAddon("ecommerceHosting", hp.id, yr, e.target.value)} className="mt-0.5 w-full rounded border border-[#E7CF99] bg-white px-2 py-1 text-xs font-bold" />
                                            </label>
                                          ))}
                                        </div>
                                        <label className="block text-[10px] font-semibold text-[#A66A0A]">
                                          Hosting Specification (one per line)
                                          <textarea
                                            rows={3}
                                            value={(addon.ecommerceHostingSpecs?.[hp.id] || []).join("\n")}
                                            onChange={(e) =>
                                              setServiceEdits((prev) => {
                                                const current = resolveAddonPricing(prev._addonPricing);
                                                return {
                                                  ...prev,
                                                  _addonPricing: {
                                                    ...current,
                                                    ecommerceHostingSpecs: {
                                                      ...current.ecommerceHostingSpecs,
                                                      [hp.id]: e.target.value.split("\n"),
                                                    },
                                                  },
                                                };
                                              })
                                            }
                                            className="mt-0.5 w-full rounded border border-[#E7CF99] bg-white px-2 py-1 text-xs font-medium text-[#202020]"
                                          />
                                        </label>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                <div className="space-y-2.5">
                                  <p className="text-[11px] font-bold text-[#A66A0A]">Business Email Pricing (Per Mail × Year 1–4)</p>
                                  {BUSINESS_EMAIL_TIERS.map((tier) => (
                                    <div key={tier.id} className="rounded-lg border border-[#E7CF99] bg-white/80 p-2.5">
                                      <span className="text-[11px] font-bold text-[#202020]">{tier.label}</span>
                                      <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                                        {[1, 2, 3, 4].map((yr) => (
                                          <label key={yr} className="block text-[10px] font-semibold text-[#202020]">
                                            Year {yr}
                                            <input type="number" min="0" value={addon.businessEmail[tier.id][yr]} onChange={(e) => updateNestedAddon("businessEmail", tier.id, yr, e.target.value)} className="mt-0.5 w-full rounded border border-[#E7CF99] bg-white px-2 py-1 text-xs font-bold" />
                                          </label>
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })()}

                          {/* Terms & Conditions PDF Override */}
                          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E7CF99] bg-[#FFFDF9] p-4">
                            <div>
                              <div className="text-xs font-bold text-[#202020]">Terms & Conditions PDF (attached to Quotations)</div>
                              <p className="mt-1 text-[11px] text-black">
                                {customTerms[service.slug]
                                  ? `Custom PDF active: ${customTerms[service.slug].filename}`
                                  : "Using default built-in Terms & Conditions PDF for this service."}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <label className="cursor-pointer rounded-lg bg-[#FFE9B9] px-3.5 py-2 text-xs font-bold text-[#202020] transition hover:bg-[#FFD488]">
                                {termsUploadingSlug === service.slug ? "Uploading..." : "Upload New PDF"}
                                <input
                                  type="file"
                                  accept="application/pdf,.pdf"
                                  disabled={termsUploadingSlug === service.slug}
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    e.target.value = "";
                                    handleTermsUpload(service.slug, file);
                                  }}
                                  className="hidden"
                                />
                              </label>
                              {customTerms[service.slug] && (
                                <button
                                  type="button"
                                  disabled={termsUploadingSlug === service.slug}
                                  onClick={() => handleTermsReset(service.slug)}
                                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                                >
                                  Reset to Default
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* SUB-TAB 2: Plans & Single Product Page (clean flat layout, includes added plans in top pills) */}
                      {shopSubTab === "plans" && (
                        <div className="space-y-5">
                          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FDF6E8] p-3.5">
                            <div className="flex flex-wrap items-center gap-2">
                              {basePlans.map((plan) => {
                                const pKey = planPriceKey(service, plan);
                                const pEdit = edit.plans?.[pKey] || {};
                                const isSel = pKey === activePlanKey;
                                return (
                                  <button
                                    key={pKey}
                                    type="button"
                                    onClick={() => setSelectedPlanKey(pKey)}
                                    className={`h-9 rounded-lg px-3.5 text-xs font-bold transition ${
                                      isSel
                                        ? "bg-[#202020] text-[#F5C15C]"
                                        : "border border-[#E7CF99] bg-white text-[#202020] hover:bg-[#FFE9B9]"
                                    }`}
                                  >
                                    {pEdit.name ?? plan.name}
                                  </button>
                                );
                              })}
                              {addedPlans.map((plan) => {
                                const aKey = `added::${plan.slug}`;
                                const isSel = aKey === selectedPlanKey;
                                return (
                                  <button
                                    key={aKey}
                                    type="button"
                                    onClick={() => setSelectedPlanKey(aKey)}
                                    className={`h-9 rounded-lg px-3.5 text-xs font-bold transition ${
                                      isSel
                                        ? "bg-[#202020] text-[#F5C15C]"
                                        : "border border-[#F5A623] bg-[#FFF8E8] text-[#202020] hover:bg-[#FFE9B9]"
                                    }`}
                                  >
                                    {plan.name || "New Plan"}
                                  </button>
                                );
                              })}
                            </div>
                            <button type="button" onClick={() => addPlanToService(service.slug)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-dashed border-[#A66A0A] bg-white px-3.5 text-xs font-bold text-[#A66A0A] hover:bg-[#FFE9B9]">
                              <HiOutlinePlus />Add Plan
                            </button>
                          </div>

                          {activePlan && (() => {
                            const pKey = planPriceKey(service, activePlan);
                            const pEdit = edit.plans?.[pKey] || {};
                            const qValues = activePlan.quotation?.values || {};
                            const qEditValues = pEdit.quotationValues || {};
                            return (
                              <div className="space-y-5 border-t border-[#E7CF99] pt-5">
                                <LivePlanPreview
                                  name={pEdit.name ?? activePlan.name}
                                  tag={pEdit.tag ?? activePlan.tag}
                                  price={prices[pKey] ?? activePlan.price}
                                  description={pEdit.description ?? activePlan.description}
                                  image={pEdit.image || activePlan.image}
                                  imageTitle={pEdit.imageTitle}
                                  imageAlt={pEdit.imageAlt}
                                  deliverables={pEdit.deliverables ?? activePlan.deliverables ?? activePlan.features ?? []}
                                />
                                <div className="grid gap-6 md:grid-cols-2">
                                <div className="space-y-3.5">
                                  <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
                                    <label className="block text-xs font-bold text-[#202020]">Plan Name<input value={pEdit.name ?? activePlan.name} onChange={(e) => updatePlanField(service.slug, pKey, "name", e.target.value)} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm font-semibold" /></label>
                                    <label className="block text-xs font-bold text-[#202020]">Badge<input value={pEdit.tag ?? (activePlan.tag || "")} onChange={(e) => updatePlanField(service.slug, pKey, "tag", e.target.value)} placeholder="STANDARD" className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-xs font-bold uppercase" /></label>
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                    <label className="block text-xs font-bold text-[#202020]">Sale Price (₹)<input type="number" min="0" value={prices[pKey] ?? activePlan.price ?? 0} onChange={(e) => setPrices((cur) => ({ ...cur, [pKey]: e.target.value === "" ? "" : Number(e.target.value) }))} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm font-bold text-[#202020]" /></label>
                                    <label className="block text-xs font-bold text-[#202020]">Actual / MRP Price (₹, strikethrough)<input type="number" min="0" value={pEdit.originalPrice ?? (activePlan.originalPrice ?? "")} onChange={(e) => updatePlanField(service.slug, pKey, "originalPrice", e.target.value === "" ? "" : Number(e.target.value))} placeholder="e.g. 15500" className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm" /></label>
                                  </div>
                                  <label className="block text-xs font-bold text-[#202020]">Description<textarea rows="3" value={pEdit.description ?? (activePlan.description || "")} onChange={(e) => updatePlanField(service.slug, pKey, "description", e.target.value)} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-xs leading-5" /></label>
                                  <div className="grid grid-cols-2 gap-3">
                                    <label className="block text-xs font-bold text-[#202020]">Image URL<input value={pEdit.image?.startsWith("data:") ? "" : (pEdit.image || "")} onChange={(e) => updatePlanField(service.slug, pKey, "image", e.target.value)} placeholder={pEdit.image?.startsWith("data:") ? "WebP image active" : "Optional"} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-xs" /></label>
                                    <label className="block text-xs font-bold text-[#202020]">Upload Image (WebP)<input type="file" accept="image/*" onChange={(e) => readImageFile(e.target.files?.[0], (img) => updatePlanField(service.slug, pKey, "image", img), setError)} className="mt-1 block w-full text-xs file:mr-2 file:rounded-lg file:border-0 file:bg-[#FFE9B9] file:px-2.5 file:py-1.5 file:font-bold file:text-[#202020]" /></label>
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                    <label className="block text-xs font-bold text-[#202020]">Image Title<input value={pEdit.imageTitle || ""} onChange={(e) => updatePlanField(service.slug, pKey, "imageTitle", e.target.value)} placeholder="Image title" className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-1.5 text-xs" /></label>
                                    <label className="block text-xs font-bold text-[#202020]">Image Alt Tag<input value={pEdit.imageAlt || ""} onChange={(e) => updatePlanField(service.slug, pKey, "imageAlt", e.target.value)} placeholder="SEO alt text" className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-1.5 text-xs" /></label>
                                  </div>
                                  {(pEdit.image || activePlan.image) && (
                                    <div className="flex items-center justify-between gap-3 rounded-lg bg-[#FDF6E8] p-2.5">
                                      <div className="flex items-center gap-3">
                                        <img src={pEdit.image || activePlan.image} alt={pEdit.imageAlt || pEdit.name || activePlan.name} title={pEdit.imageTitle || pEdit.name || activePlan.name} className="h-14 w-14 rounded-lg border border-[#E7CF99] object-cover" />
                                        <div>
                                          <p className="text-xs font-bold text-[#202020]">{pEdit.name ?? activePlan.name} · ₹{(prices[pKey] ?? activePlan.price ?? 0).toLocaleString()}</p>
                                          <p className="text-[11px] text-black">{pEdit.image ? "Custom WebP image ready — click Save & Publish" : "Live Product Hero Preview"}</p>
                                        </div>
                                      </div>
                                      {pEdit.image && <button type="button" onClick={() => updatePlanField(service.slug, pKey, "image", "")} className="text-[11px] font-bold text-rose-600">Reset</button>}
                                    </div>
                                  )}
                                  <label className="flex items-center gap-2 pt-1 text-xs font-bold text-[#202020]"><input type="checkbox" checked={Boolean(pEdit.hidden)} onChange={(e) => updatePlanField(service.slug, pKey, "hidden", e.target.checked)} className="h-4 w-4 accent-[#F5A623]" />Hide this plan</label>
                                </div>

                                <div className="space-y-3.5">
                                  <label className="block text-xs font-bold text-[#202020]">Deliverables (one per line)<textarea rows="6" value={featuresToText(pEdit.deliverables ?? activePlan.deliverables ?? activePlan.features)} onChange={(e) => updatePlanField(service.slug, pKey, "deliverables", e.target.value.split("\n").filter((l) => l.trim()))} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-xs leading-5" /></label>
                                  <label className="block text-xs font-bold text-[#202020]">Read More Points (one per line)<textarea rows="3" value={featuresToText(pEdit.readMore ?? activePlan.readMore)} onChange={(e) => updatePlanField(service.slug, pKey, "readMore", e.target.value.split("\n").filter((l) => l.trim()))} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-xs leading-5" /></label>
                                  {Object.keys(qValues).length > 0 && (
                                    <div className="rounded-xl bg-[#FDF6E8] p-3.5">
                                      <span className="block text-xs font-bold text-[#202020]">Customised Quotation Prices (₹)</span>
                                      <div className="mt-2 grid grid-cols-2 gap-3">
                                        {Object.entries(qValues).map(([qKey, qVal]) => typeof qVal === "number" ? (
                                          <label key={qKey} className="text-[11px] font-semibold text-[#202020]">
                                            <span className="capitalize">{qKey}</span>
                                            <input type="number" min="0" value={qEditValues[qKey] ?? qVal} onChange={(e) => updatePlanField(service.slug, pKey, "quotationValues", { ...qEditValues, [qKey]: e.target.value === "" ? "" : Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-2.5 py-1.5 text-xs font-bold" />
                                          </label>
                                        ) : null)}
                                        {activePlan.quotation?.extraPagePrice !== undefined && (
                                          <label className="text-[11px] font-semibold text-[#202020]">
                                            <span>Extra Page Price</span>
                                            <input type="number" min="0" value={pEdit.extraPagePrice ?? activePlan.quotation.extraPagePrice} onChange={(e) => updatePlanField(service.slug, pKey, "extraPagePrice", e.target.value === "" ? "" : Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-2.5 py-1.5 text-xs font-bold" />
                                          </label>
                                        )}
                                        {activePlan.quotation?.perProductPrice !== undefined && (
                                          <label className="text-[11px] font-semibold text-[#202020]">
                                            <span>Per Product Price</span>
                                            <input type="number" min="0" value={pEdit.perProductPrice ?? activePlan.quotation.perProductPrice} onChange={(e) => updatePlanField(service.slug, pKey, "perProductPrice", e.target.value === "" ? "" : Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-2.5 py-1.5 text-xs font-bold" />
                                          </label>
                                        )}
                                        {activePlan.quotation?.mockupPrice !== undefined && (
                                          <label className="text-[11px] font-semibold text-[#202020]">
                                            <span>Product Mockup Price</span>
                                            <input type="number" min="0" value={pEdit.mockupPrice ?? activePlan.quotation.mockupPrice} onChange={(e) => updatePlanField(service.slug, pKey, "mockupPrice", e.target.value === "" ? "" : Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-2.5 py-1.5 text-xs font-bold" />
                                          </label>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                              </div>
                            );
                          })()}

                          {activeAddedPlan && (() => {
                            const sampleQuotation = basePlans[0]?.quotation || {};
                            const qValues = sampleQuotation.values || {};
                            const planQValues = activeAddedPlan.quotation?.values || {};
                            return (
                              <div ref={addedPlansRef} className="space-y-5 border-t border-[#E7CF99] pt-5">
                                <LivePlanPreview
                                  name={activeAddedPlan.name}
                                  tag={activeAddedPlan.tag || "CUSTOM"}
                                  price={activeAddedPlan.price}
                                  description={activeAddedPlan.description}
                                  image={activeAddedPlan.image || service.image}
                                  imageTitle={activeAddedPlan.imageTitle}
                                  imageAlt={activeAddedPlan.imageAlt}
                                  deliverables={activeAddedPlan.deliverables?.length ? activeAddedPlan.deliverables : activeAddedPlan.features || []}
                                />
                                <div className="grid gap-6 md:grid-cols-2">
                                <div className="space-y-3.5">
                                  <div className="grid gap-3 sm:grid-cols-[1fr_130px_130px]">
                                    <label className="block text-xs font-bold text-[#202020]">Plan Name<input value={activeAddedPlan.name} onChange={(e) => updateAddedPlan(service.slug, activeAddedIdx, "name", e.target.value)} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm font-semibold" /></label>
                                    <label className="block text-xs font-bold text-[#202020]">Price (₹)<input type="number" min="0" value={activeAddedPlan.price} onChange={(e) => updateAddedPlan(service.slug, activeAddedIdx, "price", Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm font-bold" /></label>
                                    <label className="block text-xs font-bold text-[#202020]">Badge<input value={activeAddedPlan.tag || "CUSTOM"} onChange={(e) => updateAddedPlan(service.slug, activeAddedIdx, "tag", e.target.value)} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-xs font-bold uppercase" /></label>
                                  </div>
                                  <label className="block text-xs font-bold text-[#202020]">Description<textarea rows="3" value={activeAddedPlan.description || ""} onChange={(e) => updateAddedPlan(service.slug, activeAddedIdx, "description", e.target.value)} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-xs leading-5" /></label>
                                  <div className="grid grid-cols-2 gap-3">
                                    <label className="block text-xs font-bold text-[#202020]">Image URL<input value={activeAddedPlan.image?.startsWith("data:") ? "" : (activeAddedPlan.image || "")} onChange={(e) => updateAddedPlan(service.slug, activeAddedIdx, "image", e.target.value)} placeholder={activeAddedPlan.image?.startsWith("data:") ? "WebP image active" : "Optional"} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-xs" /></label>
                                    <label className="block text-xs font-bold text-[#202020]">Upload Image (WebP)<input type="file" accept="image/*" onChange={(e) => readImageFile(e.target.files?.[0], (img) => updateAddedPlan(service.slug, activeAddedIdx, "image", img), setError)} className="mt-1 block w-full text-xs file:mr-2 file:rounded-lg file:border-0 file:bg-[#FFE9B9] file:px-2.5 file:py-1.5 file:font-bold file:text-[#202020]" /></label>
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                    <label className="block text-xs font-bold text-[#202020]">Image Title<input value={activeAddedPlan.imageTitle || ""} onChange={(e) => updateAddedPlan(service.slug, activeAddedIdx, "imageTitle", e.target.value)} placeholder="Image title" className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-1.5 text-xs" /></label>
                                    <label className="block text-xs font-bold text-[#202020]">Image Alt Tag<input value={activeAddedPlan.imageAlt || ""} onChange={(e) => updateAddedPlan(service.slug, activeAddedIdx, "imageAlt", e.target.value)} placeholder="SEO alt text" className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-1.5 text-xs" /></label>
                                  </div>
                                  <button type="button" onClick={() => { removeAddedPlan(service.slug, activeAddedIdx); setSelectedPlanKey(""); }} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100">
                                    <HiOutlineTrash />Remove This Plan
                                  </button>
                                </div>

                                <div className="space-y-3.5">
                                  <label className="block text-xs font-bold text-[#202020]">Deliverables (one per line)<textarea rows="6" value={featuresToText(activeAddedPlan.deliverables?.length ? activeAddedPlan.deliverables : activeAddedPlan.features)} onChange={(e) => updateAddedPlan(service.slug, activeAddedIdx, "deliverables", e.target.value.split("\n").filter((l) => l.trim()))} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-xs leading-5" /></label>
                                  <label className="block text-xs font-bold text-[#202020]">Read More Points (one per line)<textarea rows="3" value={featuresToText(activeAddedPlan.readMore)} onChange={(e) => updateAddedPlan(service.slug, activeAddedIdx, "readMore", e.target.value.split("\n").filter((l) => l.trim()))} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-xs leading-5" /></label>
                                  {Object.keys(qValues).length > 0 && (
                                    <div className="rounded-xl bg-[#FDF6E8] p-3.5">
                                      <span className="block text-xs font-bold text-[#202020]">Customised Quotation Prices (₹)</span>
                                      <div className="mt-2 grid grid-cols-2 gap-3">
                                        {Object.entries(qValues).map(([qKey]) => typeof qValues[qKey] === "number" ? (
                                          <label key={qKey} className="text-[11px] font-semibold text-[#202020]">
                                            <span className="capitalize">{qKey}</span>
                                            <input type="number" min="0" value={planQValues[qKey] ?? 0} onChange={(e) => updateAddedPlan(service.slug, activeAddedIdx, "quotation", { ...(activeAddedPlan.quotation || {}), extraPagePrice: activeAddedPlan.quotation?.extraPagePrice ?? 0, values: { ...planQValues, [qKey]: e.target.value === "" ? 0 : Number(e.target.value) } })} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-2.5 py-1.5 text-xs font-bold" />
                                          </label>
                                        ) : null)}
                                        {sampleQuotation.extraPagePrice !== undefined && (
                                          <label className="text-[11px] font-semibold text-[#202020]">
                                            <span>Extra Page Price</span>
                                            <input type="number" min="0" value={activeAddedPlan.quotation?.extraPagePrice ?? 0} onChange={(e) => updateAddedPlan(service.slug, activeAddedIdx, "quotation", { ...(activeAddedPlan.quotation || {}), values: planQValues, extraPagePrice: e.target.value === "" ? 0 : Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-2.5 py-1.5 text-xs font-bold" />
                                          </label>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                              </div>
                            );
                          })()}
                        </div>
                      )}

                      {/* SUB-TAB 3: Sub-Services (clean selector + single plan view) */}
                      {shopSubTab === "subservices" && activeSub && (
                        <div className="space-y-5">
                          <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl bg-[#FDF6E8] p-4">
                            <div className="block min-w-[220px] flex-1 text-xs font-bold text-[#202020]">
                              Choose Sub-Service ({subServices.length})
                              <CustomSelect
                                ariaLabel="Choose sub-service"
                                value={activeSubKey}
                                onChange={(val) => {
                                  setSelectedSubKey(val);
                                  setSelectedSubPlanKey("");
                                }}
                                options={subServices.map((sub) => {
                                  const sKey = subServicePriceKey(service, sub);
                                  const sEdit = edit.subServices?.[sKey] || {};
                                  return {
                                    value: sKey,
                                    label: sEdit.title ?? sub.title,
                                  };
                                })}
                                className="mt-1.5"
                                buttonClassName="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-[#E7CF99] bg-white px-3 text-left text-sm font-bold text-[#202020] outline-none"
                              />
                            </div>

                            {(() => {
                              const subPlans = activeSub.plans || [];
                              const activeSubPlanKey =
                                selectedSubPlanKey && subPlans.some((p) => planPriceKey(service, p, activeSub) === selectedSubPlanKey)
                                  ? selectedSubPlanKey
                                  : subPlans[0]
                                  ? planPriceKey(service, subPlans[0], activeSub)
                                  : "";
                              return (
                                <div className="flex flex-wrap gap-2">
                                  {subPlans.map((plan) => {
                                    const pKey = planPriceKey(service, plan, activeSub);
                                    const pEdit = edit.plans?.[pKey] || {};
                                    return (
                                      <button
                                        key={pKey}
                                        type="button"
                                        onClick={() => setSelectedSubPlanKey(pKey)}
                                        className={`h-10 rounded-lg px-3.5 text-xs font-bold transition ${
                                          pKey === activeSubPlanKey
                                            ? "bg-[#202020] text-[#F5C15C]"
                                            : "border border-[#E7CF99] bg-white text-[#202020] hover:bg-[#FFE9B9]"
                                        }`}
                                      >
                                        {pEdit.name ?? plan.name}
                                      </button>
                                    );
                                  })}
                                </div>
                              );
                            })()}
                          </div>

                          {(() => {
                            const subEdit = edit.subServices?.[activeSubKey] || {};
                            const subPlans = activeSub.plans || [];
                            const activeSubPlanKey =
                              selectedSubPlanKey && subPlans.some((p) => planPriceKey(service, p, activeSub) === selectedSubPlanKey)
                                ? selectedSubPlanKey
                                : subPlans[0]
                                ? planPriceKey(service, subPlans[0], activeSub)
                                : "";
                            const activeSubPlan = subPlans.find((p) => planPriceKey(service, p, activeSub) === activeSubPlanKey);

                            return (
                              <div className="space-y-5">
                                <div className="grid gap-4 sm:grid-cols-2">
                                  <label className="block text-xs font-bold text-[#202020]">Sub-service Title
                                    <input
                                      value={subEdit.title ?? activeSub.title}
                                      onChange={(e) => setServiceEdits((prev) => ({ ...prev, [service.slug]: { ...(prev[service.slug] || {}), subServices: { ...(prev[service.slug]?.subServices || {}), [activeSubKey]: { ...subEdit, title: e.target.value } } } }))}
                                      className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm font-semibold"
                                    />
                                  </label>
                                  <label className="block text-xs font-bold text-[#202020]">Sub-service Description
                                    <input
                                      value={subEdit.description ?? (activeSub.description || "")}
                                      onChange={(e) => setServiceEdits((prev) => ({ ...prev, [service.slug]: { ...(prev[service.slug] || {}), subServices: { ...(prev[service.slug]?.subServices || {}), [activeSubKey]: { ...subEdit, description: e.target.value } } } }))}
                                      className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm"
                                    />
                                  </label>
                                </div>

                                {activeSubPlan && (() => {
                                  const pKey = planPriceKey(service, activeSubPlan, activeSub);
                                  const pEdit = edit.plans?.[pKey] || {};
                                  return (
                                    <div className="grid gap-5 border-t border-[#E7CF99] pt-5 md:grid-cols-2">
                                      <div className="space-y-3">
                                        <div className="grid grid-cols-[1fr_auto] gap-3">
                                          <label className="block text-xs font-bold text-[#202020]">Plan Name<input value={pEdit.name ?? activeSubPlan.name} onChange={(e) => updatePlanField(service.slug, pKey, "name", e.target.value)} className="mt-1 w-full rounded-lg border border-[#E7CF99] px-3 py-2 text-sm font-semibold" /></label>
                                          <label className="block text-xs font-bold text-[#202020]">Badge<input value={pEdit.tag ?? (activeSubPlan.tag || "")} onChange={(e) => updatePlanField(service.slug, pKey, "tag", e.target.value)} className="mt-1 w-28 rounded-lg border border-[#E7CF99] px-2.5 py-2 text-xs font-semibold uppercase" /></label>
                                        </div>
                                        <label className="block text-xs font-bold text-[#202020]">Description<textarea rows="3" value={pEdit.description ?? (activeSubPlan.description || "")} onChange={(e) => updatePlanField(service.slug, pKey, "description", e.target.value)} className="mt-1 w-full rounded-lg border border-[#E7CF99] px-3 py-2 text-xs" /></label>
                                        <div className="grid grid-cols-2 gap-3">
                                          <label className="block text-xs font-bold text-[#202020]">Image URL<input value={pEdit.image?.startsWith("data:") ? "" : (pEdit.image || "")} onChange={(e) => updatePlanField(service.slug, pKey, "image", e.target.value)} placeholder={pEdit.image?.startsWith("data:") ? "WebP image active" : "Optional"} className="mt-1 w-full rounded-lg border border-[#E7CF99] px-3 py-1.5 text-xs" /></label>
                                          <label className="block text-xs font-bold text-[#202020]">Upload Image (WebP)<input type="file" accept="image/*" onChange={(e) => readImageFile(e.target.files?.[0], (img) => updatePlanField(service.slug, pKey, "image", img), setError)} className="mt-1 block w-full text-[11px] file:mr-2 file:rounded file:border-0 file:bg-[#FFE9B9] file:px-2.5 file:py-1.5 file:font-bold file:text-[#202020]" /></label>
                                        </div>
                                        {(pEdit.image || activeSubPlan.image) && (
                                          <div className="flex items-center justify-between gap-3 rounded-lg bg-[#FDF6E8] p-2.5">
                                            <div className="flex items-center gap-3">
                                              <img src={pEdit.image || activeSubPlan.image} alt={pEdit.name ?? activeSubPlan.name} className="h-12 w-12 rounded-lg border border-[#E7CF99] object-cover" />
                                              <span className="text-xs font-semibold text-[#202020]">{pEdit.image ? "Custom image ready" : "Default image"}</span>
                                            </div>
                                            {pEdit.image && <button type="button" onClick={() => updatePlanField(service.slug, pKey, "image", "")} className="text-[11px] font-bold text-rose-600">Reset</button>}
                                          </div>
                                        )}
                                        <label className="flex items-center gap-2 text-xs font-bold text-[#202020]"><input type="checkbox" checked={Boolean(pEdit.hidden)} onChange={(e) => updatePlanField(service.slug, pKey, "hidden", e.target.checked)} className="h-4 w-4 accent-[#F5A623]" />Hide this plan</label>
                                      </div>
                                      <div>
                                        <label className="block text-xs font-bold text-[#202020]">Deliverables (one per line)<textarea rows="10" value={featuresToText(pEdit.deliverables ?? activeSubPlan.deliverables ?? activeSubPlan.features)} onChange={(e) => updatePlanField(service.slug, pKey, "deliverables", e.target.value.split("\n").filter((l) => l.trim()))} className="mt-1 w-full rounded-lg border border-[#E7CF99] px-3 py-2 text-xs leading-5" /></label>
                                      </div>
                                    </div>
                                  );
                                })()}
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  );
                }

                const sIdx = customServices.findIndex((cs) => cs.slug === activeSlug);
                if (sIdx !== -1) {
                  const cs = customServices[sIdx];
                  return (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7CF99] pb-4">
                        <h3 className="text-lg font-extrabold">{cs.title || "New Service"} <span className="ml-2 rounded-full bg-[#FFE9B9] px-2.5 py-0.5 text-xs text-[#202020]">Custom Service</span></h3>
                        <div className="flex items-center gap-3">
                          <button type="button" onClick={() => { setCustomServices((prev) => prev.filter((_, i) => i !== sIdx)); setExpandedService(services[0]?.slug || ""); }} className="text-xs font-bold text-rose-600">Delete service</button>
                          <button disabled={saving} className="rounded-xl bg-[#202020] px-5 py-2.5 text-sm font-bold text-[#F5C15C] hover:bg-black disabled:opacity-60">{saving ? "Saving…" : "Save & Publish"}</button>
                        </div>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <label className="block text-xs font-bold text-[#202020]">Title<input value={cs.title} onChange={(e) => { const next = [...customServices]; next[sIdx] = { ...cs, title: e.target.value }; setCustomServices(next); }} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm" /></label>
                        <label className="block text-xs font-bold text-[#202020]">Category (auto-adds to Shop filters)<input value={cs.category} onChange={(e) => { const next = [...customServices]; next[sIdx] = { ...cs, category: e.target.value }; setCustomServices(next); }} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm" /></label>
                        <label className="block text-xs font-bold text-[#202020]">Starting Price (₹)<input type="number" min="0" value={cs.price} onChange={(e) => { const next = [...customServices]; next[sIdx] = { ...cs, price: Number(e.target.value) }; setCustomServices(next); }} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm" /></label>
                        <label className="block text-xs font-bold text-[#202020]">Image URL<input value={cs.image?.startsWith("data:") ? "" : (cs.image || "")} onChange={(e) => { const next = [...customServices]; next[sIdx] = { ...cs, image: e.target.value }; setCustomServices(next); }} placeholder={cs.image?.startsWith("data:") ? "WebP image active" : "Optional"} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm" /></label>
                        <label className="block text-xs font-bold text-[#202020]">Upload Image (WebP)<input type="file" accept="image/*" onChange={(e) => readImageFile(e.target.files?.[0], (img) => { const next = [...customServices]; next[sIdx] = { ...cs, image: img }; setCustomServices(next); }, setError)} className="mt-1 block w-full text-xs file:mr-2 file:rounded-lg file:border-0 file:bg-[#FFE9B9] file:px-2.5 file:py-1.5 file:font-bold file:text-[#202020]" /></label>
                        <label className="block text-xs font-bold text-[#202020]">Image Title<input value={cs.imageTitle || ""} onChange={(e) => { const next = [...customServices]; next[sIdx] = { ...cs, imageTitle: e.target.value }; setCustomServices(next); }} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm" /></label>
                        <label className="block text-xs font-bold text-[#202020]">Image Alt Tag<input value={cs.imageAlt || ""} onChange={(e) => { const next = [...customServices]; next[sIdx] = { ...cs, imageAlt: e.target.value }; setCustomServices(next); }} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm" /></label>
                        <label className="flex items-center gap-2 self-end pb-2 text-xs font-bold text-[#202020]"><input type="checkbox" checked={Boolean(cs.hidden)} onChange={(e) => { const next = [...customServices]; next[sIdx] = { ...cs, hidden: e.target.checked }; setCustomServices(next); }} className="h-4 w-4 accent-[#F5A623]" />Hide</label>
                        <label className="block text-xs font-bold text-[#202020] sm:col-span-4">Description<input value={cs.description || ""} onChange={(e) => { const next = [...customServices]; next[sIdx] = { ...cs, description: e.target.value }; setCustomServices(next); }} className="mt-1 w-full rounded-lg border border-[#E7CF99] bg-white px-3 py-2 text-sm" /></label>
                      </div>

                      {/* Sub-Services inside Custom Service */}
                      <div className="space-y-3 rounded-xl border border-[#E7CF99] bg-[#FDF6E8]/70 p-4">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-[#202020]">Sub-Services (with Customised Table &amp; Discount Rules)</h4>
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...customServices];
                              const subs = [...(cs.subServices || [])];
                              subs.push({
                                slug: `sub-${Date.now()}`,
                                title: "New Sub-Service",
                                description: "",
                                price: 0,
                                enableCustomTable: false,
                                discountRule: { minAmount: "", discountType: "percent", discountValue: "" },
                                quotationStructure: [{ id: "base", label: "Base Package", type: "price" }],
                                plans: [{ slug: `plan-${Date.now()}`, name: "Standard Plan", price: 0, deliverables: [], quotationValues: { base: 0 } }],
                              });
                              next[sIdx] = { ...cs, subServices: subs };
                              setCustomServices(next);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#202020] px-3 py-1.5 text-xs font-bold text-[#F5C15C]"
                          >
                            <HiOutlinePlus />Add Sub-Service
                          </button>
                        </div>

                        {(cs.subServices || []).map((sub, subIdx) => (
                          <div key={sub.slug} className="space-y-3 rounded-xl border border-[#E7CF99] bg-white p-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#202020]">{sub.title || "Sub-Service"}</span>
                              <button type="button" onClick={() => { const next = [...customServices]; next[sIdx] = { ...cs, subServices: cs.subServices.filter((_, i) => i !== subIdx) }; setCustomServices(next); }} className="text-xs font-bold text-rose-600">Remove</button>
                            </div>
                            <div className="grid gap-2.5 sm:grid-cols-3">
                              <input value={sub.title} onChange={(e) => { const next = [...customServices]; const subs = [...cs.subServices]; subs[subIdx] = { ...sub, title: e.target.value }; next[sIdx] = { ...cs, subServices: subs }; setCustomServices(next); }} placeholder="Sub-service title" className="rounded-lg border border-[#E7CF99] px-2.5 py-1.5 text-xs font-bold" />
                              <input type="number" min="0" value={sub.price} onChange={(e) => { const next = [...customServices]; const subs = [...cs.subServices]; subs[subIdx] = { ...sub, price: Number(e.target.value) }; next[sIdx] = { ...cs, subServices: subs }; setCustomServices(next); }} placeholder="Price (₹)" className="rounded-lg border border-[#E7CF99] px-2.5 py-1.5 text-xs" />
                              <input value={sub.description || ""} onChange={(e) => { const next = [...customServices]; const subs = [...cs.subServices]; subs[subIdx] = { ...sub, description: e.target.value }; next[sIdx] = { ...cs, subServices: subs }; setCustomServices(next); }} placeholder="Description" className="rounded-lg border border-[#E7CF99] px-2.5 py-1.5 text-xs" />
                            </div>
                            <div className="flex flex-wrap items-center gap-4 border-t border-[#E7CF99] pt-2.5">
                              <label className="flex items-center gap-1.5 text-xs font-bold text-[#202020]">
                                <input type="checkbox" checked={Boolean(sub.enableCustomTable)} onChange={(e) => { const next = [...customServices]; const subs = [...cs.subServices]; subs[subIdx] = { ...sub, enableCustomTable: e.target.checked }; next[sIdx] = { ...cs, subServices: subs }; setCustomServices(next); }} className="h-3.5 w-3.5 accent-[#F5A623]" />
                                Enable Customised Quotation Table
                              </label>
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-bold text-[#202020]">Discount if ≥ ₹</span>
                                <input type="number" min="0" value={sub.discountRule?.minAmount ?? ""} onChange={(e) => { const next = [...customServices]; const subs = [...cs.subServices]; subs[subIdx] = { ...sub, discountRule: { ...(sub.discountRule || {}), minAmount: e.target.value === "" ? "" : Number(e.target.value) } }; next[sIdx] = { ...cs, subServices: subs }; setCustomServices(next); }} placeholder="20000" className="w-20 rounded border border-[#E7CF99] px-2 py-1 text-xs" />
                                <CustomSelect
                                  ariaLabel="Sub-service discount type"
                                  value={sub.discountRule?.discountType || "percent"}
                                  onChange={(val) => { const next = [...customServices]; const subs = [...cs.subServices]; subs[subIdx] = { ...sub, discountRule: { ...(sub.discountRule || {}), discountType: val } }; next[sIdx] = { ...cs, subServices: subs }; setCustomServices(next); }}
                                  options={[
                                    { value: "percent", label: "% Off" },
                                    { value: "flat", label: "₹ Off" },
                                  ]}
                                  buttonClassName="flex h-7 items-center gap-1 rounded border border-[#E7CF99] bg-white px-2 text-xs font-semibold text-[#202020]"
                                  menuClassName="min-w-[110px]"
                                />
                                <input type="number" min="0" value={sub.discountRule?.discountValue ?? ""} onChange={(e) => { const next = [...customServices]; const subs = [...cs.subServices]; subs[subIdx] = { ...sub, discountRule: { ...(sub.discountRule || {}), discountValue: e.target.value === "" ? "" : Number(e.target.value) } }; next[sIdx] = { ...cs, subServices: subs }; setCustomServices(next); }} placeholder="10" className="w-16 rounded border border-[#E7CF99] px-2 py-1 text-xs" />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }

                return null;
              })()}
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
