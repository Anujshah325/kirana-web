import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import TopBar from '../../components/TopBar';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import LoadingView from '../../components/LoadingView';
import { getShopQR } from '../../api/shops';
import { updateMe } from '../../api/auth';
import { requestPushToken, isPushConfigured } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import styles from './Profile.module.css';
import { resolveImageUrl } from '../../config';

export default function ProfileScreen() {
  const navigate = useNavigate();
  const { user, shop, isPreview, logout, clearDraftPreview, refreshUser } = useAuth();
  const [qrImage, setQrImage] = useState(null);
  const [loadingQr, setLoadingQr] = useState(true);

  const [name, setName] = useState(user?.name || '');
  const [savingName, setSavingName] = useState(false);
  const [nameSaved, setNameSaved] = useState(false);

  const [enablingPush, setEnablingPush] = useState(false);
  const [pushStatus, setPushStatus] = useState(null);

  useEffect(() => {
    (async () => {
      if (!shop || isPreview) {
        setLoadingQr(false);
        return;
      }
      try {
        const data = await getShopQR(shop.id);
        setQrImage(data.qr_image_base64);
      } catch (err) {
      } finally {
        setLoadingQr(false);
      }
    })();
  }, [shop, isPreview]);

  const handleSaveName = async () => {
    setSavingName(true);
    setNameSaved(false);
    try {
      await updateMe({ name: name.trim() || null });
      await refreshUser();
      setNameSaved(true);
    } catch (err) {
    } finally {
      setSavingName(false);
    }
  };

  const handleEnablePush = async () => {
    setEnablingPush(true);
    try {
      const token = await requestPushToken();
      if (token) {
        await updateMe({ device_token: token });
        setPushStatus('enabled');
      } else if (!isPushConfigured) {
        setPushStatus('unconfigured');
      } else if (Notification.permission === 'denied') {
        setPushStatus('denied');
      } else {
        setPushStatus('error');
      }
    } catch (err) {
      setPushStatus('error');
    } finally {
      setEnablingPush(false);
    }
  };

  const handleLogout = () => {
    if (isPreview) {
      if (window.confirm('Exit Preview Mode? Your draft items will be saved locally.')) {
        clearDraftPreview();
      }
      return;
    }
    if (window.confirm('Log out? You will need your phone number and OTP to log back in.')) {
      logout();
    }
  };

  return (
    <div className={styles.screen}>
      <TopBar title="Shop Dashboard & Profile" />
      <div className={['screen-scroll', styles.content].join(' ')}>
        <Card className={styles.shopCard}>
          <div className={styles.shopCardHeader}>
            <p className={styles.shopName}>{shop?.shop_name || 'Storefront'}</p>
            {!isPreview && (
              <button className={styles.editLink} onClick={() => navigate('/profile/edit-shop')}>
                Edit
              </button>
            )}
          </div>
          {shop?.category ? <p className={styles.shopMeta}>{shop.category}</p> : null}
          {shop?.address ? <p className={styles.shopMeta}>{shop.address}</p> : null}
          {user?.phone_number ? <p className={styles.ownerPhone}>{user.phone_number}</p> : null}
          {isPreview && (
            <div style={{ marginTop: '12px', padding: '8px 12px', backgroundColor: '#FDECEC', borderRadius: '8px', border: '1px solid #C1121F', color: '#C1121F', fontSize: '13px', fontWeight: '600' }}>
              Currently exploring in Draft Preview Mode
            </div>
          )}
        </Card>

        {!isPreview && (
          <>
            <p className={styles.sectionTitle}>Your Name</p>
            <Card className={styles.nameCard}>
              <Input value={name} onChange={setName} placeholder="Your name" />
              <Button title="Save" onClick={handleSaveName} loading={savingName} />
              {nameSaved ? <p className={styles.savedText}>Saved</p> : null}
            </Card>

            <p className={styles.sectionTitle}>Notifications</p>
            <Card className={styles.nameCard}>
              <Button
                title={pushStatus === 'enabled' ? 'Notifications Enabled ✓' : 'Enable Order Notifications'}
                onClick={handleEnablePush}
                loading={enablingPush}
                variant="outline"
                disabled={pushStatus === 'enabled'}
              />
              {pushStatus === 'unconfigured' && (
                <p className={styles.pushHint}>Push notifications aren't set up for this app yet.</p>
              )}
              {pushStatus === 'denied' && (
                <p className={styles.pushHint}>Notifications are blocked for this site — enable them in your browser settings.</p>
              )}
              {pushStatus === 'error' && (
                <p className={styles.pushHint}>Couldn't enable notifications right now — try again in a moment.</p>
              )}
            </Card>
          </>
        )}

        {shop?.payment_qr_url && (
          <>
            <p className={styles.sectionTitle}>Payment QR Standee Sticker</p>
            <Card className={styles.qrCard} style={{ textAlign: 'center' }}>
              <img src={resolveImageUrl(shop.payment_qr_url)} alt="Payment QR" style={{ maxHeight: '180px', borderRadius: '12px', border: '2px solid #10b981', margin: '0 auto 10px', display: 'block' }} />
              <p className={styles.qrHint} style={{ margin: 0 }}>
                Buyers can view this QR sticker during checkout to settle UPI payments immediately.
              </p>
            </Card>
          </>
        )}

        <p className={styles.sectionTitle}>Storefront QR Code</p>
        <Card className={styles.qrCard}>
          {isPreview ? (
            <div style={{ textAlign: 'center', padding: '12px' }}>
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>🔒</div>
              <p style={{ fontWeight: '700', fontSize: '15px', color: '#333', margin: '0 0 6px' }}>
                Live QR Locked in Preview
              </p>
              <p className={styles.qrHint} style={{ marginBottom: '16px' }}>
                Once you verify your owner phone via OTP, your permanent store QR code will generate here automatically!
              </p>
              <Button title="✅ Verify Owner Phone Now" onClick={() => navigate('/login')} />
            </div>
          ) : loadingQr ? (
            <LoadingView />
          ) : qrImage ? (
            <>
              <img src={`data:image/png;base64,${qrImage}`} alt="Shop QR code" className={styles.qrImage} />
              <p className={styles.qrHint}>
                Print this and paste it at your counter. Buyers scan it to see your catalog.
              </p>
            </>
          ) : (
            <p className={styles.qrHint}>Could not load QR code.</p>
          )}
        </Card>

        <Button title={isPreview ? "Exit Draft Preview" : "Log Out"} onClick={handleLogout} variant="outline" />
      </div>
    </div>
  );
}
