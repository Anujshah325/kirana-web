import { apiClient } from '../client';
import { audioFilename } from './audio';

export async function createOrder(payload) {
  // { shop_id, source: 'catalog' | 'text', items: [{ requested_name, quantity, product_id? }] }
  const { data } = await apiClient.post('/orders', payload);
  return data;
}

export async function createVoiceOrder(shopId, audioBlob) {
  // Backend: POST /orders/voice, multipart with `shop_id` + `audio`.
  // No explicit Content-Type: the browser must add the multipart boundary.
  const formData = new FormData();
  formData.append('shop_id', shopId);
  formData.append('audio', audioBlob, audioFilename(audioBlob, 'order'));
  const { data } = await apiClient.post('/orders/voice', formData);
  return data;
}

export async function listMyOrders({ status, limit = 20, offset = 0 } = {}) {
  const { data } = await apiClient.get('/orders/mine', { params: { status, limit, offset } });
  return data; // { items, has_more }
}

export async function cancelOrder(orderId) {
  // Buyers can cancel only while the order is still pending (400 after that).
  const { data } = await apiClient.post(`/orders/${orderId}/cancel`);
  return data;
}

export async function getOrder(orderId) {
  const { data } = await apiClient.get(`/orders/${orderId}`);
  return data;
}
