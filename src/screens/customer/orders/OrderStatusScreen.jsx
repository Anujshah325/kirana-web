import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import TopBar from '../../../components/TopBar';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import LoadError from '../../../components/LoadError';
import LoadingView from '../../../components/LoadingView';
import { cancelOrder, getOrder } from '../../../api/customer/orders';
import { confirmOnlinePayment, initiateOnlinePayment } from '../../../api/customer/payments';
import { getErrorMessage, isConflict } from '../../../api/errors';
import { loadRazorpay } from '../../../api/razorpay';
import { ORDER_STATUS_BADGE, ITEM_STATUS_BADGE, LIVE_STATUSES } from './status';
import styles from '../Buyer.module.css';

// The seller updates the order on their side; there's no buyer socket,
// so poll while the order can still change.
const POLL_MS = 5000;

export default function OrderStatusScreen() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [paying, setPaying] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await getOrder(orderId);
      setOrder(data);
      setLoadError('');
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load this order.'));
    }
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  // Once the order is settled (paid or cancelled), an earlier error such as
  // "online payments are not configured" no longer applies, so clear it.
  // Other status changes keep the message (e.g. "the shop started packing").
  const status = order?.status;
  useEffect(() => {
    if (status === 'paid' || status === 'cancelled') setError('');
  }, [status]);

  const isLive = order && LIVE_STATUSES.has(order.status);
  useEffect(() => {
    if (!isLive) return undefined;
    const id = setInterval(load, POLL_MS);
    return () => clearInterval(id);
  }, [isLive, load]);

  const handleCancel = async () => {
    if (cancelling || !window.confirm('Cancel this order?')) return;
    setError('');
    setCancelling(true);
    try {
      setOrder(await cancelOrder(orderId));
    } catch (err) {
      // e.g. the shop started packing a moment ago
      setError(getErrorMessage(err, 'Could not cancel this order.'));
      load();
    } finally {
      setCancelling(false);
    }
  };

  const handlePayOnline = async () => {
    if (paying) return;
    setError('');
    setInfo('');
    setPaying(true);
    try {
      const payment = await initiateOnlinePayment(orderId);
      const Razorpay = await loadRazorpay().catch(() => {
        throw new Error('checkout');
      });
      const rzp = new Razorpay({
        key: payment.key_id,
        amount: payment.amount,
        currency: payment.currency,
        order_id: payment.razorpay_order_id,
        name: 'Order payment',
        description: `Order #${orderId.slice(0, 8)}`,
        // Confirm right away with Razorpay's signed response. If that call
        // fails (e.g. connection drop), the webhook still marks it paid
        // and polling picks it up, so the buyer is never asked to pay twice.
        handler: async (response) => {
          setInfo('Payment received — confirming…');
          try {
            await confirmOnlinePayment(orderId, response);
          } catch {
            setInfo('Payment received. It may take a minute to show as paid.');
          }
          load();
        },
      });
      rzp.on?.('payment.failed', (resp) => {
        setError(resp?.error?.description || 'The payment did not go through. You can try again or pay in cash.');
      });
      rzp.open();
    } catch (err) {
      if (err?.message === 'checkout') {
        setError('The payment window could not be loaded. Check your connection and try again.');
      } else {
        setError(getErrorMessage(err, 'Could not start the online payment.'));
        if (isConflict(err)) load(); // e.g. already paid
      }
    } finally {
      setPaying(false);
    }
  };

  if (!order) {
    return (
      <div className={styles.screen}>
        <TopBar title="Order" onBack={() => navigate('/orders')} />
        {loadError ? <LoadError message={loadError} onRetry={load} /> : <LoadingView />}
      </div>
    );
  }

  const badge = ORDER_STATUS_BADGE[order.status] || { label: order.status, variant: 'muted' };

  return (
    <div className={styles.screen}>
      <TopBar title={`Order #${order.id.slice(0, 8)}`} onBack={() => navigate('/orders')} />
      <div className={styles.content}>
        <Card>
          <div className={styles.row}>
            <span className={styles.title}>Status</span>
            <Badge label={badge.label} variant={badge.variant} />
          </div>
          {order.status === 'pending' ? <p className={styles.meta}>The shop has received your order.</p> : null}
          {order.status === 'fulfilling' ? <p className={styles.meta}>The shop is checking and packing your items.</p> : null}
          {order.status === 'billed' ? <p className={styles.meta}>Your bill is ready. Pay online or in cash at the counter.</p> : null}
        </Card>

        <p className={styles.sectionTitle}>Items</p>
        {order.items.map((item) => {
          const itemBadge = ITEM_STATUS_BADGE[item.status] || { label: item.status, variant: 'muted' };
          return (
            <Card key={item.id}>
              <div className={styles.row}>
                <div className={styles.grow}>
                  <p className={styles.title}>{item.requested_name}</p>
                  <p className={styles.meta}>
                    Qty {item.quantity}
                    {item.unit_price != null ? ` · ₹${Number(item.unit_price).toFixed(2)} each` : ''}
                  </p>
                </div>
                <Badge label={itemBadge.label} variant={itemBadge.variant} />
              </div>
            </Card>
          );
        })}

        {order.total_amount != null ? (
          <Card className={styles.totalCard}>
            <p className={styles.totalLabel}>Total</p>
            <p className={styles.totalValue}>₹{Number(order.total_amount).toFixed(2)}</p>
          </Card>
        ) : null}

        {error ? <p className={styles.error}>{error}</p> : null}
        {info ? <p className={styles.info}>{info}</p> : null}
        {order.status === 'billed' ? <Button title="Pay online" onClick={handlePayOnline} loading={paying} /> : null}
        {order.status === 'paid' ? <p className={styles.info}>Paid ✓ — it's in your Spending.</p> : null}
        {order.status === 'cancelled' ? <p className={styles.meta}>This order was cancelled.</p> : null}
        {order.status === 'pending' ? (
          <Button title="Cancel order" variant="outline" onClick={handleCancel} loading={cancelling} />
        ) : null}
        {loadError ? <p className={styles.error}>{loadError}</p> : null}
      </div>
    </div>
  );
}
