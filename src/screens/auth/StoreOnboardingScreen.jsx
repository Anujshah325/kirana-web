import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { scanBanner, scanVoice, updateProspect, uploadPaymentQr, createProspect } from '../../api/prospects';
import { useAuth } from '../../context/AuthContext';
import { resolveImageUrl } from '../../config';
import styles from './AuthScreens.module.css';
import { getErrorMessage } from '../../api/errors';

export default function StoreOnboardingScreen() {
  const navigate = useNavigate();
  const { enterDraftPreview, draftProspect } = useAuth();

  const [prospectId, setProspectId] = useState(draftProspect?.id || null);
  const [shopName, setShopName] = useState(draftProspect?.shop_name || '');
  const [address, setAddress] = useState(draftProspect?.address || '');
  const [phone, setPhone] = useState(draftProspect?.phone_number || '');
  const [gstNumber, setGstNumber] = useState(draftProspect?.gst_number || '');
  const [bannerUrl, setBannerUrl] = useState(draftProspect?.banner_image_url || '');
  const [paymentQrUrl, setPaymentQrUrl] = useState(draftProspect?.payment_qr_url || '');

  const [aiLoading, setAiLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState('');
  const [error, setError] = useState('');

  // Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // File Input Refs
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const paymentQrInputRef = useRef(null);

  useEffect(() => {
    // Load existing local onboarding session if present
    const savedId = localStorage.getItem('onboarding_prospect_id');
    const savedDataStr = localStorage.getItem('onboarding_prospect_data');
    if (savedId && !prospectId) setProspectId(savedId);
    if (savedDataStr && !shopName) {
      try {
        const data = JSON.parse(savedDataStr);
        if (data.shop_name) setShopName(data.shop_name);
        if (data.address) setAddress(data.address);
        if (data.phone_number) setPhone(data.phone_number);
        if (data.gst_number) setGstNumber(data.gst_number);
        if (data.banner_image_url) setBannerUrl(data.banner_image_url);
        if (data.payment_qr_url) setPaymentQrUrl(data.payment_qr_url);
      } catch (e) {
        console.error('Error reading saved onboarding data:', e);
      }
    }
  }, []);

  const saveToStorage = (prospect) => {
    if (!prospect) return;
    setProspectId(prospect.id);
    localStorage.setItem('onboarding_prospect_id', prospect.id);
    const dataObj = {
      id: prospect.id,
      shop_name: prospect.shop_name || shopName,
      address: prospect.address || address,
      phone_number: prospect.phone_number || phone,
      gst_number: prospect.gst_number || gstNumber,
      banner_image_url: prospect.banner_image_url || bannerUrl,
      payment_qr_url: prospect.payment_qr_url || paymentQrUrl,
    };
    localStorage.setItem('onboarding_prospect_data', JSON.stringify(dataObj));
    return dataObj;
  };

  // 📸 Handle Banner Vision OCR
  const handleBannerSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAiLoading(true);
    setAiStatus('🤖 Extracting storefront details with NVIDIA Vision AI...');
    setError('');
    try {
      const extracted = await scanBanner(file);
      saveToStorage(extracted);
      if (extracted.banner_image_url) setBannerUrl(extracted.banner_image_url);
      if (extracted.shop_name) setShopName(extracted.shop_name);
      if (extracted.address) setAddress(extracted.address);
      if (extracted.phone_number) setPhone(extracted.phone_number);
      if (extracted.gst_number) setGstNumber(extracted.gst_number);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not process banner photo. Please enter details manually.'));
    } finally {
      setAiLoading(false);
      setAiStatus('');
    }
  };

  // 🎙️ Handle Voice Dictation Recording
  const startRecording = async () => {
    try {
      setError('');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach((track) => track.stop());
        await handleVoiceUpload(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setAiStatus('🎙️ Recording... Speak shop name, market location & mobile number.');
    } catch (err) {
      setError('Microphone access denied or unavailable in your browser.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setAiStatus('🧠 Transcribing with Whisper & Llama AI...');
    }
  };

  const handleVoiceUpload = async (audioBlob) => {
    setAiLoading(true);
    try {
      const extracted = await scanVoice(audioBlob);
      saveToStorage(extracted);
      if (extracted.shop_name && !shopName) setShopName(extracted.shop_name);
      if (extracted.address && !address) setAddress(extracted.address);
      if (extracted.phone_number && !phone) setPhone(extracted.phone_number);
      if (extracted.gst_number && !gstNumber) setGstNumber(extracted.gst_number);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not parse spoken audio. Please fill fields manually.'));
    } finally {
      setAiLoading(false);
      setAiStatus('');
    }
  };

  // 💳 Handle Payment QR Sticker Upload
  const handlePaymentQrUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAiLoading(true);
    setAiStatus('📤 Uploading payment QR sticker...');
    setError('');
    try {
      let currentId = prospectId;
      if (!currentId) {
        // Create initial placeholder prospect if not present yet
        const newProspect = await createProspect({ shop_name: shopName || 'My Smart Store' });
        currentId = newProspect.id;
        setProspectId(currentId);
      }
      const updated = await uploadPaymentQr(currentId, file);
      saveToStorage(updated);
      if (updated.payment_qr_url) {
        setPaymentQrUrl(updated.payment_qr_url);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not upload Payment QR. Please check network and try again.'));
    } finally {
      setAiLoading(false);
      setAiStatus('');
    }
  };

  const syncProspectBeforeExit = async () => {
    let currentId = prospectId;
    const payload = {
      shop_name: shopName.trim() || 'My Smart Store',
      address: address.trim() || null,
      phone_number: phone.trim() || null,
      gst_number: gstNumber.trim() || null,
    };

    if (currentId) {
      try {
        await updateProspect(currentId, payload);
      } catch {}
    } else {
      // Create lightweight prospect if created completely manually
      const temp = await createProspect(payload);
      currentId = temp.id;
      setProspectId(currentId);
    }

    const finalProspect = {
      id: currentId,
      shop_name: shopName.trim() || 'My Smart Store',
      address: address.trim() || null,
      phone_number: phone.trim() || null,
      gst_number: gstNumber.trim() || null,
      banner_image_url: bannerUrl || null,
      payment_qr_url: paymentQrUrl || null,
    };
    saveToStorage(finalProspect);
    return finalProspect;
  };

  // 🚀 Action: Preview Mode Entry
  const handlePreviewStorefront = async () => {
    setError('');
    setAiLoading(true);
    try {
      const prospect = await syncProspectBeforeExit();
      enterDraftPreview(prospect);
      navigate('/catalog');
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to enter preview mode right now.'));
    } finally {
      setAiLoading(false);
    }
  };

  // ✅ Action: Complete Phone OTP Verification
  const handleProceedToVerify = async () => {
    setError('');
    setAiLoading(true);
    try {
      await syncProspectBeforeExit();
      navigate('/login', { state: { prefillPhone: phone } });
    } catch (err) {
      setError(getErrorMessage(err, 'Error saving details before verification.'));
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#FAFAFA',
      color: '#1A1A1A',
      padding: '24px 16px 60px',
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    }}>
      {/* Top Bar Navigation */}
      <div style={{
        maxWidth: '740px',
        margin: '0 auto 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 20px',
        backgroundColor: '#FFFFFF',
        borderRadius: '16px',
        border: '1px solid #EDEDED',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <span style={{ fontWeight: '700', fontSize: '15px', color: '#C1121F', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
            Smart Local Commerce
          </span>
        </div>
        <button
          onClick={() => navigate('/login')}
          style={{
            backgroundColor: '#FDECEC',
            color: '#C1121F',
            border: '1px solid #C1121F',
            padding: '7px 14px',
            borderRadius: '8px',
            fontWeight: '600',
            fontSize: '13px',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
        >
          Existing Seller Login
        </button>
      </div>

      {/* Main Container Card */}
      <div style={{
        maxWidth: '740px',
        margin: '0 auto',
        backgroundColor: '#FFFFFF',
        borderRadius: '24px',
        padding: '36px 30px',
        border: '1px solid #EDEDED',
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.06)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#1A1A1A', margin: '0 0 10px', letterSpacing: '-0.5px' }}>
            Instant AI Store Onboarding
          </h1>
          <p style={{ color: '#757575', fontSize: '15px', margin: '0 auto', maxWidth: '580px', lineHeight: 1.5 }}>
            Snap your shop signboard or dictation-record store details. Explore your interactive storefront catalogue in <span style={{ color: '#C1121F', fontWeight: '600' }}>Preview Mode</span> before verification!
          </p>
        </div>

        {/* AI Action Hub (Camera & Mic) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '32px' }}>
          
          {/* Card 1: Vision AI Capture */}
          <div style={{
            backgroundColor: '#FAFAFA',
            border: '1px solid #EDEDED',
            borderRadius: '18px',
            padding: '22px',
            textAlign: 'center',
            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.02)'
          }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#1A1A1A', margin: '0 0 6px' }}>Store Signboard Scan</h3>
            <p style={{ color: '#757575', fontSize: '12px', margin: '0 0 18px', minHeight: '34px' }}>
              Extract Name, GST & Address automatically from your storefront banner or poster.
            </p>
            {bannerUrl ? (
              <div style={{ marginBottom: '14px' }}>
                <img
                  src={resolveImageUrl(bannerUrl)}
                  alt=""
                  onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }}
                  style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: '10px', border: '1px solid #C1121F' }}
                />
              </div>
            ) : null}
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                disabled={aiLoading || isRecording}
                style={{
                  flex: 1,
                  backgroundColor: '#C1121F',
                  color: '#FFFFFF',
                  border: '1px solid #C1121F',
                  padding: '10px',
                  borderRadius: '10px',
                  fontWeight: '600',
                  fontSize: '13px',
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(193, 18, 31, 0.25)'
                }}
              >
                Camera
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                disabled={aiLoading || isRecording}
                style={{
                  flex: 1,
                  backgroundColor: '#FFFFFF',
                  color: '#C1121F',
                  border: '1px solid #C1121F',
                  padding: '10px',
                  borderRadius: '10px',
                  fontWeight: '600',
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                Gallery
              </button>
            </div>
          </div>

          {/* Card 2: Voice Dictation Mic */}
          <div style={{
            backgroundColor: isRecording ? '#FDECEC' : '#FAFAFA',
            border: isRecording ? '2px solid #C1121F' : '1px solid #EDEDED',
            borderRadius: '18px',
            padding: '22px',
            textAlign: 'center',
            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.02)',
            transition: 'all 0.3s ease'
          }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: isRecording ? '#C1121F' : '#1A1A1A', margin: '0 0 6px' }}>
              {isRecording ? 'Recording in Progress...' : 'Voice Dictation'}
            </h3>
            <p style={{ color: '#757575', fontSize: '12px', margin: '0 0 18px', minHeight: '34px' }}>
              {isRecording ? 'Click stop to transcribe and parse your spoken store details.' : 'Speak your store name, address, and owner phone number aloud.'}
            </p>
            {isRecording ? (
              <button
                type="button"
                onClick={stopRecording}
                style={{
                  width: '100%',
                  backgroundColor: '#780000',
                  color: '#FFFFFF',
                  border: '1px solid #780000',
                  padding: '11px 14px',
                  borderRadius: '10px',
                  fontWeight: '700',
                  fontSize: '13px',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(120, 0, 0, 0.4)'
                }}
              >
                Finish & Transcribe
              </button>
            ) : (
              <button
                type="button"
                onClick={startRecording}
                disabled={aiLoading}
                style={{
                  width: '100%',
                  backgroundColor: '#C1121F',
                  color: '#FFFFFF',
                  border: '1px solid #C1121F',
                  padding: '11px 14px',
                  borderRadius: '10px',
                  fontWeight: '700',
                  fontSize: '13px',
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(193, 18, 31, 0.25)'
                }}
              >
                🎙️ Speak Store Details
              </button>
            )}
          </div>
        </div>

        {/* AI Processing Status */}
        {aiStatus && (
          <div style={{
            backgroundColor: '#FDECEC',
            border: '1px solid #C1121F',
            color: '#C1121F',
            padding: '12px',
            borderRadius: '12px',
            textAlign: 'center',
            fontWeight: '600',
            fontSize: '13px',
            marginBottom: '24px'
          }}>
            {aiStatus}
          </div>
        )}

        {/* Hidden File Inputs */}
        <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={handleBannerSelect} disabled={aiLoading} />
        <input ref={galleryInputRef} type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={handleBannerSelect} disabled={aiLoading} />
        <input ref={paymentQrInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePaymentQrUpload} disabled={aiLoading} />

        {/* Merchant Details Form */}
        <div style={{ backgroundColor: '#FAFAFA', padding: '26px', borderRadius: '18px', border: '1px solid #EDEDED', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: '700', color: '#1A1A1A', margin: '0 0 18px' }}>
            Store & Owner Information
          </h2>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#1A1A1A', marginBottom: '6px' }}>Shop Name *</label>
            <input
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="e.g. Sharma General Store"
              style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', color: '#1A1A1A', fontSize: '14px', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#1A1A1A', marginBottom: '6px' }}>Owner Mobile Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile (for live verification)"
                style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', color: '#1A1A1A', fontSize: '14px', boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#1A1A1A', marginBottom: '6px' }}>GSTIN (Optional)</label>
              <input
                type="text"
                value={gstNumber}
                onChange={(e) => setGstNumber(e.target.value)}
                placeholder="27XXXXX0000X1ZX"
                style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', color: '#1A1A1A', fontSize: '14px', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          <div style={{ marginBottom: '4px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#1A1A1A', marginBottom: '6px' }}>Store Address & Market Area</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Shop 16, Kamal Market, Dehradun"
              style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', color: '#1A1A1A', fontSize: '14px', boxSizing: 'border-box' }}
            />
          </div>
        </div>

        {/* Optional Payment QR Sticker Upload */}
        <div style={{
          backgroundColor: '#FAFAFA',
          border: '1px dashed #C1121F',
          borderRadius: '16px',
          padding: '18px',
          marginBottom: '28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px'
        }}>
          <div style={{ flex: '1 1 240px' }}>
            <h4 style={{ margin: '0 0 4px', fontSize: '14px', fontWeight: '700', color: '#1A1A1A', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>💳</span> Payment QR Sticker <span style={{ fontSize: '11px', color: '#C1121F', backgroundColor: '#FDECEC', padding: '2px 8px', borderRadius: '6px', fontWeight: '600' }}>Optional</span>
            </h4>
            <p style={{ margin: 0, fontSize: '12px', color: '#757575' }}>
              Upload photo of your existing UPI / GPay / PhonePe standee so buyers can settle digital payments immediately.
            </p>
          </div>
          <div>
            {paymentQrUrl ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img
                  src={resolveImageUrl(paymentQrUrl)}
                  alt=""
                  onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }}
                  style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '8px', border: '2px solid #2E7D32' }}
                />
                <button
                  type="button"
                  onClick={() => paymentQrInputRef.current?.click()}
                  style={{ background: 'none', border: 'none', color: '#C1121F', fontSize: '13px', fontWeight: '700', cursor: 'pointer', textDecoration: 'underline' }}
                >
                  Change
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => paymentQrInputRef.current?.click()}
                disabled={aiLoading}
                style={{
                  backgroundColor: '#FDECEC',
                  color: '#C1121F',
                  border: '1px solid #C1121F',
                  padding: '9px 16px',
                  borderRadius: '10px',
                  fontWeight: '700',
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                Attach Payment QR
              </button>
            )}
          </div>
        </div>

        {error ? (
          <div style={{ backgroundColor: '#FDECEA', border: '1px solid #B00020', color: '#B00020', padding: '12px', borderRadius: '12px', marginBottom: '22px', fontSize: '13px', textAlign: 'center', fontWeight: '600' }}>
            ⚠️ {error}
          </div>
        ) : null}

        {/* Primary Call to Action Buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
          
          <button
            type="button"
            onClick={handlePreviewStorefront}
            disabled={aiLoading}
            style={{
              backgroundColor: '#FFFFFF',
              color: '#C1121F',
              border: '2px solid #C1121F',
              padding: '15px 20px',
              borderRadius: '12px',
              fontWeight: '700',
              fontSize: '15px',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.04)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              transition: 'all 0.2s'
            }}
          >
            Save Draft (Preview Storefront)
          </button>
          <button
            type="button"
            onClick={handleProceedToVerify}
            disabled={aiLoading || !phone.trim()}
            title={!phone.trim() ? 'Enter mobile number above first' : ''}
            style={{
              backgroundColor: phone.trim() ? '#C1121F' : '#F5F5F5',
              color: phone.trim() ? '#FFFFFF' : '#9E9E9E',
              border: phone.trim() ? '2px solid #C1121F' : '2px solid #EDEDED',
              padding: '15px 20px',
              borderRadius: '12px',
              fontWeight: '700',
              fontSize: '15px',
              cursor: phone.trim() ? 'pointer' : 'not-allowed',
              boxShadow: phone.trim() ? '0 6px 16px rgba(193, 18, 31, 0.25)' : 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              transition: 'all 0.2s'
            }}
          >
            Owner Agreed ➔ Send OTP & Verify
          </button>
        </div>

      </div>

      {/* Footer link for existing sellers */}
      <div style={{ textAlign: 'center', marginTop: '24px' }}>
        <button
          onClick={() => navigate('/login')}
          style={{ background: 'none', border: 'none', color: '#C1121F', cursor: 'pointer', fontSize: '14px', fontWeight: '600', textDecoration: 'underline' }}
        >
          Already an onboarded merchant? Switch to Login
        </button>
      </div>
    </div>
  );
}
