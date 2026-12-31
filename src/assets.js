import { gunzipSync } from 'fflate';

export const remoteAsset = source => source.startsWith('/assets/');

export function inlineAsset(source) {
  const raw = atob(source), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

// Small ranges avoid restarting multi-megabyte files when a CDN connection stalls.
const PART = 128 * 1024;
async function readPart(source, start, total) {
  const end = total == null ? start + PART - 1 : Math.min(total - 1, start + PART - 1);
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch(source, {
        signal: controller.signal, cache: attempt ? 'reload' : 'default',
        headers: { Range: `bytes=${start}-${end}` }
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      // Local/static servers may ignore Range. Accept a full response only first.
      if (response.status === 200 && start === 0) return { bytes, total: bytes.length };
      const range = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(response.headers.get('Content-Range') || '');
      if (response.status !== 206 || !range || +range[1] !== start ||
          +range[3] <= start || +range[3] > 128 * 1024 * 1024 ||
          +range[2] !== Math.min(end, +range[3] - 1) || bytes.length !== +range[2] - start + 1 ||
          (total != null && +range[3] !== total)) throw new Error('Invalid asset range');
      return { bytes, total: +range[3] };
    } catch (error) {
      if (attempt) throw new Error('Không tải được dữ liệu game. Kiểm tra kết nối rồi thử lại.', { cause: error });
    } finally {
      clearTimeout(timeout);
    }
  }
}

export async function readAsset(source) {
  if (!remoteAsset(source)) return inlineAsset(source);
  const first = await readPart(source, 0);
  if (first.bytes.length === first.total) return first.bytes;
  const bytes = new Uint8Array(first.total);
  bytes.set(first.bytes);
  let next = first.bytes.length, failed = false;
  const download = async () => {
    while (!failed && next < bytes.length) {
      const start = next; next += PART;
      try { bytes.set((await readPart(source, start, bytes.length)).bytes, start); }
      catch (error) { failed = true; throw error; }
    }
  };
  await Promise.all(Array.from({ length: Math.min(3, Math.ceil((bytes.length - next) / PART)) }, download));
  return bytes;
}

export async function inflateAsset(source) {
  const bytes = await readAsset(source);
  if (typeof DecompressionStream === 'function') {
    try {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      return await new Response(stream).arrayBuffer();
    } catch { /* Some browsers expose the API without working gzip support. */ }
  }
  const inflated = gunzipSync(bytes);
  return inflated.byteLength === inflated.buffer.byteLength ? inflated.buffer : inflated.slice().buffer;
}
