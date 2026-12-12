import { apiClient } from '../client';

export async function initiateOnlinePayment(orderId) {
  // 400 if already paid / under Rs. 1 / not payable now, 404 if not billed yet,
  // 502 if Razorpay is unreachable, 503 if it isn't configured.
  // Retrying returns the same Razorpay order, so retries are safe.
  const { data } = await apiClient.post(`/payments/${orderId}/online`);
  return data; // { razorpay_order_id, amount, currency, key_id }
}

export async function confirmOnlinePayment(orderId, checkoutResponse) {
  // checkoutResponse is what Razorpay Checkout passes to `handler`:
  // { razorpay_order_id, razorpay_payment_id, razorpay_signature }.
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = checkoutResponse || {};
  const { data } = await apiClient.post(`/payments/${orderId}/online/confirm`, {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  });
  return data;
}
