import React, { useState, useEffect, useCallback } from 'react';
import { IoWalletOutline } from 'react-icons/io5';
import TopBar from '../../components/TopBar';
import Card from '../../components/Card';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import LoadingView from '../../components/LoadingView';
import { getExpenseTrack } from '../../api/ledger';
import LoadError from '../../components/LoadError';
import { getErrorMessage } from '../../api/errors';
import styles from './Buyer.module.css';

const PAGE_SIZE = 20;

export default function ExpenseTrackScreen() {
  const [entries, setEntries] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await getExpenseTrack({ limit: PAGE_SIZE, offset: 0 });
      setEntries(data.items);
      setHasMore(data.has_more);
      setTotalAmount(data.total_amount);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load your spending.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const data = await getExpenseTrack({ limit: PAGE_SIZE, offset: entries.length });
      setEntries((prev) => [...prev, ...data.items]);
      setHasMore(data.has_more);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load more.'));
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingView />;

  return (
    <div className={styles.screen}>
      <TopBar title="Your Spending" />
      <div className="screen-scroll">
        <Card style={{ margin: 16, marginBottom: 8, backgroundColor: 'var(--color-primary)', borderColor: 'var(--color-primary)' }}>
          <p style={{ fontSize: 13, color: '#fff', opacity: 0.85, fontWeight: 600, margin: 0 }}>Total Spent</p>
          <p style={{ fontSize: 32, fontWeight: 800, color: '#fff', margin: '4px 0 0' }}>₹{totalAmount.toFixed(2)}</p>
        </Card>

        <div className={styles.list}>
          {loadError && entries.length === 0 ? (
          <LoadError message={loadError} onRetry={load} />
        ) : entries.length === 0 ? (
            <EmptyState Icon={IoWalletOutline} title="No purchases yet" subtitle="Orders you complete will show up here." />
          ) : (
            <>
              {entries.map((item) => (
                <Card key={item.id} className={styles.orderHistoryCard}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <p style={{ margin: 0, fontWeight: 600 }}>{item.description || 'Purchase'}</p>
                      <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--color-text-secondary)' }}>
                        {new Date(item.transaction_date).toLocaleDateString()}
                      </p>
                    </div>
                    <span style={{ fontWeight: 700, color: 'var(--color-danger)' }}>−₹{Number(item.amount).toFixed(2)}</span>
                  </div>
                </Card>
              ))}
              {hasMore && <Button title="Load More" onClick={loadMore} loading={loadingMore} variant="outline" />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
