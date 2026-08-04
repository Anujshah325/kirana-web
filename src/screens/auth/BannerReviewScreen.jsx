import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { getProspect, updateProspect } from '../../api/prospects';
import { requestOtp } from '../../api/auth';
import styles from './BannerScreens.module.css';

export default function BannerReviewScreen() {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();

  const [shopName, setShopName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadData() {
      if (location.state?.prospect) {
        populateFields(location.state.prospect);
      } else if (id) {
        try {
          const data = await getProspect(id);
          populateFields(data);
        } catch (err) {
          setError('Could not load prospect details');
        }
      }
    }
    loadData();
  }, [id, location.state]);

  const populateFields = (data) => {
    setShopName(data.shop_name || '');
    setAddress(data.address || '');
    setPhone(data.phone_number || '');
    setGstNumber(data.gst_number || '');
    setBannerUrl(data.banner_image_url || '');
  };

  const handleSaveDraft = async () => {
    setError('');
    setLoading(true);
    try {
      await updateProspect(id, {
        shop_name: shopName.trim() || 'Unnamed Store',
        address: address.trim() || null,
        phone_number: phone.trim() || null,
        gst_number: gstNumber.trim() || null,
        status: 'DRAFT'
      });
      alert('Prospect saved to database! You can follow up or pitch them later.');
      navigate('/');
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to save edits');
    } finally {
      setLoading(false);
    }
  };

  const handleProceedToOtp = async () => {
    setError('');
    const trimmedPhone = phone.trim();
    if (trimmedPhone.length < 10) {
      setError('A valid phone number is required before sending OTP');
      return;
    }
    const formattedPhone = trimmedPhone.startsWith('+') ? trimmedPhone : `+91${trimmedPhone}`;

    setOtpLoading(true);
    try {
      // 1. Save manual verification edits first
      await updateProspect(id, {
        shop_name: shopName.trim() || 'Unnamed Store',
        address: address.trim() || null,
        phone_number: formattedPhone,
        gst_number: gstNumber.trim() || null,
        status: 'PITCHED'
      });

      // 2. Request OTP for seller onboarding
      await requestOtp(formattedPhone, 'seller');

      // 3. Navigate to OTP verification passing along prospect link and pre-populated data
      navigate('/verify-otp', {
        state: {
          phoneNumber: formattedPhone,
          prospectId: id,
          prospectData: {
            shop_name: shopName.trim(),
            address: address.trim(),
            gst_number: gstNumber.trim(),
            banner_image_url: bannerUrl
          }
        }
      });
    } catch (err) {
      setError(err?.response?.data?.detail || 'Could not send OTP. Please confirm the phone number.');
    } finally {
      setOtpLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card} style={{ maxWidth: '480px' }}>
        <h1 className={styles.title}>Manual Verification & Edit</h1>
        <p className={styles.subtitle}>
          Review extracted banner details before speaking with the store owner.
        </p>

        {bannerUrl ? (
          <img src={bannerUrl} alt="Store Banner" className={styles.bannerPreview} />
        ) : null}

        <Input label="Shop Name" value={shopName} onChange={setShopName} placeholder="Store Name" />
        <Input label="Address / Location" value={address} onChange={setAddress} placeholder="City or Street" />
        <Input label="Owner Phone Number" value={phone} onChange={setPhone} placeholder="+919876543210" inputMode="tel" />
        <Input label="GST Number (Optional)" value={gstNumber} onChange={setGstNumber} placeholder="27XXXXX0000X1ZX" />

        {error ? <p className={styles.error}>{error}</p> : null}

        <div className={styles.actions}>
          <Button
            title="✅ Owner Agreed ➔ Send OTP & Onboard"
            onClick={handleProceedToOtp}
            loading={otpLoading}
          />
          <Button
            title="💾 Save Draft (Pitch Later / Declined)"
            onClick={handleSaveDraft}
            variant="outline"
            loading={loading}
          />
          <div className={styles.backLink} onClick={() => navigate('/scan-banner')}>
            ← Scan Different Banner
          </div>
        </div>
      </div>
    </div>
  );
}
