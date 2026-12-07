import { apiClient } from './client';

export async function placeOrder(payload) {
  const { data } = await apiClient.post('/orders', payload);
  return data;
}

export async function listShopOrders(shopId, { status, q, limit = 20, offset = 0 } = {}) {
  const { data } = await apiClient.get(`/orders/shops/${shopId}`, {
    params: { status, q, limit, offset },
  });
  return data; // { items, has_more }
}

export async function listMyOrders({ status, limit = 20, offset = 0 } = {}) {
  const { data } = await apiClient.get('/orders/mine', { params: { status, limit, offset } });
  return data; // { items, has_more }
}

export async function getOrder(orderId) {
  const { data } = await apiClient.get(`/orders/${orderId}`);
  return data;
}

export async function updateOrderItem(orderId, itemId, payload) {
  const { data } = await apiClient.patch(`/orders/${orderId}/items/${itemId}`, payload);
  return data;
}

export async function sendInvoice(orderId) {
  const { data } = await apiClient.post(`/orders/${orderId}/send-invoice`);
  return data;
}

export async function cancelOrder(orderId) {
  const { data } = await apiClient.post(`/orders/${orderId}/cancel`);
  return data;
}
