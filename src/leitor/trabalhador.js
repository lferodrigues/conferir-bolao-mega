// Roda a leitura do recibo fora da tela principal, para o celular não travar.
import { lerRecibo } from './recibo.js';

self.onmessage = ({ data: { id, pixels, width, height, deitada } }) => {
  try {
    const r = lerRecibo({ data: new Uint8ClampedArray(pixels), width, height }, { deitada });
    self.postMessage({ id, r });
  } catch (e) {
    self.postMessage({ id, erro: String(e?.message || e) });
  }
};
