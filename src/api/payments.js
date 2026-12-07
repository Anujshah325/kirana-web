import { apiClient } from './client';

export async function initiateOnlinePayment(orderId) {
  const { data } = await apiClient.post(`/payments/${orderId}/online`);
  return data; // { razorpay_order_id, amount, currency, key_id }
}

export async function markCashPaid(orderId) {
  const { data } = await apiClient.post(`/payments/${orderId}/cash`);
  return data;
}
