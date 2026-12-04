// Prova que o SQL de db.ts roda num Postgres real (PGlite = Postgres em WASM, via socket)
// e que devolve o mesmo que o banco falso em memória para os mesmos dados.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { createServer } from 'node:net';
import postgres from 'postgres';
import type { Banco } from '../src/app';
import { criarBancoPostgres } from '../src/db';
import { criarBancoMemoria } from '../src/banco-memoria';
import { celulaCsv } from '../src/csv';

const portaLivre = () => new Promise<number>((ok, erro) => {
  const s = createServer();
  s.listen(0, '127.0.0.1', () => { const p = (s.address() as { port: number }).port; s.close(() => ok(p)); });
  s.on('error', erro);
});

// 2026-12-01 12:00 em São Paulo (UTC-3).
const AGORA = new Date('2026-12-01T15:00:00Z');
const h = (horas: number) => new Date(AGORA.getTime() - horas * 3_600_000);
const d = (dias: number) => h(dias * 24);

const U = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

let pg: PGlite;
let servidor: PGLiteSocketServer;
let url: string;
let admin: postgres.Sql;
let real: Banco;
const mem = criarBancoMemoria();

beforeAll(async () => {
  pg = await PGlite.create();
  const porta = await portaLivre();
  servidor = new PGLiteSocketServer({ db: pg, port: porta, host: '127.0.0.1', maxConnections: 10 });
  await servidor.start();
  url = `postgres://postgres:postgres@127.0.0.1:${porta}/postgres?sslmode=disable`;
  real = await criarBancoPostgres(url);
  await criarBancoPostgres(url); // segunda migração: tem que ser idempotente
  admin = postgres(url, { max: 1 });
}, 60_000);

afterAll(async () => {
  await admin?.end();
  await servidor?.stop();
  await pg?.close();
});

/** Ajusta tempos nos dois bancos para os mesmos valores conhecidos. */
async function ajustarJogador(id: string, criado: Date, ultimo: Date) {
  await admin`UPDATE jogadores SET criado_em = ${criado}, ultimo_em = ${ultimo} WHERE id = ${id}`;
  const j = mem._jogadores.get(id)!;
  j.criado_em = criado; j.ultimo_em = ultimo;
}
async function ajustarSessoes(id: string, inicios: Date[]) {
  const ids = await admin`SELECT id FROM sessoes WHERE jogador_id = ${id} ORDER BY id`;
  const minhas = mem._sessoes.filter((s) => s.jogador_id === id);
  for (let i = 0; i < inicios.length; i++) {
    await admin`UPDATE sessoes SET inicio = ${inicios[i]} WHERE id = ${ids[i].id}`;
    minhas[i].inicio = inicios[i];
  }
}
const ambos = async (f: (b: Banco) => Promise<unknown>) => { await f(real); await f(mem); };
const norm = (x: unknown) => JSON.parse(JSON.stringify(x));

describe('Postgres real (PGlite) vs banco em memória', () => {
  it('migração é idempotente e as tabelas existem', async () => {
    await criarBancoPostgres(url);
    const t = await admin`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY 1`;
    expect(t.map((r) => r.table_name)).toEqual(['interessados', 'jogadores', 'mensagens', 'sessoes']);
  });

  it('interessados: duplicidade, ordenação e CSV', async () => {
    const dados = [['a@x.com', 'jogoA', 'pt'], ['b@x.com', 'jogoA', 'en'], ['a@x.com', 'jogoB', 'pt'], ['=cmd@x.com', 'jogoB', 'pt']];
    for (const [e, j, i] of dados) {
      expect(await real.addInteressado(e, j, i)).toBe(true);
      expect(await mem.addInteressado(e, j, i)).toBe(true);
    }
    expect(await real.addInteressado('a@x.com', 'jogoA', 'en')).toBe(false);
    expect(await mem.addInteressado('a@x.com', 'jogoA', 'en')).toBe(false);
    const base = await admin`SELECT id FROM interessados ORDER BY id`;
    for (let i = 0; i < base.length; i++) {
      const t = h(10 - i);
      await admin`UPDATE interessados SET criado_em = ${t} WHERE id = ${base[i].id}`;
      mem._interessados[i].criado_em = t;
    }
    const r = await real.listarInteressados();
    const m = await mem.listarInteressados();
    expect(r).toHaveLength(4);
    expect(r.every((x) => typeof x.id === 'number')).toBe(true);
    const sem = (l: typeof r) => norm(l.map(({ id, ...resto }) => resto));
    expect(sem(r)).toEqual(sem(m));
    expect(r.map((x) => x.email)).toEqual(['=cmd@x.com', 'a@x.com', 'b@x.com', 'a@x.com']); // mais novo primeiro
    const csv = (l: typeof r) => l.map((x) => [x.email, x.jogo, x.idioma, x.criado_em].map(celulaCsv).join(',')).join('\n');
    expect(csv(r)).toEqual(csv(m));
    expect(csv(r)).toContain("\"'=cmd@x.com\"");
  });

  it('mensagens: empresa vazia vira null, mais novas primeiro', async () => {
    await ambos((b) => b.addMensagem({ nome: 'Ana', email: 'ana@x.com', empresa: 'Acme', mensagem: 'oi', tipo: 'parceria' }));
    await ambos((b) => b.addMensagem({ nome: 'Bia', email: 'bia@x.com', empresa: '', mensagem: 'olá "aspas" ç ã', tipo: 'duvida' }));
    const base = await admin`SELECT id FROM mensagens ORDER BY id`;
    for (let i = 0; i < base.length; i++) {
      await admin`UPDATE mensagens SET criado_em = ${h(5 - i)} WHERE id = ${base[i].id}`;
      mem._mensagens[i].criado_em = h(5 - i);
    }
    const r = await real.listarMensagens();
    const m = await mem.listarMensagens();
    const sem = (l: typeof r) => norm(l.map(({ id, ...resto }) => resto));
    expect(sem(r)).toEqual(sem(m));
    expect(r.map((x) => x.nome)).toEqual(['Bia', 'Ana']);
    expect(r[0].empresa).toBeNull();
  });

  describe('jogadores, sessões e resumo', () => {
    beforeAll(async () => {
      const S = (n: number, jogo: string, dur: number, extra: object = {}) =>
        ({ instalacao: U(n), jogo, versao: '1.0', duracao_s: dur, ...extra });
      await ambos(async (b) => {
        await b.registrarSessao(S(1, 'jogoA', 100, { email: 'um@x.com', nome: 'Um' }));
        await b.registrarSessao(S(1, 'jogoA', 200, { versao: '1.1' }));
        await b.registrarSessao(S(1, 'jogoA', 301));
        await b.registrarSessao(S(2, 'jogoA', 50));
        await b.registrarSessao(S(3, 'jogoA', 60, { email: 'tres@x.com', nome: 'Três' }));
        await b.registrarSessao(S(4, 'jogoA', 10));
        await b.registrarSessao(S(5, 'jogoB', 1000));
        await b.registrarSessao(S(6, 'jogoB', 5));
        await b.registrarSessao(S(6, 'jogoB', 6));
        await b.registrarSessao(S(7, 'jogoC', 7));
      });
      await ajustarJogador(U(1), d(30), h(1));
      await ajustarJogador(U(2), d(20), d(2));
      await ajustarJogador(U(3), d(30), d(7));              // fronteira: sumido (<= 7d)
      await ajustarJogador(U(4), d(30), h(6 * 24 + 23));    // ainda ativo
      await ajustarJogador(U(5), d(9), h(3));
      await ajustarJogador(U(6), d(9), h(4));
      await ajustarJogador(U(7), d(40), d(40));
      // 00:30 SP de hoje (03:30Z) conta; 23:30 SP de ontem (02:30Z) não
      await ajustarSessoes(U(1), [new Date('2026-12-01T03:30:00Z'), new Date('2026-12-01T02:30:00Z'), d(3)]);
      await ajustarSessoes(U(2), [AGORA]);
      await ajustarSessoes(U(3), [d(7)]);
      await ajustarSessoes(U(4), [d(6)]);
      await ajustarSessoes(U(5), [h(3)]);
      await ajustarSessoes(U(6), [h(4), d(1)]);
      await ajustarSessoes(U(7), [d(40)]);
    });

    it('e-mail/nome só sobrescrevem quando vêm; versão atualiza; contagens são number', async () => {
      const j = (await real.listarJogadores({ filtro: 'todos', agora: AGORA })).find((x) => x.id === U(1))!;
      expect(j.email).toBe('um@x.com');
      expect(j.nome).toBe('Um');
      expect(j.versao).toBe('1.0') // a última sessão vence;
      expect(j.sessoes).toBe(3);
      expect(j.tempo_s).toBe(601);
      expect(j.criado_em).toBeInstanceOf(Date);
    });

    for (const filtro of ['todos', 'com-email', 'sumidos'] as const) {
      for (const jogo of [undefined, 'jogoA', 'jogoB', 'jogoC', 'inexistente']) {
        it(`listarJogadores filtro=${filtro} jogo=${jogo ?? '-'}`, async () => {
          const r = await real.listarJogadores({ jogo, filtro, agora: AGORA });
          const m = await mem.listarJogadores({ jogo, filtro, agora: AGORA });
          expect(norm(r)).toEqual(norm(m));
        });
      }
    }

    it('listarJogadores: ordem por último acesso e filtros com números conhecidos', async () => {
      const todos = await real.listarJogadores({ filtro: 'todos', agora: AGORA });
      expect(todos.map((x) => x.id)).toEqual([U(1), U(5), U(6), U(2), U(4), U(3), U(7)]);
      expect((await real.listarJogadores({ filtro: 'sumidos', agora: AGORA })).map((x) => x.id)).toEqual([U(3), U(7)]);
      expect((await real.listarJogadores({ filtro: 'com-email', agora: AGORA })).map((x) => x.id)).toEqual([U(1), U(3)]);
    });

    it('resumoJogos: mesma forma e mesmos números do banco falso', async () => {
      const r = await real.resumoJogos(AGORA);
      const m = await mem.resumoJogos(AGORA);
      expect(norm(r)).toEqual(norm(m));
      expect(r).toEqual([
        { jogo: 'jogoA', total: 4, com_email: 2, ativos_7d: 3, tempo_medio_s: 180, sessoes_hoje: 2 },
        { jogo: 'jogoB', total: 2, com_email: 0, ativos_7d: 2, tempo_medio_s: 506, sessoes_hoje: 2 },
        { jogo: 'jogoC', total: 1, com_email: 0, ativos_7d: 0, tempo_medio_s: 7, sessoes_hoje: 0 },
      ]);
    });
  });
});
