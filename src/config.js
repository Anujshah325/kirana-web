// ---------------------------------------------------------------
// EDIT .env (copy from .env.example) to point this app at your
// running FastAPI backend.
//
// If you're opening this PWA in a browser on the SAME computer that
// runs the backend, http://localhost:8000/api/v1 works fine as-is.
//
// If you're testing on a PHONE (e.g. installed as a PWA to use at
// the shop counter), "localhost" would mean the phone itself, not
// your computer. Use your computer's LAN IP address instead:
//   Mac:     System Settings -> Wi-Fi -> Details -> IP Address
//   Windows: run `ipconfig`, use the IPv4 Address
//   Linux:   run `ip addr` or `hostname -I`
// Both devices must be on the same Wi-Fi network, and the backend
// must be running with --host 0.0.0.0 (it already is, per the
// backend README) so it accepts connections from other devices.
// ---------------------------------------------------------------
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

// Same host as the API, just ws(s):// instead of http(s):// — used for
// the real-time order-push connection.
export const WS_BASE_URL = API_BASE_URL.replace(/^http/, 'ws');

// The API root without the /api/v1 suffix — used to resolve relative
// image URLs the backend returns in local dev mode (e.g.
// "/media/2026/.../photo.jpg"). Real S3 URLs are already absolute
// (start with "http") and pass through unchanged.
const API_HOST = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

export function resolveImageUrl(url) {
  if (!url) return null;
  return /^https?:\/\//.test(url) ? url : `${API_HOST}${url}`;
}

// How login codes are sent; must match the backend's OTP_DELIVERY.
// "email" (default): everyone must enter an email to log in.
// "email_or_sms": sellers need an email; customers and admins may leave it
// blank to get the code by SMS (only when the backend has SMS set up).
export const OTP_DELIVERY = import.meta.env.VITE_OTP_DELIVERY === 'email_or_sms' ? 'email_or_sms' : 'email';
