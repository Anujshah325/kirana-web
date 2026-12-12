import { apiClient } from '../client';

export async function getShopByQr(qrToken) {
  const { data } = await apiClient.get(`/shops/by-qr/${encodeURIComponent(qrToken)}`);
  return data; // { id, shop_name, address, category, ... }
}
