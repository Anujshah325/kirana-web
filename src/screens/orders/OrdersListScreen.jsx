import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { IoReceiptOutline, IoRefreshOutline, IoSearchOutline } from 'react-icons/io5';
import TopBar from '../../components/TopBar';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import LoadingView from '../../components/LoadingView';
import { listShopOrders } from '../../api/orders';
import { useAuth } from '../../context/AuthContext';
import { useShopOrderSocket } from '../../hooks/useShopOrderSocket';
import LoadError from '../../components/LoadError';
import { getErrorMessage } from '../../api/errors';
import styles from './Orders.module.css';

const STATUS_BADGE = {
  pending: { label: 'New', variant: 'primary' },
  fulfilling: { label: 'Fulfilling', variant: 'warning' },
  billed: { label: 'Billed', variant: 'muted' },
  paid: { label: 'Paid', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
};

const FILTERS = [
  { key: 'active', label: 'Active' },
  { key: 'all', label: 'All' },
];

const PAGE_SIZE = 20;

export default function OrdersListScreen() {
  const navigate = useNavigate();
  const { shop, isPreview } = useAuth();
  const [loadError, setLoadError] = useState('');
  const [orders, setOrders] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filter, setFilter] = useState('active');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const debounceRef = useRef(null);

  // Debounce the search box so we're not firing a request per keystroke.
  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => clearTimeout(debounceRef.current);
  }, [searchInput]);

  const load = useCallback(async () => {
    if (!shop || isPreview) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError('');
    try {
      // "active" is filtered client-side below (pending OR fulfilling)
      const data = await listShopOrders(shop.id, { q: search || undefined, limit: PAGE_SIZE, offset: 0 });
      setOrders(data.items);
      setHasMore(data.has_more);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load orders.'));
    } finally {
      setLoading(false);
    }
  }, [shop, isPreview, search]);

  const loadMore = async () => {
    if (!shop) return;
    setLoadingMore(true);
    try {
      const data = await listShopOrders(shop.id, { q: search || undefined, limit: PAGE_SIZE, offset: orders.length });
      setOrders((prev) => [...prev, ...data.items]);
      setHasMore(data.has_more);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load more orders.'));
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    load();
  }, [load]);

  // Real-time push: a new order was placed at this shop right now —
  // just reload the first page so it shows up immediately.
  const isLive = useShopOrderSocket(shop?.id, () => load());

  const visibleOrders =
    filter === 'active' ? orders.filter((o) => o.status === 'pending' || o.status === 'fulfilling') : orders;

  return (
    <div className={styles.screen}>
      <TopBar
        title="Orders"
        right={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {isLive && <span className={styles.liveDot} title="Live" />}
            <button className={styles.iconButton} onClick={load} aria-label="Refresh">
              <IoRefreshOutline size={20} />
            </button>
          </div>
        }
      />

      <div className={styles.searchRow}>
        <IoSearchOutline size={18} color="var(--color-text-secondary)" />
        <input
          className={styles.searchInput}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search by buyer name or phone"
        />
      </div>

      <div className={styles.filterRow}>
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={[styles.filterChip, filter === f.key ? styles.filterChipActive : ''].join(' ')}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className={['screen-scroll', styles.list].join(' ')}>
        {isPreview ? (
          <EmptyState
            Icon={IoReceiptOutline}
            title="Orders start after verification"
            subtitle="Verify your phone number to launch your shop. Buyers can then scan your QR code and order."
          />
        ) : loading ? (
          <LoadingView />
        ) : loadError && orders.length === 0 ? (
          <LoadError message={loadError} onRetry={load} />
        ) : visibleOrders.length === 0 ? (
          <EmptyState
            Icon={IoReceiptOutline}
            title={search ? 'No matching orders' : 'No orders yet'}
            subtitle={
              search
                ? 'Try a different name or phone number.'
                : 'Orders placed by buyers who scan your shop QR will show up here.'
            }
          />
        ) : (
          <>
            {visibleOrders.map((order) => {
              const badge = STATUS_BADGE[order.status] || { label: order.status, variant: 'muted' };
              return (
                <Card
                  key={order.id}
                  className={styles.orderCard}
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/orders/${order.id}`)}
                >
                  <div className={styles.orderHeader}>
                    <span className={styles.buyerName}>{order.buyer_name || 'Buyer'}</span>
                    <Badge label={badge.label} variant={badge.variant} />
                  </div>
                  <p className={styles.buyerPhone}>{order.buyer_phone}</p>
                  <div className={styles.orderFooter}>
                    <span className={styles.itemCount}>
                      {order.items.length} item{order.items.length !== 1 ? 's' : ''}
                    </span>
                    {order.total_amount != null && (
                      <span className={styles.total}>₹{Number(order.total_amount).toFixed(2)}</span>
                    )}
                  </div>
                </Card>
              );
            })}
            {filter === 'all' && hasMore && (
              <Button title="Load More" onClick={loadMore} loading={loadingMore} variant="outline" />
            )}
          </>
        )}
      </div>
    </div>
  );
}
