// Turns an axios error from the backend into one short, human-readable
// message. Always returns a string, so it is safe to render directly
// (FastAPI's 422 `detail` is an array of objects, which React can't render).

function validationMessage(detail) {
  // [{ loc: ['body', 'amount'], msg: 'Input should be greater than 0' }, ...]
  const first = detail.find((d) => d && typeof d.msg === 'string');
  if (!first) return null;
  const field = Array.isArray(first.loc) ? first.loc[first.loc.length - 1] : null;
  const msg = first.msg.replace(/^Value error, /, '');
  return field && typeof field === 'string' && field !== 'body'
    ? `${field.replace(/_/g, ' ')}: ${msg}`
    : msg;
}

export function getErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  const response = err?.response;

  if (!response) {
    if (err?.code === 'ECONNABORTED') {
      return 'The server took too long to respond. Please try again.';
    }
    return "Can't reach the server. Check your internet connection and try again.";
  }

  const { status } = response;
  const detail = response.data?.detail;
  const text = typeof detail === 'string' && detail.trim() ? detail : null;

  switch (status) {
    case 413:
      return text || 'That file is too large. Please choose a smaller one.';
    case 415:
      return text || 'Unsupported file type. Use a JPEG, PNG or WebP photo (or a normal voice recording).';
    case 422:
      return text || (Array.isArray(detail) && validationMessage(detail)) || fallback;
    case 429:
      return text || 'Too many attempts. Please wait a few seconds and try again.';
    case 502:
    case 503:
    case 504:
      return text || 'This service is temporarily unavailable. Please try again in a moment.';
    default:
      return text || fallback;
  }
}

// True for "you already did this" responses (billing/paying twice, a
// draft store already claimed) — the screen should reload its data.
export function isConflict(err) {
  const status = err?.response?.status;
  return status === 400 || status === 409;
}
