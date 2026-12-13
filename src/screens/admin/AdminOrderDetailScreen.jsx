import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import LoadingView from '../../components/LoadingView';
import LoadError from '../../components/LoadError';
import { cancelOrder, getOrder } from '../../api/admin';
import { getErrorMessage } from '../../api/errors';
import { CANCELLABLE, OrderStatusBadge, PageTitle, dateTime, money, shortId } from './common';
import styles from './Admin.module.css';

const ITEM_STATUS = {
  requested: { label: 'Waiting', variant: 'muted' },
  available: { label: 'Available', variant: 'success' },
  not_available: { label: 'Not available', variant: 'danger' },
};

export default function AdminOrderDetailScreen() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoadError('');
    try {
      setOrder(await getOrder(orderId));
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load this order.'));
    }
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async () => {
    if (cancelling || !window.confirm(`Cancel order ${shortId(order.id)} from ${order.shop_name}? The shop and the customer will see it as cancelled.`)) return;
    setCancelling(true);
    setMessage(null);
    try {
      setOrder(await cancelOrder(order.id));
      setMessage({ tone: 'ok', text: 'Order cancelled.' });
    } catch (err) {
      setMessage({ tone: 'err', text: getErrorMessage(err, 'Could not cancel this order.') });
      load(); // its status may have changed meanwhile
    } finally {
      setCancelling(false);
    }
  };

  if (loadError && !order) return <LoadError message={loadError} onRetry={load} />;
  if (!order) return <LoadingView />;

  return (
    <>
      <button className={styles.back} onClick={() => navigate(-1)}>
        ← Back
      </button>
      <PageTitle title={`Order ${shortId(order.id)}`} subtitle={`Placed ${dateTime(order.created_at)} · ${order.source}`}>
        <OrderStatusBadge status={order.status} />
      </PageTitle>
      {message ? <div className={[styles.notice, styles[message.tone]].join(' ')}>{message.text}</div> : null}

      <div className={styles.grid2}>
        <section className={styles.panel}>
          <h2>Shop</h2>
          <dl className={styles.facts}>
            <dt>Name</dt>
            <dd>
              <button className={styles.linkBtn} onClick={() => navigate(`/admin/shops/${order.shop_id}`)}>
                {order.shop_name || 'Open shop'}
              </button>
            </dd>
            <dt>Owner phone</dt>
            <dd>{order.shop_owner_phone || '—'}</dd>
          </dl>
        </section>
        <section className={styles.panel}>
          <h2>Customer</h2>
          <dl className={styles.facts}>
            <dt>Name</dt>
            <dd>{order.buyer_name || '—'}</dd>
            <dt>Phone</dt>
            <dd>{order.buyer_phone || '—'}</dd>
          </dl>
        </section>
      </div>

      <section className={styles.panel}>
        <h2>Items</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Item</th>
                <th className={styles.num}>Qty</th>
                <th className={styles.num}>Price</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((i) => {
                const s = ITEM_STATUS[i.status] || { label: i.status, variant: 'muted' };
                return (
                  <tr key={i.id}>
                    <td>{i.requested_name}</td>
                    <td className={styles.num}>{i.quantity}</td>
                    <td className={styles.num}>{money(i.unit_price)}</td>
                    <td>
                      <Badge label={s.label} variant={s.variant} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p style={{ textAlign: 'right', fontSize: 18, margin: '14px 4px 0' }}>
          Total: <strong>{money(order.total_amount)}</strong>
        </p>
        {order.transcript ? <p className={styles.sub}>Voice order heard: “{order.transcript}”</p> : null}
      </section>

      {CANCELLABLE.has(order.status) ? (
        <section className={styles.panel}>
          <h2>Stuck order?</h2>
          <p className={styles.sub} style={{ marginBottom: 12 }}>
            Cancel it if the shop can't complete it. Billed and paid orders can't be cancelled here.
          </p>
          <div style={{ maxWidth: 260 }}>
            <Button title="Cancel order" variant="danger" onClick={handleCancel} loading={cancelling} />
          </div>
        </section>
      ) : null}
    </>
  );
}
