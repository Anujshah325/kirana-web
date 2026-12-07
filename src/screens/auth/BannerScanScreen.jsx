import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/Button';
import { scanBanner } from '../../api/prospects';
import styles from './BannerScreens.module.css';
import { getErrorMessage } from '../../api/errors';

export default function BannerScanScreen() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError('');
    try {
      const prospect = await scanBanner(file);
      navigate(`/review-banner/${prospect.id}`, { state: { prospect } });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not process banner photo. Please try again.'));
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>Scan Storefront Banner</h1>
        <p className={styles.subtitle}>
          Capture a photo of the shop banner or signboard. AI will automatically extract shop name, address, phone, and GSTIN.
        </p>

        <div className={styles.uploadBox} onClick={() => fileInputRef.current?.click()}>
          <div className={styles.icon}>📸</div>
          <p className={styles.uploadText}>
            {loading ? 'Analyzing with NVIDIA Vision AI...' : 'Click or tap to snap photo'}
          </p>
          <p className={styles.uploadSubtext}>Supports JPG, PNG, WebP (max 8MB)</p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          style={{ display: 'none' }}
          onChange={handleFileSelect}
          disabled={loading}
        />

        {error ? <p className={styles.error}>{error}</p> : null}

        <div className={styles.actions}>
          <Button
            title={loading ? 'Extracting Details...' : 'Select Banner Image'}
            onClick={() => fileInputRef.current?.click()}
            loading={loading}
          />
          <div className={styles.backLink} onClick={() => navigate('/')}>
            ← Return to Standard Phone Login
          </div>
        </div>
      </div>
    </div>
  );
}
