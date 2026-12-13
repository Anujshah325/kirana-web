import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import TopBar from '../../components/TopBar';
import Input from '../../components/Input';
import Button from '../../components/Button';
import QRScanner from '../../components/QRScanner';
import { resolveUserByQR } from '../../api/users';
import { logCashSale, parseVoiceSale } from '../../api/shadowLedger';
import styles from './Sales.module.css';
import { getErrorMessage } from '../../api/errors';
import { useAuth } from '../../context/AuthContext';

export default function LogSaleScreen() {
  const navigate = useNavigate();
  const { isPreview } = useAuth();
  const [scanning, setScanning] = useState(false);
  const [phone, setPhone] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  // Voice recording & confirmation states
  const [isRecording, setIsRecording] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [voiceSummary, setVoiceSummary] = useState('');
  const [matchedItems, setMatchedItems] = useState([]);
  const [micError, setMicError] = useState('');
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const speechTranscriptRef = useRef('');
  const speechRecRef = useRef(null);

  const startListening = async () => {
    if (isPreview) {
      setMicError('Verify your phone number first to start logging sales.');
      return;
    }
    setMicError('');
    setError('');
    setVoiceSummary('');
    setMatchedItems([]);
    audioChunksRef.current = [];
    speechTranscriptRef.current = '';

    // 1. Try browser Web Speech API for real-time local transcript
    try {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-IN';
        recognition.onresult = (e) => {
          let currentTxt = '';
          for (let i = e.resultIndex; i < e.results.length; i++) {
            if (e.results[i].isFinal) {
              currentTxt += e.results[i][0].transcript + ' ';
            }
          }
          if (currentTxt) speechTranscriptRef.current += currentTxt;
        };
        recognition.start();
        speechRecRef.current = recognition;
      }
    } catch (e) {
      console.warn('Web Speech API start failed or unsupported, using audio recorder:', e);
    }

    // 2. Try raw audio streaming via MediaRecorder for server-side speech-to-text (not available yet on Bedrock)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
    } catch (err) {
      if (speechRecRef.current) {
        setIsRecording(true);
      } else {
        setMicError('Microphone permission denied or unavailable on this browser connection.');
      }
    }
  };

  const stopListeningAndParse = async () => {
    setIsRecording(false);
    setIsParsing(true);
    setMicError('');

    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch (e) {
        // ignore
      }
    }

    let audioBlob = null;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      await new Promise((resolve) => {
        mediaRecorderRef.current.onstop = () => {
          audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          resolve();
        };
        mediaRecorderRef.current.stop();
        mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop());
      });
    }

    if (!speechTranscriptRef.current.trim() && !(audioBlob && audioBlob.size > 0)) {
      // Nothing was captured — never fill the form with made-up details.
      setMicError("Didn't catch anything. Please try again or enter the details manually.");
      setIsParsing(false);
      return;
    }

    try {
      const formData = new FormData();
      if (speechTranscriptRef.current.trim()) {
        formData.append('transcript', speechTranscriptRef.current.trim());
      }
      if (audioBlob && audioBlob.size > 0) {
        formData.append('audio', audioBlob, 'sale_recording.webm');
      }
      const res = await parseVoiceSale(formData);
      if (res && res.parsed) {
        if (res.parsed.counterparty_phone) setPhone(res.parsed.counterparty_phone);
        if (res.parsed.counterparty_name) setBuyerName(res.parsed.counterparty_name);
        if (res.parsed.amount) setAmount(String(res.parsed.amount));
        if (res.parsed.description) setDescription(res.parsed.description);
        setMatchedItems(res.parsed.matched_items || []);
        setVoiceSummary(res.transcript || speechTranscriptRef.current || 'Recorded voice order');
      }
    } catch (err) {
      setMicError(getErrorMessage(err, 'Could not process speech audio') + ' — please enter details manually.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleScan = async (token) => {
    setScanning(false);
    setError('');
    try {
      const buyer = await resolveUserByQR(token);
      setPhone(buyer.phone_number);
      setBuyerName(buyer.name || '');
    } catch (err) {
      setError('Could not read that QR code — enter the phone number manually below.');
    }
  };

  const handleSubmit = async () => {
    setError('');
    if (isPreview) {
      setError('Verify your phone number first to start logging sales.');
      return;
    }
    const trimmedPhone = phone.trim();
    if (!trimmedPhone) {
      setError('Phone number is required');
      return;
    }
    const phoneNumber = trimmedPhone.startsWith('+') ? trimmedPhone : `+91${trimmedPhone}`;
    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || parsedAmount <= 0) {
      setError('Enter a valid amount');
      return;
    }
    setSaving(true);
    try {
      const response = await logCashSale({
        counterparty_phone: phoneNumber,
        counterparty_name: buyerName.trim() || null,
        amount: parsedAmount,
        description: description.trim() || null,
        deduct_items: matchedItems.length > 0 ? matchedItems : null,
      });
      setResult({ status: response.status, inviteQueued: !!response.invite_queued });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not log this sale.'));
    } finally {
      setSaving(false);
    }
  };

  if (result) {
    // 'recorded': the number belongs to an app user, the sale is already
    // in their account. 'pending_invite': not on the app yet; the sale is
    // linked to the number and shows up when they sign up. The invite is
    // only claimed when the server actually queued one (WhatsApp set up).
    const copy =
      result.status === 'recorded'
        ? {
            title: 'Sale & Inventory Updated ✓',
            text: "This sale has been credited to your revenue, logged to the buyer's account, and any matched item quantities have been deducted from your catalog inventory.",
          }
        : result.inviteQueued
        ? {
            title: 'Sale Saved & Stock Updated ✓',
            text: "We're sending this customer a WhatsApp invite. Your revenue and stock are already updated, and the sale will appear in their account when they sign up with this number.",
          }
        : {
            title: 'Sale Saved & Stock Updated ✓',
            text: "Your revenue and stock are updated. WhatsApp invites aren't set up yet, so no message was sent — let the customer know they can sign up with this number to see the sale in their account.",
          };
    return (
      <div className={styles.screen}>
        <TopBar title="Log Sale" onBack={() => navigate('/sales')} />
        <div className={styles.resultContainer}>
          <p className={styles.resultTitle}>{copy.title}</p>
          <p className={styles.resultSubtitle}>{copy.text}</p>
          <Button title="Done" onClick={() => navigate('/sales')} />
        </div>
      </div>
    );
  }

  if (scanning) {
    return (
      <div className={styles.screen}>
        <TopBar title="Scan Buyer QR" onBack={() => setScanning(false)} />
        <div style={{ padding: 16 }}>
          <QRScanner onScan={handleScan} />
          <p className={styles.scanHint}>Point the camera at the buyer's QR code</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.screen}>
      <TopBar title="Log Sale" onBack={() => navigate(-1)} />
      <div className={['screen-scroll', styles.logSaleContent].join(' ')}>
        {/* VOICE-FIRST MICROPHONE UI */}
        <div className={[styles.micBox, isRecording ? styles.micBoxActive : ''].join(' ')}>
          <button
            type="button"
            className={[styles.micButton, isRecording ? styles.micButtonActive : ''].join(' ')}
            onClick={isRecording ? stopListeningAndParse : startListening}
            disabled={isParsing}
          >
            {isParsing ? (
              '⏳ Parsing Speech & Stock...'
            ) : isRecording ? (
              '🛑 Stop & Verify Sale Details'
            ) : (
              '🎙️ Tap & Speak to Log Sale'
            )}
          </button>
          <p className={styles.micStatus}>
            {isParsing
              ? 'AI is extracting customer details & matching catalog items...'
              : isRecording
              ? '🔴 Recording... Speak naturally (e.g., "Rahul 9876543210 bought 2 milk for 150 rupees")'
              : 'Speak directly into microphone — auto-matches catalog stock!'}
          </p>
          {micError && <p className={styles.errorText} style={{ marginTop: 8 }}>{micError}</p>}
        </div>

        {/* REVIEW CONFIRMATION CARD */}
        {voiceSummary && (
          <div className={styles.reviewCard}>
            <p className={styles.reviewTitle}>✓ Speech Recognized & Extracted</p>
            <p className={styles.reviewText}>"{voiceSummary}"</p>

            {/* INVENTORY IMPACT BADGE */}
            {matchedItems.length > 0 ? (
              <div style={{ marginTop: '12px', padding: '10px 12px', background: '#dcfce7', borderRadius: '6px', border: '1px solid #86efac' }}>
                <p style={{ margin: '0 0 6px', fontSize: '13px', fontWeight: '700', color: '#15803d', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  📦 Catalog Stock Adjustments:
                </p>
                {matchedItems.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', color: '#166534', margin: '5px 0' }}>
                    <span>• <b>{item.product_name}</b> (In stock: {item.current_stock})</span>
                    <strong style={{ color: '#b91c1c' }}>-{item.quantity} unit{item.quantity > 1 ? 's' : ''}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: '12px', color: '#4b5563', marginTop: '8px', fontStyle: 'italic' }}>
                ℹ️ No direct product title keyword match found in your catalog for inventory auto-deduction.
              </p>
            )}

            <p style={{ fontSize: '12.5px', color: '#15803d', marginTop: '10px', fontWeight: '500' }}>
              Please review details below and tap <b>Confirm & Log Sale</b> to commit to ledger & inventory.
            </p>
          </div>
        )}

        <Button title="Scan Buyer QR Code" onClick={() => setScanning(true)} />
        <p className={styles.orDivider}>or review & edit details manually</p>

        <Input label="Buyer phone number" value={phone} onChange={setPhone} placeholder="98765 43210" inputMode="tel" />
        <Input label="Buyer name (optional)" value={buyerName} onChange={setBuyerName} placeholder="Rahul" />
        <Input label="Amount (₹)" value={amount} onChange={setAmount} placeholder="250" inputMode="decimal" />
        <Input label="Description (optional)" value={description} onChange={setDescription} placeholder="2 packets milk on credit" />
        {error ? <p className={styles.errorText}>{error}</p> : null}
        <Button
          title={voiceSummary ? "Confirm & Log Sale ✓" : "Log Sale"}
          onClick={handleSubmit}
          loading={saving}
          variant={voiceSummary ? "primary" : "outline"}
        />
      </div>
    </div>
  );
}
