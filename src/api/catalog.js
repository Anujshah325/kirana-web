import { apiClient } from './client';

export async function extractLabel(imageFile) {
  const formData = new FormData();
  formData.append('image', imageFile);
  // No explicit Content-Type set on purpose — the browser generates
  // multipart/form-data with the correct boundary automatically for a
  // FormData body. Setting it manually drops the boundary and breaks
  // parsing on the FastAPI side.
  const { data } = await apiClient.post('/catalog/extract', formData);
  return data; // { brand_name, product_name, net_weight, confidence }
}

export async function createProduct(shopId, payload) {
  const { data } = await apiClient.post(`/catalog/shops/${shopId}`, payload);
  return data;
}

export async function createProductOnTheFly(shopId, payload) {
  const { data } = await apiClient.post(`/catalog/shops/${shopId}/on-the-fly`, payload);
  return data;
}

export async function listCatalog(shopId, { q, limit = 20, offset = 0 } = {}) {
  const { data } = await apiClient.get(`/catalog/shops/${shopId}`, {
    params: { q, limit, offset },
  });
  return data; // { items, has_more }
}

export async function updateProduct(productId, payload) {
  const { data } = await apiClient.patch(`/catalog/${productId}`, payload);
  return data;
}

export async function createProspectProduct(prospectId, payload) {
  const { data } = await apiClient.post(`/catalog/prospects/${prospectId}`, payload);
  return data;
}

export async function listProspectCatalog(prospectId, { q, limit = 20, offset = 0 } = {}) {
  const { data } = await apiClient.get(`/catalog/prospects/${prospectId}`, {
    params: { q, limit, offset },
  });
  return data;
}
