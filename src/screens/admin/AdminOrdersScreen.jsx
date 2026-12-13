import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import LoadingView from '../../components/LoadingView';
import LoadError from '../../components/LoadError';
import { listOrders } from '../../api/admin';
import { getErrorMessage } from '../../api/errors';
import { ListFooter, ORDER_STATUS, OrderStatusBadge, PageTitle, dateTime, money, shortId, useDebounced } from './common';
import styles from './Admin.module.css';

const PAGE = 20;

export default function AdminOrdersScreen() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const shopId = params.get('shop_id') || '';
  const buyerId = params.get('buyer_id') || '';
  const [search, setSearch] = useState(params.get('q') || '');
  const q = useDebounced(search.trim());
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await listOrders({ status, shopId, buyerId, q, limit: PAGE, offset: 0 }));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load orders.'));
    }
  }, [status, shopId, buyerId, q]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const next = await listOrders({ status, shopId, buyerId, q, limit: PAGE, offset: data.items.length });
      setData((d) => ({ ...next, items: [...d.items, ...next.items] }));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load more orders.'));
    } finally {
      setLoadingMore(false);
    }
  };

  const clearParams = (...keys) => {
    const next = new URLSearchParams(params);
    keys.forEach((k) => next.delete(k));
    setParams(next, { replace: true });
  };
  const setStatus = (value) => {
    const next = new URLSearchParams(params);
    if (value) next.set('status', value);
    else next.delete('status');
    setParams(next, { replace: true });
  };

  return (
    <>
      <PageTitle title="Orders" subtitle="All orders across every shop. Open one to see its items or cancel it." />
      <div className={styles.filters}>
        <input className={styles.search} placeholder="Search customer name or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className={styles.select} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Order status">
          <option value="">Any status</option>
          {Object.entries(ORDER_STATUS).map(([value, s]) => (
            <option key={value} value={value}>
              {s.label}
            </option>
          ))}
        </select>
        {shopId ? (
          <span className={styles.filterTag}>
            Shop: {params.get('shop') || 'selected shop'}
            <button aria-label="Clear shop filter" onClick={() => clearParams('shop_id', 'shop')}>
              ×
            </button>
          </span>
        ) : null}
        {buyerId ? (
          <span className={styles.filterTag}>
            Customer: {params.get('buyer') || 'selected customer'}
            <button aria-label="Clear customer filter" onClick={() => clearParams('buyer_id', 'buyer')}>
              ×
            </button>
          </span>
        ) : null}
      </div>

      {error && !data ? (
        <LoadError message={error} onRetry={load} />
      ) : !data ? (
        <LoadingView />
      ) : data.items.length === 0 ? (
        <div className={styles.tableWrap}>
          <p className={styles.empty}>No orders match these filters.</p>
        </div>
      ) : (
        <>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Shop</th>
                  <th>Customer</th>
                  <th className={styles.num}>Items</th>
                  <th>Status</th>
                  <th className={styles.num}>Total</th>
                  <th>Placed</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((o) => (
                  <tr key={o.id} className={styles.clickable} onClick={() => navigate(`/admin/orders/${o.id}`)}>
                    <td className={styles.nowrap}>{shortId(o.id)}</td>
                    <td>{o.shop_name || '—'}</td>
                    <td>
                      {o.buyer_name || 'Customer'}
                      <span className={styles.sub}>{o.buyer_phone}</span>
                    </td>
                    <td className={styles.num}>{o.item_count}</td>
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
          {error ? <div className={[styles.notice, styles.err].join(' ')}>{error}</div> : null}
          <ListFooter shown={data.items.length} total={data.total} hasMore={data.has_more} loadingMore={loadingMore} onMore={loadMore} noun="orders" />
        </>
      )}
    </>
  );
}
