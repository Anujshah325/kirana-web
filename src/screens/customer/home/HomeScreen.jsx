import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import { getShopByQr } from '../../../api/customer/shops';
import { FiMaximize, FiCameraOff } from 'react-icons/fi';
import { Scanner } from '@yudiel/react-qr-scanner';
import { getErrorMessage } from '../../../api/errors';
import styles from './Home.module.css';

// A shop QR may hold the bare signed token or a link ending in
// /shop/{token}; accept both.
function extractShopToken(text) {
  const match = (text || '').match(/\/shop\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]) : (text || '').trim();
}

export default function HomeScreen() {
  const navigate = useNavigate();
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isScanning, setIsScanning] = useState(false);

  const handleEnterShop = async (overrideToken) => {
    const tokenToUse = extractShopToken(typeof overrideToken === 'string' ? overrideToken : token);
    setError('');
    if (!tokenToUse.trim()) {
      setError('Please enter a valid shop QR token');
      return;
    }
    setLoading(true);
    try {
      const shop = await getShopByQr(tokenToUse.trim());
      // The URL carries the QR token, so the shop page survives a reload.
      navigate(`/shop/${encodeURIComponent(tokenToUse)}`, { state: { shop } });
    } catch (err) {
      setError(getErrorMessage(err, 'Shop not found. Check the token.'));
    } finally {
      setLoading(false);
    }
  };

  const handleScan = (result) => {
    if (result && result.length > 0) {
      const scannedToken = result[0].rawValue;
      if (scannedToken) {
        setToken(scannedToken);
        setIsScanning(false);
        handleEnterShop(scannedToken);
      }
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>Smart Local Commerce</h1>
        <p>Buy from your local stores instantly.</p>
      </div>

      <div className={styles.scannerCard}>
        {isScanning ? (
          <div style={{ borderRadius: 'var(--radius-lg)', overflow: 'hidden', marginBottom: '16px', position: 'relative' }}>
            <Scanner onScan={handleScan} />
            <button 
              onClick={() => setIsScanning(false)}
              style={{
                position: 'absolute', top: 10, right: 10, 
                background: 'rgba(0,0,0,0.5)', border: 'none', 
                borderRadius: '50%', width: 40, height: 40, 
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', zIndex: 10
              }}
            >
              <FiCameraOff color="#fff" size={20} />
            </button>
          </div>
        ) : (
          <div className={styles.iconWrapper} onClick={() => setIsScanning(true)} style={{ cursor: 'pointer' }}>
            <FiMaximize size={48} color="var(--primary)" />
          </div>
        )}
        
        <h2>{isScanning ? 'Scanning...' : 'Scan Shop QR'}</h2>
        <p>Scan the QR code at the counter, or enter the token manually below.</p>
        
        <div className={styles.inputGroup}>
          <Input
            value={token}
            onChange={setToken}
            placeholder="Shop Token (e.g. eyJ...)"
          />
          {error && <p className={styles.error}>{error}</p>}
          <Button title="Enter Shop" onClick={handleEnterShop} loading={loading} />
        </div>
      </div>
    </div>
  );
}
