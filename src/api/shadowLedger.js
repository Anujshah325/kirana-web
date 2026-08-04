import { apiClient } from './client';

export async function logCashSale(payload) {
  const { data } = await apiClient.post('/shadow-ledger/log', payload);
  return data; // { status: 'recorded' | 'pending_invite', pending_transaction }
}

export async function parseVoiceSale(formData) {
  const { data } = await apiClient.post('/shadow-ledger/parse-voice', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data; // { transcript, parsed }
}
