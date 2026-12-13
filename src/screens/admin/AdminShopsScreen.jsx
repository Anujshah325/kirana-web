import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Badge from '../../components/Badge';
import LoadingView from '../../components/LoadingView';
import LoadError from '../../components/LoadError';
import { listShops } from '../../api/admin';
import { getErrorMessage } from '../../api/errors';
import { ListFooter, PageTitle, dateOnly, money, useDebounced } from './common';
import styles from './Admin.module.css';

const PAGE = 20;

export default function AdminShopsScreen() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const [search, setSearch] = useState(params.get('q') || '');
  const q = useDebounced(search.trim());
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await listShops({ q, status, limit: PAGE, offset: 0 }));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load shops.'));
    }
  }, [q, status]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const next = await listShops({ q, status, limit: PAGE, offset: data.items.length });
      setData((d) => ({ ...next, items: [...d.items, ...next.items] }));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load more shops.'));
    } finally {
      setLoadingMore(false);
    }
  };

  const setStatus = (value) => {
    const next = new URLSearchParams(params);
    if (value) next.set('status', value);
    else next.delete('status');
    setParams(next, { replace: true });
  };

  return (
    <>
      <PageTitle title="Shops" subtitle="Every shop on Kirana. Open one to pause it or see its orders." />
      <div className={styles.filters}>
        <input
          className={styles.search}
          placeholder="Search shop name, address, owner name or phone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className={styles.select} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Shop status">
          <option value="">All shops</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
        </select>
      </div>

      {error && !data ? (
        <LoadError message={error} onRetry={load} />
      ) : !data ? (
        <LoadingView />
      ) : data.items.length === 0 ? (
        <div className={styles.tableWrap}>
          <p className={styles.empty}>{q || status ? 'No shops match these filters.' : 'No shops yet.'}</p>
        </div>
      ) : (
        <>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Shop</th>
                  <th>Owner</th>
                  <th className={styles.num}>Products</th>
                  <th className={styles.num}>Orders</th>
                  <th className={styles.num}>Sales</th>
                  <th>Status</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((s) => (
                  <tr key={s.id} className={styles.clickable} onClick={() => navigate(`/admin/shops/${s.id}`)}>
                    <td>
                      <strong>{s.shop_name}</strong>
                      <span className={styles.sub}>{s.address || 'No address'}</span>
                    </td>
                    <td>
                      {s.owner?.name || '—'}
                      <span className={styles.sub}>{s.owner?.phone_number}</span>
                    </td>
                    <td className={styles.num}>{s.product_count}</td>
                    <td className={styles.num}>
                      {s.order_count}
                      {s.open_orders ? <span className={styles.sub}>{s.open_orders} open</span> : null}
                    </td>
                    <td className={styles.num}>{money(s.sales_total)}</td>
                    <td>
                      <Badge label={s.is_active ? 'Active' : 'Paused'} variant={s.is_active ? 'success' : 'danger'} />
                    </td>
                    <td className={styles.nowrap}>{dateOnly(s.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {error ? <div className={[styles.notice, styles.err].join(' ')}>{error}</div> : null}
          <ListFooter shown={data.items.length} total={data.total} hasMore={data.has_more} loadingMore={loadingMore} onMore={loadMore} noun="shops" />
        </>
      )}
    </>
  );
}
