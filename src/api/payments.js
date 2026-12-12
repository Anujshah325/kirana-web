import { apiClient } from './client';

export async function initiateOnlinePayment(orderId) {
  const { data } = await apiClient.post(`/payments/${orderId}/online`);
  return data; // { razorpay_order_id, amount, currency, key_id }
}

export async function confirmOnlinePayment(orderId, checkoutResponse) {
  // What Razorpay Checkout passes to `handler`; lets the backend mark the
  // bill paid at once instead of waiting for the webhook.
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = checkoutResponse || {};
  const { data } = await apiClient.post(`/payments/${orderId}/online/confirm`, {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  });
  return data;
}

export async function markCashPaid(orderId) {
  const { data } = await apiClient.post(`/payments/${orderId}/cash`);
  return data;
}
