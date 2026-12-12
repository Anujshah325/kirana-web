import { apiClient } from '../client';
import { audioFilename } from './audio';

export async function logExpense({ amount, category, description, counterparty_name, counterparty_phone } = {}) {
  // Backend: POST /ledger/manual with type "expense"; amount must be > 0.
  const { data } = await apiClient.post('/ledger/manual', {
    type: 'expense',
    amount,
    category: category || null,
    description: description || null,
    counterparty_name: counterparty_name || null,
    counterparty_phone: counterparty_phone || null,
  });
  return data;
}

export async function logVoiceExpense(audioBlob) {
  // Backend: POST /fallbacks/voice-log (multipart `audio`). Returns
  // { amount, category, description, confidence }; 422 if no amount was heard.
  const formData = new FormData();
  formData.append('audio', audioBlob, audioFilename(audioBlob, 'expense'));
  const { data } = await apiClient.post('/fallbacks/voice-log', formData);
  return data;
}

export async function listExpenses({ limit = 20, offset = 0 } = {}) {
  const { data } = await apiClient.get('/ledger/expenses', { params: { limit, offset } });
  return data; // { items, has_more, total_amount }
}
