import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { IoBarChartOutline } from 'react-icons/io5';
import TopBar from '../../components/TopBar';
import Card from '../../components/Card';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import LoadingView from '../../components/LoadingView';
import { getSalesTrack } from '../../api/ledger';
import styles from './Sales.module.css';

const PAGE_SIZE = 20;

export default function SalesTrackScreen() {
  const navigate = useNavigate();
  const [entries, setEntries] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getSalesTrack({ limit: PAGE_SIZE, offset: 0 });
      setEntries(data.items);
      setHasMore(data.has_more);
      setTotalAmount(data.total_amount);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const data = await getSalesTrack({ limit: PAGE_SIZE, offset: entries.length });
      setEntries((prev) => [...prev, ...data.items]);
      setHasMore(data.has_more);
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className={styles.screen}>
      <TopBar title="Sales" />
      <div className="screen-scroll">
        <Card className={styles.summaryCard}>
          <p className={styles.summaryLabel}>Total Revenue</p>
          <p className={styles.summaryValue}>₹{totalAmount.toFixed(2)}</p>
        </Card>

        <div style={{ padding: '0 16px' }}>
          <Button title="+ Log a Sale" onClick={() => navigate('/sales/log')} variant="outline" />
        </div>

        <div className={styles.list}>
          {loading ? (
            <LoadingView />
          ) : entries.length === 0 ? (
            <EmptyState Icon={IoBarChartOutline} title="No sales yet" subtitle="Completed orders will show up here." />
          ) : (
            <>
              {entries.map((item) => (
                <Card key={item.id} className={styles.entryCard}>
                  <div className={styles.entryRow}>
                    <div>
                      <p className={styles.entryDescription}>{item.description || 'Order sale'}</p>
                      <p className={styles.entryDate}>{new Date(item.transaction_date).toLocaleDateString()}</p>
                    </div>
                    <span className={styles.entryAmount}>+₹{Number(item.amount).toFixed(2)}</span>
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
