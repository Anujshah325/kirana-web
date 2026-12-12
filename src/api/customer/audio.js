// The backend picks the audio format from the file extension (wav, mp3,
// m4a, webm, ogg). MediaRecorder usually produces webm (Chrome/Android)
// or mp4 (Safari/iOS), so name the upload after the blob's real type.
const EXTENSIONS = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
};

export function audioFilename(blob, base = 'recording') {
  const type = (blob?.type || '').split(';')[0].trim().toLowerCase();
  return `${base}.${EXTENSIONS[type] || 'webm'}`;
}
