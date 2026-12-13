import React, { useEffect, useState } from 'react';
import Badge from '../../components/Badge';
import styles from './Admin.module.css';

export const ORDER_STATUS = {
  pending: { label: 'New', variant: 'primary' },
  fulfilling: { label: 'Being packed', variant: 'warning' },
  billed: { label: 'Billed, unpaid', variant: 'warning' },
  paid: { label: 'Paid', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
};
export const CANCELLABLE = new Set(['pending', 'fulfilling']);

export const ROLE_LABEL = { buyer: 'Customer', seller: 'Shop owner', admin: 'Admin' };

export function OrderStatusBadge({ status }) {
  const s = ORDER_STATUS[status] || { label: status, variant: 'muted' };
  return <Badge label={s.label} variant={s.variant} />;
}

export function money(value) {
  if (value == null) return '—';
  return `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// The backend sends UTC times without a zone suffix; read them as UTC.
function parseUtc(iso) {
  if (!iso) return null;
  return new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`);
}

export function dateTime(iso) {
  const d = parseUtc(iso);
  return d ? d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—';
}

export function dateOnly(iso) {
  const d = parseUtc(iso);
  return d ? d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
}

export const shortId = (id) => `#${String(id).slice(0, 8)}`;

export function useDebounced(value, ms = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

export function PageTitle({ title, subtitle, children }) {
  return (
    <div className={styles.pageTitle}>
      <div>
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {children ? <div className={styles.titleActions}>{children}</div> : null}
    </div>
  );
}

export function Stat({ label, value, hint, tone }) {
  return (
    <div className={[styles.stat, tone ? styles[tone] : ''].join(' ')}>
      <span className={styles.statLabel}>{label}</span>
      <strong className={styles.statValue}>{value}</strong>
      {hint ? <span className={styles.statHint}>{hint}</span> : null}
    </div>
  );
}

export function ListFooter({ shown, total, hasMore, loadingMore, onMore, noun }) {
  return (
    <div className={styles.listFooter}>
      <span>
        Showing {shown} of {total} {noun}
      </span>
      {hasMore ? (
        <button className={styles.linkBtn} onClick={onMore} disabled={loadingMore}>
          {loadingMore ? 'Loading…' : 'Load more'}
        </button>
      ) : null}
    </div>
  );
}
