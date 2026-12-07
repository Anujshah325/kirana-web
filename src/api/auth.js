import { apiClient } from './client';

export async function requestOtp(phoneNumber, role, email) {
  const { data } = await apiClient.post('/auth/otp/request', { phone_number: phoneNumber, role, email });
  return data;
}

export async function verifyOtp(phoneNumber, otp) {
  const { data } = await apiClient.post('/auth/otp/verify', { phone_number: phoneNumber, otp });
  return data; // { access_token, token_type }
}

export async function getMe() {
  const { data } = await apiClient.get('/users/me');
  return data;
}

export async function updateMe(payload) {
  const { data } = await apiClient.patch('/users/me', payload);
  return data;
}
