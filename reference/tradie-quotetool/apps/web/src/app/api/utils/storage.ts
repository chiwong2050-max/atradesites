// storage.ts — ONE module for all file uploads. Swap the implementation here
// and nothing else in the app changes.
//
// Two backends, chosen by the STORAGE_BACKEND env var:
//   - "anything" (default while hosted on Anything): uses the platform upload
//     endpoint. No config needed.
//   - "local": writes files to a local directory and serves them from
//     /api/files/[...path]. Works on any plain server with a writable disk.
//
// Both return the same shape: { url, mimeType } or { error }.

export interface StorageInput {
  url?: string;
  buffer?: Buffer;
  base64?: string;
  /** Optional suggested file name for the local backend. */
  fileName?: string;
}

export interface StorageResult {
  url?: string;
  mimeType: string | null;
  error?: string;
}

const FALLBACK_API_UPLOAD = 'https://api.create.xyz/v0/upload';

function backend(): 'anything' | 'local' {
  return process.env.STORAGE_BACKEND === 'local' ? 'local' : 'anything';
}

function localDir(): string {
  return process.env.STORAGE_LOCAL_DIR || './uploads';
}

function publicBaseUrl(): string {
  return (process.env.STORAGE_PUBLIC_BASE_URL || '').replace(/\/$/, '');
}

function extensionForMime(mime: string | null, fallbackName?: string): string {
  if (fallbackName && fallbackName.includes('.')) {
    return fallbackName.split('.').pop()!.toLowerCase().slice(0, 8);
  }
  switch (mime) {
    case 'image/png':
      return 'png';
    case 'image/jpeg':
      return 'jpg';
    case 'image/webp':
      return 'webp';
    case 'image/gif':
      return 'gif';
    case 'image/svg+xml':
      return 'svg';
    default:
      return 'bin';
  }
}

/** Anything-hosted backend: POST to the platform upload endpoint. */
async function uploadViaAnything(input: StorageInput): Promise<StorageResult> {
  const apiBase = process.env.NEXT_PUBLIC_CREATE_API_BASE_URL?.replace(/\/$/, '');
  const endpoint = apiBase ? `${apiBase}/v0/upload` : FALLBACK_API_UPLOAD;
  const response = await exportFetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': input.buffer ? 'application/octet-stream' : 'application/json',
    },
    body: input.buffer
      ? new Uint8Array(input.buffer)
      : JSON.stringify({ base64: input.base64, url: input.url }),
  });

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    return {
      mimeType: null,
      error: `Upload failed (${response.status}): non-JSON response from upload service`,
    };
  }
  const data = (await response.json()) as {
    url?: string;
    mimeType?: string | null;
    error?: string;
  };
  if (!response.ok || !data.url) {
    return {
      mimeType: null,
      error: data.error ?? `Upload failed (${response.status})`,
    };
  }
  return { url: data.url, mimeType: data.mimeType || null };
}

/** Self-hosted backend: write to the local uploads directory. */
async function uploadToLocalDisk(input: StorageInput): Promise<StorageResult> {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const crypto = await import('node:crypto');

  let bytes: Buffer | null = null;
  let mimeType: string | null = null;

  if (input.buffer) {
    bytes = input.buffer;
  } else if (input.base64) {
    bytes = Buffer.from(input.base64, 'base64');
  } else if (input.url) {
    const res = await exportFetch(input.url);
    if (!res.ok) return { mimeType: null, error: `Could not fetch source file (${res.status})` };
    mimeType = res.headers.get('content-type');
    bytes = Buffer.from(await res.arrayBuffer());
  }
  if (!bytes || bytes.length === 0) {
    return { mimeType: null, error: 'No file content received.' };
  }
  if (bytes.length > 8 * 1024 * 1024) {
    return { mimeType: null, error: 'File is larger than 8 MB.' };
  }

  const dir = localDir();
  await fs.mkdir(dir, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${extensionForMime(mimeType, input.fileName)}`;
  await fs.writeFile(path.join(dir, name), bytes);

  const base = publicBaseUrl();
  const url = base ? `${base}/api/files/${name}` : `/api/files/${name}`;
  return { url, mimeType: mimeType ?? 'application/octet-stream' };
}

/** The one entry point the rest of the app calls. */
export async function storeFile(input: StorageInput): Promise<StorageResult> {
  try {
    if (backend() === 'local') {
      return await uploadToLocalDisk(input);
    }
    return await uploadViaAnything(input);
  } catch (error) {
    console.error('storeFile failed', error);
    return {
      mimeType: null,
      error: error instanceof Error ? error.message : 'Upload failed.',
    };
  }
}

export default storeFile;

import { exportFetch as exportFetch } from "../../../lib/export-server-fetch";
