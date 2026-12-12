export const ORDER_STATUS_BADGE = {
  pending: { label: 'Sent to shop', variant: 'primary' },
  fulfilling: { label: 'Being packed', variant: 'warning' },
  billed: { label: 'Ready to pay', variant: 'warning' },
  paid: { label: 'Paid', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
};

export const ITEM_STATUS_BADGE = {
  requested: { label: 'Waiting', variant: 'muted' },
  available: { label: 'Available', variant: 'success' },
  not_available: { label: 'Not available', variant: 'danger' },
};

// Statuses the seller can still change, so the order screen keeps polling.
export const LIVE_STATUSES = new Set(['pending', 'fulfilling', 'billed']);
