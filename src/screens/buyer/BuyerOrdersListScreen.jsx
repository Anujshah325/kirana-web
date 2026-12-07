import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { IoReceiptOutline } from 'react-icons/io5';
import TopBar from '../../components/TopBar';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import LoadingView from '../../components/LoadingView';
import { listMyOrders } from '../../api/orders';
import LoadError from '../../components/LoadError';
import { getErrorMessage } from '../../api/errors';
import styles from './Buyer.module.css';

const STATUS_BADGE = {
  pending: { label: 'Waiting for shop', variant: 'primary' },
  fulfilling: { label: 'Being prepared', variant: 'warning' },
  billed: { label: 'Ready to pay', variant: 'warning' },
  paid: { label: 'Paid', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
};

const PAGE_SIZE = 20;

export default function BuyerOrdersListScreen() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await listMyOrders({ limit: PAGE_SIZE, offset: 0 });
      setOrders(data.items);
      setHasMore(data.has_more);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load your orders.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const data = await listMyOrders({ limit: PAGE_SIZE, offset: orders.length });
      setOrders((prev) => [...prev, ...data.items]);
      setHasMore(data.has_more);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load more.'));
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingView />;

  return (
    <div className={styles.screen}>
      <TopBar title="Your Orders" />
      <div className={['screen-scroll', styles.list].join(' ')}>
        {loadError && orders.length === 0 ? (
          <LoadError message={loadError} onRetry={load} />
        ) : orders.length === 0 ? (
          <EmptyState Icon={IoReceiptOutline} title="No orders yet" subtitle="Scan a shop QR code to place your first order." />
        ) : (
          <>
            {orders.map((order) => {
              const badge = STATUS_BADGE[order.status] || { label: order.status, variant: 'muted' };
              return (
                <Card
                  key={order.id}
                  className={styles.orderHistoryCard}
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/orders/${order.id}`)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontWeight: 700 }}>{order.items.length} item{order.items.length !== 1 ? 's' : ''}</span>
                    <Badge label={badge.label} variant={badge.variant} />
                  </div>
                  {order.total_amount != null && (
                    <p style={{ margin: 0, color: 'var(--color-primary)', fontWeight: 700 }}>
                      ₹{Number(order.total_amount).toFixed(2)}
                    </p>
                  )}
                </Card>
              );
            })}
            {hasMore && <Button title="Load More" onClick={loadMore} loading={loadingMore} variant="outline" />}
          </>
        )}
      </div>
    </div>
  );
}
