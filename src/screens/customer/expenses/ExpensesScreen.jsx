import React, { useCallback, useEffect, useState } from 'react';
import { IoMicOutline, IoStopCircleOutline, IoWalletOutline } from 'react-icons/io5';
import TopBar from '../../../components/TopBar';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import EmptyState from '../../../components/EmptyState';
import LoadError from '../../../components/LoadError';
import LoadingView from '../../../components/LoadingView';
import { listExpenses, logExpense, logVoiceExpense } from '../../../api/customer/ledger';
import { getErrorMessage } from '../../../api/errors';
import { useVoiceRecorder } from '../../../hooks/useVoiceRecorder';
import styles from '../Buyer.module.css';

const PAGE_SIZE = 20;
const SOURCE_LABEL = {
  order: 'Shop order',
  voice_log: 'Voice note',
  bill_ocr: 'Paper bill',
  shadow_ledger: 'Logged by a shop',
  manual: 'Added by you',
};

function formatDate(value) {
  // The API sends naive UTC timestamps.
  const d = new Date(/Z|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}Z`);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function ExpensesScreen() {
  const recorder = useVoiceRecorder();
  const [entries, setEntries] = useState([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [voiceBusy, setVoiceBusy] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState('');
  const [voiceError, setVoiceError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await listExpenses({ limit: PAGE_SIZE, offset: 0 });
      setEntries(data.items);
      setHasMore(data.has_more);
      setTotal(data.total_amount);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load your spending.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const data = await listExpenses({ limit: PAGE_SIZE, offset: entries.length });
      setEntries((prev) => [...prev, ...data.items]);
      setHasMore(data.has_more);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load more.'));
    } finally {
      setLoadingMore(false);
    }
  };

  const handleSave = async () => {
    setFormError('');
    const value = parseFloat(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setFormError('Enter an amount greater than 0');
      return;
    }
    setSaving(true);
    try {
      await logExpense({ amount: Math.round(value * 100) / 100, description: description.trim(), category: category.trim() });
      setAmount('');
      setDescription('');
      setCategory('');
      setShowForm(false);
      await load();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not save this expense.'));
    } finally {
      setSaving(false);
    }
  };

  const toggleVoice = async () => {
    setVoiceError('');
    setVoiceMessage('');
    if (!recorder.recording) {
      await recorder.start();
      return;
    }
    const blob = await recorder.stop();
    if (!blob) {
      setVoiceError("Didn't catch anything. Please try again.");
      return;
    }
    setVoiceBusy(true);
    try {
      const result = await logVoiceExpense(blob);
      setVoiceMessage(`Added ₹${Number(result.amount).toFixed(2)} — ${result.description}`);
      await load();
    } catch (err) {
      // 422 = no amount heard, 502 = speech service unavailable
      setVoiceError(getErrorMessage(err, 'Could not log that voice note.'));
    } finally {
      setVoiceBusy(false);
    }
  };

  return (
    <div className={styles.screen}>
      <TopBar title="Your Spending" />
      <div className={styles.content}>
        <Card className={styles.totalCard}>
          <p className={styles.totalLabel}>Total spent</p>
          <p className={styles.totalValue}>₹{Number(total).toFixed(2)}</p>
        </Card>

        <Card>
          <div className={styles.row}>
            <div className={styles.grow}>
              <p className={styles.title}>Log by voice</p>
              <p className={styles.meta}>
                {recorder.recording
                  ? 'Listening… tap stop when done.'
                  : voiceBusy
                  ? 'Adding it…'
                  : 'e.g. "Bought vegetables for 120 rupees"'}
              </p>
            </div>
            <button
              type="button"
              className={[styles.addBtn, recorder.recording ? styles.micActive : ''].join(' ')}
              onClick={toggleVoice}
              disabled={voiceBusy}
              aria-label={recorder.recording ? 'Stop recording' : 'Record a spending note'}
            >
              {recorder.recording ? <IoStopCircleOutline size={22} /> : <IoMicOutline size={22} />}
            </button>
          </div>
          {voiceMessage ? <p className={styles.info} style={{ marginTop: 8 }}>{voiceMessage}</p> : null}
          {recorder.error || voiceError ? <p className={styles.error} style={{ marginTop: 8 }}>{recorder.error || voiceError}</p> : null}
        </Card>

        {showForm ? (
          <Card>
            <Input label="Amount (₹)" value={amount} onChange={setAmount} placeholder="120" inputMode="decimal" />
            <Input label="What was it for? (optional)" value={description} onChange={setDescription} placeholder="Vegetables" maxLength={500} />
            <Input label="Category (optional)" value={category} onChange={setCategory} placeholder="Groceries" maxLength={100} />
            {formError ? <p className={styles.error} style={{ marginBottom: 12 }}>{formError}</p> : null}
            <Button title="Save expense" onClick={handleSave} loading={saving} />
            <button className={styles.linkButton} onClick={() => setShowForm(false)}>Cancel</button>
          </Card>
        ) : (
          <Button title="+ Add an expense" variant="outline" onClick={() => setShowForm(true)} />
        )}

        <p className={styles.sectionTitle}>History</p>
        {loading ? (
          <LoadingView />
        ) : loadError && entries.length === 0 ? (
          <LoadError message={loadError} onRetry={load} />
        ) : entries.length === 0 ? (
          <EmptyState Icon={IoWalletOutline} title="No spending yet" subtitle="Paid orders and expenses you add show up here." />
        ) : (
          <>
            {entries.map((entry) => (
              <Card key={entry.id}>
                <div className={styles.row}>
                  <div className={styles.grow}>
                    <p className={styles.title}>{entry.description || entry.category || 'Expense'}</p>
                    <p className={styles.meta}>
                      {[SOURCE_LABEL[entry.source] || entry.source, entry.counterparty_name, formatDate(entry.transaction_date)]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <span className={styles.price} style={{ color: 'var(--color-danger)' }}>
                    −₹{Number(entry.amount).toFixed(2)}
                  </span>
                </div>
              </Card>
            ))}
            {loadError ? <p className={styles.error}>{loadError}</p> : null}
            {hasMore ? <Button title="Load more" variant="outline" onClick={loadMore} loading={loadingMore} /> : null}
          </>
        )}
      </div>
    </div>
  );
}
