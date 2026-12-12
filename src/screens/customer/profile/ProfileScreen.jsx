import React, { useState } from 'react';
import TopBar from '../../../components/TopBar';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { updateMe } from '../../../api/auth';
import { getErrorMessage } from '../../../api/errors';
import { useAuth } from '../../../context/AuthContext';
import { useCart } from '../../../context/CartContext';
import styles from '../Buyer.module.css';

export default function ProfileScreen() {
  const { user, logout, refreshUser } = useAuth();
  const { clearCart } = useCart();
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSave = async () => {
    setError('');
    setMessage('');
    setSaving(true);
    try {
      await updateMe({ name: name.trim() || null });
      await refreshUser();
      setMessage('Saved');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save your name.'));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    clearCart();
    logout();
  };

  return (
    <div className={styles.screen}>
      <TopBar title="Profile" />
      <div className={styles.content}>
        <Card>
          <p className={styles.meta}>Phone number</p>
          <p className={styles.title}>{user?.phone_number}</p>
        </Card>
        <Card>
          <Input label="Your name (shown to shops)" value={name} onChange={setName} placeholder="Your name" maxLength={100} />
          {error ? <p className={styles.error} style={{ marginBottom: 12 }}>{error}</p> : null}
          {message ? <p className={styles.info} style={{ marginBottom: 12 }}>{message}</p> : null}
          <Button title="Save" onClick={handleSave} loading={saving} />
        </Card>
        <Button title="Log out" variant="outline" onClick={handleLogout} />
      </div>
    </div>
  );
}
