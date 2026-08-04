import { apiClient } from './client';

export async function markCashPaid(orderId) {
  const { data } = await apiClient.post(`/payments/${orderId}/cash`);
  return data;
}
