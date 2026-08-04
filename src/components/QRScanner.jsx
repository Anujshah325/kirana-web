import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import styles from './QRScanner.module.css';

/**
 * Camera-based QR scanner. Reads frames from the device camera via
 * getUserMedia, samples them onto a hidden canvas, and decodes with
 * jsQR (pure JS, works across browsers — no reliance on the native
 * BarcodeDetector API, which Safari doesn't support). Calls
 * `onScan(decodedText)` once and stops; the parent is expected to
 * unmount this component after handling the result.
 */
export default function QRScanner({ onScan }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const scannedRef = useRef(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        tick();
      } catch (err) {
        setError('Could not access the camera. Check permissions and try again.');
      }
    }

    function tick() {
      if (scannedRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'dontInvert' });
        if (code && code.data) {
          scannedRef.current = true;
          onScan(code.data);
          return;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    }

    start();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [onScan]);

  return (
    <div className={styles.container}>
      <video ref={videoRef} className={styles.video} playsInline muted />
      <canvas ref={canvasRef} className={styles.hiddenCanvas} />
      <div className={styles.frame} />
      {error && <p className={styles.error}>{error}</p>}
    </div>
  );
}
