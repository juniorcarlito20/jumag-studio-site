import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { Avisar, Contato, Sessao } from './validacao';
import type {
  ConsultaJogadores, InteressadoLinha, JogadorLinha, MensagemLinha, ResumoJogo, SessaoJogo,
} from './tipos';
import { criarVerificadorGoogle, type Verificador } from './google';
import { configDoAmbiente, type Config } from './config';
import { rotasPainel } from './painel';

export interface Banco {
  /** Retorna true se inseriu; false se o par (email, jogo) já existia. */
  addInteressado(email: string, jogo: string, idioma: string): Promise<boolean>;
  addMensagem(m: { nome: string; email: string; empresa?: string; mensagem: string; tipo: string }): Promise<void>;
  /** Cria o jogador se não existir, atualiza ultimo_em/versao (e e-mail, se vier) e grava a sessão. */
  registrarSessao(s: SessaoJogo): Promise<void>;
  listarJogadores(c: ConsultaJogadores): Promise<JogadorLinha[]>;
  resumoJogos(agora?: Date): Promise<ResumoJogo[]>;
  listarMensagens(): Promise<MensagemLinha[]>;
  listarInteressados(): Promise<InteressadoLinha[]>;
}

export interface OpcoesApp {
  verificador?: Verificador;
  config?: Config;
}

const JANELA_MS = 60_000;
const LIMITE_POR_JANELA = 10;

/**
 * Limite de envios por IP. O estado fica em cada app, não global.
 * Entradas com todos os envios fora da janela são apagadas: a cada chamada
 * (só o IP que chamou) e numa varredura periódica (os IPs que não voltam).
 */
function criarLimitador() {
  const registros = new Map<string, number[]>();

  const varrer = (agora: number) => {
    for (const [ip, tempos] of registros) {
      if (tempos.every((t) => agora - t >= JANELA_MS)) registros.delete(ip);
    }
  };

  const varredura = setInterval(() => varrer(Date.now()), JANELA_MS);
  varredura.unref(); // não impede o processo de encerrar

  return (ip: string) => {
    const agora = Date.now();
    const recentes = (registros.get(ip) ?? []).filter((t) => agora - t < JANELA_MS);
    recentes.push(agora);
    registros.set(ip, recentes);
    return recentes.length > LIMITE_POR_JANELA;
  };
}

/**
 * O Railway acrescenta o IP real do cliente no FIM de x-forwarded-for.
 * O primeiro item vem do próprio cliente e pode ser forjado, então usamos o último.
 */
function ipDoCliente(cabecalho: string | undefined) {
  const itens = cabecalho?.split(',') ?? [];
  return itens[itens.length - 1]?.trim() || 'local';
}

export function criarApp(db: Banco, origem = '*', opcoes: OpcoesApp = {}) {
  const config = opcoes.config ?? configDoAmbiente();
  const verificador = opcoes.verificador ?? criarVerificadorGoogle();
  const app = new Hono();
  const excedeu = criarLimitador();

  app.use('/api/*', cors({ origin: origem }));

  app.onError((erro, c) => {
    console.error('[api] erro não tratado:', erro);
    return c.json({ erro: 'interno' }, 500);
  });

  app.get('/api/saude', (c) => c.json({ ok: true }));

  app.post('/api/avisar', async (c) => {
    if (excedeu(ipDoCliente(c.req.header('x-forwarded-for')))) return c.json({ erro: 'muitos' }, 429);
    const r = Avisar.safeParse(await c.req.json().catch(() => null));
    if (!r.success) return c.json({ erro: 'invalido' }, 400);
    const novo = await db.addInteressado(r.data.email.toLowerCase(), r.data.jogo, r.data.idioma);
    return c.json({ ok: true }, novo ? 201 : 200);
  });

  app.post('/api/contato', async (c) => {
    if (excedeu(ipDoCliente(c.req.header('x-forwarded-for')))) return c.json({ erro: 'muitos' }, 429);
    const r = Contato.safeParse(await c.req.json().catch(() => null));
    if (!r.success) return c.json({ erro: 'invalido' }, 400);
    const { site, idioma, ...m } = r.data;
    await db.addMensagem(m);
    return c.json({ ok: true }, 201);
  });

  app.post('/api/jogo/sessao', async (c) => {
    if (excedeu(ipDoCliente(c.req.header('x-forwarded-for')))) return c.json({ erro: 'muitos' }, 429);
    const r = Sessao.safeParse(await c.req.json().catch(() => null));
    if (!r.success) return c.json({ erro: 'invalido' }, 400);
    const { id_token, ...s } = r.data;
    let identidade = null;
    // E-mail só entra por token verificado; nunca como texto solto.
    if (id_token) {
      identidade = await verificador(id_token, config.clientIdsJogos);
      if (!identidade) return c.json({ erro: 'invalido' }, 400);
    }
    await db.registrarSessao({ ...s, email: identidade?.email ?? null, nome: identidade?.nome ?? null });
    return c.body(null, 204);
  });

  rotasPainel(app, { db, config, verificador, excedeu: (c) => excedeu(ipDoCliente(c.req.header('x-forwarded-for'))) });

  return app;
}
