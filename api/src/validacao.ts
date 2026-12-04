import { z } from 'zod';

const jogo = z.enum(['tiny-ninja-village', 'futsal-legends', 'last-shelter', 'todos']);

// `site` é o campo escondido contra robôs: tem de chegar vazio ou não existir.
export const Avisar = z.object({
  email: z.string().email().max(200),
  jogo,
  idioma: z.enum(['pt', 'en']),
  site: z.string().max(0).optional(),
});

export const Contato = z.object({
  nome: z.string().min(1).max(100),
  email: z.string().email().max(200),
  empresa: z.string().max(100).optional(),
  mensagem: z.string().min(2).max(3000),
  tipo: z.enum(['amigo', 'parceria', 'imprensa']),
  idioma: z.enum(['pt', 'en']).optional(),
  site: z.string().max(0).optional(),
});

export const Sessao = z.object({
  instalacao: z.string().uuid(),
  jogo: z.enum(['tiny-ninja-village', 'futsal-legends', 'last-shelter']),
  versao: z.string().min(1).max(20),
  duracao_s: z.number().int().min(0).max(86400),
  id_token: z.string().min(1).max(4096).optional(),
});
