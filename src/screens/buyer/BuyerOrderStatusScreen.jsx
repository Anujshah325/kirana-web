import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import TopBar from '../../components/TopBar';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import LoadingView from '../../components/LoadingView';
import { getOrder } from '../../api/orders';
import { initiateOnlinePayment } from '../../api/payments';
import styles from './Buyer.module.css';
import { getErrorMessage, isConflict } from '../../api/errors';
import { loadRazorpay } from '../../api/razorpay';

const ORDER_STATUS_BADGE = {
  pending: { label: 'Waiting for shop', variant: 'primary' },
  fulfilling: { label: 'Being prepared', variant: 'warning' },
  billed: { label: 'Ready to pay', variant: 'warning' },
  paid: { label: 'Paid', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
};

const ITEM_STATUS_BADGE = {
  requested: { label: 'Pending', variant: 'muted' },
  available: { label: 'Available', variant: 'success' },
  not_available: { label: 'Not Available', variant: 'danger' },
};

// Order status changes happen on the seller's side (marking items,
// billing, cash payment) — there's no buyer-facing WebSocket channel
// yet, so this polls while the order is still moving. Stops once it
// reaches a final state (paid/cancelled) to avoid polling forever.
const POLL_INTERVAL_MS = 5000;
const LIVE_STATUSES = new Set(['pending', 'fulfilling', 'billed']);

export default function BuyerOrderStatusScreen() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [payingOnline, setPayingOnline] = useState(false);
  const [error, setError] = useState('');
  const pollRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const data = await getOrder(orderId);
      setOrder(data);
    } catch (err) {
      setError('Could not load this order.');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (order && LIVE_STATUSES.has(order.status)) {
      pollRef.current = setInterval(load, POLL_INTERVAL_MS);
      return () => clearInterval(pollRef.current);
    }
  }, [order, load]);

  const handlePayOnline = async () => {
    setPayingOnline(true);
    setError('');
    try {
      const paymentInfo = await initiateOnlinePayment(orderId);
      // NOTE: this triggers Razorpay's Checkout — unverified without a
      // live Razorpay account (see the README's payments section).
      // checkout.js isn't in index.html, so load it on demand.
      const Razorpay = await loadRazorpay().catch(() => null);
      if (Razorpay) {
        const rzp = new Razorpay({
          key: paymentInfo.key_id,
          amount: paymentInfo.amount,
          currency: paymentInfo.currency,
          order_id: paymentInfo.razorpay_order_id,
          name: order.buyer_name || 'Order Payment',
          handler: () => load(),
        });
        rzp.open();
      } else {
        setError('Payment couldn\u2019t start — the Razorpay script didn\u2019t load. Check your connection and try again.');
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not start online payment.'));
      if (isConflict(err)) load(); // e.g. already paid: refresh the status
    } finally {
      setPayingOnline(false);
    }
  };

  if (loading || !order) return <LoadingView />;

  const badge = ORDER_STATUS_BADGE[order.status] || { label: order.status, variant: 'muted' };
  const canPayOnline = order.status === 'billed';

  return (
    <div className={styles.screen}>
      <TopBar title="Order Status" onBack={() => navigate('/orders')} />
      <div className="screen-scroll">
        <Card className={styles.orderStatusCard}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <p className={styles.orderShopName}>Order</p>
            <Badge label={badge.label} variant={badge.variant} />
          </div>

          {order.items.map((item) => {
            const itemBadge = ITEM_STATUS_BADGE[item.status] || { label: item.status, variant: 'muted' };
            return (
              <div key={item.id} className={styles.itemStatusRow}>
                <div>
                  <p style={{ margin: 0, fontWeight: 600, fontSize: 14 }}>{item.requested_name}</p>
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--color-text-secondary)' }}>Qty: {item.quantity}</p>
                </div>
                <Badge label={itemBadge.label} variant={itemBadge.variant} />
              </div>
            );
          })}

          {order.total_amount != null && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--color-border)' }}>
              <span style={{ fontWeight: 600 }}>Total</span>
              <span style={{ fontWeight: 800, fontSize: 20, color: 'var(--color-primary)' }}>
                ₹{Number(order.total_amount).toFixed(2)}
              </span>
            </div>
          )}
        </Card>

        <div style={{ padding: 16 }}>
          {error ? <p style={{ color: 'var(--color-danger)', fontSize: 13, marginBottom: 12 }}>{error}</p> : null}

          {canPayOnline && (
            <Button title="Pay Online" onClick={handlePayOnline} loading={payingOnline} />
          )}
          {order.status === 'billed' && (
            <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--color-text-secondary)', marginTop: 12 }}>
              Or pay cash at the counter — the shop will mark it paid.
            </p>
          )}
          {order.status === 'paid' && (
            <div style={{ backgroundColor: 'var(--color-success-light)', borderRadius: 12, padding: 16, textAlign: 'center' }}>
              <p style={{ color: 'var(--color-success)', fontWeight: 700, margin: 0 }}>Paid ✓</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
