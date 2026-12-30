// Conversão para WebP no próprio aparelho.
async function abrir(arquivo) {
  try { return await createImageBitmap(arquivo, { imageOrientation: 'from-image' }); } catch { throw Object.assign(new Error('imagem'), { code: 'app/imagem-ruim' }); }
}

async function codificar(canvas, qualidade) {
  const direto = await new Promise((ok) => { canvas.toBlob(ok, 'image/webp', qualidade); });
  if (direto?.type === 'image/webp') return direto;
  // Safari e iPhone não gravam WebP: usa o codificador em WebAssembly, baixado só nesse caso.
  const { encode } = await import('@jsquash/webp');
  const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  return new Blob([await encode(pixels, { quality: Math.round(qualidade * 100) })], { type: 'image/webp' });
}

function desenhar(bmp, sx, sy, sw, sh, w, h) {
  const c = document.createElement('canvas');
  c.width = Math.round(w); c.height = Math.round(h);
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(bmp, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return c;
}

export async function paraWebp(arquivo, { lado, qualidade }) {
  const bmp = await abrir(arquivo);
  const e = Math.min(1, lado / Math.max(bmp.width, bmp.height));
  const c = desenhar(bmp, 0, 0, bmp.width, bmp.height, bmp.width * e, bmp.height * e);
  bmp.close?.();
  return codificar(c, qualidade);
}

/** Avatar quadrado de 192 px, recortado pelo centro, pronto para o banco. */
export async function fazerAvatar(arquivo) {
  const bmp = await abrir(arquivo);
  const l = Math.min(bmp.width, bmp.height);
  const c = desenhar(bmp, (bmp.width - l) / 2, (bmp.height - l) / 2, l, l, 192, 192);
  bmp.close?.();
  for (const q of [0.84, 0.7, 0.5, 0.3]) {
    const blob = await codificar(c, q);
    if (blob.size > 28000) continue;
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return `data:image/webp;base64,${btoa(bytes.reduce((t, b) => t + String.fromCharCode(b), ''))}`;
  }
  throw Object.assign(new Error('imagem'), { code: 'app/imagem-ruim' });
}
