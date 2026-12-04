import postgres from 'postgres';
import type { Banco } from './app';
import type { InteressadoLinha, JogadorLinha, MensagemLinha, ResumoJogo } from './tipos';
import { FUSO } from './tipos';

// Tabelas do spec (docs/superpowers/specs/2026-11-25-site-jumag-design.md, seção 6).
// O painel lê estas mesmas tabelas, então os nomes e colunas não mudam sem migração.
// Tudo é CREATE ... IF NOT EXISTS: rodar de novo ao iniciar não apaga nem altera dados.

/** Cria as tabelas se não existirem. Roda a cada início da API. */
async function migrar(sql: postgres.Sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS interessados (
      id        bigserial PRIMARY KEY,
      email     text NOT NULL,
      jogo      text NOT NULL,
      idioma    text NOT NULL,
      criado_em timestamptz NOT NULL DEFAULT now(),
      UNIQUE (email, jogo)
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS mensagens (
      id        bigserial PRIMARY KEY,
      nome      text NOT NULL,
      email     text NOT NULL,
      empresa   text,
      mensagem  text NOT NULL,
      tipo      text NOT NULL,
      criado_em timestamptz NOT NULL DEFAULT now()
    )`;
  // Painel (docs/superpowers/specs/2026-12-01-painel-jumag-design.md, seção 3).
  await sql`
    CREATE TABLE IF NOT EXISTS jogadores (
      id        uuid PRIMARY KEY,
      jogo      text NOT NULL,
      email     text,
      nome      text,
      versao    text NOT NULL,
      criado_em timestamptz NOT NULL DEFAULT now(),
      ultimo_em timestamptz NOT NULL DEFAULT now()
    )`;
  await sql`CREATE INDEX IF NOT EXISTS jogadores_jogo_idx ON jogadores (jogo)`;
  await sql`CREATE INDEX IF NOT EXISTS jogadores_email_idx ON jogadores (email)`;
  await sql`
    CREATE TABLE IF NOT EXISTS sessoes (
      id         bigserial PRIMARY KEY,
      jogador_id uuid NOT NULL REFERENCES jogadores(id),
      jogo       text NOT NULL,
      inicio     timestamptz NOT NULL DEFAULT now(),
      duracao_s  int NOT NULL
    )`;
  await sql`CREATE INDEX IF NOT EXISTS sessoes_jogador_idx ON sessoes (jogador_id)`;
  await sql`CREATE INDEX IF NOT EXISTS sessoes_jogo_inicio_idx ON sessoes (jogo, inicio)`;
}

/** Conecta no Postgres, cria as tabelas se faltarem e devolve o banco usado pela app. */
export async function criarBancoPostgres(url: string): Promise<Banco> {
  const sql = postgres(url, { max: 5, onnotice: () => {} });
  await migrar(sql);
  return {
    // ON CONFLICT DO NOTHING: RETURNING só devolve linha quando inseriu de fato.
    async addInteressado(email, jogo, idioma) {
      const linhas = await sql`
        INSERT INTO interessados (email, jogo, idioma)
        VALUES (${email}, ${jogo}, ${idioma})
        ON CONFLICT (email, jogo) DO NOTHING
        RETURNING id`;
      return linhas.length > 0;
    },
    async addMensagem(m) {
      await sql`
        INSERT INTO mensagens (nome, email, empresa, mensagem, tipo)
        VALUES (${m.nome}, ${m.email}, ${m.empresa || null}, ${m.mensagem}, ${m.tipo})`;
    },
    async registrarSessao(s) {
      await sql.begin(async (tx) => {
        await tx`
          INSERT INTO jogadores (id, jogo, email, nome, versao)
          VALUES (${s.instalacao}, ${s.jogo}, ${s.email ?? null}, ${s.nome ?? null}, ${s.versao})
          ON CONFLICT (id) DO UPDATE SET
            ultimo_em = now(),
            versao = EXCLUDED.versao,
            email = COALESCE(EXCLUDED.email, jogadores.email),
            nome = COALESCE(EXCLUDED.nome, jogadores.nome)`;
        await tx`
          INSERT INTO sessoes (jogador_id, jogo, duracao_s)
          VALUES (${s.instalacao}, ${s.jogo}, ${s.duracao_s})`;
      });
    },
    async listarJogadores({ jogo, filtro, agora = new Date() }) {
      const linhas = await sql<JogadorLinha[]>`
        SELECT j.id, j.jogo, j.email, j.nome, j.versao, j.criado_em, j.ultimo_em,
               count(s.id)::int AS sessoes, COALESCE(sum(s.duracao_s), 0)::int AS tempo_s
        FROM jogadores j LEFT JOIN sessoes s ON s.jogador_id = j.id
        WHERE (${jogo ?? null}::text IS NULL OR j.jogo = ${jogo ?? null})
          AND (${filtro} <> 'com-email' OR j.email IS NOT NULL)
          AND (${filtro} <> 'sumidos' OR j.ultimo_em <= ${agora}::timestamptz - interval '7 days')
        GROUP BY j.id
        ORDER BY j.ultimo_em DESC
        LIMIT 1000`;
      return [...linhas];
    },
    async resumoJogos(agora = new Date()) {
      const linhas = await sql<ResumoJogo[]>`
        SELECT j.jogo,
               count(*)::int AS total,
               count(j.email)::int AS com_email,
               count(*) FILTER (WHERE j.ultimo_em > ${agora}::timestamptz - interval '7 days')::int AS ativos_7d,
               COALESCE(round(sum(t.tempo)::numeric / count(*)), 0)::int AS tempo_medio_s,
               COALESCE(sum(t.hoje), 0)::int AS sessoes_hoje
        FROM jogadores j
        LEFT JOIN LATERAL (
          SELECT sum(duracao_s) AS tempo,
                 count(*) FILTER (WHERE (inicio AT TIME ZONE ${FUSO})::date = (${agora}::timestamptz AT TIME ZONE ${FUSO})::date) AS hoje
          FROM sessoes WHERE jogador_id = j.id
        ) t ON true
        GROUP BY j.jogo ORDER BY j.jogo`;
      return [...linhas];
    },
    async listarMensagens() {
      return [...(await sql<MensagemLinha[]>`
        SELECT id::int, nome, email, empresa, mensagem, tipo, criado_em FROM mensagens ORDER BY criado_em DESC LIMIT 1000`)];
    },
    async listarInteressados() {
      return [...(await sql<InteressadoLinha[]>`
        SELECT id::int, email, jogo, idioma, criado_em FROM interessados ORDER BY criado_em DESC LIMIT 10000`)];
    },
  };
}
