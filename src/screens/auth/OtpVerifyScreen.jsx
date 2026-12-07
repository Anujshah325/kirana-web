import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { verifyOtp, requestOtp } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import styles from './AuthScreens.module.css';
import { getErrorMessage } from '../../api/errors';

export default function OtpVerifyScreen() {
  const location = useLocation();
  const navigate = useNavigate();
  const phoneNumber = location.state?.phoneNumber;
  const email = location.state?.email;
  const { login } = useAuth();

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  // Where the backend actually sent the code (masked). For an existing
  // account it's the email on file, which may differ from what was typed.
  const [sentTo, setSentTo] = useState(location.state?.sentTo || '');

  if (!phoneNumber) {
    return <Navigate to="/" replace />;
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
      if (location.state?.returnTo) {
        navigate(location.state.returnTo, { replace: true });
      }
      // AppRoutes reacts to the auth state change automatically when no returnTo is specified
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid or expired OTP.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setInfo('');
    setError('');
    setResending(true);
    try {
      const res = await requestOtp(phoneNumber, location.state?.role || 'seller', email);
      if (res?.destination) setSentTo(res.destination);
      setInfo('OTP resent');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not resend OTP'));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.form}>
        <h1 className={styles.title}>Enter OTP</h1>
        <p className={styles.subtitle}>Sent to {sentTo || email || phoneNumber}{sentTo || email ? ` (Phone: ${phoneNumber})` : ''}</p>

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
