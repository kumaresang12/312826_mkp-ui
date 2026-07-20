// NOTE: In a frontend app, fixed key/IV encryption is obfuscation (not secrecy).
// Anyone with the built bundle can recover the key and decrypt.

const FIXED_AES_KEY_HEX = "674d91a616d595b1b857a8e24fe6193b3b9a0cd79ad5f9560b6c910bfd6f7330";
const FIXED_AES_GCM_IV_HEX = "e9b01060ca6bdf68609f8ae1";

function hexToBytes(hex) {
  const normalized = hex.trim().toLowerCase();
  if (!/^[0-9a-f]*$/.test(normalized) || normalized.length % 2 !== 0) {
    throw new Error("Invalid hex string");
  }
  const out = new Uint8Array(normalized.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(normalized.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

function u8ToArrayBuffer(u8) {
  const buf = u8.buffer;
  if (buf instanceof ArrayBuffer) {
    return buf.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
  }
  const copy = new Uint8Array(u8.byteLength);
  copy.set(u8);
  return copy.buffer;
}

let cachedCryptoKey = null;

async function getFixedCryptoKey() {
  if (cachedCryptoKey) return cachedCryptoKey;
  const keyBytes = hexToBytes(FIXED_AES_KEY_HEX);
  if (keyBytes.length !== 32) throw new Error("AES key must be 32 bytes for AES-256-GCM");
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.subtle) throw new Error("Web Crypto API is not available in this environment");
  cachedCryptoKey = await cryptoObj.subtle.importKey("raw", u8ToArrayBuffer(keyBytes), "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
  return cachedCryptoKey;
}

export async function encryptText(plainText) {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.subtle) throw new Error("Web Crypto API is not available in this environment");
  const iv = hexToBytes(FIXED_AES_GCM_IV_HEX);
  if (iv.length !== 12) throw new Error("IV must be 12 bytes for AES-GCM");
  const key = await getFixedCryptoKey();
  const encoded = new TextEncoder().encode(plainText);
  const ciphertext = await cryptoObj.subtle.encrypt(
    { name: "AES-GCM", iv: u8ToArrayBuffer(iv) },
    key,
    u8ToArrayBuffer(encoded),
  );
  return bytesToBase64(new Uint8Array(ciphertext));
}

export async function decryptText(encryptedBase64) {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.subtle) throw new Error("Web Crypto API is not available in this environment");
  const iv = hexToBytes(FIXED_AES_GCM_IV_HEX);
  if (iv.length !== 12) throw new Error("IV must be 12 bytes for AES-GCM");
  const key = await getFixedCryptoKey();
  const ciphertextBytes = base64ToBytes(encryptedBase64);
  const plaintextBuf = await cryptoObj.subtle.decrypt(
    { name: "AES-GCM", iv: u8ToArrayBuffer(iv) },
    key,
    u8ToArrayBuffer(ciphertextBytes),
  );
  return new TextDecoder().decode(plaintextBuf);
}
