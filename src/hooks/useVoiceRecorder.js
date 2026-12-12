import { useCallback, useEffect, useRef, useState } from 'react';

// Records a short voice clip with MediaRecorder.
//   start()  -> asks for the mic and starts recording
//   stop()   -> resolves to the recorded Blob (null if nothing was captured)
export function useVoiceRecorder() {
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState('');
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);

  const release = () => {
    recorderRef.current?.stream?.getTracks().forEach((t) => t.stop());
    recorderRef.current = null;
  };

  const start = useCallback(async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Voice recording is not supported in this browser.');
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      return true;
    } catch {
      setError('Microphone permission was denied or no microphone is available.');
      return false;
    }
  }, []);

  const stop = useCallback(
    () =>
      new Promise((resolve) => {
        const recorder = recorderRef.current;
        setRecording(false);
        if (!recorder || recorder.state === 'inactive') {
          release();
          resolve(null);
          return;
        }
        recorder.onstop = () => {
          const type = recorder.mimeType || 'audio/webm';
          const blob = new Blob(chunksRef.current, { type });
          release();
          resolve(blob.size > 0 ? blob : null);
        };
        recorder.stop();
      }),
    []
  );

  // Never leave the microphone on after leaving the screen.
  useEffect(() => () => release(), []);

  return { recording, error, start, stop };
}
