// Converte o logo oficial (fundo preto) em WebP com transparência real:
// alfa = brilho do pixel, cor "desmultiplicada". O resultado se soma ao fundo escuro como o modo "screen".
import sharp from 'sharp';
const origem = '../marca/recortes/logo-principal-3x.png';
const { data, info } = await sharp(origem).resize({ width: 1100 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) {
  const r = data[i], g = data[i + 1], b = data[i + 2];
  const m = Math.max(r, g, b);
  const a = Math.max(0, m - 8) / (255 - 8);
  if (a <= 0) { data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0; continue; }
  const k = 255 / m;
  data[i] = Math.min(255, r * k); data[i + 1] = Math.min(255, g * k); data[i + 2] = Math.min(255, b * k);
  data[i + 3] = Math.round(a * 255);
}
await sharp(data, { raw: info }).webp({ quality: 82, alphaQuality: 95 }).toFile('public/marca/logo.webp');
console.log('ok', info.width, info.height);
