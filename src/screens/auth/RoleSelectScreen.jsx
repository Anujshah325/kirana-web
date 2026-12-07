import React from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/Button';
import styles from './AuthScreens.module.css';

export default function RoleSelectScreen() {
  const navigate = useNavigate();

  return (
    <div className={styles.container}>
      <div className={styles.form}>
        <p className={styles.brand}>Smart Local Commerce</p>
        <h1 className={styles.title}>Welcome</h1>
        <p className={styles.subtitle}>Are you shopping, or running a shop?</p>

        <Button title="I'm a Buyer" onClick={() => navigate('/phone-entry', { state: { role: 'buyer' } })} />
        <div style={{ height: 12 }} />
        <Button
          title="I'm a Seller"
          onClick={() => navigate('/seller-onboarding')}
          variant="outline"
        />
      </div>
    </div>
  );
}
