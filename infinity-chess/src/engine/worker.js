import * as engine from './index.js';

self.onmessage = ({ data: { nr, fn, args } }) => self.postMessage({ nr, r: engine[fn](...args) });
