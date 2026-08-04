import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { requestOtp } from '../../api/auth';
import styles from './AuthScreens.module.css';

export default function PhoneEntryScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const [phone, setPhone] = useState(location.state?.prefillPhone || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleContinue = async () => {
    setError('');
    const trimmed = phone.trim();
    if (trimmed.length < 10) {
      setError('Enter a valid phone number');
      return;
    }
    const phoneNumber = trimmed.startsWith('+') ? trimmed : `+91${trimmed}`;
    setLoading(true);
    try {
      await requestOtp(phoneNumber, 'seller');
      navigate('/verify-otp', { state: { phoneNumber } });
    } catch (err) {
      setError(err?.response?.data?.detail || 'Could not send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.form}>
        <p className={styles.brand}>Smart Local Commerce</p>
        <h1 className={styles.title}>Seller Login</h1>
        <p className={styles.subtitle}>Enter your shop's phone number to get started.</p>

        <div style={{
          background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
          borderRadius: '12px',
          padding: '16px',
          marginBottom: '24px',
          color: '#ffffff',
          cursor: 'pointer',
          boxShadow: '0 6px 16px rgba(79, 70, 229, 0.25)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          transition: 'transform 0.2s'
        }} onClick={() => navigate('/')}>
          <div>
            <h3 style={{ margin: '0 0 4px', fontSize: '16px', fontWeight: '600', color: '#fff' }}>⚡ AI Store Onboarding</h3>
            <p style={{ margin: 0, fontSize: '12px', color: 'rgba(255,255,255,0.85)' }}>Pre-onboard via Voice Dictation or Signboard Scan</p>
          </div>
          <span style={{ fontSize: '20px' }}>➔</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', margin: '20px 0', color: '#888', fontSize: '12px', fontWeight: '600' }}>
          <div style={{ flex: 1, height: '1px', background: '#ddd' }} />
          <span style={{ padding: '0 10px' }}>OR LOGIN VIA PHONE</span>
          <div style={{ flex: 1, height: '1px', background: '#ddd' }} />
        </div>

        <Input
          label="Phone number"
          value={phone}
          onChange={setPhone}
          placeholder="98765 43210"
          inputMode="tel"
          maxLength={13}
        />
        {error ? <p className={styles.error}>{error}</p> : null}
        <Button title="Send OTP" onClick={handleContinue} loading={loading} />
      </div>
    </div>
  );
}
