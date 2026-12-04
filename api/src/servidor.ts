import { serve } from '@hono/node-server';
import { criarApp } from './app';
import { criarBancoPostgres } from './db';
import { configDoAmbiente } from './config';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL não definida. Configure a conexão com o Postgres.');
  process.exit(1);
}

const producao = process.env.NODE_ENV === 'production';
const origem = process.env.ORIGEM_SITE;
if (producao && !origem) {
  console.error(
    'ORIGEM_SITE não definida em produção. Defina o domínio do site (ex.: https://<dominio-do-site>) ' +
      'para liberar o CORS só para ele.',
  );
  process.exit(1);
}

if (producao && !process.env.SESSAO_SEGREDO) {
  console.error('SESSAO_SEGREDO não definida em produção. Gere uma com: openssl rand -hex 32');
  process.exit(1);
}
const config = configDoAmbiente();
if (!config.googleClientId || config.adminEmails.length === 0) {
  console.warn('[painel] GOOGLE_CLIENT_ID ou ADMIN_EMAILS não definidos: ninguém conseguirá entrar no painel.');
}

let banco;
try {
  banco = await criarBancoPostgres(url);
} catch (erro) {
  const mensagem = erro instanceof Error ? erro.message : String(erro);
  console.error(`Falha ao conectar ou criar as tabelas no Postgres: ${mensagem}`);
  process.exit(1);
}

const porta = Number(process.env.PORT ?? 3000);
serve({ fetch: criarApp(banco, origem ?? '*', { config }).fetch, port: porta }, (info) => {
  console.log(`API do site no ar na porta ${info.port}`);
});
