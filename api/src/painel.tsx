import type { Context, Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { Banco } from './app';
import type { Config } from './config';
import type { Verificador } from './google';
import type { FiltroJogadores } from './tipos';
import { DIA_MS } from './tipos';
import { COOKIE_SESSAO, VALIDADE_MS, assinarSessao, lerSessao } from './sessao';
import { celulaCsv } from './csv';
import { PaginaEntrar, PaginaGeral, PaginaInteressados, PaginaJogadores, PaginaMensagens, JOGOS } from './paginas';

interface Ctx {
  db: Banco;
  config: Config;
  verificador: Verificador;
  excedeu: (c: Context) => boolean;
}

const PUBLICAS = new Set(['/painel/entrar', '/painel/entrar-dev', '/painel/sair']);

/** CSRF simples: POST só vale se o Origin existir e for o mesmo host da requisição. */
function origemValida(c: Context) {
  const origin = c.req.header('origin');
  const host = c.req.header('host') ?? new URL(c.req.url).host;
  if (!origin) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function rotasPainel(app: Hono, { db, config, verificador, excedeu }: Ctx) {
  const criarCookie = (c: Context, email: string) =>
    setCookie(c, COOKIE_SESSAO, assinarSessao(config.segredo, email, Date.now() + VALIDADE_MS), {
      httpOnly: true,
      sameSite: 'Lax',
      secure: config.producao,
      path: '/',
      maxAge: VALIDADE_MS / 1000,
    });

  // Cabeçalhos e guarda de sessão para tudo em /painel.
  app.use('/painel/*', async (c, next) => {
    c.header('Cache-Control', 'no-store');
    c.header('X-Robots-Tag', 'noindex, nofollow');
    if (PUBLICAS.has(c.req.path)) return next();
    const email = lerSessao(config.segredo, getCookie(c, COOKIE_SESSAO));
    if (!email || !config.adminEmails.includes(email.toLowerCase())) return c.redirect('/painel/entrar', 302);
    return next();
  });
  app.use('/painel', async (c, next) => {
    // /painel (sem barra final) não casa com '/painel/*': aplica a mesma guarda.
    c.header('Cache-Control', 'no-store');
    c.header('X-Robots-Tag', 'noindex, nofollow');
    const email = lerSessao(config.segredo, getCookie(c, COOKIE_SESSAO));
    if (!email || !config.adminEmails.includes(email.toLowerCase())) return c.redirect('/painel/entrar', 302);
    return next();
  });

  app.get('/painel/entrar', (c) => c.html(<PaginaEntrar clientId={config.googleClientId} loginDev={config.loginDev && !config.producao} />));

  app.post('/painel/entrar', async (c) => {
    if (!origemValida(c)) return c.json({ erro: 'origem' }, 403);
    if (excedeu(c)) return c.json({ erro: 'muitos' }, 429);
    const corpo = await c.req.json().catch(() => null);
    const credencial = corpo && typeof corpo.credential === 'string' ? corpo.credential : '';
    if (!credencial) return c.json({ erro: 'invalido' }, 400);
    const id = config.googleClientId ? await verificador(credencial, [config.googleClientId]) : null;
    if (!id) return c.json({ erro: 'token' }, 401);
    if (!config.adminEmails.includes(id.email.toLowerCase())) return c.json({ erro: 'sem-acesso' }, 403);
    criarCookie(c, id.email.toLowerCase());
    return c.json({ ok: true });
  });

  app.get('/painel/entrar-dev', (c) => {
    if (config.producao || !config.loginDev || config.adminEmails.length === 0) return c.notFound();
    criarCookie(c, config.adminEmails[0]);
    return c.redirect('/painel', 302);
  });

  app.post('/painel/sair', (c) => {
    if (!origemValida(c)) return c.text('origem inválida', 403);
    deleteCookie(c, COOKIE_SESSAO, { path: '/' });
    return c.redirect('/painel/entrar', 302);
  });

  app.get('/painel', async (c) => {
    const agora = new Date();
    const corte = agora.getTime() - 30 * DIA_MS;
    const [resumo, ints, msgs] = await Promise.all([db.resumoJogos(agora), db.listarInteressados(), db.listarMensagens()]);
    return c.html(
      <PaginaGeral
        resumo={resumo}
        interessados30={ints.filter((i) => i.criado_em.getTime() >= corte).length}
        mensagens30={msgs.filter((m) => m.criado_em.getTime() >= corte).length}
      />,
    );
  });

  app.get('/painel/jogadores', async (c) => {
    const f = c.req.query('filtro');
    const filtro: FiltroJogadores = f === 'com-email' || f === 'sumidos' ? f : 'todos';
    const j = c.req.query('jogo') ?? '';
    const jogo = j !== 'todos' && j in JOGOS ? j : '';
    const agora = new Date();
    const linhas = await db.listarJogadores({ jogo: jogo || undefined, filtro, agora });
    return c.html(<PaginaJogadores linhas={linhas} jogo={jogo} filtro={filtro} agora={agora} />);
  });

  app.get('/painel/mensagens', async (c) => c.html(<PaginaMensagens linhas={await db.listarMensagens()} />));

  app.get('/painel/interessados', async (c) => c.html(<PaginaInteressados linhas={await db.listarInteressados()} />));

  app.get('/painel/interessados.csv', async (c) => {
    const linhas = await db.listarInteressados();
    const csv = ['"email","jogo","idioma","criado_em"']
      .concat(linhas.map((i) => [i.email, i.jogo, i.idioma, i.criado_em].map(celulaCsv).join(',')))
      .join('\n') + '\n';
    c.header('Content-Disposition', 'attachment; filename="interessados-jumag.csv"');
    return c.body(csv, 200, { 'Content-Type': 'text/csv; charset=utf-8' });
  });
}
