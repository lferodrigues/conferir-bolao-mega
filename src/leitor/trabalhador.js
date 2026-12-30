// Roda a leitura do recibo fora da tela principal, para o celular não travar.
import { lerRecibo } from './recibo.js';

self.onmessage = ({ data: { id, pixels, width, height, deitada, so } }) => {
  try {
    const r = lerRecibo({ data: new Uint8ClampedArray(pixels), width, height }, { deitada, so });
    self.postMessage({ id, r });
  } catch (e) {
    self.postMessage({ id, erro: String(e?.message || e) });
  }
};
