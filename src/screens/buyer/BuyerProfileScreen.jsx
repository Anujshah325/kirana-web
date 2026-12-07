import React, { useState, useEffect } from 'react';
import TopBar from '../../components/TopBar';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import LoadingView from '../../components/LoadingView';
import { getMyIdentityQR } from '../../api/users';
import { updateMe } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';

export default function BuyerProfileScreen() {
  const { user, logout, refreshUser } = useAuth();
  const [qrImage, setQrImage] = useState(null);
  const [loadingQr, setLoadingQr] = useState(true);
  const [name, setName] = useState(user?.name || '');
  const [savingName, setSavingName] = useState(false);
  const [nameSaved, setNameSaved] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const data = await getMyIdentityQR();
        setQrImage(data.qr_image_base64);
      } catch (err) {
        // non-critical
      } finally {
        setLoadingQr(false);
      }
    })();
  }, []);

  const handleSaveName = async () => {
    setSavingName(true);
    setNameSaved(false);
    try {
      await updateMe({ name: name.trim() || null });
      await refreshUser();
      setNameSaved(true);
    } catch (err) {
      // non-critical
    } finally {
      setSavingName(false);
    }
  };

  const handleLogout = () => {
    if (window.confirm('Log out?')) {
      logout();
    }
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <TopBar title="Profile" />
      <div className="screen-scroll" style={{ padding: 16 }}>
        <Card style={{ marginBottom: 16 }}>
          <p style={{ fontSize: 14, color: 'var(--color-text-secondary)', margin: '0 0 12px' }}>{user?.phone_number}</p>
          <Button title="🚪 Log Out & Switch Mode" onClick={handleLogout} variant="outline" />
        </Card>

        <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 }}>
          Your Name
        </p>
        <Card style={{ marginBottom: 24 }}>
          <Input value={name} onChange={setName} placeholder="Your name" />
          <Button title="Save" onClick={handleSaveName} loading={savingName} />
          {nameSaved ? <p style={{ color: 'var(--color-success)', fontSize: 13, textAlign: 'center', marginTop: 10 }}>Saved</p> : null}
        </Card>

        <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 }}>
          Your ID
        </p>
        <Card style={{ alignItems: 'center', display: 'flex', flexDirection: 'column', marginBottom: 24 }}>
          {loadingQr ? (
            <LoadingView />
          ) : qrImage ? (
            <>
              <img src={`data:image/png;base64,${qrImage}`} alt="Your QR code" style={{ width: 180, height: 180 }} />
              <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', textAlign: 'center', marginTop: 12 }}>
                Show this to a shop to identify yourself for a cash sale — no need to say your number out loud.
              </p>
            </>
          ) : (
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>Could not load your QR code.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
