import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { verifyOtp, requestOtp } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import styles from './AuthScreens.module.css';

export default function OtpVerifyScreen() {
  const location = useLocation();
  const navigate = useNavigate();
  const phoneNumber = location.state?.phoneNumber;
  const { login } = useAuth();

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  if (!phoneNumber) {
    navigate('/', { replace: true });
    return null;
  }

  const handleVerify = async () => {
    setError('');
    if (otp.trim().length < 4) {
      setError('Enter the OTP you received');
      return;
    }
    setLoading(true);
    try {
      const { access_token } = await verifyOtp(phoneNumber, otp.trim());
      if (location.state?.prospectId) {
        localStorage.setItem('onboarding_prospect_id', location.state.prospectId);
        localStorage.setItem('onboarding_prospect_data', JSON.stringify(location.state.prospectData || {}));
      }
      await login(access_token);
      // AppRoutes reacts to the auth state change automatically —
      // no manual navigation needed here.
    } catch (err) {
      setError(err?.response?.data?.detail || 'Invalid or expired OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setInfo('');
    setResending(true);
    try {
      await requestOtp(phoneNumber, 'seller');
      setInfo('OTP resent');
    } catch (err) {
      setError('Could not resend OTP');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.form}>
        <h1 className={styles.title}>Enter OTP</h1>
        <p className={styles.subtitle}>Sent to {phoneNumber}</p>

        <Input
          label="6-digit code"
          value={otp}
          onChange={setOtp}
          placeholder="123456"
          inputMode="numeric"
          maxLength={6}
        />
        {error ? <p className={styles.error}>{error}</p> : null}
        {info ? <p className={styles.info}>{info}</p> : null}
        <Button title="Verify & Continue" onClick={handleVerify} loading={loading} />
        <div className={styles.spacer} />
        <Button title="Resend OTP" onClick={handleResend} variant="outline" loading={resending} />
      </div>
    </div>
  );
}
