// Copia o leitor de texto (tesseract) e o idioma para public/ocr,
// para o site não depender de nenhum servidor de terceiros.
import { cpSync, mkdirSync, existsSync } from 'node:fs';

const destino = new URL('../public/ocr/', import.meta.url);
const nm = new URL('../node_modules/', import.meta.url);
mkdirSync(destino, { recursive: true });

const arquivos = [
  ['tesseract.js/dist/worker.min.js', 'worker.min.js'],
  ['tesseract.js-core/tesseract-core-lstm.wasm.js', 'tesseract-core-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js'],
  ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'eng.traineddata.gz'],
];
for (const [de, para] of arquivos) {
  const origem = new URL(de, nm);
  if (!existsSync(origem)) throw new Error(`Falta ${de}. Rode npm install antes.`);
  cpSync(origem, new URL(para, destino));
}
