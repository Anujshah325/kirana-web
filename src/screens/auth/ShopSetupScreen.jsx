import React, { useState, useEffect, useRef } from 'react';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { createShop } from '../../api/shops';
import { scanBanner } from '../../api/prospects';
import { useAuth } from '../../context/AuthContext';
import styles from './AuthScreens.module.css';
import { getErrorMessage } from '../../api/errors';
import { resolveImageUrl } from '../../config';

export default function ShopSetupScreen() {
  const [shopName, setShopName] = useState('');
  const [address, setAddress] = useState('');
  const [category, setCategory] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [prospectId, setProspectId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState('');
  const { refreshShop, draftProspect, clearDraftPreview } = useAuth();

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  useEffect(() => {
    if (draftProspect) {
      if (draftProspect.id) setProspectId(draftProspect.id);
      if (draftProspect.shop_name) setShopName(draftProspect.shop_name);
      if (draftProspect.address) setAddress(draftProspect.address);
      if (draftProspect.gst_number) setGstNumber(draftProspect.gst_number);
      if (draftProspect.banner_image_url) setBannerUrl(draftProspect.banner_image_url);
      return;
    }
    const savedId = localStorage.getItem('onboarding_prospect_id');
    const savedDataStr = localStorage.getItem('onboarding_prospect_data');
    if (savedId) {
      setProspectId(savedId);
    }
    if (savedDataStr) {
      try {
        const data = JSON.parse(savedDataStr);
        if (data.shop_name) setShopName(data.shop_name);
        if (data.address) setAddress(data.address);
        if (data.gst_number) setGstNumber(data.gst_number);
        if (data.banner_image_url) setBannerUrl(data.banner_image_url);
      } catch (e) {
        console.error('Failed to parse saved prospect data', e);
      }
    }
  }, [draftProspect]);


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
      setError(getErrorMessage(err, 'Could not extract banner photo details. Please fill manually.'));
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreate = async () => {
    setError('');
    if (!shopName.trim()) {
      setError('Shop name is required');
      return;
    }
    setLoading(true);
    try {
      await createShop({
        shop_name: shopName.trim(),
        address: address.trim() || null,
        category: category.trim() || null,
        gst_number: gstNumber.trim() || null,
        banner_image_url: bannerUrl || null,
        prospect_id: prospectId || null,
      });
      localStorage.removeItem('onboarding_prospect_id');
      localStorage.removeItem('onboarding_prospect_data');
      if (clearDraftPreview) clearDraftPreview();
      await refreshShop();
    } catch (err) {
      if (prospectId && err?.response?.status === 400 && /claimed/i.test(err?.response?.data?.detail || '')) {
        // The saved draft store was already turned into a shop. Forget it
        // so the next tap creates a fresh shop with the details above.
        localStorage.removeItem('onboarding_prospect_id');
        localStorage.removeItem('onboarding_prospect_data');
        if (clearDraftPreview) clearDraftPreview();
        setProspectId(null);
        setError('That draft store was already set up. Tap "Create Shop" to create your shop with these details.');
      } else {
        setError(getErrorMessage(err, 'Could not create shop. Please try again.'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.form}>
        <h1 className={styles.title}>{prospectId ? 'Confirm Pre-Onboarded Storefront' : 'Set up your shop'}</h1>
        <p className={styles.subtitle}>
          {prospectId
            ? 'Verify extracted details captured from the storefront banner.'
            : 'This becomes your storefront — buyers scan its QR code to see your catalog.'}
        </p>

        {bannerUrl ? (
          <div style={{ marginBottom: '20px', textAlign: 'center' }}>
            <img
              src={resolveImageUrl(bannerUrl)}
              alt="Store Banner Preview"
              style={{ width: '100%', height: '160px', objectFit: 'cover', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', border: '2px solid var(--color-primary, #4f46e5)' }}
            />
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              style={{ marginTop: '8px', background: 'none', border: 'none', color: '#4f46e5', cursor: 'pointer', fontSize: '13px', fontWeight: '600' }}
            >
              🔄 Change Banner Photo
            </button>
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
                ⏳ Extracting shop name & details with NVIDIA Vision AI...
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
        <Input label="Address (optional)" value={address} onChange={setAddress} placeholder="MG Road, Dehradun" />
        <Input label="Category (optional)" value={category} onChange={setCategory} placeholder="Grocery" />
        <Input label="GST Number (optional)" value={gstNumber} onChange={setGstNumber} placeholder="27XXXXX0000X1ZX" />

        {error ? <p className={styles.error}>{error}</p> : null}
        <Button title={prospectId ? '🚀 Launch Storefront' : 'Create Shop'} onClick={handleCreate} loading={loading || aiLoading} />
      </div>
    </div>
  );
}


