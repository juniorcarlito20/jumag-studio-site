import { describe, it, expect, beforeAll } from 'vitest';
import { SignJWT, generateKeyPair, exportJWK, createLocalJWKSet, type JWK } from 'jose';
import { criarApp } from '../src/app';
import { criarBancoMemoria } from '../src/banco-memoria';
import { criarVerificadorGoogle } from '../src/google';
import { assinarSessao, lerSessao } from '../src/sessao';
import { celulaCsv } from '../src/csv';

const CLIENT = 'cliente-painel.apps.googleusercontent.com';
const CLIENT_JOGO = 'cliente-jogo.apps.googleusercontent.com';
const ADMIN = 'junior@exemplo.com';
const SEGREDO = 'segredo-de-teste-com-bastante-tamanho';

let chave: CryptoKey;
let outra: CryptoKey;
let verificador: ReturnType<typeof criarVerificadorGoogle>;

beforeAll(async () => {
  const par = await generateKeyPair('RS256');
  chave = par.privateKey;
  outra = (await generateKeyPair('RS256')).privateKey;
  const jwk: JWK = { ...(await exportJWK(par.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
  verificador = criarVerificadorGoogle(createLocalJWKSet({ keys: [jwk] }));
});

async function token(o: { aud?: string; email?: string; verificado?: boolean; exp?: string; iss?: string; key?: CryptoKey } = {}) {
  return new SignJWT({ email: o.email ?? ADMIN, email_verified: o.verificado ?? true, name: 'Fulano Teste' })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setIssuer(o.iss ?? 'https://accounts.google.com')
    .setAudience(o.aud ?? CLIENT)
    .setSubject('123')
    .setIssuedAt()
    .setExpirationTime(o.exp ?? '5m')
    .sign(o.key ?? chave);
}

function criar(extra: { producao?: boolean; loginDev?: boolean; admins?: string[]; db?: ReturnType<typeof criarBancoMemoria> } = {}) {
  const db = extra.db ?? criarBancoMemoria();
  const app = criarApp(db, '*', {
    verificador,
    config: {
      googleClientId: CLIENT,
      adminEmails: extra.admins ?? [ADMIN],
      segredo: SEGREDO,
      clientIdsJogos: [CLIENT_JOGO],
      loginDev: extra.loginDev ?? false,
      producao: extra.producao ?? false,
    },
  });
  return { app, db };
}
const cookieValido = (email = ADMIN, exp = Date.now() + 60_000) => `jumag_sessao=${encodeURIComponent(assinarSessao(SEGREDO, email, exp))}`;
const get = (app: any, url: string, cookie?: string) => app.request(url, { headers: cookie ? { cookie } : {} });
const postLogin = (app: any, corpo: unknown, origin = 'http://localhost') =>
  app.request('http://localhost/painel/entrar', { method: 'POST', headers: { 'content-type': 'application/json', origin, host: 'localhost' }, body: JSON.stringify(corpo) });

describe('verificador do Google', () => {
  it('aceita token válido', async () => {
    expect(await verificador(await token(), [CLIENT])).toMatchObject({ email: ADMIN, nome: 'Fulano Teste' });
  });
  it('recusa audiência errada', async () => expect(await verificador(await token({ aud: 'outro' }), [CLIENT])).toBeNull());
  it('recusa e-mail não verificado', async () => expect(await verificador(await token({ verificado: false }), [CLIENT])).toBeNull());
  it('recusa token vencido', async () => expect(await verificador(await token({ exp: '-1m' }), [CLIENT])).toBeNull());
  it('recusa emissor falso', async () => expect(await verificador(await token({ iss: 'https://falso.com' }), [CLIENT])).toBeNull());
  it('recusa assinatura de outra chave', async () => expect(await verificador(await token({ key: outra }), [CLIENT])).toBeNull());
  it('recusa lixo', async () => expect(await verificador('abc', [CLIENT])).toBeNull());
  it('recusa quando não há audiências configuradas', async () => expect(await verificador(await token(), [])).toBeNull());
});

describe('cookie de sessão', () => {
  it('válido devolve o e-mail', () => expect(lerSessao(SEGREDO, assinarSessao(SEGREDO, ADMIN, Date.now() + 1000))).toBe(ADMIN));
  it('adulterado é recusado', () => {
    const v = assinarSessao(SEGREDO, ADMIN, Date.now() + 1000);
    const [p, s] = v.split('.');
    const falso = Buffer.from(JSON.stringify({ email: 'outro@x.com', exp: Date.now() + 1000 })).toString('base64url');
    expect(lerSessao(SEGREDO, `${falso}.${s}`)).toBeNull();
    expect(lerSessao(SEGREDO, `${p}.${s}x`)).toBeNull();
  });
  it('vencido é recusado', () => expect(lerSessao(SEGREDO, assinarSessao(SEGREDO, ADMIN, Date.now() - 1))).toBeNull());
  it('segredo diferente é recusado', () => expect(lerSessao('outro-segredo', assinarSessao(SEGREDO, ADMIN, Date.now() + 1000))).toBeNull());
});

describe('rotas do painel exigem sessão', () => {
  for (const rota of ['/painel', '/painel/jogadores', '/painel/mensagens', '/painel/interessados', '/painel/interessados.csv']) {
    it(`${rota} sem cookie → 302 para /painel/entrar`, async () => {
      const r = await get(criar().app, rota);
      expect(r.status).toBe(302);
      expect(r.headers.get('location')).toBe('/painel/entrar');
    });
  }
  it('cookie adulterado → 302', async () => {
    const r = await get(criar().app, '/painel', cookieValido().slice(0, -3) + 'abc');
    expect(r.status).toBe(302);
  });
  it('cookie vencido → 302', async () => expect((await get(criar().app, '/painel', cookieValido(ADMIN, Date.now() - 5))).status).toBe(302));
  it('e-mail removido de ADMIN_EMAILS → 302', async () => expect((await get(criar({ admins: ['outro@x.com'] }).app, '/painel', cookieValido())).status).toBe(302));
  it('com sessão válida → 200 com no-store e noindex', async () => {
    const r = await get(criar().app, '/painel', cookieValido());
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toContain('no-store');
    expect(r.headers.get('x-robots-tag')).toContain('noindex');
    expect(await r.text()).toContain('Visão geral');
  });
  it('página de entrada é pública, com script do Google e noindex', async () => {
    const r = await get(criar().app, '/painel/entrar');
    expect(r.status).toBe(200);
    expect(r.headers.get('x-robots-tag')).toContain('noindex');
    const t = await r.text();
    expect(t).toContain('accounts.google.com/gsi/client');
    expect(t).toContain(CLIENT);
  });
  it('sem GOOGLE_CLIENT_ID a página explica', async () => {
    const app = criarApp(criarBancoMemoria(), '*', { verificador, config: { adminEmails: [ADMIN], segredo: SEGREDO, clientIdsJogos: [], loginDev: false, producao: false } });
    const t = await (await get(app, '/painel/entrar')).text();
    expect(t).toContain('GOOGLE_CLIENT_ID');
    expect(t).not.toContain('gsi/client');
  });
});

describe('login com Google', () => {
  it('token de admin → 200 e cookie httpOnly SameSite=Lax', async () => {
    const r = await postLogin(criar().app, { credential: await token() });
    expect(r.status).toBe(200);
    const c = r.headers.get('set-cookie')!;
    expect(c).toContain('jumag_sessao=');
    expect(c).toMatch(/HttpOnly/i);
    expect(c).toMatch(/SameSite=Lax/i);
    expect(c).not.toMatch(/Secure/i);
    const valor = decodeURIComponent(c.split(';')[0].split('=').slice(1).join('='));
    expect(lerSessao(SEGREDO, valor)).toBe(ADMIN);
  });
  it('em produção o cookie é Secure', async () => {
    const r = await postLogin(criar({ producao: true }).app, { credential: await token() });
    expect(r.headers.get('set-cookie')).toMatch(/Secure/i);
  });
  it('e-mail fora da lista → 403 sem cookie', async () => {
    const r = await postLogin(criar().app, { credential: await token({ email: 'intruso@x.com' }) });
    expect(r.status).toBe(403);
    expect(r.headers.get('set-cookie')).toBeNull();
  });
  it('token inválido → 401', async () => expect((await postLogin(criar().app, { credential: 'lixo' })).status).toBe(401));
  it('corpo sem credential → 400', async () => expect((await postLogin(criar().app, {})).status).toBe(400));
  it('Origin diferente do host → 403 (CSRF)', async () => {
    expect((await postLogin(criar().app, { credential: await token() }, 'http://evil.com')).status).toBe(403);
  });
  it('sair apaga o cookie e exige Origin correto', async () => {
    const { app } = criar();
    const ruim = await app.request('http://localhost/painel/sair', { method: 'POST', headers: { origin: 'http://evil.com', host: 'localhost', cookie: cookieValido() } });
    expect(ruim.status).toBe(403);
    const ok = await app.request('http://localhost/painel/sair', { method: 'POST', headers: { origin: 'http://localhost', host: 'localhost', cookie: cookieValido() } });
    expect(ok.status).toBe(302);
    expect(ok.headers.get('set-cookie')).toMatch(/jumag_sessao=;|Max-Age=0/i);
  });
});

describe('entrar-dev', () => {
  it('bloqueado em produção mesmo com PAINEL_LOGIN_DEV', async () => {
    expect((await get(criar({ producao: true, loginDev: true }).app, '/painel/entrar-dev')).status).toBe(404);
  });
  it('bloqueado sem PAINEL_LOGIN_DEV', async () => expect((await get(criar().app, '/painel/entrar-dev')).status).toBe(404));
  it('em dev cria sessão do primeiro admin e vai para /painel', async () => {
    const r = await get(criar({ loginDev: true, admins: ['a@x.com', 'b@x.com'] }).app, '/painel/entrar-dev');
    expect(r.status).toBe(302);
    expect(r.headers.get('location')).toBe('/painel');
    const c = r.headers.get('set-cookie')!;
    expect(lerSessao(SEGREDO, decodeURIComponent(c.split(';')[0].split('=').slice(1).join('=')))).toBe('a@x.com');
  });
  it('página de entrada mostra link de dev só quando liberado', async () => {
    expect(await (await get(criar({ loginDev: true }).app, '/painel/entrar')).text()).toContain('modo desenvolvimento');
    expect(await (await get(criar().app, '/painel/entrar')).text()).not.toContain('modo desenvolvimento');
  });
});

const UUID = '3f0c2c0e-9a52-4f43-8a77-0d6a1a4c9b11';
const sessao = (app: any, corpo: unknown) =>
  app.request('/api/jogo/sessao', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });

describe('POST /api/jogo/sessao', () => {
  const base = { instalacao: UUID, jogo: 'last-shelter', versao: '1.1.0', duracao_s: 120 };
  it('204 e cria jogador anônimo', async () => {
    const { app, db } = criar();
    expect((await sessao(app, base)).status).toBe(204);
    const l = await db.listarJogadores({ filtro: 'todos' });
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ email: null, sessoes: 1, tempo_s: 120 });
  });
  it('segunda sessão soma no mesmo jogador', async () => {
    const { app, db } = criar();
    await sessao(app, base); await sessao(app, { ...base, duracao_s: 30, versao: '1.1.1' });
    const l = await db.listarJogadores({ filtro: 'todos' });
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ sessoes: 2, tempo_s: 150, versao: '1.1.1' });
  });
  for (const [nome, corpo] of Object.entries({
    'uuid inválido': { ...base, instalacao: 'abc' },
    'jogo desconhecido': { ...base, jogo: 'outro' },
    'jogo todos': { ...base, jogo: 'todos' },
    'duração negativa': { ...base, duracao_s: -1 },
    'duração > 86400': { ...base, duracao_s: 86401 },
    'versão longa': { ...base, versao: 'x'.repeat(21) },
    'sem corpo': null,
  })) {
    it(`400: ${nome}`, async () => expect((await sessao(criar().app, corpo)).status).toBe(400));
  }
  it('e-mail em texto solto é ignorado', async () => {
    const { app, db } = criar();
    expect((await sessao(app, { ...base, email: 'falso@x.com' })).status).toBe(204);
    expect((await db.listarJogadores({ filtro: 'todos' }))[0].email).toBeNull();
  });
  it('e-mail vem do id_token verificado (aud dos jogos)', async () => {
    const { app, db } = criar();
    expect((await sessao(app, { ...base, id_token: await token({ aud: CLIENT_JOGO, email: 'jogador@exemplo.com' }) })).status).toBe(204);
    expect((await db.listarJogadores({ filtro: 'com-email' }))[0]).toMatchObject({ email: 'jogador@exemplo.com', nome: 'Fulano Teste' });
  });
  it('id_token com audiência do painel não vale para o jogo → 400', async () => {
    expect((await sessao(criar().app, { ...base, id_token: await token({ aud: CLIENT }) })).status).toBe(400);
  });
  it('id_token inválido → 400 e nada gravado', async () => {
    const { app, db } = criar();
    expect((await sessao(app, { ...base, id_token: 'lixo' })).status).toBe(400);
    expect(await db.listarJogadores({ filtro: 'todos' })).toHaveLength(0);
  });
  it('limite por IP → 429', async () => {
    const { app } = criar();
    const cab = { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.4' };
    for (let i = 0; i < 10; i++) await app.request('/api/jogo/sessao', { method: 'POST', headers: cab, body: JSON.stringify(base) });
    expect((await app.request('/api/jogo/sessao', { method: 'POST', headers: cab, body: JSON.stringify(base) })).status).toBe(429);
  });
});

describe('consultas do banco falso', () => {
  it('filtros, sumidos e resumo', async () => {
    const db = criarBancoMemoria();
    const agora = new Date('2026-12-10T15:00:00Z');
    const dia = 86_400_000;
    const add = (id: string, jogo: string, email: string | null, ultimoHa: number, dur: number) => {
      db._jogadores.set(id, { id, jogo, email, nome: null, versao: '1.1', criado_em: new Date(agora.getTime() - 30 * dia), ultimo_em: new Date(agora.getTime() - ultimoHa * dia) });
      db._sessoes.push({ jogador_id: id, jogo, inicio: new Date(agora.getTime() - ultimoHa * dia), duracao_s: dur });
    };
    add('a', 'last-shelter', 'a@x.com', 0, 600);
    add('b', 'last-shelter', null, 8, 300);
    add('c', 'futsal-legends', null, 7, 100);
    add('d', 'futsal-legends', 'd@x.com', 1, 200);
    expect((await db.listarJogadores({ filtro: 'todos', agora })).map((j) => j.id)).toEqual(['a', 'd', 'c', 'b']);
    expect((await db.listarJogadores({ filtro: 'com-email', agora })).map((j) => j.id).sort()).toEqual(['a', 'd']);
    expect((await db.listarJogadores({ filtro: 'sumidos', agora })).map((j) => j.id).sort()).toEqual(['b', 'c']);
    expect((await db.listarJogadores({ filtro: 'todos', jogo: 'futsal-legends', agora })).map((j) => j.id)).toEqual(['d', 'c']);
    const r = await db.resumoJogos(agora);
    expect(r.find((x) => x.jogo === 'last-shelter')).toEqual({ jogo: 'last-shelter', total: 2, com_email: 1, ativos_7d: 1, tempo_medio_s: 450, sessoes_hoje: 1 });
    expect(r.find((x) => x.jogo === 'futsal-legends')).toMatchObject({ total: 2, ativos_7d: 1, sessoes_hoje: 0 });
  });
});

describe('telas e CSV', () => {
  it('celulaCsv neutraliza fórmulas e escapa aspas', () => {
    expect(celulaCsv('=1+1')).toBe("\"'=1+1\"");
    expect(celulaCsv('+a')).toBe("\"'+a\"");
    expect(celulaCsv('-a')).toBe("\"'-a\"");
    expect(celulaCsv('@a')).toBe("\"'@a\"");
    expect(celulaCsv('diz "oi"')).toBe('"diz ""oi"""');
    expect(celulaCsv('ok')).toBe('"ok"');
  });
  it('CSV de interessados com cabeçalhos de download', async () => {
    const { app, db } = criar();
    await db.addInteressado('=cmd@x.com', 'todos', 'pt');
    await db.addInteressado('b@x.com', 'last-shelter', 'en');
    const r = await get(app, '/painel/interessados.csv', cookieValido());
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toContain('text/csv');
    expect(r.headers.get('content-disposition')).toContain('attachment');
    expect(r.headers.get('cache-control')).toContain('no-store');
    const t = await r.text();
    expect(t.split('\n')[0]).toBe('"email","jogo","idioma","criado_em"');
    expect(t).toContain("\"'=cmd@x.com\"");
  });
  it('mensagens escapam HTML', async () => {
    const { app, db } = criar();
    await db.addMensagem({ nome: '<script>alert(1)</script>', email: 'a@b.com', mensagem: 'oi <img src=x onerror=1>', tipo: 'parceria' });
    const t = await (await get(app, '/painel/mensagens', cookieValido())).text();
    expect(t).not.toContain('<script>alert(1)');
    expect(t).not.toContain('<img src=x');
    expect(t).toContain('&lt;script&gt;');
    expect(t).toContain('Parceria');
  });
  it('visão geral sem dados explica a versão 1.1; jogadores listam anônimo', async () => {
    const { app, db } = criar();
    expect(await (await get(app, '/painel', cookieValido())).text()).toContain('versão 1.1');
    await db.registrarSessao({ instalacao: UUID, jogo: 'last-shelter', versao: '1.1', duracao_s: 3700 });
    const t = await (await get(app, '/painel/jogadores?filtro=todos', cookieValido())).text();
    expect(t).toContain('anônimo');
    expect(t).toContain('1h 1min');
  });
  it('filtro e jogo inválidos na URL não quebram', async () => {
    expect((await get(criar().app, '/painel/jogadores?filtro=xx&jogo=<b>', cookieValido())).status).toBe(200);
  });
});
