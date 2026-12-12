import { apiClient } from '../client';

export async function getShopCatalog(shopId, { q, limit = 50, offset = 0 } = {}) {
  const { data } = await apiClient.get(`/catalog/shops/${shopId}`, { params: { q, limit, offset } });
  return data; // { items: [{ id, product_name, brand_name, net_weight, price, stock_quantity, status, image_url }], has_more }
}
