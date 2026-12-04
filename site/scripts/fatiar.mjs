// Corta uma captura longa em fatias para conferir com calma. Uso: node scripts/fatiar.mjs arquivo.png altura
import sharp from 'sharp';
const [arq, alt] = [process.argv[2], Number(process.argv[3] || 1400)];
const m = await sharp(arq).metadata();
const n = Math.ceil(m.height / alt);
for (let i = 0; i < n; i++) {
  const h = Math.min(alt, m.height - i * alt);
  const saida = arq.replace('.png', `_f${i + 1}.jpg`).replace('capturas/', 'capturas/fatias/');
  await sharp(arq).extract({ left: 0, top: i * alt, width: m.width, height: h }).jpeg({ quality: 80 }).toFile(saida);
}
console.log(m.width, m.height, n, 'fatias');
