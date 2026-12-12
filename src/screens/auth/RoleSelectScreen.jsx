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

        <Button
          title="I'm a Customer — shop from local stores"
          onClick={() => navigate('/phone-entry?as=customer', { state: { role: 'buyer' } })}
        />
        <div style={{ height: 12 }} />
        <Button
          title="I'm a Shop Owner — manage my shop"
          onClick={() => navigate('/seller-onboarding')}
          variant="outline"
        />
      </div>
    </div>
  );
}
