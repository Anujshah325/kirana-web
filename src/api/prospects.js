import { apiClient } from './client';

export async function scanBanner(imageFile) {
  const formData = new FormData();
  formData.append('image', imageFile);
  const { data } = await apiClient.post('/prospects/scan-banner', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function getProspect(prospectId) {
  const { data } = await apiClient.get(`/prospects/${prospectId}`);
  return data;
}

export async function updateProspect(prospectId, payload) {
  const { data } = await apiClient.patch(`/prospects/${prospectId}`, payload);
  return data;
}

export async function scanVoice(audioFile) {
  const formData = new FormData();
  formData.append('audio', audioFile, 'recording.webm');
  const { data } = await apiClient.post('/prospects/scan-voice', formData);
  return data;
}

export async function uploadPaymentQr(prospectId, imageFile) {
  const formData = new FormData();
  formData.append('image', imageFile);
  const { data } = await apiClient.post(`/prospects/${prospectId}/upload-qr`, formData);
  return data;
}

export async function createProspect(payload = {}) {
  const { data } = await apiClient.post('/prospects', payload);
  return data;
}
