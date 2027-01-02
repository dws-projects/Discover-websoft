import axios from "axios";
import { API_BASE_URL } from "./config";

const ADMIN_TOKEN_KEY = "dw_admin_token";
const ADMIN_PROFILE_KEY = "dw_admin_profile";

const adminClient = axios.create({
  baseURL: API_BASE_URL,
});

adminClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the admin token is invalid/expired, any protected call will 401 --
// clear it so the app falls back to the login screen instead of getting
// stuck retrying with a dead token.
adminClient.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    }
    return Promise.reject(err);
  }
);

export function getAdminToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function setAdminToken(token) {
  localStorage.setItem(ADMIN_TOKEN_KEY, token);
}

export function clearAdminToken() {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(ADMIN_PROFILE_KEY);
}

export function getStoredAdminProfile() {
  try {
    const raw = localStorage.getItem(ADMIN_PROFILE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function hasAdminPermission(profile, permission) {
  if (!profile) return true; // fallback while loading
  if (profile.isSuperAdmin) return true;
  return Array.isArray(profile.permissions) && profile.permissions.includes(permission);
}

export async function adminLoginRequest(credentials) {
  const payload =
    typeof credentials === "string" ? { securityKey: credentials } : credentials;
  const { data } = await adminClient.post("/admin/login", payload);
  if (data.admin) {
    localStorage.setItem(ADMIN_PROFILE_KEY, JSON.stringify(data.admin));
  }
  return data;
}

export async function fetchAdminProfile() {
  const { data } = await adminClient.get("/admin/me");
  if (data.admin) {
    localStorage.setItem(ADMIN_PROFILE_KEY, JSON.stringify(data.admin));
  }
  return data.admin;
}

export async function fetchSubUsers() {
  const { data } = await adminClient.get("/admin/sub-users");
  return data.subUsers;
}

export async function createSubUser(payload) {
  const { data } = await adminClient.post("/admin/sub-users", payload);
  return data.subUser;
}

export async function updateSubUser(id, payload) {
  const { data } = await adminClient.patch(`/admin/sub-users/${id}`, payload);
  return data.subUser;
}

export async function deleteSubUser(id) {
  const { data } = await adminClient.delete(`/admin/sub-users/${id}`);
  return data;
}

export async function fetchQuotations() {
  const { data } = await adminClient.get("/quotations");
  return data.quotations;
}

export async function fetchQuotationReports(days = "30") {
  const { data } = await adminClient.get("/quotations/reports", {
    params: { days },
  });
  return data;
}

export async function fetchQuotation(id) {
  const { data } = await adminClient.get(`/quotations/${id}`);
  return data.quotation;
}

export async function updateQuotationStatus(id, status) {
  const { data } = await adminClient.patch(`/quotations/${id}/status`, {
    status,
  });
  return data.quotation;
}

// Sends (or resends) the quotation + terms & conditions to the customer
// by email, with an optional note attached -- e.g. a summary of a call
// or in-person discussion. The note is saved on the quotation too, so
// it's visible next time this record is opened.
export async function createAdminQuotation(payload) {
  const { data } = await adminClient.post("/quotations/admin", payload);
  return data;
}

export async function sendQuotationToCustomer(id, adminNote) {
  const { data } = await adminClient.post(`/quotations/${id}/send`, {
    adminNote,
  });
  return data.quotation;
}

// Downloads the quotation PDF and triggers a save-file prompt in the
// browser. Uses the admin-authenticated axios instance directly (rather
// than a plain <a href>) since the endpoint requires a Bearer token.
export async function downloadQuotationPdf(id) {
  const response = await adminClient.get(`/quotations/${id}/pdf`, {
    responseType: "blob",
  });

  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `quotation-${id}.pdf`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export async function fetchAdminBlogPosts() {
  const { data } = await adminClient.get("/admin/blog");
  return data;
}

export async function fetchAdminBlogPost(id) {
  const { data } = await adminClient.get(`/admin/blog/${encodeURIComponent(id)}`);
  return data.post;
}

export async function createAdminBlogPost(post) {
  const { data } = await adminClient.post("/admin/blog", post);
  return data.post;
}

export async function upsertAdminBlogPost(post) {
  const { data } = await adminClient.put(`/admin/blog/slug/${encodeURIComponent(post.slug)}`, post);
  return data.post;
}

export async function updateAdminBlogPost(id, post) {
  const { data } = await adminClient.put(`/admin/blog/${id}`, post);
  return data.post;
}

export async function deleteAdminBlogPost(id) {
  await adminClient.delete(`/admin/blog/${id}`);
}

export async function saveAdminShopPrices(prices, serviceEdits = {}, customServices = []) {
  const { data } = await adminClient.put("/admin/pricing", {
    prices,
    serviceEdits,
    customServices,
  });
  try {
    window.localStorage.setItem("dws_shop_config_v1", JSON.stringify(data));
    window.dispatchEvent(new Event("dws-shop-config-updated"));
  } catch {
    // Ignore storage quota errors
  }
  return data;
}

export async function fetchAdminTerms() {
  const { data } = await adminClient.get("/admin/terms");
  return data?.terms || {};
}

export async function saveAdminServiceTerms(serviceSlug, filename, pdfBase64) {
  const { data } = await adminClient.put(`/admin/terms/${encodeURIComponent(serviceSlug)}`, {
    filename,
    pdfBase64,
  });
  return data;
}

export async function resetAdminServiceTerms(serviceSlug) {
  const { data } = await adminClient.delete(`/admin/terms/${encodeURIComponent(serviceSlug)}`);
  return data;
}
