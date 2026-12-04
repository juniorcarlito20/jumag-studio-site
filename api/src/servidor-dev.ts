// Sobe a mesma app com um banco em memória, para testar o site e o painel sem Postgres.
// Não grava nada em disco: ao parar o processo, os dados somem.
// Dados de EXEMPLO (e-mails @exemplo.com) só existem aqui, nunca em produção.
import { serve } from '@hono/node-server';
import { criarApp } from './app';
import { criarBancoMemoria, type BancoMemoria } from './banco-memoria';
import { DIA_MS } from './tipos';

const banco = criarBancoMemoria();

function semearExemplos(b: BancoMemoria) {
  const agora = Date.now();
  let n = 0;
  const jogador = (jogo: string, email: string | null, nome: string | null, criadoHa: number, ultimoHa: number, sessoes: number[]) => {
    const id = `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
    b._jogadores.set(id, { id, jogo, email, nome, versao: '1.1.0', criado_em: new Date(agora - criadoHa * DIA_MS), ultimo_em: new Date(agora - ultimoHa * DIA_MS) });
    sessoes.forEach((d, i) => b._sessoes.push({ jogador_id: id, jogo, inicio: new Date(agora - ultimoHa * DIA_MS - i * 3_600_000), duracao_s: d }));
  };
  // [EXEMPLO] jogadores
  jogador('last-shelter', 'exemplo1@exemplo.com', 'Exemplo Um', 20, 0, [1500, 900, 2400]);
  jogador('last-shelter', null, null, 15, 1, [600, 420]);
  jogador('last-shelter', null, null, 30, 12, [3600]);
  jogador('last-shelter', 'exemplo2@exemplo.com', 'Exemplo Dois', 25, 9, [800, 1200]);
  jogador('futsal-legends', 'exemplo3@exemplo.com', 'Exemplo Três', 10, 2, [1800, 2700, 300, 600]);
  jogador('futsal-legends', null, null, 8, 0, [240]);
  jogador('futsal-legends', null, null, 40, 20, [90]);
  jogador('tiny-ninja-village', null, null, 6, 3, [5400, 1200]);
  jogador('tiny-ninja-village', 'exemplo4@exemplo.com', 'Exemplo Quatro', 14, 8, [2000]);
  // [EXEMPLO] site
  void b.addInteressado('exemplo1@exemplo.com', 'last-shelter', 'pt');
  void b.addInteressado('exemplo2@exemplo.com', 'todos', 'en');
  void b.addMensagem({ nome: 'Exemplo Parceria', email: 'parceria@exemplo.com', empresa: 'Empresa Exemplo', mensagem: '[EXEMPLO] Olá! Gostaríamos de conversar sobre uma parceria.', tipo: 'parceria' });
  void b.addMensagem({ nome: 'Exemplo Imprensa', email: 'imprensa@exemplo.com', mensagem: '[EXEMPLO] Podemos fazer uma matéria sobre o estúdio?', tipo: 'imprensa' });
}
semearExemplos(banco);

const base = banco;
const bancoDev = {
  ...base,
  async addInteressado(email: string, jogo: string, idioma: string) {
    console.log(`[dev] avisar: ${email}|${jogo} (${idioma})`);
    return base.addInteressado(email, jogo, idioma);
  },
  async addMensagem(m: Parameters<typeof base.addMensagem>[0]) {
    console.log(`[dev] contato novo de ${m.email} (${m.tipo})`);
    return base.addMensagem(m);
  },
};

// Em dev, o painel usa por padrão um admin de exemplo (sobrescreva com ADMIN_EMAILS).
process.env.ADMIN_EMAILS ??= 'admin@exemplo.com';

const porta = Number(process.env.PORT ?? 3000);
serve({ fetch: criarApp(bancoDev, '*').fetch, port: porta }, (info) => {
  console.log(`API de desenvolvimento (banco em memória, com dados de EXEMPLO) na porta ${info.port}`);
  if (process.env.PAINEL_LOGIN_DEV === '1') console.log(`Painel: http://localhost:${info.port}/painel/entrar`);
});
