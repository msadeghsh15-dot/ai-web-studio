/**
 * Encrypted In-App Offline Notes Vault (IndexedDB + WebCrypto AES-GCM 256-bit).
 * Stores course notes (both Markdown text and full binary PDFs with images/diagrams)
 * strictly inside the browser's private origin storage (NEVER as downloadable files
 * in the OS Downloads folder) so students can study offline inside the app.
 */

const DB_NAME = "darsyar_offline_vault_v1";
const STORE_NAME = "encrypted_notes";

type VaultRecord = {
  key: string;
  iv: number[];
  ciphertext: ArrayBuffer | number[];
  savedAt: string;
};

export type OfflineNotePayload = {
  title: string;
  summary: string;
  contentMarkdown: string;
  pdfBase64?: string;
};

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function deriveUserKey(userScope: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(`darsyar-vault::${userScope}`),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: enc.encode("darsyar-medical-sciences-v1"),
      iterations: 100000,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64ToUint8(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export async function saveOfflineNoteEncrypted(
  userScope: string,
  noteId: string,
  payload: OfflineNotePayload
): Promise<void> {
  const key = await deriveUserKey(userScope);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(payload));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);

  const db = await openVaultDb();
  const record: VaultRecord = {
    key: `${userScope}:${noteId}`,
    iv: Array.from(iv),
    ciphertext: encrypted,
    savedAt: new Date().toISOString(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadOfflineNoteEncrypted(
  userScope: string,
  noteId: string
): Promise<(OfflineNotePayload & { savedAt: string }) | null> {
  const db = await openVaultDb();
  const record = await new Promise<VaultRecord | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(`${userScope}:${noteId}`);
    req.onsuccess = () => resolve(req.result as VaultRecord | undefined);
    req.onerror = () => reject(req.error);
  });

  if (!record) return null;

  const key = await deriveUserKey(userScope);
  const cipherBuffer =
    record.ciphertext instanceof ArrayBuffer
      ? new Uint8Array(record.ciphertext)
      : new Uint8Array(record.ciphertext);

  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: new Uint8Array(record.iv) },
    key,
    cipherBuffer
  );
  const parsed = JSON.parse(new TextDecoder().decode(decrypted)) as OfflineNotePayload;
  return { ...parsed, savedAt: record.savedAt };
}

export async function removeOfflineNoteEncrypted(
  userScope: string,
  noteId: string
): Promise<void> {
  const db = await openVaultDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(`${userScope}:${noteId}`);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
