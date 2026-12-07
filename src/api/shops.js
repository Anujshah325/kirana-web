import { apiClient } from './client';

export async function getMyShop() {
  const { data } = await apiClient.get('/shops/mine');
  return data;
}

export async function createShop(payload) {
  const { data } = await apiClient.post('/shops', payload);
  return data;
}

export async function updateShop(shopId, payload) {
  const { data } = await apiClient.patch(`/shops/${shopId}`, payload);
  return data;
}

export async function getShopQR(shopId) {
  const { data } = await apiClient.get(`/shops/${shopId}/qr`);
  return data; // { qr_token, qr_image_base64 }
}

export async function getShopByQR(qrToken) {
  const { data } = await apiClient.get(`/shops/by-qr/${qrToken}`);
  return data; // shop object
}
