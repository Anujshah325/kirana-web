import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LoadingView from '../../components/LoadingView';
import LoadError from '../../components/LoadError';
import { getOverview } from '../../api/admin';
import { getErrorMessage } from '../../api/errors';
import { ORDER_STATUS, OrderStatusBadge, PageTitle, Stat, dateTime, money, shortId } from './common';
import styles from './Admin.module.css';

export default function AdminOverviewScreen() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await getOverview());
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load the overview.'));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error && !data) return <LoadError message={error} onRetry={load} />;
  if (!data) return <LoadingView />;

  const open = data.orders_by_status.pending + data.orders_by_status.fulfilling + data.orders_by_status.billed;

  return (
    <>
      <PageTitle title="Overview" subtitle="Everything happening on Kirana right now.">
        <button className={styles.smallBtn} onClick={load}>
          Refresh
        </button>
      </PageTitle>

      <div className={styles.stats}>
        <Stat label="Sales today" value={money(data.sales_today)} hint="Paid orders placed today" tone="money" />
        <Stat label="Sales, last 7 days" value={money(data.sales_7d)} tone="money" />
        <Stat label="Sales, last 30 days" value={money(data.sales_30d)} tone="money" />
        <Stat label="Sales, all time" value={money(data.sales_all_time)} tone="money" />
        <Stat label="Shops" value={data.shops} hint={data.paused_shops ? `${data.paused_shops} paused` : 'All active'} />
        <Stat label="Shop owners" value={data.shop_owners} />
        <Stat label="Customers" value={data.customers} hint={`${data.new_users_7d} new sign-ups in 7 days`} />
        <Stat label="Orders" value={data.orders} hint={`${open} open right now`} />
        <Stat label="Blocked accounts" value={data.blocked_users} tone={data.blocked_users ? 'alert' : undefined} />
      </div>

      <section className={styles.panel}>
        <h2>Orders by status</h2>
        <div className={styles.chips}>
          {Object.entries(ORDER_STATUS).map(([status, s]) => (
            <button key={status} className={styles.chip} onClick={() => navigate(`/admin/orders?status=${status}`)}>
              {s.label}
              <b>{data.orders_by_status[status] ?? 0}</b>
            </button>
          ))}
        </div>
      </section>

      <section className={styles.panel}>
        <h2>Latest orders</h2>
        {data.recent_orders.length === 0 ? (
          <p className={styles.empty}>No orders yet.</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Shop</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th className={styles.num}>Total</th>
                  <th>Placed</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_orders.map((o) => (
                  <tr key={o.id} className={styles.clickable} onClick={() => navigate(`/admin/orders/${o.id}`)}>
                    <td className={styles.nowrap}>{shortId(o.id)}</td>
                    <td>{o.shop_name || '—'}</td>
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
