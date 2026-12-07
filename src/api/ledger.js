import { apiClient } from './client';

export async function getSalesTrack({ limit = 20, offset = 0 } = {}) {
  const { data } = await apiClient.get('/ledger/sales', { params: { limit, offset } });
  return data; // { items, has_more, total_amount }
}

export async function getExpenseTrack({ limit = 20, offset = 0 } = {}) {
  const { data } = await apiClient.get('/ledger/expenses', { params: { limit, offset } });
  return data; // { items, has_more, total_amount }
}
