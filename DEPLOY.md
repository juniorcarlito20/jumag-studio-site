# Deploy do site JUMAG na Railway

O projeto tem três partes: o banco (Postgres), a API (`api/`) e o site (`site/`).
Faça nesta ordem.

## 1. Criar o projeto e o banco

1. Na Railway, clique em **New Project** e escolha **Deploy from GitHub repo**. Selecione o repositório e a branch `site`.
2. No mesmo projeto, clique em **+ New** > **Database** > **PostgreSQL**. Deixe o nome padrão, `Postgres`.

## 2. Criar os dois serviços

Você terá dois serviços a partir do mesmo repositório:

- **api**: em **Settings** > **Root Directory**, coloque `api/`.
- **site**: em **Settings** > **Root Directory**, coloque `site/`.

## 3. Gerar os domínios antes das variáveis

Em cada serviço, vá em **Settings** > **Networking** > **Generate Domain** e anote os dois endereços, por exemplo:

- domínio do site: `https://<dominio-do-site>`
- domínio da API: `https://<dominio-da-api>`

Gere os domínios antes de configurar as variáveis. Sem eles, o site não sabe onde está a API.

## 4. Variáveis

**Serviço `api`** (aba **Variables**):

| Variável | Valor |
|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (use a referência ao Postgres, não copie o valor) |
| `ORIGEM_SITE` | o domínio do site, com `https://` e sem barra no fim |
| `NODE_ENV` | `production` |

Sem `ORIGEM_SITE` em produção, a API não sobe e mostra a mensagem de erro no log.

**Serviço `site`** (aba **Variables**):

| Variável | Valor |
|---|---|
| `PUBLIC_API_URL` | o domínio da API, com `https://` e sem barra no fim |

`PUBLIC_API_URL` é lida **durante o build**. Por isso a API precisa ter o domínio gerado antes do primeiro build do site. Se você mudar essa variável, faça um novo deploy do site.

## 5. Comandos de build e start

**api:**
- Build command: vazio (não precisa)
- Start command: `npm start`

**site:**
- Build command: `npm run build`
- Start command: `npm start`

O build do site gera antes o press kit (`public/presskit/jumag-presskit.zip`). Ele usa os arquivos de `site/public/marca/`, então essa pasta precisa estar no repositório.

## 6. Verificação

1. Abra `https://<domínio-da-api>/api/saude`. A resposta deve ser `{"ok":true}`.
2. Abra o site e envie o formulário "Avisar" de um jogo. Envie o mesmo e-mail de novo: a primeira vez deve dar sucesso e a segunda também (a API responde 200 em vez de 201).
3. Se algo falhar, veja os logs do serviço na Railway (aba **Deployments** > **View logs**).

## Painel (administração do estúdio)

O painel fica no próprio serviço `api`, em `https://<domínio-da-api>/painel`. Só entra quem estiver em `ADMIN_EMAILS`.

1. No [Google Cloud Console](https://console.cloud.google.com/), crie um projeto (ou use um existente) > **APIs e serviços** > **Credenciais** > **Criar credenciais** > **ID do cliente OAuth**. Se pedir, configure a tela de consentimento (tipo Externo, só o básico).
2. Tipo de aplicativo: **Aplicativo da Web**. Em **Origens JavaScript autorizadas**, coloque o domínio da api na Railway (ex.: `https://<dominio-da-api>`). Não precisa de URI de redirecionamento.
3. Copie o ID do cliente e cole na variável `GOOGLE_CLIENT_ID` do serviço `api`.
4. Gere o segredo da sessão com `openssl rand -hex 32` e cole em `SESSAO_SEGREDO`.

| Variável (serviço `api`) | Valor |
|---|---|
| `GOOGLE_CLIENT_ID` | ID do cliente OAuth criado acima |
| `ADMIN_EMAILS` | `juniorcarlito20@hotmail.com` (vários: separe por vírgula) |
| `SESSAO_SEGREDO` | saída de `openssl rand -hex 32`. **Obrigatória em produção**: sem ela a API não sobe |
| `GOOGLE_CLIENT_IDS_JOGOS` | opcional; IDs de cliente usados pelos jogos (versão 1.1), separados por vírgula |
| `PAINEL_LOGIN_DEV` | só para uso local (`1`). Nunca vale em produção |

Verificação: abra `/painel` (deve ir para `/painel/entrar`), entre com o Google e confira a visão geral. As tabelas `jogadores` e `sessoes` são criadas sozinhas ao iniciar a API.
