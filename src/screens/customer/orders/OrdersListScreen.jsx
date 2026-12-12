import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IoReceiptOutline } from 'react-icons/io5';
import TopBar from '../../../components/TopBar';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import EmptyState from '../../../components/EmptyState';
import LoadError from '../../../components/LoadError';
import LoadingView from '../../../components/LoadingView';
import { listMyOrders } from '../../../api/customer/orders';
import { getErrorMessage } from '../../../api/errors';
import { ORDER_STATUS_BADGE } from './status';
import styles from '../Buyer.module.css';

const PAGE_SIZE = 20;

export default function OrdersListScreen() {
  const [orders, setOrders] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listMyOrders({ limit: PAGE_SIZE, offset: 0 });
      setOrders(data.items);
      setHasMore(data.has_more);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load your orders.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const data = await listMyOrders({ limit: PAGE_SIZE, offset: orders.length });
      setOrders((prev) => [...prev, ...data.items]);
      setHasMore(data.has_more);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load more orders.'));
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className={styles.screen}>
      <TopBar title="Your Orders" />
      <div className={styles.content}>
        {loading ? (
          <LoadingView />
        ) : error && orders.length === 0 ? (
          <LoadError message={error} onRetry={load} />
        ) : orders.length === 0 ? (
          <EmptyState Icon={IoReceiptOutline} title="No orders yet" subtitle="Scan a shop QR code to place your first order." />
        ) : (
          <>
            {orders.map((order) => {
              const badge = ORDER_STATUS_BADGE[order.status] || { label: order.status, variant: 'muted' };
              const count = order.items.reduce((sum, i) => sum + i.quantity, 0);
              return (
                <Link key={order.id} to={`/orders/${order.id}`}>
                  <Card>
                    <div className={styles.row}>
                      <div className={styles.grow}>
                        <p className={styles.title}>Order #{order.id.slice(0, 8)}</p>
                        <p className={styles.meta}>
                          {count} item{count !== 1 ? 's' : ''} · {order.source}
                        </p>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <Badge label={badge.label} variant={badge.variant} />
                        {order.total_amount != null ? (
                          <p className={styles.price} style={{ margin: '6px 0 0' }}>₹{Number(order.total_amount).toFixed(2)}</p>
                        ) : null}
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
            {error ? <p className={styles.error}>{error}</p> : null}
            {hasMore ? <Button title="Load more" variant="outline" onClick={loadMore} loading={loadingMore} /> : null}
          </>
        )}
      </div>
    </div>
  );
}
