import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import LoadingView from '../../components/LoadingView';
import LoadError from '../../components/LoadError';
import { getShop, setShopActive, setUserBlocked } from '../../api/admin';
import { getErrorMessage } from '../../api/errors';
import { OrderStatusBadge, PageTitle, Stat, dateOnly, dateTime, money, shortId } from './common';
import styles from './Admin.module.css';

export default function AdminShopDetailScreen() {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const [shop, setShop] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState(null); // { tone, text }
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    setLoadError('');
    try {
      setShop(await getShop(shopId));
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load this shop.'));
    }
  }, [shopId]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleActive = async () => {
    const pausing = shop.is_active;
    const question = pausing
      ? `Pause "${shop.shop_name}"? Customers won't be able to place new orders until you resume it. Orders already placed can still be completed.`
      : `Resume "${shop.shop_name}"? Customers will be able to order again.`;
    if (busy || !window.confirm(question)) return;
    setBusy('shop');
    setMessage(null);
    try {
      setShop(await setShopActive(shop.id, !pausing));
      setMessage({ tone: 'ok', text: pausing ? 'Shop paused. Customers can no longer place new orders.' : 'Shop resumed. Customers can order again.' });
    } catch (err) {
      setMessage({ tone: 'err', text: getErrorMessage(err, 'Could not update the shop.') });
    } finally {
      setBusy('');
    }
  };

  const toggleOwnerBlocked = async () => {
    const owner = shop.owner;
    const blocking = !owner.is_blocked;
    const question = blocking
      ? `Block the owner (${owner.phone_number})? They'll be logged out and won't be able to log in.`
      : `Unblock the owner (${owner.phone_number})? They'll be able to log in again.`;
    if (busy || !window.confirm(question)) return;
    setBusy('owner');
    setMessage(null);
    try {
      await setUserBlocked(owner.id, blocking);
      await load();
      setMessage({ tone: 'ok', text: blocking ? 'Owner blocked.' : 'Owner unblocked.' });
    } catch (err) {
      setMessage({ tone: 'err', text: getErrorMessage(err, 'Could not update the owner.') });
    } finally {
      setBusy('');
    }
  };

  if (loadError && !shop) return <LoadError message={loadError} onRetry={load} />;
  if (!shop) return <LoadingView />;

  return (
    <>
      <button className={styles.back} onClick={() => navigate('/admin/shops')}>
        ← All shops
      </button>
      <PageTitle title={shop.shop_name} subtitle={shop.address || 'No address'}>
        <Badge label={shop.is_active ? 'Active' : 'Paused'} variant={shop.is_active ? 'success' : 'danger'} />
      </PageTitle>

      {!shop.is_active ? (
        <div className={[styles.notice, styles.warn].join(' ')}>This shop is paused: customers can see it but can't place new orders.</div>
      ) : null}
      {message ? <div className={[styles.notice, styles[message.tone]].join(' ')}>{message.text}</div> : null}

      <div className={styles.stats}>
        <Stat label="Sales" value={money(shop.sales_total)} tone="money" />
        <Stat label="Orders" value={shop.order_count} hint={`${shop.open_orders} open`} />
        <Stat label="Products" value={shop.product_count} />
      </div>

      <div className={styles.grid2}>
        <section className={styles.panel}>
          <h2>Shop</h2>
          <dl className={styles.facts}>
            <dt>Category</dt>
            <dd>{shop.category || '—'}</dd>
            <dt>GST number</dt>
            <dd>{shop.gst_number || '—'}</dd>
            <dt>Joined</dt>
            <dd>{dateOnly(shop.created_at)}</dd>
          </dl>
          <div style={{ marginTop: 16 }}>
            <Button
              title={shop.is_active ? 'Pause shop' : 'Resume shop'}
              variant={shop.is_active ? 'danger' : 'primary'}
              onClick={toggleActive}
              loading={busy === 'shop'}
            />
          </div>
        </section>

        <section className={styles.panel}>
          <h2>Owner</h2>
          {shop.owner ? (
            <>
              <dl className={styles.facts}>
                <dt>Name</dt>
                <dd>{shop.owner.name || '—'}</dd>
                <dt>Phone</dt>
                <dd>{shop.owner.phone_number}</dd>
                <dt>Account</dt>
                <dd>
                  <Badge label={shop.owner.is_blocked ? 'Blocked' : 'Active'} variant={shop.owner.is_blocked ? 'danger' : 'success'} />
                </dd>
              </dl>
              <div style={{ marginTop: 16 }}>
                <Button
                  title={shop.owner.is_blocked ? 'Unblock owner' : 'Block owner'}
                  variant="outline"
                  onClick={toggleOwnerBlocked}
                  loading={busy === 'owner'}
                />
              </div>
            </>
          ) : (
            <p className={styles.empty}>Owner account not found.</p>
          )}
        </section>
      </div>

      <section className={styles.panel}>
        <PageTitle title="Latest orders">
          <button className={styles.linkBtn} onClick={() => navigate(`/admin/orders?shop_id=${shop.id}&shop=${encodeURIComponent(shop.shop_name)}`)}>
            See all orders →
          </button>
        </PageTitle>
        {shop.recent_orders.length === 0 ? (
          <p className={styles.empty}>No orders yet.</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th className={styles.num}>Total</th>
                  <th>Placed</th>
                </tr>
              </thead>
              <tbody>
                {shop.recent_orders.map((o) => (
                  <tr key={o.id} className={styles.clickable} onClick={() => navigate(`/admin/orders/${o.id}`)}>
                    <td className={styles.nowrap}>{shortId(o.id)}</td>
                    <td>
                      {o.buyer_name || 'Customer'}
                      <span className={styles.sub}>{o.buyer_phone}</span>
                    </td>
                    <td>
                      <OrderStatusBadge status={o.status} />
                    </td>
                    <td className={styles.num}>{money(o.total_amount)}</td>
                    <td className={styles.nowrap}>{dateTime(o.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
