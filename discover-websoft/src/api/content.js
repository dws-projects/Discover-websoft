import apiClient from "./client";

export async function fetchPublishedBlog() {
  const { data } = await apiClient.get("/blog");
  return data;
}

export async function fetchPublishedBlogPost(slug) {
  const { data } = await apiClient.get(`/blog/${encodeURIComponent(slug)}`);
  return data;
}

export async function fetchShopPriceOverrides() {
  const { data } = await apiClient.get("/pricing");
  return data.prices || {};
}
