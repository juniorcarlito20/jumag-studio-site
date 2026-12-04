# JUMAG Game Studios: site, API e painel

Site bilíngue (PT/EN) do estúdio indie **JUMAG**, que cria jogos mobile com apoio de inteligência artificial, mais a API de contato/lista de interessados e um painel administrativo.

> **English summary:** Source code of the JUMAG Game Studios website: a bilingual (PT/EN) static site built with Astro, a small Hono + PostgreSQL API (interest list, contact, Google-login admin panel) and its 87-test Vitest suite. Published for portfolio purposes only (all rights reserved).

![Página inicial do site](docs/img/home.png)

- Site no ar: https://jumag.up.railway.app
- Downloads dos jogos (APKs): https://github.com/juniorcarlito20/jumag-jogos

## O que tem aqui

- **Site** (`site/`): vitrine do estúdio com 3 jogos (Tiny Ninja Village, Futsal Legends, Last Shelter), seção "Como criamos", diário de desenvolvimento, press kit gerado no build, política de privacidade e contato.
- **API** (`api/`): recebe a lista de interessados ("Avisar") e contatos, com validação e proteção de origem (CORS).
- **Painel** (`/painel`, servido pela API): visão geral de interessados e jogadores, com login pelo Google.

## Tecnologias

Astro 5 · TypeScript · CSS puro · Node 22 · Hono · PostgreSQL (`postgres`) · Zod · Vitest · PGlite (testes de SQL) · Railway (hospedagem)

## Estrutura

```
site/   Astro: páginas, componentes, i18n (src/i18n), dados dos jogos, press kit (scripts/)
api/    Hono: rotas, painel, acesso ao banco (src/), testes (test/)
docs/   Especificações e plano do projeto (docs/superpowers)
DEPLOY.md  Passo a passo de publicação na Railway
```

## Como rodar

Requer Node 22+.

```bash
# site
cd site
npm i
npm run dev          # http://localhost:4321

# API e painel (modo desenvolvimento, sem banco real e com login simulado)
cd api
npm i
PAINEL_LOGIN_DEV=1 npm run dev
```

No Windows PowerShell: `$env:PAINEL_LOGIN_DEV=1; npm run dev`. Variáveis de produção estão descritas em `DEPLOY.md` e `site/.env.example`.

## Testes

```bash
cd api
npm test             # Vitest: 87 testes
```

Build do site: `cd site && npm run build` (gera o press kit e 17 páginas estáticas).

## Decisões de projeto

- **i18n PT/EN** com dicionário próprio e páginas geradas para os dois idiomas, sem biblioteca pesada.
- **Painel com login Google** (ID token verificado no servidor, lista de e-mails autorizados, sessão assinada), sem guardar senhas.
- **SQL validado com PGlite**: os testes executam as consultas reais em um Postgres em memória, sem depender de banco externo.
- **Site estático** com poucas dependências, para carregar rápido no celular.

## Licença

Todos os direitos reservados (ver `LICENSE`). Código publicado como portfólio; não é open source.
