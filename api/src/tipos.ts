// Tipos do banco usados pelo painel e por POST /api/jogo/sessao.
export type FiltroJogadores = 'todos' | 'com-email' | 'sumidos';

export interface SessaoJogo {
  instalacao: string;
  jogo: string;
  versao: string;
  duracao_s: number;
  email?: string | null;
  nome?: string | null;
}

export interface ConsultaJogadores {
  jogo?: string;
  filtro: FiltroJogadores;
  agora?: Date;
}

export interface JogadorLinha {
  id: string;
  jogo: string;
  email: string | null;
  nome: string | null;
  versao: string;
  criado_em: Date;
  ultimo_em: Date;
  sessoes: number;
  tempo_s: number;
}

export interface ResumoJogo {
  jogo: string;
  total: number;
  com_email: number;
  ativos_7d: number;
  tempo_medio_s: number;
  sessoes_hoje: number;
}

export interface MensagemLinha {
  id: number;
  nome: string;
  email: string;
  empresa: string | null;
  mensagem: string;
  tipo: string;
  criado_em: Date;
}

export interface InteressadoLinha {
  id: number;
  email: string;
  jogo: string;
  idioma: string;
  criado_em: Date;
}

export const DIA_MS = 86_400_000;
export const SUMIDO_DIAS = 7;
export const FUSO = 'America/Sao_Paulo';
