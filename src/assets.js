import { gunzipSync } from 'fflate';

export const remoteAsset = source => source.startsWith('/assets/');

export function inlineAsset(source) {
  const raw = atob(source), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

export async function readAsset(source) {
  if (!remoteAsset(source)) return inlineAsset(source);

  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch(source, { signal: controller.signal, cache: attempt ? 'reload' : 'default' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return new Uint8Array(await response.arrayBuffer());
    } catch (error) {
      if (attempt) throw new Error('Không tải được dữ liệu game. Kiểm tra kết nối rồi thử lại.', { cause: error });
    } finally {
      clearTimeout(timeout);
    }
  }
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
