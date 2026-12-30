import { makeCore } from './core.js';
const h = makeCore((m, t) => postMessage(m, t || []));
onmessage = e => h(e.data);
