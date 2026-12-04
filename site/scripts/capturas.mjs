// Gera capturas (390 px e 1440 px) de cada página PT e EN. Uso: node scripts/capturas.mjs [filtro]
// Requer `npm run build` e `npx astro preview --port 4399` rodando. Saída fora do git.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const saida = 'C:/Projetos/SITE PROMOCIONAL/.superpowers/sdd/2026-11-25-site-jumag/capturas';
mkdirSync(saida, { recursive: true });
const base = 'http://localhost:4399';
const caminhos = ['/', '/jogos/tiny-ninja-village/', '/jogos/futsal-legends/', '/jogos/last-shelter/', '/imprensa/', '/contato/', '/404.html'];
const filtro = process.argv[2];

const navegador = await chromium.launch({ channel: 'msedge' });
for (const [nome, largura, altura] of [['390', 390, 844], ['1440', 1440, 900]]) {
  const ctx = await navegador.newContext({ viewport: { width: largura, height: altura }, deviceScaleFactor: 1 });
  const pagina = await ctx.newPage();
  for (const lang of ['pt', 'en']) {
    for (const c of caminhos) {
      if (c === '/404.html' && lang === 'en') continue;
      const rota = (lang === 'en' && c !== '/404.html' ? '/en' : '') + c;
      if (filtro && !rota.includes(filtro)) continue;
      await pagina.goto(base + rota, { waitUntil: 'networkidle' });
      // revela tudo e para vídeos de fundo para uma captura estável
      await pagina.addStyleTag({ content: '.js .revelar{opacity:1!important;transform:none!important}*{scroll-behavior:auto!important}' });
      await pagina.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
        window.scrollTo(0, 0);
      });
      await pagina.waitForTimeout(500);
      const arquivo = `${saida}/${lang}-${(c.replace(/\W+/g, '_') || 'inicio').replace(/^_|_$/g, '') || 'inicio'}-${nome}.png`;
      await pagina.screenshot({ path: arquivo, fullPage: true });
      console.log(arquivo);
    }
  }
  await ctx.close();
}
await navegador.close();
