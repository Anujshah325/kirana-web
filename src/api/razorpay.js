// Loads Razorpay's Checkout script on demand (once). Resolves to
// window.Razorpay, or rejects if it can't be loaded (offline, blocked).
const SRC = 'https://checkout.razorpay.com/v1/checkout.js';
let loading = null;

export function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SRC;
      script.async = true;
      script.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error('Razorpay unavailable')));
      script.onerror = () => {
        loading = null; // allow a retry later
        script.remove();
        reject(new Error('Could not load Razorpay'));
      };
      document.body.appendChild(script);
    });
  }
  return loading;
}
