import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import TopBar from '../../components/TopBar';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { updateShop } from '../../api/shops';
import { scanBanner } from '../../api/prospects';
import { useAuth } from '../../context/AuthContext';
import styles from './Profile.module.css';
import { resolveImageUrl } from '../../config';
import { getErrorMessage } from '../../api/errors';

export default function EditShopScreen() {
  const navigate = useNavigate();
  const { shop, refreshShop } = useAuth();
  const [shopName, setShopName] = useState(shop?.shop_name || '');
  const [address, setAddress] = useState(shop?.address || '');
  const [category, setCategory] = useState(shop?.category || '');
  const [gstNumber, setGstNumber] = useState(shop?.gst_number || '');
  const [bannerUrl, setBannerUrl] = useState(shop?.banner_image_url || '');
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState('');

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const handleBannerSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAiLoading(true);
    setError('');
    try {
      const extracted = await scanBanner(file);
      if (extracted.banner_image_url) {
        setBannerUrl(extracted.banner_image_url);
      }
      if (extracted.shop_name && !shopName) setShopName(extracted.shop_name);
      if (extracted.address && !address) setAddress(extracted.address);
      if (extracted.gst_number && !gstNumber) setGstNumber(extracted.gst_number);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not extract banner photo details.'));
    } finally {
      setAiLoading(false);
    }
  };

  const handleSave = async () => {
    setError('');
    if (!shopName.trim()) {
      setError('Shop name is required');
      return;
    }
    setSaving(true);
    try {
      await updateShop(shop.id, {
        shop_name: shopName.trim(),
        address: address.trim() || null,
        category: category.trim() || null,
        gst_number: gstNumber.trim() || null,
        banner_image_url: bannerUrl || null,
      });
      await refreshShop();
      navigate('/profile');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save changes.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.screen}>
      <TopBar title="Edit Shop" onBack={() => navigate(-1)} />
      <div className={['screen-scroll', styles.content].join(' ')}>
        {bannerUrl ? (
          <div style={{ marginBottom: '20px', textAlign: 'center' }}>
            <img
              src={resolveImageUrl(bannerUrl)}
              alt="Store Banner Preview"
              style={{ width: '100%', height: '160px', objectFit: 'cover', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', border: '2px solid var(--color-primary, #4f46e5)' }}
            />
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '8px' }}>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                style={{ background: 'none', border: 'none', color: '#4f46e5', cursor: 'pointer', fontSize: '13px', fontWeight: '600' }}
              >
                📸 Take New Photo
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                style={{ background: 'none', border: 'none', color: '#4f46e5', cursor: 'pointer', fontSize: '13px', fontWeight: '600' }}
              >
                🖼️ Choose from Gallery
              </button>
            </div>
          </div>
        ) : (
          <div style={{
            border: '2px dashed #4f46e5',
            borderRadius: '12px',
            padding: '20px 16px',
            background: 'rgba(79, 70, 229, 0.03)',
            marginBottom: '24px',
            textAlign: 'center'
          }}>
            <p style={{ margin: '0 0 12px', fontWeight: '600', fontSize: '14px', color: '#333' }}>
              Add Storefront Banner (AI Extraction)
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                disabled={aiLoading}
                style={{
                  flex: 1,
                  minWidth: '130px',
                  background: '#4f46e5',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  fontWeight: '600',
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 6px rgba(79, 70, 229, 0.3)'
                }}
              >
                <span>📸</span> Click Photo
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                disabled={aiLoading}
                style={{
                  flex: 1,
                  minWidth: '130px',
                  background: '#ffffff',
                  color: '#4f46e5',
                  border: '1px solid #4f46e5',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  fontWeight: '600',
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <span>🖼️</span> Upload Image
              </button>
            </div>
            {aiLoading && (
              <p style={{ color: '#4f46e5', fontSize: '12px', margin: '12px 0 0', fontWeight: '500' }}>
                ⏳ Extracting banner details with NVIDIA Vision AI...
              </p>
            )}
          </div>
        )}

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          style={{ display: 'none' }}
          onChange={handleBannerSelect}
          disabled={aiLoading}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          style={{ display: 'none' }}
          onChange={handleBannerSelect}
          disabled={aiLoading}
        />

        <Input label="Shop name" value={shopName} onChange={setShopName} placeholder="Sharma General Store" />
        <Input label="Address" value={address} onChange={setAddress} placeholder="MG Road, Dehradun" />
        <Input label="Category" value={category} onChange={setCategory} placeholder="Grocery" />
        <Input label="GST Number" value={gstNumber} onChange={setGstNumber} placeholder="27XXXXX0000X1ZX" />
        {error ? <p style={{ color: 'var(--color-danger)', fontSize: 13, marginTop: -8, marginBottom: 16 }}>{error}</p> : null}
        <Button title="Save Changes" onClick={handleSave} loading={saving || aiLoading} />
      </div>
    </div>
  );
}

