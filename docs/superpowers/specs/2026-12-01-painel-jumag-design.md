# Painel JUMAG — Especificação (2026-12-01)

## 1. Objetivo
Painel privado do Junior (e de quem ele liberar) para acompanhar os jogos e o site: quem joga (por e-mail quando o jogador entrar com Google, anônimo por aparelho nos outros casos), quanto tempo joga, quem sumiu, além dos interessados e mensagens do site. Barato: mesmo serviço `api` e mesmo Postgres na Railway.

Decisões do Junior (01/12/2026): o painel é só dele; o jogador não tem área própria; login no jogo é **opcional** ("do jeito que você achar melhor"). Os jogos 1.0 saem sem login; a coleta entra numa versão 1.1 de cada jogo (fora deste projeto, ver §6).

## 2. Login do painel
- Botão "Entrar com Google" (Google Identity Services) em `/painel/entrar`.
- O navegador envia o ID token do Google para `POST /painel/entrar`; o servidor verifica a assinatura com as chaves públicas do Google (biblioteca `jose`, JWKS `https://www.googleapis.com/oauth2/v3/certs`), `aud = GOOGLE_CLIENT_ID`, `iss` do Google, `email_verified = true` e e-mail na lista `ADMIN_EMAILS` (variável de ambiente, separada por vírgula).
- Sessão: cookie `jumag_sessao` httpOnly, Secure (em produção), SameSite=Lax, assinado com HMAC (`SESSAO_SEGREDO`), validade 7 dias. `POST /painel/sair` apaga.
- Desenvolvimento local: com `NODE_ENV !== 'production'` e `PAINEL_LOGIN_DEV=1`, `/painel/entrar-dev` cria sessão para o primeiro e-mail de `ADMIN_EMAILS` (nunca em produção).
- O Junior cria uma vez o "ID do cliente OAuth" (tipo Aplicativo da Web) no Google Cloud, de graça; passo a passo no `DEPLOY.md`.

## 3. Dados novos (Postgres, CREATE IF NOT EXISTS)
- `jogadores(id uuid PK = id de instalação gerado pelo jogo, jogo text, email text NULL, nome text NULL, versao text, criado_em, ultimo_em)`; índice em `(jogo)`, `(email)`.
- `sessoes(id bigserial, jogador_id uuid FK, jogo text, inicio timestamptz, duracao_s int)`; índice em `(jogador_id)`, `(jogo, inicio)`.

## 4. API para os jogos (usada pela versão 1.1)
`POST /api/jogo/sessao` com JSON `{ instalacao: uuid, jogo: slug dos 3, versao: string ≤20, duracao_s: 0..86400, id_token?: string }`.
- Cria o jogador se não existir, atualiza `ultimo_em` e `versao`, grava uma sessão.
- Se vier `id_token` do Google, verifica (mesmo verificador, `aud` = `GOOGLE_CLIENT_IDS_JOGOS`, lista) e grava `email`/`nome` no jogador. E-mail nunca é aceito como texto solto.
- Limite por IP igual ao do site; dados inválidos → 400; sucesso → 204. CORS não se aplica (chamada do app).

## 5. Telas do painel (HTML gerado no servidor com `hono/jsx`, visual escuro do site)
1. **Visão geral** `/painel`: cartões por jogo — jogadores (total, com e-mail), ativos nos últimos 7 dias, tempo médio por jogador, sessões hoje; mais interessados e mensagens dos últimos 30 dias. Sem dados ainda → texto explicando que os números aparecem quando a versão 1.1 dos jogos sair.
2. **Jogadores** `/painel/jogadores?jogo=&filtro=todos|com-email|sumidos`: tabela com e-mail ou "anônimo", jogo, primeiro acesso, último acesso ("há N dias"), sessões, tempo total. "Sumido" = sem jogar há 7 dias ou mais.
3. **Mensagens** `/painel/mensagens`: contato do site, mais recentes primeiro, com tipo (amigo/parceria/imprensa).
4. **Interessados** `/painel/interessados` + baixar CSV `/painel/interessados.csv`.
5. **Downloads da Google Play**: seção na visão geral que explica que os números oficiais de instalação vêm dos relatórios diários do Play Console (conta de serviço + bucket de relatórios) e serão ligados depois que os apps existirem no Console. Nenhum número inventado.

## 6. Fora do escopo (próximos passos registrados)
- Versão 1.1 dos jogos: botão opcional "Entrar com Google" no menu, aviso de privacidade, id de instalação e envio de `POST /api/jogo/sessao` ao fechar/pausar. Tiny Ninja (Expo: Credential Manager/Google Sign-In) e Godot (plugin Android). Atualizar `/privacidade/` e o formulário "Segurança dos dados" da Play **antes** de publicar a 1.1.
- Importar relatórios de instalação do Play Console.

## 7. Testes
Vitest: verificação de token (JWKS falso com chave gerada no teste), lista de admins, cookie assinado (válido, adulterado, vencido), rotas do painel exigem sessão (302 para `/painel/entrar`), `/painel/entrar-dev` bloqueado em produção, `POST /api/jogo/sessao` (204, 400, e-mail só via token), consultas do painel com o banco falso. Captura de tela do painel em 390 e 1440 px conferida.
