import { describe, it, expect, vi } from 'vitest';
import { criarApp, type Banco } from '../src/app';
import { criarBancoMemoria } from '../src/banco-memoria';
const bancoFalso = (): Banco => criarBancoMemoria();
const post = (app: any, url: string, body: unknown, cabecalhos: Record<string, string> = {}) =>
  app.request(url, { method: 'POST', headers: { 'content-type': 'application/json', ...cabecalhos }, body: JSON.stringify(body) });
describe('api', () => {
  it('saude', async () => expect((await criarApp(bancoFalso()).request('/api/saude')).status).toBe(200));
  it('avisar aceita', async () => expect((await post(criarApp(bancoFalso()), '/api/avisar', { email: 'a@b.com', jogo: 'futsal-legends', idioma: 'pt' })).status).toBe(201));
  it('avisar duplicado', async () => { const app = criarApp(bancoFalso()); const b = { email: 'a@b.com', jogo: 'futsal-legends', idioma: 'pt' };
    await post(app, '/api/avisar', b); expect((await post(app, '/api/avisar', b)).status).toBe(200); });
  it('avisar recusa email', async () => expect((await post(criarApp(bancoFalso()), '/api/avisar', { email: 'x', jogo: 'futsal-legends', idioma: 'pt' })).status).toBe(400));
  it('robo (campo site preenchido) e ignorado', async () => expect((await post(criarApp(bancoFalso()), '/api/avisar', { email: 'a@b.com', jogo: 'futsal-legends', idioma: 'pt', site: 'x' })).status).toBe(400));
  it('avisar aceita "todos" como jogo', async () => expect((await post(criarApp(bancoFalso()), '/api/avisar', { email: 'a@b.com', jogo: 'todos', idioma: 'en', site: '' })).status).toBe(201));
  it('contato aceita', async () => expect((await post(criarApp(bancoFalso()), '/api/contato', { nome: 'Ana', email: 'a@b.com', mensagem: 'Olá, parceria', tipo: 'parceria' })).status).toBe(201));
  it('contato aceita idioma, empresa vazia e site vazio (campos do formulário)', async () => expect((await post(criarApp(bancoFalso()), '/api/contato', { nome: 'Ana', email: 'a@b.com', empresa: '', tipo: 'imprensa', mensagem: 'Olá, imprensa', idioma: 'en', site: '' })).status).toBe(201));
  it('contato recusa tipo', async () => expect((await post(criarApp(bancoFalso()), '/api/contato', { nome: 'Ana', email: 'a@b.com', mensagem: 'oi', tipo: 'x' })).status).toBe(400));

  it('limite: 11 envios do mesmo IP → o 11º recebe 429', async () => {
    const app = criarApp(bancoFalso());
    const cab = { 'x-forwarded-for': '203.0.113.7' };
    for (let i = 1; i <= 10; i++) {
      const r = await post(app, '/api/avisar', { email: `pessoa${i}@b.com`, jogo: 'futsal-legends', idioma: 'pt' }, cab);
      expect(r.status).toBe(201);
    }
    expect((await post(app, '/api/avisar', { email: 'pessoa11@b.com', jogo: 'futsal-legends', idioma: 'pt' }, cab)).status).toBe(429);
  });

  it('limite usa o último IP do x-forwarded-for (o que o Railway acrescenta)', async () => {
    const app = criarApp(bancoFalso());
    // Cliente forja o primeiro item a cada envio; o último (IP real) é sempre o mesmo.
    for (let i = 1; i <= 10; i++) {
      await post(app, '/api/avisar', { email: `falso${i}@b.com`, jogo: 'futsal-legends', idioma: 'pt' },
        { 'x-forwarded-for': `10.0.0.${i}, 203.0.113.9` });
    }
    expect((await post(app, '/api/avisar', { email: 'falso11@b.com', jogo: 'futsal-legends', idioma: 'pt' },
      { 'x-forwarded-for': '10.0.0.99, 203.0.113.9' })).status).toBe(429);
  });

  it('erro do banco vira 500 {erro:"interno"} e é registrado no console', async () => {
    const quebrado: Banco = {
      ...criarBancoMemoria(),
      async addInteressado() { throw new Error('banco fora do ar'); },
      async addMensagem() { throw new Error('banco fora do ar'); },
    };
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const r = await post(criarApp(quebrado), '/api/avisar', { email: 'a@b.com', jogo: 'futsal-legends', idioma: 'pt' });
      expect(r.status).toBe(500);
      expect(await r.json()).toEqual({ erro: 'interno' });
      expect(log).toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });
});
