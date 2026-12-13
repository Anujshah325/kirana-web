import axios from 'axios';
import { API_BASE_URL } from '../config';

const TOKEN_KEY = 'access_token';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  // 60 s — AI vision models on Amazon Bedrock (banner scan, product label OCR) can take
  // 15–30 s on a cold start. 20 s was too short and caused silent client-side
  // timeouts that appeared as "banner scan failed" even when the backend was fine.
  timeout: 60000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// A 401 means the token is missing, expired, or invalid — there's no
// recovering from that except logging back in. Broadcasting an event
// (rather than importing AuthContext directly, which would create a
// circular import) lets AuthProvider react without this file needing
// to know anything about React.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      clearToken();
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(error);
  }
);

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}
