import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Badge from '../../components/Badge';
import LoadingView from '../../components/LoadingView';
import LoadError from '../../components/LoadError';
import { listUsers, setUserBlocked } from '../../api/admin';
import { getErrorMessage } from '../../api/errors';
import { ListFooter, PageTitle, ROLE_LABEL, dateOnly, money, useDebounced } from './common';
import styles from './Admin.module.css';

const PAGE = 20;
const ROLE_TABS = [
  ['', 'Everyone'],
  ['buyer', 'Customers'],
  ['seller', 'Shop owners'],
  ['admin', 'Admins'],
];

export default function AdminUsersScreen() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const role = params.get('role') || '';
  const blocked = params.get('blocked') || '';
  const [search, setSearch] = useState(params.get('q') || '');
  const q = useDebounced(search.trim());
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await listUsers({ q, role, blocked, limit: PAGE, offset: 0 }));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load people.'));
    }
  }, [q, role, blocked]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const next = await listUsers({ q, role, blocked, limit: PAGE, offset: data.items.length });
      setData((d) => ({ ...next, items: [...d.items, ...next.items] }));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load more people.'));
    } finally {
      setLoadingMore(false);
    }
  };

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const toggleBlocked = async (u) => {
    const blocking = !u.is_blocked;
    const who = u.name ? `${u.name} (${u.phone_number})` : u.phone_number;
    const question = blocking
      ? `Block ${who}? They'll be logged out and won't be able to log in.`
      : `Unblock ${who}? They'll be able to log in again.`;
    if (busyId || !window.confirm(question)) return;
    setBusyId(u.id);
    setMessage(null);
    try {
      const updated = await setUserBlocked(u.id, blocking);
      setData((d) => ({ ...d, items: d.items.map((x) => (x.id === u.id ? updated : x)) }));
      setMessage({ tone: 'ok', text: `${who} ${blocking ? 'blocked' : 'unblocked'}.` });
    } catch (err) {
      setMessage({ tone: 'err', text: getErrorMessage(err, 'Could not update this account.') });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageTitle title="People" subtitle="Customers, shop owners and admins. Block an account to log it out and stop it logging in." />
      <div className={styles.filters}>
        <div className={styles.chips}>
          {ROLE_TABS.map(([value, label]) => (
            <button key={value} className={[styles.chip, role === value ? styles.active : ''].join(' ')} onClick={() => setParam('role', value)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.filters}>
        <input className={styles.search} placeholder="Search name, phone or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className={styles.select} value={blocked} onChange={(e) => setParam('blocked', e.target.value)} aria-label="Account status">
          <option value="">Any status</option>
          <option value="false">Active</option>
          <option value="true">Blocked</option>
        </select>
      </div>
      {message ? <div className={[styles.notice, styles[message.tone]].join(' ')}>{message.text}</div> : null}

      {error && !data ? (
        <LoadError message={error} onRetry={load} />
      ) : !data ? (
        <LoadingView />
      ) : data.items.length === 0 ? (
        <div className={styles.tableWrap}>
          <p className={styles.empty}>No one matches these filters.</p>
        </div>
      ) : (
        <>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Activity</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.items.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.name || '—'}</strong>
                      <span className={styles.sub}>{u.phone_number}</span>
                      {u.email ? <span className={styles.sub}>{u.email}</span> : null}
                    </td>
                    <td className={styles.nowrap}>{ROLE_LABEL[u.role] || u.role}</td>
                    <td>
                      {u.role === 'buyer' ? (
                        <button className={styles.linkBtn} onClick={() => navigate(`/admin/orders?buyer_id=${u.id}&buyer=${encodeURIComponent(u.name || u.phone_number)}`)}>
                          {u.order_count} order{u.order_count === 1 ? '' : 's'} · {money(u.spent)} spent
                        </button>
                      ) : u.role === 'seller' ? (
                        u.shop ? (
                          <button className={styles.linkBtn} onClick={() => navigate(`/admin/shops/${u.shop.id}`)}>
                            {u.shop.shop_name}
                            {u.shop.is_active ? '' : ' (paused)'}
                          </button>
                        ) : (
                          <span className={styles.sub}>No shop yet</span>
                        )
                      ) : (
                        <span className={styles.sub}>—</span>
                      )}
                    </td>
                    <td className={styles.nowrap}>{dateOnly(u.created_at)}</td>
                    <td>
                      <Badge label={u.is_blocked ? 'Blocked' : u.is_verified ? 'Active' : 'Not verified'} variant={u.is_blocked ? 'danger' : u.is_verified ? 'success' : 'muted'} />
                    </td>
                    <td className={styles.num}>
                      {u.role === 'admin' ? null : (
                        <button
                          className={[styles.smallBtn, u.is_blocked ? styles.ok : styles.danger].join(' ')}
                          onClick={() => toggleBlocked(u)}
                          disabled={busyId === u.id}
                        >
                          {u.is_blocked ? 'Unblock' : 'Block'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {error ? <div className={[styles.notice, styles.err].join(' ')}>{error}</div> : null}
          <ListFooter shown={data.items.length} total={data.total} hasMore={data.has_more} loadingMore={loadingMore} onMore={loadMore} noun="people" />
        </>
      )}
    </>
  );
}
