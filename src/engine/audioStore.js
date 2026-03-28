/**
 * Audio Store — Module-level storage for generated audio blobs.
 *
 * Keeps audio blobs OUTSIDE React state to avoid serialization issues
 * with large base64 strings (2-3MB+) going through React context.
 * Components read from here directly.
 */

let lullabyBlob = null;
let lullabyUrl = null;
let lullabyMeta = null;

export function storeLullabyAudio(blob, meta = {}) {
  // Revoke old URL if any
  if (lullabyUrl) URL.revokeObjectURL(lullabyUrl);
  lullabyBlob = blob;
  lullabyUrl = URL.createObjectURL(blob);
  lullabyMeta = { ...meta, blobSize: blob.size, storedAt: Date.now() };
  console.log('[AudioStore] Lullaby stored:', lullabyUrl, 'size:', blob.size, 'bytes');
  return lullabyUrl;
}

export function getLullabyUrl() { return lullabyUrl; }
export function getLullabyBlob() { return lullabyBlob; }
export function getLullabyMeta() { return lullabyMeta; }
export function hasLullabyAudio() { return !!lullabyBlob; }

export function clearLullabyAudio() {
  if (lullabyUrl) URL.revokeObjectURL(lullabyUrl);
  lullabyBlob = null;
  lullabyUrl = null;
  lullabyMeta = null;
}
