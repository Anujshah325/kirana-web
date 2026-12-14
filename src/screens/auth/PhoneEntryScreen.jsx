import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { requestOtp } from '../../api/auth';
import styles from './AuthScreens.module.css';
import { getErrorMessage } from '../../api/errors';
import { OTP_DELIVERY } from '../../config';

export default function PhoneEntryScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  // Role comes from the page that sent us here; "?as=customer" in the URL
  // keeps it across a reload (navigation state alone can be lost).
  const as = new URLSearchParams(location.search).get('as');
  const role = location.state?.role || (as === 'customer' ? 'buyer' : as === 'admin' ? 'admin' : 'seller');
  const isAdmin = role === 'admin';
  const returnTo = location.state?.returnTo;
  const [phone, setPhone] = useState(location.state?.prefillPhone || '');
  const [email, setEmail] = useState(location.state?.prefillEmail || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // Codes go by email (see OTP_DELIVERY). Only when SMS is set up may
  // customers and admins leave the email blank; sellers always need one.
  const emailRequired = OTP_DELIVERY === 'email' || role === 'seller';

  const handleContinue = async () => {
    setError('');
    const trimmed = phone.trim();
    if (trimmed.length < 10) {
      setError('Enter a valid phone number');
      return;
    }
    const trimmedEmail = email.trim();
    if ((emailRequired || trimmedEmail) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(
        emailRequired
          ? 'Enter a valid email address to receive your login code'
          : 'Enter a valid email address, or leave it blank to get the code by SMS'
      );
      return;
    }
    const phoneNumber = trimmed.startsWith('+') ? trimmed : `+91${trimmed}`;
    setLoading(true);
    try {
      const res = await requestOtp(phoneNumber, role, trimmedEmail || null);
      navigate('/verify-otp', { state: { phoneNumber, email: trimmedEmail || null, sentTo: res?.destination, role, returnTo } });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not send OTP. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.form}>
        <p className={styles.brand}>Smart Local Commerce</p>
        <h1 className={styles.title}>{isAdmin ? 'Admin Login' : role === 'buyer' ? 'Customer Login' : 'Shop Owner Login'}</h1>
        <p className={styles.subtitle}>
          {isAdmin
            ? 'For the Kirana team only. Use the phone number set up for admin access.'
            : role === 'buyer'
            ? 'Enter your mobile number to view orders & settle bills.'
            : "Enter your shop's phone number to get started."}
        </p>

        {role === 'seller' ? (
          <>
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
            }} onClick={() => navigate('/seller-onboarding')}>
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
          </>
        ) : null}

        <Input
          label="Phone number (Identifier)"
          value={phone}
          onChange={setPhone}
          placeholder="98765 43210"
          inputMode="tel"
          maxLength={13}
        />
        <Input
          label={emailRequired ? 'Email (to receive your login code)' : 'Email (optional — leave blank to get the code by SMS)'}
          value={email}
          onChange={setEmail}
          placeholder="yourname@gmail.com"
          inputMode="email"
        />
        {error ? <p className={styles.error}>{error}</p> : null}
        <Button title="Send Verification Code" onClick={handleContinue} loading={loading} />
      </div>
    </div>
  );
}
