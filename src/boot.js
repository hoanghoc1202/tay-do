// Keep the first HTML small; use the same resumable transport for the game code.
import APP from 'virtual:app';
import { readAsset } from './assets.js';

const failed = () => window.gameLoadFailed('Không tải được game. Kiểm tra kết nối rồi thử lại.');
readAsset(APP).then(bytes => {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'text/javascript' }));
  const script = document.createElement('script');
  script.src = url;
  script.onload = () => URL.revokeObjectURL(url);
  script.onerror = () => { URL.revokeObjectURL(url); failed(); };
  document.body.append(script);
}).catch(failed);
