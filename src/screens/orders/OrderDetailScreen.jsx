import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import TopBar from '../../components/TopBar';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Input from '../../components/Input';
import LoadingView from '../../components/LoadingView';
import { getOrder, updateOrderItem, sendInvoice, cancelOrder } from '../../api/orders';
import { markCashPaid } from '../../api/payments';
import { useAuth } from '../../context/AuthContext';
import styles from './Orders.module.css';
import { getErrorMessage, isConflict } from '../../api/errors';

const ITEM_STATUS_BADGE = {
  requested: { label: 'Pending', variant: 'muted' },
  available: { label: 'Available', variant: 'success' },
  not_available: { label: 'Not Available', variant: 'danger' },
};

function OrderItemRow({ item, orderId, shopId, onUpdated }) {
  const navigate = useNavigate();
  const [price, setPrice] = useState(item.unit_price != null ? String(item.unit_price) : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const markAvailable = async () => {
    setError('');
    const parsedPrice = parseFloat(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError('Enter a valid price first');
      return;
    }
    setBusy(true);
    try {
      await updateOrderItem(orderId, item.id, { status: 'available', unit_price: parsedPrice });
      onUpdated();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update item.'));
      // e.g. the buyer cancelled, or it was billed on another device: show the real state
      if (isConflict(err)) onUpdated();
    } finally {
      setBusy(false);
    }
  };

  const markNotAvailable = async () => {
    setBusy(true);
    try {
      await updateOrderItem(orderId, item.id, { status: 'not_available' });
      onUpdated();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update item.'));
      if (isConflict(err)) onUpdated();
    } finally {
      setBusy(false);
    }
  };

  const badge = ITEM_STATUS_BADGE[item.status] || { label: item.status, variant: 'muted' };
  const isResolved = item.status === 'available' || item.status === 'not_available';

  return (
    <Card className={styles.itemCard}>
      <div className={styles.itemHeader}>
        <div>
          <p className={styles.itemName}>{item.requested_name}</p>
          <p className={styles.itemQty}>Qty: {item.quantity}</p>
        </div>
        <Badge label={badge.label} variant={badge.variant} />
      </div>

      {!item.product_id && (
        <button
          className={styles.newItemNotice}
          onClick={() =>
            navigate('/catalog/add', {
              state: { shopId, orderItemId: item.id, prefillName: item.requested_name, returnTo: `/orders/${orderId}` },
            })
          }
        >
          <span className={styles.newItemText}>Not in your catalog yet — tap to add it with a photo</span>
        </button>
      )}

      {!isResolved && (
        <div className={styles.itemActions}>
          <Input value={price} onChange={setPrice} placeholder="Price (₹)" inputMode="decimal" />
          {error ? <p style={{ color: 'var(--color-danger)', fontSize: 13, marginTop: -8, marginBottom: 12 }}>{error}</p> : null}
          <div className={styles.actionButtons}>
            <Button title="Available" onClick={markAvailable} loading={busy} />
            <Button title="Not Available" onClick={markNotAvailable} variant="outline" loading={busy} />
          </div>
        </div>
      )}
    </Card>
  );
}

export default function OrderDetailScreen() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { shop } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sendingInvoice, setSendingInvoice] = useState(false);
  const [markingCash, setMarkingCash] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await getOrder(orderId);
      setOrder(data);
    } catch (err) {
      setError('Could not load order');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading || !order) {
    return (
      <div className={styles.screen}>
        <TopBar title="Order" onBack={() => navigate(-1)} />
        <LoadingView />
      </div>
    );
  }

  const allResolved = order.items.every((i) => i.status === 'available' || i.status === 'not_available');
  const anyAvailable = order.items.some((i) => i.status === 'available');
  // Marking an item moves the order from "pending" to "fulfilling".
  const isOpen = order.status === 'pending' || order.status === 'fulfilling';
  const canBill = isOpen && allResolved && anyAvailable;
  const nothingAvailable = isOpen && allResolved && !anyAvailable;

  const handleSendInvoice = async () => {
    setSendingInvoice(true);
    try {
      await sendInvoice(orderId);
      await load();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not send invoice.'));
      // e.g. already billed from another device: show the real state
      if (isConflict(err)) await load();
    } finally {
      setSendingInvoice(false);
    }
  };

  const handleMarkCashPaid = async () => {
    setMarkingCash(true);
    try {
      await markCashPaid(orderId);
      await load();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not mark as paid.'));
      if (isConflict(err)) await load();
    } finally {
      setMarkingCash(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!window.confirm('Cancel this order? This cannot be undone.')) return;
    setCancelling(true);
    try {
      await cancelOrder(orderId);
      await load();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not cancel order.'));
      if (isConflict(err)) await load();
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className={styles.screen}>
      <TopBar title="Order" onBack={() => navigate(-1)} />
      <div className="screen-scroll">
        <Card className={styles.buyerCard}>
          <p className={styles.buyerName}>{order.buyer_name || 'Buyer'}</p>
          <p className={styles.buyerPhone}>{order.buyer_phone}</p>
        </Card>

        <div className={styles.detailContent}>
          <p className={styles.sectionTitle}>Items</p>
          {order.items.map((item) => (
            <OrderItemRow key={item.id} item={item} orderId={orderId} shopId={shop?.id} onUpdated={load} />
          ))}

          {order.total_amount != null && (
            <Card className={styles.totalCard}>
              <span className={styles.totalLabel}>Total</span>
              <span className={styles.totalValue}>₹{Number(order.total_amount).toFixed(2)}</span>
            </Card>
          )}

          {error ? <p style={{ color: 'var(--color-danger)', fontSize: 13, marginBottom: 12 }}>{error}</p> : null}

          {canBill && <Button title="Send Invoice" onClick={handleSendInvoice} loading={sendingInvoice} />}
          {nothingAvailable && (
            <p style={{ color: 'var(--color-text-secondary)', fontSize: 13, marginBottom: 12 }}>
              No items are available, so there is nothing to bill. Cancel the order instead.
            </p>
          )}

          {order.status === 'billed' && (
            <Button title="Mark Paid via Cash" onClick={handleMarkCashPaid} loading={markingCash} variant="outline" />
          )}

          {order.status === 'paid' && (
            <div className={styles.paidNotice}>
              <p className={styles.paidText}>Paid ✓</p>
            </div>
          )}

          {order.status === 'cancelled' && (
            <div className={styles.paidNotice} style={{ backgroundColor: 'var(--color-danger-light)' }}>
              <p className={styles.paidText} style={{ color: 'var(--color-danger)' }}>Cancelled</p>
            </div>
          )}

          {(order.status === 'pending' || order.status === 'fulfilling') && (
            <button
              onClick={handleCancelOrder}
              disabled={cancelling}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--color-danger)',
                fontSize: 14,
                fontWeight: 600,
                marginTop: 16,
                cursor: 'pointer',
                width: '100%',
                textAlign: 'center',
              }}
            >
              {cancelling ? 'Cancelling…' : 'Cancel Order'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
