import type { AssetProvenance, Supported3DFormat } from '../types/schema';

export interface Stored3DModelMeta {
  id: string;
  name: string;
  format: Supported3DFormat;
  fileSizeBytes: number;
  provenance: AssetProvenance;
  licenseNote: string;
  createdAt: string;
  meshCount?: number;
  triangleCount?: number;
  thumbnailDataUrl?: string;
}

interface Stored3DModelRecord extends Stored3DModelMeta {
  bytes: ArrayBuffer;
}

const DB_NAME = 'sync-studio-3d-library-v1';
const DB_VERSION = 1;
const STORE_NAME = 'models';

const blobUrlCache = new Map<string, string>();
const memoryFallback = new Map<string, Stored3DModelRecord>();

export function formatFileSizeLabel(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function createStored3DModelMeta(params: {
  id?: string;
  name: string;
  format: Supported3DFormat;
  fileSizeBytes: number;
  provenance: AssetProvenance;
  licenseNote?: string;
  meshCount?: number;
  triangleCount?: number;
  thumbnailDataUrl?: string;
}): Stored3DModelMeta {
  return {
    id: params.id ?? `m3d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: params.name.trim() || 'unbenannt.glb',
    format: params.format,
    fileSizeBytes: Math.max(0, Math.floor(params.fileSizeBytes)),
    provenance: params.provenance,
    licenseNote:
      params.licenseNote?.trim() ||
      'Benutzer-Upload — Lizenzrechte & Urheberrecht liegen beim Projektinhaber.',
    createdAt: new Date().toISOString(),
    meshCount: params.meshCount,
    triangleCount: params.triangleCount,
    thumbnailDataUrl: params.thumbnailDataUrl,
  };
}

function hasIndexedDB(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openLibraryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB konnte nicht geöffnet werden.'));
  });
}

function stripBytes(record: Stored3DModelRecord): Stored3DModelMeta {
  const { bytes: _bytes, ...meta } = record;
  return meta;
}

function getMimeForFormat(format: Supported3DFormat): string {
  switch (format) {
    case 'glb':
      return 'model/gltf-binary';
    case 'gltf':
      return 'model/gltf+json';
    default:
      return 'application/octet-stream';
  }
}

export async function save3DModelToLibrary(
  file: File,
  options: {
    format: Supported3DFormat;
    provenance: AssetProvenance;
    licenseNote?: string;
    meshCount?: number;
    triangleCount?: number;
    thumbnailDataUrl?: string;
  },
): Promise<{ meta: Stored3DModelMeta; blobUrl: string }> {
  const bytes = await file.arrayBuffer();
  const meta = createStored3DModelMeta({
    name: file.name,
    format: options.format,
    fileSizeBytes: file.size || bytes.byteLength,
    provenance: options.provenance,
    licenseNote: options.licenseNote,
    meshCount: options.meshCount,
    triangleCount: options.triangleCount,
    thumbnailDataUrl: options.thumbnailDataUrl,
  });

  const record: Stored3DModelRecord = { ...meta, bytes };

  if (hasIndexedDB()) {
    try {
      const db = await openLibraryDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('Speichern in IndexedDB fehlgeschlagen.'));
      });
      db.close();
    } catch {
      memoryFallback.set(meta.id, record);
    }
  } else {
    memoryFallback.set(meta.id, record);
  }

  const blob = new Blob([bytes], { type: getMimeForFormat(meta.format) });
  const blobUrl = URL.createObjectURL(blob);
  blobUrlCache.set(meta.id, blobUrl);

  return { meta, blobUrl };
}

export async function list3DModelLibrary(): Promise<Stored3DModelMeta[]> {
  if (!hasIndexedDB()) {
    return Array.from(memoryFallback.values())
      .map(stripBytes)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  try {
    const db = await openLibraryDb();
    const records = await new Promise<Stored3DModelRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as Stored3DModelRecord[]) ?? []);
      req.onerror = () => reject(req.error ?? new Error('Lesen aus IndexedDB fehlgeschlagen.'));
    });
    db.close();
    return records
      .map(stripBytes)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return Array.from(memoryFallback.values())
      .map(stripBytes)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

export async function get3DModelRecord(id: string): Promise<Stored3DModelRecord | null> {
  if (!id) return null;
  if (!hasIndexedDB()) {
    return memoryFallback.get(id) ?? null;
  }
  try {
    const db = await openLibraryDb();
    const rec = await new Promise<Stored3DModelRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as Stored3DModelRecord | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rec ?? memoryFallback.get(id) ?? null;
  } catch {
    return memoryFallback.get(id) ?? null;
  }
}

export async function get3DModelBlobUrl(id: string): Promise<string | null> {
  if (!id) return null;
  const cached = blobUrlCache.get(id);
  if (cached) return cached;

  const rec = await get3DModelRecord(id);
  if (!rec) return null;

  const blob = new Blob([rec.bytes], { type: getMimeForFormat(rec.format) });
  const url = URL.createObjectURL(blob);
  blobUrlCache.set(id, url);
  return url;
}

export async function update3DModelLibraryMeta(
  id: string,
  patch: Partial<Pick<Stored3DModelMeta, 'meshCount' | 'triangleCount' | 'thumbnailDataUrl'>>,
): Promise<Stored3DModelMeta | null> {
  const existing = await get3DModelRecord(id);
  if (!existing) return null;
  const updated: Stored3DModelRecord = { ...existing, ...patch };

  if (hasIndexedDB()) {
    try {
      const db = await openLibraryDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(updated);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {
      memoryFallback.set(id, updated);
    }
  } else {
    memoryFallback.set(id, updated);
  }

  return stripBytes(updated);
}

export async function delete3DModelFromLibrary(id: string): Promise<void> {
  const cached = blobUrlCache.get(id);
  if (cached) {
    URL.revokeObjectURL(cached);
    blobUrlCache.delete(id);
  }
  memoryFallback.delete(id);

  if (!hasIndexedDB()) return;
  try {
    const db = await openLibraryDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore cleanup errors
  }
}
