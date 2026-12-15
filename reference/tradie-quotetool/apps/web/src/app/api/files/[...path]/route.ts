import { readFile } from 'node:fs/promises';
import { join, basename } from 'node:path';
import { localDir } from '../../utils/storage';

// Serves files written by the "local" storage backend. Only serves from the
// uploads directory; path traversal is blocked by taking the basename only.
export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const fileName = basename(segments[segments.length - 1] ?? '');
  if (!fileName || fileName.startsWith('.')) {
    return new Response('Not found', { status: 404 });
  }
  const filePath = join(localDir(), fileName);
  try {
    const bytes = await readFile(filePath);
    // Basic mime guess from extension.
    const ext = fileName.split('.').pop()?.toLowerCase();
    const mime =
      ext === 'png'
        ? 'image/png'
        : ext === 'jpg' || ext === 'jpeg'
          ? 'image/jpeg'
          : ext === 'webp'
            ? 'image/webp'
            : ext === 'gif'
              ? 'image/gif'
              : ext === 'svg'
                ? 'image/svg+xml'
                : 'application/octet-stream';
    return new Response(new Uint8Array(bytes), {
      headers: {
        'Content-Type': mime,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
