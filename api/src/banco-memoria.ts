// Banco em memória: usado nos testes e no servidor-dev. Não grava nada em disco.
import type { Banco } from './app';
import type { InteressadoLinha, JogadorLinha, MensagemLinha, SessaoJogo } from './tipos';
import { DIA_MS, FUSO, SUMIDO_DIAS } from './tipos';

const diaSP = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(d);

interface JogadorMem { id: string; jogo: string; email: string | null; nome: string | null; versao: string; criado_em: Date; ultimo_em: Date }
interface SessaoMem { jogador_id: string; jogo: string; inicio: Date; duracao_s: number }

export function criarBancoMemoria() {
  const interessados: InteressadoLinha[] = [];
  const mensagens: MensagemLinha[] = [];
  const jogadores = new Map<string, JogadorMem>();
  const sessoes: SessaoMem[] = [];
  let seq = 0;

  const banco: Banco = {
    async addInteressado(email, jogo, idioma) {
      if (interessados.some((i) => i.email === email && i.jogo === jogo)) return false;
      interessados.push({ id: ++seq, email, jogo, idioma, criado_em: new Date() });
      return true;
    },
    async addMensagem(m) {
      mensagens.push({ id: ++seq, nome: m.nome, email: m.email, empresa: m.empresa || null, mensagem: m.mensagem, tipo: m.tipo, criado_em: new Date() });
    },
    async registrarSessao(s: SessaoJogo) {
      const agora = new Date();
      const j = jogadores.get(s.instalacao);
      if (!j) {
        jogadores.set(s.instalacao, { id: s.instalacao, jogo: s.jogo, email: s.email ?? null, nome: s.nome ?? null, versao: s.versao, criado_em: agora, ultimo_em: agora });
      } else {
        j.ultimo_em = agora;
        j.versao = s.versao;
        j.email = s.email ?? j.email;
        j.nome = s.nome ?? j.nome;
      }
      sessoes.push({ jogador_id: s.instalacao, jogo: s.jogo, inicio: agora, duracao_s: s.duracao_s });
    },
    async listarJogadores({ jogo, filtro, agora = new Date() }) {
      const corte = agora.getTime() - SUMIDO_DIAS * DIA_MS;
      const linhas: JogadorLinha[] = [];
      for (const j of jogadores.values()) {
        if (jogo && j.jogo !== jogo) continue;
        if (filtro === 'com-email' && !j.email) continue;
        if (filtro === 'sumidos' && j.ultimo_em.getTime() > corte) continue;
        const minhas = sessoes.filter((s) => s.jogador_id === j.id);
        linhas.push({ ...j, sessoes: minhas.length, tempo_s: minhas.reduce((a, s) => a + s.duracao_s, 0) });
      }
      return linhas.sort((a, b) => b.ultimo_em.getTime() - a.ultimo_em.getTime());
    },
    async resumoJogos(agora = new Date()) {
      const corte = agora.getTime() - SUMIDO_DIAS * DIA_MS;
      const hoje = diaSP(agora);
      const nomes = [...new Set([...jogadores.values()].map((j) => j.jogo))].sort();
      return nomes.map((jogo) => {
        const js = [...jogadores.values()].filter((j) => j.jogo === jogo);
        const ss = sessoes.filter((s) => s.jogo === jogo);
        const tempo = ss.reduce((a, s) => a + s.duracao_s, 0);
        return {
          jogo,
          total: js.length,
          com_email: js.filter((j) => j.email).length,
          ativos_7d: js.filter((j) => j.ultimo_em.getTime() > corte).length,
          tempo_medio_s: js.length ? Math.round(tempo / js.length) : 0,
          sessoes_hoje: ss.filter((s) => diaSP(s.inicio) === hoje).length,
        };
      });
    },
    async listarMensagens() {
      return [...mensagens].sort((a, b) => b.criado_em.getTime() - a.criado_em.getTime());
    },
    async listarInteressados() {
      return [...interessados].sort((a, b) => b.criado_em.getTime() - a.criado_em.getTime());
    },
  };
  return Object.assign(banco, { _jogadores: jogadores, _sessoes: sessoes, _mensagens: mensagens, _interessados: interessados });
}
export type BancoMemoria = ReturnType<typeof criarBancoMemoria>;
