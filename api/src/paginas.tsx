import { raw } from 'hono/html';
import type { FC, PropsWithChildren } from 'hono/jsx';
import type { InteressadoLinha, JogadorLinha, MensagemLinha, ResumoJogo, FiltroJogadores } from './tipos';
import { DIA_MS, FUSO } from './tipos';

export const JOGOS: Record<string, string> = {
  'tiny-ninja-village': 'Tiny Ninja Village',
  'futsal-legends': 'Futsal Legends',
  'last-shelter': 'Last Shelter',
  todos: 'Todos os jogos',
};

// ---------- formatação ----------
const fmtData = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, dateStyle: 'short', timeStyle: 'short' });
export const dataHora = (d: Date) => fmtData.format(d);
export const duracao = (s: number) => {
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}min`;
  return `${Math.floor(m / 60)}h ${m % 60}min`;
};
export function haDias(d: Date, agora = new Date()) {
  const n = Math.floor((agora.getTime() - d.getTime()) / DIA_MS);
  if (n <= 0) return 'hoje';
  return n === 1 ? 'há 1 dia' : `há ${n} dias`;
}
const nomeJogo = (j: string) => JOGOS[j] ?? j;
const TIPOS: Record<string, string> = { amigo: 'Amigo', parceria: 'Parceria', imprensa: 'Imprensa' };

// ---------- layout ----------
const CSS = `
:root{--bg:#0B0F17;--card:#131A27;--borda:#232D40;--texto:#E6EAF2;--mudo:#93A0B8;--ciano:#22D3EE;--roxo:#A855F7;--aviso:#F59E0B}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--texto);font:16px/1.5 Inter,Saira,system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:var(--ciano)}
header.topo{border-bottom:1px solid var(--borda);background:#0E1420}
.topo-in{max-width:1100px;margin:0 auto;padding:12px 16px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 20px}
.marca{font-weight:800;letter-spacing:.04em;background:linear-gradient(90deg,var(--ciano),var(--roxo));-webkit-background-clip:text;background-clip:text;color:transparent}
nav{display:flex;flex-wrap:wrap;gap:4px 14px;flex:1}
nav a{color:var(--mudo);text-decoration:none;padding:6px 2px;border-bottom:2px solid transparent}
nav a.ativo,nav a:hover{color:var(--texto);border-bottom-color:var(--ciano)}
form.sair{margin:0;margin-left:auto}
@media(max-width:700px){nav{order:3;flex-basis:100%}}
button,.btn{font:inherit;background:var(--card);color:var(--texto);border:1px solid var(--borda);border-radius:8px;padding:6px 12px;cursor:pointer;text-decoration:none;display:inline-block}
.btn.prim{border-color:transparent;background:linear-gradient(90deg,var(--ciano),var(--roxo));color:#0B0F17;font-weight:700}
main{max-width:1100px;margin:0 auto;padding:20px 16px 48px}
h1{font-size:1.6rem;margin:.2rem 0 1rem}
h2{font-size:1.15rem;margin:1.6rem 0 .6rem}
.grade{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(250px,1fr))}
.card{background:var(--card);border:1px solid var(--borda);border-radius:12px;padding:16px}
.card h3{margin:0 0 10px;font-size:1.05rem;background:linear-gradient(90deg,var(--ciano),var(--roxo));-webkit-background-clip:text;background-clip:text;color:transparent;display:inline-block}
dl{margin:0;display:grid;grid-template-columns:1fr auto;gap:6px 12px}
dt{color:var(--mudo)}dd{margin:0;text-align:right}
.num,td.n,th.n{font-variant-numeric:tabular-nums}
.grande{font-size:1.8rem;font-weight:700;font-variant-numeric:tabular-nums}
.mudo{color:var(--mudo)}
.aviso{border-left:3px solid var(--aviso);background:#1b1a14;padding:10px 14px;border-radius:6px;margin:0 0 16px}
.rolagem{overflow-x:auto;border:1px solid var(--borda);border-radius:12px}
table{border-collapse:collapse;width:100%;min-width:640px}
th,td{padding:9px 12px;text-align:left;border-bottom:1px solid var(--borda);white-space:nowrap}
td.n,th.n{text-align:right}
th{color:var(--mudo);font-weight:600;background:#0E1420}
tr:last-child td{border-bottom:0}
td.quebra{white-space:normal;min-width:260px}
.filtros{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
.filtros a{padding:5px 12px;border:1px solid var(--borda);border-radius:999px;color:var(--mudo);text-decoration:none}
.filtros a.ativo{color:var(--texto);border-color:var(--ciano)}
.msg{white-space:pre-wrap;overflow-wrap:anywhere}
.centro{min-height:100vh;display:grid;place-items:center;padding:16px}
.login{max-width:420px;width:100%;text-align:center}
`;

export const Layout: FC<PropsWithChildren<{ titulo: string; ativo?: string; semNav?: boolean }>> = ({ titulo, ativo, semNav, children }) => (
  <html lang="pt-BR">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width,initial-scale=1" />
      <meta name="robots" content="noindex,nofollow" />
      <meta name="color-scheme" content="dark" />
      <title>{titulo} · Painel JUMAG</title>
      <style>{raw(CSS)}</style>
    </head>
    <body>
      {semNav ? null : (
        <header class="topo">
          <div class="topo-in">
            <strong class="marca">JUMAG · PAINEL</strong>
            <nav>
              {[
                ['/painel', 'Visão geral'],
                ['/painel/jogadores', 'Jogadores'],
                ['/painel/mensagens', 'Mensagens'],
                ['/painel/interessados', 'Interessados'],
              ].map(([href, nome]) => (
                <a href={href} class={ativo === href ? 'ativo' : ''}>{nome}</a>
              ))}
            </nav>
            <form class="sair" method="post" action="/painel/sair"><button type="submit">Sair</button></form>
          </div>
        </header>
      )}
      {children}
    </body>
  </html>
);

// ---------- login ----------
const SCRIPT_LOGIN = `
async function entrar(resp){
  var msg=document.getElementById('erro');msg.textContent='';
  try{
    var r=await fetch('/painel/entrar',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({credential:resp.credential})});
    if(r.ok){location.href='/painel';return;}
    msg.textContent=r.status===403?'Este e-mail não tem acesso ao painel.':'Não foi possível entrar. Tente de novo.';
  }catch(e){msg.textContent='Sem conexão com o servidor.';}
}`;

export const PaginaEntrar: FC<{ clientId?: string; loginDev: boolean }> = ({ clientId, loginDev }) => (
  <Layout titulo="Entrar" semNav>
    <div class="centro">
      <div class="card login">
        <h1><span class="marca">JUMAG · PAINEL</span></h1>
        {clientId ? (
          <>
            <p class="mudo">Entre com a conta Google autorizada.</p>
            <script src="https://accounts.google.com/gsi/client" async defer></script>
            <script>{raw(SCRIPT_LOGIN)}</script>
            <div id="g_id_onload" data-client_id={clientId} data-callback="entrar" data-auto_prompt="false"></div>
            <div style="display:flex;justify-content:center">
              <div class="g_id_signin" data-type="standard" data-theme="filled_black" data-size="large" data-text="signin_with" data-locale="pt-BR"></div>
            </div>
            <p id="erro" class="mudo" role="alert"></p>
          </>
        ) : (
          <p class="aviso">
            O login com Google ainda não foi configurado. Defina a variável <code>GOOGLE_CLIENT_ID</code> no servidor
            (passo a passo na seção "Painel" do DEPLOY.md).
          </p>
        )}
        {loginDev ? <p><a class="btn" href="/painel/entrar-dev">Entrar (modo desenvolvimento)</a></p> : null}
      </div>
    </div>
  </Layout>
);

// ---------- visão geral ----------
export const PaginaGeral: FC<{ resumo: ResumoJogo[]; interessados30: number; mensagens30: number }> = ({ resumo, interessados30, mensagens30 }) => {
  const vazio = resumo.length === 0;
  const jogos = ['tiny-ninja-village', 'futsal-legends', 'last-shelter'];
  return (
    <Layout titulo="Visão geral" ativo="/painel">
      <main>
        <h1>Visão geral</h1>
        {vazio ? (
          <p class="aviso">
            Ainda não chegaram dados de jogadores. Os números aparecem quando a versão 1.1 dos jogos sair e começar a enviar as sessões.
          </p>
        ) : null}
        <div class="grade">
          {jogos.map((j) => {
            const r = resumo.find((x) => x.jogo === j);
            return (
              <section class="card">
                <h3>{nomeJogo(j)}</h3>
                <dl>
                  <dt>Jogadores</dt><dd class="num">{r?.total ?? 0}</dd>
                  <dt>Com e-mail</dt><dd class="num">{r?.com_email ?? 0}</dd>
                  <dt>Ativos (7 dias)</dt><dd class="num">{r?.ativos_7d ?? 0}</dd>
                  <dt>Tempo médio por jogador</dt><dd class="num">{duracao(r?.tempo_medio_s ?? 0)}</dd>
                  <dt>Sessões hoje</dt><dd class="num">{r?.sessoes_hoje ?? 0}</dd>
                </dl>
              </section>
            );
          })}
        </div>
        <h2>Site (últimos 30 dias)</h2>
        <div class="grade">
          <a class="card" href="/painel/interessados" style="text-decoration:none;color:inherit">
            <div class="grande">{interessados30}</div><div class="mudo">interessados novos</div>
          </a>
          <a class="card" href="/painel/mensagens" style="text-decoration:none;color:inherit">
            <div class="grande">{mensagens30}</div><div class="mudo">mensagens de contato</div>
          </a>
        </div>
        <h2>Downloads da Google Play</h2>
        <p class="card mudo">
          Os números oficiais de instalação vêm dos relatórios diários do Play Console (conta de serviço + bucket de relatórios).
          Serão ligados aqui depois que os apps existirem no Console. Nenhum número é estimado.
        </p>
      </main>
    </Layout>
  );
};

// ---------- jogadores ----------
export const PaginaJogadores: FC<{ linhas: JogadorLinha[]; jogo: string; filtro: FiltroJogadores; agora: Date }> = ({ linhas, jogo, filtro, agora }) => {
  const url = (j: string, f: string) => `/painel/jogadores?jogo=${j}&filtro=${f}`;
  return (
    <Layout titulo="Jogadores" ativo="/painel/jogadores">
      <main>
        <h1>Jogadores</h1>
        <div class="filtros">
          {[['', 'Todos os jogos'], ...Object.entries(JOGOS).filter(([k]) => k !== 'todos')].map(([k, n]) => (
            <a href={url(k, filtro)} class={jogo === k ? 'ativo' : ''}>{n}</a>
          ))}
        </div>
        <div class="filtros">
          {[['todos', 'Todos'], ['com-email', 'Com e-mail'], ['sumidos', 'Sumidos (7+ dias)']].map(([k, n]) => (
            <a href={url(jogo, k)} class={filtro === k ? 'ativo' : ''}>{n}</a>
          ))}
        </div>
        {linhas.length === 0 ? (
          <p class="card mudo">Nenhum jogador neste filtro.</p>
        ) : (
          <div class="rolagem">
            <table>
              <thead>
                <tr><th>Jogador</th><th>Jogo</th><th>Primeiro acesso</th><th>Último acesso</th><th class="n">Sessões</th><th class="n">Tempo total</th></tr>
              </thead>
              <tbody>
                {linhas.map((l) => (
                  <tr>
                    <td>{l.email ?? <span class="mudo">anônimo</span>}{l.nome ? <span class="mudo"> · {l.nome}</span> : null}</td>
                    <td>{nomeJogo(l.jogo)}</td>
                    <td>{dataHora(l.criado_em)}</td>
                    <td>{dataHora(l.ultimo_em)} <span class="mudo">({haDias(l.ultimo_em, agora)})</span></td>
                    <td class="n">{l.sessoes}</td>
                    <td class="n">{duracao(l.tempo_s)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </Layout>
  );
};

// ---------- mensagens ----------
export const PaginaMensagens: FC<{ linhas: MensagemLinha[] }> = ({ linhas }) => (
  <Layout titulo="Mensagens" ativo="/painel/mensagens">
    <main>
      <h1>Mensagens do site</h1>
      {linhas.length === 0 ? (
        <p class="card mudo">Nenhuma mensagem ainda.</p>
      ) : (
        <div class="rolagem">
          <table>
            <thead><tr><th>Data</th><th>Tipo</th><th>Quem</th><th>Mensagem</th></tr></thead>
            <tbody>
              {linhas.map((m) => (
                <tr>
                  <td>{dataHora(m.criado_em)}</td>
                  <td>{TIPOS[m.tipo] ?? m.tipo}</td>
                  <td>{m.nome}<br /><a href={`mailto:${m.email}`}>{m.email}</a>{m.empresa ? <span class="mudo"><br />{m.empresa}</span> : null}</td>
                  <td class="quebra msg">{m.mensagem}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  </Layout>
);

// ---------- interessados ----------
export const PaginaInteressados: FC<{ linhas: InteressadoLinha[] }> = ({ linhas }) => (
  <Layout titulo="Interessados" ativo="/painel/interessados">
    <main>
      <h1>Interessados</h1>
      <p><a class="btn prim" href="/painel/interessados.csv">Baixar CSV</a> <span class="mudo num">{linhas.length} no total</span></p>
      {linhas.length === 0 ? (
        <p class="card mudo">Ninguém pediu aviso ainda.</p>
      ) : (
        <div class="rolagem">
          <table>
            <thead><tr><th>E-mail</th><th>Jogo</th><th>Idioma</th><th>Data</th></tr></thead>
            <tbody>
              {linhas.map((i) => (
                <tr><td>{i.email}</td><td>{nomeJogo(i.jogo)}</td><td>{i.idioma}</td><td>{dataHora(i.criado_em)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  </Layout>
);
