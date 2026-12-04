# Site JUMAG STUDIOS — Plano de execução

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Site portfólio bilíngue da JUMAG STUDIOS com 3 jogos, seção "Como criamos" (IA), press kit, lista de interessados e contato, publicado na Railway.

**Architecture:** Monorepo com `site/` (Astro estático, i18n PT/EN) e `api/` (Node + Hono + Postgres). Mídias reais gravadas por adb ficam brutas em `brutos/` (fora do git) e finais em `site/public/midia/`. Textos e dados dos jogos vivem em arquivos de dados, nunca espalhados no HTML.

**Tech Stack:** Astro 5, TypeScript, CSS puro; Node 22, Hono, `postgres` (porsager), Zod, Vitest; ffmpeg, scrcpy/adb; skill `estudio-midia`; Railway.

## Global Constraints
- Nome em um só lugar: `site/src/dados/estudio.ts` → `nome: "JUMAG STUDIOS"`.
- Cenas de jogo SEMPRE reais. Nenhum número inventado: cada número tem a fonte anotada em comentário.
- `C:\Projetos\LAST SHELTER`: SOMENTE LEITURA (outro agente trabalhando lá). Nunca editar, compilar nem rodar Godot nela.
- Fundo `#0B0F17`; gradiente da marca `#22D3EE → #A855F7`; jogos: Ninja `#FF7A1A`, Futsal `#22C55E`, Shelter `#B4472E`.
- Fontes: Rajdhani (títulos), Inter (texto), auto-hospedadas.
- Vídeos < 3 MB cada; imagens WebP; respeitar `prefers-reduced-motion`.
- Rotas: PT em `/`, EN em `/en/`; slugs `tiny-ninja-village`, `futsal-legends`, `last-shelter`.
- Lighthouse ≥ 90 (desempenho e acessibilidade) no celular.

## Estrutura de arquivos
```
site/
  astro.config.mjs
  src/dados/estudio.ts         # nome, frases, links, contato
  src/dados/jogos.ts           # 3 jogos: slug, cor, situação, recursos, ficha (PT/EN)
  src/dados/processo.ts        # números reais do processo + fonte
  src/i18n/textos.ts           # textos de interface PT/EN + t(idioma, chave)
  src/layouts/Base.astro       # head, OG, fontes, cabeçalho, rodapé, troca de idioma
  src/componentes/{Abertura,CartaoJogo,ComoCriamos,Historia,FormAvisar,FormContato,Galeria}.astro
  src/paginas-comuns/{Inicio,Jogo,Imprensa,Contato}.astro   # recebem prop idioma
  src/pages/index.astro, jogos/[slug].astro, imprensa.astro, contato.astro
  src/pages/en/...             # mesmas, com idioma="en"
  public/midia/<slug>/...      # trailer.mp4, loop.webm, capturas/*.webp
  public/marca/                # logo.svg, icone.png, og.png
api/
  src/app.ts                   # criarApp(db) → Hono
  src/validacao.ts             # esquemas Zod
  src/db.ts                    # conexão + migração
  src/servidor.ts              # entrada
  test/app.test.ts
ferramentas/gravar.sh          # gravação adb
```

---

### Task 1: Logo e identidade
**Files:** Create `public` drafts em `marca/propostas/`, final em `site/public/marca/{logo.svg,icone.png,og.png}`.
- [ ] Invocar skill `estudio-midia`; gerar 4 propostas: "JUMAG" grande (Rajdhani 700, gradiente da marca) + "GAME STUDIO" pequeno, fundo `#0B0F17` (base: rascunho do Junior).
- [ ] Abrir os PNG e conferir; mostrar ao Junior e PARAR até ele escolher.
- [ ] Exportar a escolhida: `logo.svg`, `icone.png` 512×512, `og.png` 1200×630 ("JUMAG STUDIOS — Jogos criados com IA").
- [ ] Commit `feat(marca): logo e imagens da JUMAG`.

### Task 2: Gravações e mídias
**Files:** Create `ferramentas/gravar.sh`; saídas em `brutos/` e `site/public/midia/`.
- [ ] `adb devices` mostra o aparelho; descobrir pacotes: `adb shell pm list packages | grep -i -E "ninja|futsal"`.
- [ ] `gravar.sh <pacote> <nome> <segundos>`:
```bash
#!/usr/bin/env bash
set -e
adb shell monkey -p "$1" -c android.intent.category.LAUNCHER 1 >/dev/null
sleep 6
adb shell screenrecord --bit-rate 12000000 --time-limit "$3" "/sdcard/$2.mp4"
adb pull "/sdcard/$2.mp4" "brutos/$2.mp4" && adb shell rm "/sdcard/$2.mp4"
```
- [ ] Gravar com o Junior jogando: ninja (vila, editor, ataque, história) e futsal (partida, gol, criação do atleta), ~3 min cada.
- [ ] Extrair capturas: `ffmpeg -ss T -i brutos/x.mp4 -frames:v 1 -c:v libwebp -q:v 82 site/public/midia/<slug>/capturas/NN.webp`; abrir cada uma e descartar as ruins (6 a 8 por jogo).
- [ ] Last Shelter: COPIAR (só leitura) as melhores imagens de `LAST SHELTER/docs/provas/**` para `site/public/midia/last-shelter/capturas/`.
- [ ] Com `estudio-midia`: trailer de 30 a 45 s por jogo (títulos + trilha), `loop.webm` de 4 s por cartão, `abertura.webm` de 10 s, vídeo "Como criamos" de ~40 s (plano → código → testes → jogo no celular), molduras de celular nas capturas.
- [ ] Conferir tamanho: `ls -la site/public/midia/**` → todo vídeo < 3 MB (senão `ffmpeg -crf 32`).
- [ ] Commit `feat(midia): gravações e trailers reais`.

### Task 3: Base do site (Astro, dados, i18n, layout)
**Files:** `site/package.json`, `astro.config.mjs`, `src/dados/*`, `src/i18n/textos.ts`, `src/layouts/Base.astro`.
- [ ] `npm create astro@latest site -- --template minimal --typescript strict --no-git --install`.
- [ ] `astro.config.mjs`:
```js
import { defineConfig } from 'astro/config';
export default defineConfig({
  site: 'https://jumag.up.railway.app',
  i18n: { defaultLocale: 'pt', locales: ['pt', 'en'], routing: { prefixDefaultLocale: false } },
});
```
- [ ] `src/dados/jogos.ts` exporta `type Jogo = { slug; nome; cor; situacao: 'em-breve'|'desenvolvimento'; motor; genero: {pt,en}; resumo: {pt,en}; recursos: {pt:string[],en:string[]} }` e `jogos: Jogo[]`. Conteúdo tirado de `meu primeiro jogo/docs/ROADMAP.md`, `FUTSAL LEGENDS/DOCUMENTO-BASE.md`, `LAST SHELTER/DOCUMENTO-BASE.md`.
- [ ] `src/dados/processo.ts`: contar testes reais (`grep -r "it(\|test(" meu primeiro jogo/tests | wc -l`, `ls FUTSAL LEGENDS/testes`), planos (`ls */docs/superpowers/plans`), APKs em `saidas/`; cada número com comentário da fonte.
- [ ] `src/i18n/textos.ts`: `export function t(idioma: 'pt'|'en', chave: keyof typeof textos.pt): string`.
- [ ] `Base.astro`: tokens CSS da marca, fontes, metas OG, cabeçalho com logo + menu + troca PT/EN, rodapé.
- [ ] `npm run build` sem erros. Commit `feat(site): base Astro com dados e i18n`.

### Task 4: Página inicial
**Files:** componentes `Abertura`, `CartaoJogo`, `ComoCriamos`, `Historia`, `FormAvisar`; `paginas-comuns/Inicio.astro`; `pages/index.astro`, `pages/en/index.astro`.
- [ ] Abertura com `abertura.webm` (atributos `autoplay muted loop playsinline`, poster WebP), frases do spec, rótulos "Código · Arte · Testes · Som".
- [ ] Cartões: vídeo carregado só ao entrar na tela (`IntersectionObserver`), inclinação 3D no hover, selo de situação.
- [ ] ComoCriamos com números de `processo.ts` e "A IA acelera, o criador decide."
- [ ] Animações desligadas com `@media (prefers-reduced-motion: reduce)`.
- [ ] `npm run build && npx astro preview`; capturas em 390 px e 1440 px (Playwright), abrir e conferir. Commit.

### Task 5: Páginas dos jogos, imprensa e contato
**Files:** `Galeria.astro`, `FormContato.astro`, `paginas-comuns/{Jogo,Imprensa,Contato}.astro`, `pages/jogos/[slug].astro` (+ EN), `imprensa.astro`, `contato.astro` (+ EN).
- [ ] `[slug].astro`: `getStaticPaths` a partir de `jogos`; trailer, galeria, recursos, ficha; diário só no Last Shelter (marcos de `LAST SHELTER/docs/PROGRESSO.md`, lido, não editado).
- [ ] Imprensa: descrições curta/longa, downloads; gerar `public/presskit/jumag-presskit.zip` (logos + capturas) com `npm run presskit` (script com `zip -r`).
- [ ] Verificar que não há 404: `npx linkinator dist --recurse` → 0 links quebrados. Commit.

### Task 6: API (TDD)
**Files:** `api/src/{validacao,app,db,servidor}.ts`, `api/test/app.test.ts`.
- [ ] Teste primeiro (`api/test/app.test.ts`), com banco falso em memória:
```ts
import { describe, it, expect } from 'vitest';
import { criarApp, type Banco } from '../src/app';
function bancoFalso(): Banco {
  const ints = new Set<string>(); const msgs: unknown[] = [];
  return {
    async addInteressado(e, j, i) { const k = e + '|' + j; if (ints.has(k)) return false; ints.add(k); return true; },
    async addMensagem(m) { msgs.push(m); },
  };
}
const post = (app: any, url: string, body: unknown) =>
  app.request(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
describe('api', () => {
  it('saude', async () => expect((await criarApp(bancoFalso()).request('/api/saude')).status).toBe(200));
  it('avisar aceita', async () => expect((await post(criarApp(bancoFalso()), '/api/avisar', { email: 'a@b.com', jogo: 'futsal-legends', idioma: 'pt' })).status).toBe(201));
  it('avisar duplicado', async () => { const app = criarApp(bancoFalso()); const b = { email: 'a@b.com', jogo: 'futsal-legends', idioma: 'pt' };
    await post(app, '/api/avisar', b); expect((await post(app, '/api/avisar', b)).status).toBe(200); });
  it('avisar recusa email', async () => expect((await post(criarApp(bancoFalso()), '/api/avisar', { email: 'x', jogo: 'futsal-legends', idioma: 'pt' })).status).toBe(400));
  it('robo (campo site preenchido) e ignorado', async () => expect((await post(criarApp(bancoFalso()), '/api/avisar', { email: 'a@b.com', jogo: 'futsal-legends', idioma: 'pt', site: 'x' })).status).toBe(400));
  it('contato aceita', async () => expect((await post(criarApp(bancoFalso()), '/api/contato', { nome: 'Ana', email: 'a@b.com', mensagem: 'Olá, parceria', tipo: 'parceria' })).status).toBe(201));
  it('contato recusa tipo', async () => expect((await post(criarApp(bancoFalso()), '/api/contato', { nome: 'Ana', email: 'a@b.com', mensagem: 'oi', tipo: 'x' })).status).toBe(400));
});
```
- [ ] `npx vitest run` → FAIL (módulo não existe).
- [ ] `validacao.ts`:
```ts
import { z } from 'zod';
const jogo = z.enum(['tiny-ninja-village', 'futsal-legends', 'last-shelter']);
export const Avisar = z.object({ email: z.string().email().max(200), jogo, idioma: z.enum(['pt', 'en']), site: z.string().max(0).optional() });
export const Contato = z.object({ nome: z.string().min(1).max(100), email: z.string().email().max(200), empresa: z.string().max(100).optional(),
  mensagem: z.string().min(2).max(3000), tipo: z.enum(['amigo', 'parceria', 'imprensa']), site: z.string().max(0).optional() });
```
- [ ] `app.ts`:
```ts
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { Avisar, Contato } from './validacao';
export interface Banco {
  addInteressado(email: string, jogo: string, idioma: string): Promise<boolean>;
  addMensagem(m: { nome: string; email: string; empresa?: string; mensagem: string; tipo: string }): Promise<void>;
}
const limite = new Map<string, number[]>();
function excedeu(ip: string) { const agora = Date.now(); const l = (limite.get(ip) ?? []).filter(t => agora - t < 60_000); l.push(agora); limite.set(ip, l); return l.length > 10; }
export function criarApp(db: Banco, origem = process.env.ORIGEM_SITE ?? '*') {
  const app = new Hono();
  app.use('/api/*', cors({ origin: origem }));
  app.get('/api/saude', c => c.json({ ok: true }));
  app.post('/api/avisar', async c => {
    if (excedeu(c.req.header('x-forwarded-for') ?? 'local')) return c.json({ erro: 'muitos' }, 429);
    const r = Avisar.safeParse(await c.req.json().catch(() => null));
    if (!r.success) return c.json({ erro: 'invalido' }, 400);
    const novo = await db.addInteressado(r.data.email.toLowerCase(), r.data.jogo, r.data.idioma);
    return c.json({ ok: true }, novo ? 201 : 200);
  });
  app.post('/api/contato', async c => {
    if (excedeu(c.req.header('x-forwarded-for') ?? 'local')) return c.json({ erro: 'muitos' }, 429);
    const r = Contato.safeParse(await c.req.json().catch(() => null));
    if (!r.success) return c.json({ erro: 'invalido' }, 400);
    const { site, ...m } = r.data; await db.addMensagem(m);
    return c.json({ ok: true }, 201);
  });
  return app;
}
```
- [ ] `npx vitest run` → 7 PASS.
- [ ] `db.ts`: conexão `postgres(process.env.DATABASE_URL)`, cria tabelas do spec (`CREATE TABLE IF NOT EXISTS`, `UNIQUE(email, jogo)`), `addInteressado` com `INSERT ... ON CONFLICT DO NOTHING RETURNING id` (retorna `true` se inseriu). `servidor.ts`: `serve({ fetch: criarApp(banco).fetch, port: Number(process.env.PORT ?? 3000) })`.
- [ ] Commit `feat(api): avisar, contato e saude com testes`.

### Task 7: Formulários ligados à API
**Files:** `FormAvisar.astro`, `FormContato.astro`; `site/.env` exemplo `PUBLIC_API_URL`.
- [ ] `fetch(import.meta.env.PUBLIC_API_URL + '/api/avisar')` com estados: enviando, "Pronto! Avisaremos você.", erro amigável + e-mail de contato. Campo escondido `site`. Aviso LGPD + link "remover meu e-mail" (mailto).
- [ ] Teste manual com a API local (`npm run dev` nas duas): envio ok, duplicado ok, API desligada → mensagem amigável. Commit.

### Task 8: Publicar na Railway
- [ ] Skill `use-railway`: projeto `jumag` com serviços `site` (root `site/`, build `npm run build`, start `npx serve dist -l $PORT`), `api` (root `api/`), Postgres; variáveis `DATABASE_URL`, `ORIGEM_SITE`, `PUBLIC_API_URL`; gerar domínios.
- [ ] Verificar `GET <api>/api/saude` → 200; envio real pelo site em produção grava no banco.
- [ ] Lighthouse celular na URL pública ≥ 90; capturas 390/1440 conferidas.
- [ ] Commit; entregar a URL ao Junior.
