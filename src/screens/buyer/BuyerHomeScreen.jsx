import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IoQrCodeOutline } from 'react-icons/io5';
import TopBar from '../../components/TopBar';
import Button from '../../components/Button';
import QRScanner from '../../components/QRScanner';
import { getShopByQR } from '../../api/shops';
import { useAuth } from '../../context/AuthContext';
import styles from './Buyer.module.css';

// The shop QR encodes a full URL (https://.../shop/{token}), matching
// what a phone's native camera app scans — this in-app scanner just
// needs the token portion out of whatever string jsQR decodes,
// whether that's the full URL or (for an older-format code) a bare
// token.
function extractShopToken(decodedText) {
  const match = decodedText.match(/\/shop\/([^/?#]+)/);
  return match ? match[1] : decodedText;
}

export default function BuyerHomeScreen() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');

  const handleScan = async (decodedText) => {
    setScanning(false);
    setError('');
    const token = extractShopToken(decodedText);
    try {
      await getShopByQR(token); // validate before navigating
      navigate(`/shop/${token}`);
    } catch (err) {
      setError("That QR code doesn't seem to be a valid shop code.");
    }
  };

  if (scanning) {
    return (
      <div className={styles.screen}>
        <TopBar title="Scan Shop QR" onBack={() => setScanning(false)} />
        <div style={{ padding: 16 }}>
          <QRScanner onScan={handleScan} />
          <p style={{ textAlign: 'center', color: 'var(--color-text-secondary)', fontSize: 13, marginTop: 12 }}>
            Point the camera at the shop's QR code
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.screen}>
      <TopBar title="Smart Commerce" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32, textAlign: 'center' }}>
        <IoQrCodeOutline size={72} color="var(--color-primary)" />
        <p style={{ fontSize: 18, fontWeight: 700, marginTop: 20, marginBottom: 8 }}>Scan a shop's QR code</p>
        <p style={{ fontSize: 14, color: 'var(--color-text-secondary)', marginBottom: 28, maxWidth: 280 }}>
          Find it at the counter — scan to browse the catalog and order without waiting in line.
        </p>
        {error ? <p style={{ color: 'var(--color-danger)', fontSize: 13, marginBottom: 16 }}>{error}</p> : null}
        <Button title="Scan QR Code" onClick={() => setScanning(true)} />
        <div style={{ width: '100%', marginTop: 20 }}>
          <Button
            title="🚪 Log Out & Switch to Seller Mode"
            onClick={() => {
              if (window.confirm('Log out and return to AI Seller Onboarding?')) {
                logout();
              }
            }}
            variant="outline"
          />
        </div>
      </div>
    </div>
  );
}
