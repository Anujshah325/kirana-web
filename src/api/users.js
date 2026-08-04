import { apiClient } from './client';

export async function getMyIdentityQR() {
  const { data } = await apiClient.get('/users/me/qr');
  return data; // { qr_token, qr_image_base64 }
}

export async function resolveUserByQR(token) {
  const { data } = await apiClient.get(`/users/by-qr/${token}`);
  return data; // { id, name, phone_number }
}
