import { apiClient } from './client';

// Admin dashboard API (backend: /admin/*). Every call needs an admin login.

export async function getOverview() {
  const { data } = await apiClient.get('/admin/overview');
  return data;
}

export async function listShops({ q, status, limit = 20, offset = 0 } = {}) {
  const { data } = await apiClient.get('/admin/shops', { params: { q: q || undefined, status: status || undefined, limit, offset } });
  return data;
}

export async function getShop(shopId) {
  const { data } = await apiClient.get(`/admin/shops/${shopId}`);
  return data;
}

export async function setShopActive(shopId, isActive) {
  const { data } = await apiClient.patch(`/admin/shops/${shopId}`, { is_active: isActive });
  return data;
}

export async function listUsers({ q, role, blocked, limit = 20, offset = 0 } = {}) {
  const { data } = await apiClient.get('/admin/users', {
    params: { q: q || undefined, role: role || undefined, blocked: blocked === '' || blocked == null ? undefined : blocked, limit, offset },
  });
  return data;
}

export async function setUserBlocked(userId, isBlocked) {
  const { data } = await apiClient.patch(`/admin/users/${userId}`, { is_blocked: isBlocked });
  return data;
}

export async function listOrders({ status, shopId, buyerId, q, limit = 20, offset = 0 } = {}) {
  const { data } = await apiClient.get('/admin/orders', {
    params: { status: status || undefined, shop_id: shopId || undefined, buyer_id: buyerId || undefined, q: q || undefined, limit, offset },
  });
  return data;
}

export async function getOrder(orderId) {
  const { data } = await apiClient.get(`/admin/orders/${orderId}`);
  return data;
}

export async function cancelOrder(orderId) {
  const { data } = await apiClient.post(`/admin/orders/${orderId}/cancel`);
  return data;
}
