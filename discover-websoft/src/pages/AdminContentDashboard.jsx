import { useEffect, useMemo, useState } from "react";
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
  saveAdminShopPrices,
  upsertAdminBlogPost,
  updateAdminBlogPost,
} from "../api/admin";
import { fetchShopConfig } from "../api/content";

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
  if (file.size > 12 * 1024 * 1024) {
    setError("Choose an image smaller than 12 MB.");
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
  window.createImageBitmap(file).then((bitmap) => {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    canvas.toBlob(saveBlob, "image/webp", 0.82);
  }).catch(() => setError("Could not process that image file."));
}

export default function AdminContentDashboard() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") === "pricing" ? "pricing" : "blog";
  const [posts, setPosts] = useState([]);
  const [prices, setPrices] = useState(() => initialPricingValues(services));
  const [serviceEdits, setServiceEdits] = useState({});
  const [customServices, setCustomServices] = useState([]);
  const [expandedService, setExpandedService] = useState(services[0]?.slug || "");
  const [pricingSearch, setPricingSearch] = useState("");
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([fetchAdminBlogPosts(), fetchShopConfig()])
      .then(async ([blogData, shopConfig]) => {
        let allPosts = blogData.posts;
        if (!blogData.managed) {
          try {
            await Promise.all(initialBlogPosts.map((post) => upsertAdminBlogPost(post)));
            allPosts = (await fetchAdminBlogPosts()).posts;
          } catch {
            allPosts = (await fetchAdminBlogPosts()).posts;
          }
        }
        if (!active) return;
        setPosts(allPosts);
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
    return () => { active = false; };
  }, [navigate]);

  const publishedCount = useMemo(() => posts.filter((post) => post.published).length, [posts]);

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
    const newPlan = {
      slug: `plan-${Date.now()}`,
      name: "New Plan",
      price: 0,
      priceUnit: "",
      description: "",
      features: [],
    };
    setServiceEdits((prev) => ({
      ...prev,
      [serviceSlug]: {
        ...(prev[serviceSlug] || {}),
        addedPlans: [...(prev[serviceSlug]?.addedPlans || []), newPlan],
      },
    }));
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
    <main className="min-h-screen bg-[#F3F6FA] px-4 py-5 text-[#172033] sm:px-7 sm:py-8 lg:px-10">
      <div className="mx-auto max-w-[1320px]">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E0E6EF] bg-white p-4 shadow-sm sm:p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.14em] text-[#F27A33]">Discover Websoft Admin</p>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Website Content</h1>
            <p className="mt-1 text-sm text-slate-500">Manage blog posts and Shop service prices.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/dashboard" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50">Quote requests</Link>
            <button type="button" onClick={logout} className="inline-flex items-center gap-2 rounded-lg bg-[#101B31] px-4 py-2 text-sm font-semibold text-white"><HiOutlineLogout />Sign out</button>
          </div>
        </header>

        <nav className="mt-5 flex gap-2 overflow-x-auto rounded-xl border border-[#E0E6EF] bg-white p-2">
          <button type="button" onClick={() => setSearchParams({ tab: "blog" })} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-4 py-3 text-sm font-bold ${tab === "blog" ? "bg-[#FFF0E7] text-[#E85B22]" : "text-slate-600 hover:bg-slate-50"}`}><HiOutlineDocumentText />Blog posts <span className="rounded-full bg-white px-2 py-0.5 text-xs">{publishedCount} live</span></button>
          <button type="button" onClick={() => setSearchParams({ tab: "pricing" })} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-4 py-3 text-sm font-bold ${tab === "pricing" ? "bg-[#FFF0E7] text-[#E85B22]" : "text-slate-600 hover:bg-slate-50"}`}><HiOutlineCurrencyDollar />Shop &amp; services</button>
        </nav>

        {notice && <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{notice}</p>}
        {error && <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{error}</p>}

        {loading ? <div className="mt-5 rounded-2xl bg-white p-10 text-center text-slate-500">Loading admin content…</div> : tab === "blog" ? (
          <section className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(360px,.85fr)]">
            <div className="rounded-2xl border border-[#E0E6EF] bg-white p-4 shadow-sm sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div><h2 className="text-xl font-extrabold">Articles</h2><p className="mt-1 text-sm text-slate-500">{posts.length} posts and drafts</p></div>
                <button type="button" onClick={() => setForm(newPost())} className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#FF5722] px-3 py-2.5 text-sm font-bold text-white hover:bg-[#e94a18]"><HiOutlinePlus />New post</button>
              </div>
              <div className="space-y-3">
                {posts.map((post) => (
                  <article key={post._id} className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-100 p-3 sm:gap-4">
                    <img src={post.image || ""} alt="" className="h-14 w-16 shrink-0 rounded-lg bg-[#FFF0CF] object-cover" />
                    <div className="min-w-0 flex-1"><h3 className="truncate text-sm font-bold">{post.title}</h3><p className="mt-1 text-xs text-slate-500">{post.category} · {post.published ? "Published" : "Draft"}</p></div>
                    <button type="button" aria-label={`Edit ${post.title}`} disabled={editingId === post._id} onClick={() => editPost(post)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"><HiOutlinePencil /></button>
                    <button type="button" aria-label={`Delete ${post.title}`} onClick={() => removePost(post)} className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"><HiOutlineTrash /></button>
                  </article>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E0E6EF] bg-white p-4 shadow-sm sm:p-6">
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
          <form onSubmit={savePrices} className="mt-5 grid gap-5 lg:grid-cols-[270px_minmax(0,1fr)]">
            {/* LEFT SIDEBAR: Quick service switcher */}
            <aside className="flex flex-col rounded-2xl bg-[#101B31] p-4 text-white shadow-sm lg:sticky lg:top-5 lg:max-h-[calc(100vh-3rem)]">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#F5C15C]">All Services</span>
                <button type="button" onClick={addCustomService} className="inline-flex items-center gap-1 rounded-lg bg-[#FF5722] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#e94a18]">
                  <HiOutlinePlus />New
                </button>
              </div>
              <input
                value={pricingSearch}
                onChange={(event) => setPricingSearch(event.target.value)}
                placeholder="Search services..."
                className="mb-3 h-9 w-full rounded-lg border border-white/15 bg-white/10 px-3 text-xs text-white placeholder:text-white/60 outline-none focus:border-[#FF5722]"
              />
              <div className="flex-1 space-y-1 overflow-y-auto pr-1">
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
                        onClick={() => setExpandedService(service.slug)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                          active ? "bg-[#FF5722] text-white" : "text-white/80 hover:bg-white/10"
                        }`}
                      >
                        <span className="truncate">{t}</span>
                        {serviceEdits[service.slug]?.hidden && (
                          <span className="ml-2 rounded bg-black/30 px-1.5 py-0.5 text-[10px]">Hidden</span>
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
                        onClick={() => setExpandedService(cs.slug)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                          active ? "bg-[#FF5722] text-white" : "text-white/80 hover:bg-white/10"
                        }`}
                      >
                        <span className="truncate">{cs.title || "New Service"}</span>
                        <span className="ml-2 rounded bg-white/15 px-1.5 py-0.5 text-[10px]">Custom</span>
                      </button>
                    );
                  })}
              </div>
            </aside>

            {/* RIGHT PANEL: Active service editor */}
            <div className="min-w-0 rounded-2xl border border-[#E0E6EF] bg-white p-4 shadow-sm sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="text-xl font-extrabold">Shop services, plans &amp; prices</h2>
                  <p className="mt-1 text-xs text-slate-500">Select any service from the left sidebar to edit its prices, plans, deliverables, and images.</p>
                </div>
                <button disabled={saving} className="rounded-lg bg-[#FF5722] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">
                  {saving ? "Saving…" : "Save and publish all shop changes"}
                </button>
              </div>

              {(() => {
                const activeSlug = expandedService || services[0]?.slug;
                const service = services.find((s) => s.slug === activeSlug);
                if (service) {
                  const edit = serviceEdits[service.slug] || {};
                  const serviceTitle = edit.title ?? service.title;
                  const entries = pricingEntriesForService(service);
                  const basePlans = service.plans || [];
                  const addedPlans = edit.addedPlans || [];

                  return (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-lg font-extrabold">{serviceTitle}</h3>
                        {edit.hidden && <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-600">Hidden on Shop</span>}
                      </div>

                      {/* Quick price grid */}
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {entries.map((entry) => (
                          <label key={entry.key} className="rounded-lg bg-slate-50 p-3">
                            <span className="block text-sm font-bold">{entry.label}</span>
                            <span className="mt-1 block text-xs text-slate-500">{entry.kind}{entry.priceUnit ? ` · ${entry.priceUnit}` : ""}</span>
                            <span className="mt-2 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3">
                              <span className="text-slate-500">₹</span>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                required
                                value={prices[entry.key] ?? entry.price}
                                onChange={(event) => setPrices((current) => ({ ...current, [entry.key]: event.target.value === "" ? "" : Number(event.target.value) }))}
                                className="h-10 min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none"
                              />
                            </span>
                          </label>
                        ))}
                      </div>

                      {/* Service details */}
                      <div className="space-y-4 border-t border-slate-200 pt-4">
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          <label className="block text-xs font-bold text-slate-600">Service title<input value={edit.title ?? service.title} onChange={(e) => updateServiceField(service.slug, "title", e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900" /></label>
                          <label className="block text-xs font-bold text-slate-600">Category<input value={edit.category ?? service.category} onChange={(e) => updateServiceField(service.slug, "category", e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900" /></label>
                          <label className="block text-xs font-bold text-slate-600">Price unit<input value={edit.priceUnit ?? (service.priceUnit || "")} onChange={(e) => updateServiceField(service.slug, "priceUnit", e.target.value)} placeholder="e.g. /month" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900" /></label>
                          <label className="block text-xs font-bold text-slate-600 sm:col-span-2">Short description<input value={edit.description ?? (service.description || "")} onChange={(e) => updateServiceField(service.slug, "description", e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900" /></label>
                          <label className="flex items-center gap-2 self-end pb-2 text-xs font-bold text-slate-700"><input type="checkbox" checked={Boolean(edit.hidden)} onChange={(e) => updateServiceField(service.slug, "hidden", e.target.checked)} className="h-4 w-4 accent-[#FF5722]" />Hide service from Shop</label>
                          <label className="block text-xs font-bold text-slate-600 sm:col-span-2">Custom image URL (optional)<input value={edit.image || ""} onChange={(e) => updateServiceField(service.slug, "image", e.target.value)} placeholder="Leave blank to use default image" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900" /></label>
                          <label className="block text-xs font-bold text-slate-600">Or upload image<input type="file" accept="image/*" onChange={(e) => readImageFile(e.target.files?.[0], (img) => updateServiceField(service.slug, "image", img), setError)} className="mt-1 block w-full text-xs text-slate-700 file:mr-2 file:rounded-lg file:border-0 file:bg-[#FFF0E7] file:px-2.5 file:py-1.5 file:font-bold file:text-[#E85B22]" /></label>
                        </div>

                        {/* Existing plans editor */}
                        {basePlans.length > 0 && (
                          <div className="space-y-3">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Plans &amp; Single Product Page Content</h4>
                            <div className="grid gap-4 md:grid-cols-2">
                              {basePlans.map((plan) => {
                                const pKey = planPriceKey(service, plan);
                                const pEdit = edit.plans?.[pKey] || {};
                                const qValues = plan.quotation?.values || {};
                                const qEditValues = pEdit.quotationValues || {};
                                return (
                                  <div key={pKey} className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                                    <div className="flex items-center justify-between gap-2">
                                      <input value={pEdit.name ?? plan.name} onChange={(e) => updatePlanField(service.slug, pKey, "name", e.target.value)} placeholder="Plan name" className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-bold" />
                                      <input value={pEdit.tag ?? (plan.tag || "")} onChange={(e) => updatePlanField(service.slug, pKey, "tag", e.target.value)} placeholder="Badge (e.g. STANDARD)" className="w-28 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold uppercase" />
                                      <label className="flex items-center gap-1 text-xs font-semibold text-slate-600"><input type="checkbox" checked={Boolean(pEdit.hidden)} onChange={(e) => updatePlanField(service.slug, pKey, "hidden", e.target.checked)} className="h-3.5 w-3.5 accent-[#FF5722]" />Hide</label>
                                    </div>
                                    <textarea rows="2" value={pEdit.description ?? (plan.description || "")} onChange={(e) => updatePlanField(service.slug, pKey, "description", e.target.value)} placeholder="Plan description" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                                    <div className="grid grid-cols-2 gap-2">
                                      <input value={pEdit.image || ""} onChange={(e) => updatePlanField(service.slug, pKey, "image", e.target.value)} placeholder="Plan image URL (optional)" className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                                      <input type="file" accept="image/*" onChange={(e) => readImageFile(e.target.files?.[0], (img) => updatePlanField(service.slug, pKey, "image", img), setError)} className="block w-full text-xs text-slate-700 file:mr-2 file:rounded file:border-0 file:bg-[#FFF0E7] file:px-2 file:py-1 file:font-bold file:text-[#E85B22]" />
                                    </div>
                                    <div>
                                      <span className="block text-[11px] font-bold text-slate-600">Deliverables (one per line)</span>
                                      <textarea rows="3" value={featuresToText(pEdit.deliverables ?? plan.deliverables ?? plan.features)} onChange={(e) => updatePlanField(service.slug, pKey, "deliverables", e.target.value.split("\n").filter((l) => l.trim()))} placeholder="Deliverables (one per line)" className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                                    </div>
                                    <div>
                                      <span className="block text-[11px] font-bold text-slate-600">Read More points (one per line)</span>
                                      <textarea rows="2" value={featuresToText(pEdit.readMore ?? plan.readMore)} onChange={(e) => updatePlanField(service.slug, pKey, "readMore", e.target.value.split("\n").filter((l) => l.trim()))} placeholder="Read More points (one per line)" className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                                    </div>
                                    {Object.keys(qValues).length > 0 && (
                                      <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                                        <span className="block text-[11px] font-bold text-slate-600">Customised Quotation Calculator Prices (₹)</span>
                                        <div className="mt-1.5 grid grid-cols-2 gap-2">
                                          {Object.entries(qValues).map(([qKey, qVal]) => typeof qVal === "number" ? (
                                            <label key={qKey} className="text-[11px] text-slate-600">
                                              <span className="capitalize">{qKey}</span>
                                              <input
                                                type="number"
                                                min="0"
                                                value={qEditValues[qKey] ?? qVal}
                                                onChange={(e) => updatePlanField(service.slug, pKey, "quotationValues", { ...qEditValues, [qKey]: e.target.value === "" ? "" : Number(e.target.value) })}
                                                className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1 text-xs font-semibold"
                                              />
                                            </label>
                                          ) : null)}
                                          {plan.quotation?.extraPagePrice !== undefined && (
                                            <label className="text-[11px] text-slate-600">
                                              <span>Extra Page Price</span>
                                              <input
                                                type="number"
                                                min="0"
                                                value={pEdit.extraPagePrice ?? plan.quotation.extraPagePrice}
                                                onChange={(e) => updatePlanField(service.slug, pKey, "extraPagePrice", e.target.value === "" ? "" : Number(e.target.value))}
                                                className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1 text-xs font-semibold"
                                              />
                                            </label>
                                          )}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Sub-services & their plans (e.g. Graphic Designing) */}
                        {Array.isArray(service.subServices) && service.subServices.length > 0 && (
                          <div className="space-y-4">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Sub-Services &amp; Plans</h4>
                            {service.subServices.map((subService) => {
                              const subKey = subServicePriceKey(service, subService);
                              const subEdit = edit.subServices?.[subKey] || {};
                              return (
                                <div key={subKey} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                                  <div className="grid gap-2 sm:grid-cols-2">
                                    <input
                                      value={subEdit.title ?? subService.title}
                                      onChange={(e) => setServiceEdits((prev) => ({
                                        ...prev,
                                        [service.slug]: {
                                          ...(prev[service.slug] || {}),
                                          subServices: {
                                            ...(prev[service.slug]?.subServices || {}),
                                            [subKey]: { ...subEdit, title: e.target.value },
                                          },
                                        },
                                      }))}
                                      placeholder="Sub-service title"
                                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-bold"
                                    />
                                    <input
                                      value={subEdit.description ?? (subService.description || "")}
                                      onChange={(e) => setServiceEdits((prev) => ({
                                        ...prev,
                                        [service.slug]: {
                                          ...(prev[service.slug] || {}),
                                          subServices: {
                                            ...(prev[service.slug]?.subServices || {}),
                                            [subKey]: { ...subEdit, description: e.target.value },
                                          },
                                        },
                                      }))}
                                      placeholder="Sub-service description"
                                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                                    />
                                  </div>
                                  <div className="grid gap-3 md:grid-cols-2">
                                    {(subService.plans || []).map((plan) => {
                                      const pKey = planPriceKey(service, plan, subService);
                                      const pEdit = edit.plans?.[pKey] || {};
                                      return (
                                        <div key={pKey} className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
                                          <div className="flex items-center justify-between gap-2">
                                            <input value={pEdit.name ?? plan.name} onChange={(e) => updatePlanField(service.slug, pKey, "name", e.target.value)} placeholder="Plan name" className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold" />
                                            <input value={pEdit.tag ?? (plan.tag || "")} onChange={(e) => updatePlanField(service.slug, pKey, "tag", e.target.value)} placeholder="Badge" className="w-24 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold uppercase" />
                                            <label className="flex items-center gap-1 text-[11px] font-semibold"><input type="checkbox" checked={Boolean(pEdit.hidden)} onChange={(e) => updatePlanField(service.slug, pKey, "hidden", e.target.checked)} className="h-3.5 w-3.5 accent-[#FF5722]" />Hide</label>
                                          </div>
                                          <textarea rows="2" value={pEdit.description ?? (plan.description || "")} onChange={(e) => updatePlanField(service.slug, pKey, "description", e.target.value)} placeholder="Plan description" className="w-full rounded-lg border border-slate-200 px-2.5 py-1 text-xs" />
                                          <div className="grid grid-cols-2 gap-2">
                                            <input value={pEdit.image || ""} onChange={(e) => updatePlanField(service.slug, pKey, "image", e.target.value)} placeholder="Image URL" className="rounded-lg border border-slate-200 px-2 py-1 text-xs" />
                                            <input type="file" accept="image/*" onChange={(e) => readImageFile(e.target.files?.[0], (img) => updatePlanField(service.slug, pKey, "image", img), setError)} className="block w-full text-[11px] file:mr-2 file:rounded file:border-0 file:bg-[#FFF0E7] file:px-2 file:py-1 file:font-bold file:text-[#E85B22]" />
                                          </div>
                                          <textarea rows="2" value={featuresToText(pEdit.deliverables ?? plan.deliverables ?? plan.features)} onChange={(e) => updatePlanField(service.slug, pKey, "deliverables", e.target.value.split("\n").filter((l) => l.trim()))} placeholder="Deliverables (one per line)" className="w-full rounded-lg border border-slate-200 px-2.5 py-1 text-xs" />
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Added plans */}
                        {addedPlans.length > 0 && (
                          <div className="space-y-3">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Added Plans</h4>
                            <div className="grid gap-3 md:grid-cols-2">
                              {addedPlans.map((plan, idx) => (
                                <div key={plan.slug} className="space-y-2 rounded-lg border border-orange-200 bg-[#FFF8F3] p-3">
                                  <div className="flex items-center gap-2">
                                    <input value={plan.name} onChange={(e) => updateAddedPlan(service.slug, idx, "name", e.target.value)} placeholder="Plan name" className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-bold" />
                                    <input type="number" min="0" value={plan.price} onChange={(e) => updateAddedPlan(service.slug, idx, "price", Number(e.target.value))} placeholder="Price" className="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold" />
                                    <button type="button" onClick={() => removeAddedPlan(service.slug, idx)} className="text-xs font-bold text-rose-600">Remove</button>
                                  </div>
                                  <input value={plan.description || ""} onChange={(e) => updateAddedPlan(service.slug, idx, "description", e.target.value)} placeholder="Plan description" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                                  <textarea rows="3" value={featuresToText(plan.features)} onChange={(e) => updateAddedPlan(service.slug, idx, "features", e.target.value.split("\n"))} placeholder="Features (one per line)" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <button type="button" onClick={() => addPlanToService(service.slug)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFF0E7] px-3 py-2 text-xs font-bold text-[#E85B22]">
                          <HiOutlinePlus />Add plan to {serviceTitle}
                        </button>
                      </div>
                    </div>
                  );
                }

                const sIdx = customServices.findIndex((cs) => cs.slug === activeSlug);
                if (sIdx !== -1) {
                  const cs = customServices[sIdx];
                  return (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-lg font-extrabold">{cs.title || "New Service"} <span className="ml-2 rounded-full bg-[#FFF0E7] px-2 py-0.5 text-xs text-[#E85B22]">Custom Service</span></h3>
                        <button type="button" onClick={() => { setCustomServices((prev) => prev.filter((_, i) => i !== sIdx)); setExpandedService(services[0]?.slug || ""); }} className="text-xs font-bold text-rose-600">Delete service</button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <label className="block text-xs font-bold text-slate-600">Title<input value={cs.title} onChange={(e) => { const next = [...customServices]; next[sIdx] = { ...cs, title: e.target.value }; setCustomServices(next); }} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" /></label>
                        <label className="block text-xs font-bold text-slate-600">Category<input value={cs.category} onChange={(e) => { const next = [...customServices]; next[sIdx] = { ...cs, category: e.target.value }; setCustomServices(next); }} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" /></label>
                        <label className="block text-xs font-bold text-slate-600">Starting Price (₹)<input type="number" min="0" value={cs.price} onChange={(e) => { const next = [...customServices]; next[sIdx] = { ...cs, price: Number(e.target.value) }; setCustomServices(next); }} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" /></label>
                        <label className="block text-xs font-bold text-slate-600">Image URL<input value={cs.image || ""} onChange={(e) => { const next = [...customServices]; next[sIdx] = { ...cs, image: e.target.value }; setCustomServices(next); }} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" /></label>
                        <label className="block text-xs font-bold text-slate-600 sm:col-span-3">Description<input value={cs.description || ""} onChange={(e) => { const next = [...customServices]; next[sIdx] = { ...cs, description: e.target.value }; setCustomServices(next); }} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" /></label>
                        <label className="flex items-center gap-2 self-end pb-2 text-xs font-bold text-slate-700"><input type="checkbox" checked={Boolean(cs.hidden)} onChange={(e) => { const next = [...customServices]; next[sIdx] = { ...cs, hidden: e.target.checked }; setCustomServices(next); }} className="h-4 w-4 accent-[#FF5722]" />Hide</label>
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
