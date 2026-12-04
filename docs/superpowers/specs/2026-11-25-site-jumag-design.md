# Site JUMAG STUDIOS — Especificação (2026-11-25)

## 1. Objetivo
Site portfólio do estúdio independente JUMAG STUDIOS (JUnior + MAGali), para mostrar aos amigos e, principalmente, a empresas de jogos em busca de parceria. Deve transmitir confiança e credibilidade e destacar o diferencial: **jogos criados por um criador guiando uma equipe de IAs**.

Nome de trabalho: **JUMAG STUDIOS** (grafia final a confirmar pelo Junior; trocar em um único arquivo de configuração).

## 2. Jogos apresentados
| Jogo | Gênero / tecnologia | Situação no site | Cor de destaque |
|---|---|---|---|
| Tiny Ninja Village | Estratégia de vila 2,5D — React Native + Skia | "Em breve na Google Play" | Laranja-fogo |
| Futsal Legends | Futsal arcade 5x5 3D — Godot 4 | "Em breve na Google Play" | Verde-quadra |
| Last Shelter | Sobrevivência zumbi TPS — Godot 4 | "Em desenvolvimento" + diário | Vermelho-ferrugem |

Fatos e números exibidos vêm somente das pastas dos jogos (nada inventado).

## 3. Páginas (PT em `/`, EN em `/en/`, botão de idioma)
1. **Início**
   - Abertura: logo, "Um estúdio independente que cria jogos com inteligência artificial", "Um criador. Uma equipe de IAs. Três jogos.", vídeo de fundo em loop com cenas reais, rótulos "Código · Arte · Testes · Som". Botões "Ver jogos" e "Para empresas".
   - Vitrine: 3 cartões com WebM curto ao passar o mouse ou tocar, e selo de situação.
   - "Como criamos": método (Junior diretor criativo; Claude planeja e revisa; OpenCode programa; IAs de arte, som e vídeo; teste no celular real), números reais do processo (testes, planos, versões de APK), vídeo de bastidores. Frase: "A IA acelera, o criador decide."
   - Números do trabalho (somente reais).
   - História JUMAG (Junior + Magali, foto opcional).
   - Chamada "Quer ser avisado no lançamento?" com e-mail.
2. **Página de cada jogo** (`/jogos/<slug>`): trailer, galeria, recursos, ficha técnica, situação, "me avise". Last Shelter: diário de desenvolvimento com marcos do `docs/PROGRESSO.md` dele.
3. **Para empresas / Press kit** (`/imprensa`): ficha do estúdio, descrições curta e longa de cada jogo, logos, imagens em alta resolução, ZIP para baixar, contato de parceria.
4. **Contato**: formulário e links.

Fora do escopo: blog, loja, login de jogadores, painel administrativo (projeto seguinte).

## 4. Visual
- Fundo `#0B0F17`; marca com gradiente ciano → roxo elétrico; cor própria por jogo.
- Títulos em Rajdhani ou Orbitron; texto em Inter.
- Movimento moderado: elementos que aparecem ao rolar, inclinação 3D nos cartões, brilho nos títulos, grade de circuito sutil. Respeita `prefers-reduced-motion`.
- Pensado primeiro para o celular (links chegam pelo WhatsApp).

## 5. Mídias (cenas de jogo sempre reais)
- Gravação no celular do Junior via adb (`scrcpy`/`screenrecord`), com os jogos já instalados. O Junior pode jogar enquanto a tela é gravada.
- **Last Shelter:** somente leitura (há outro agente trabalhando na pasta). Usar apenas capturas existentes em `docs/provas`, com a legenda "imagens do desenvolvimento".
- Peças: trailer de 30 a 45 s por jogo, vídeo de 10 s para a abertura, WebM de 3 a 5 s para os cartões, 6 a 8 capturas por jogo com moldura de celular, vídeo "Como criamos" (~40 s), 3 ou 4 propostas de logo + ícone, imagem de compartilhamento (Open Graph).
- Montagem, logo e trilha com a skill `estudio-midia`.
- Peso: cada vídeo com menos de 3 MB (WebM/MP4); imagens em WebP/AVIF.

## 6. Arquitetura (Railway, projeto "jumag")
- **site:** Astro (páginas estáticas, i18n PT/EN) servido como estático.
- **api:** Node + Hono.
  - `POST /api/avisar` `{email, jogo, idioma}` → 201; e-mail repetido no mesmo jogo → 200 sem duplicar; dado inválido → 400.
  - `POST /api/contato` `{nome, email, empresa?, mensagem, tipo: amigo|parceria|imprensa}` → 201 / 400.
  - `GET /api/saude` → 200.
- **Postgres:** tabelas `interessados(id, email, jogo, idioma, criado_em, UNIQUE(email, jogo))` e `mensagens(id, nome, email, empresa, mensagem, tipo, criado_em)`. O futuro painel lê essas mesmas tabelas.
- Proteções: campo escondido contra robôs, limite de envios por IP, validação de e-mail, CORS só para o domínio do site.
- Falhas: se a API cair, o formulário mostra uma mensagem amigável e o e-mail de contato; a página nunca quebra.
- LGPD: aviso de uso do e-mail e link para pedir remoção.
- Opcional, depois: aviso por e-mail ao Junior via Resend quando chegar mensagem de parceria.

## 7. Testes e verificação
- Testes automáticos da API: aceitar, recusar (400), duplicado e saúde.
- Capturas do site em tamanho de celular (390 px) e de computador (1440 px), conferidas pelo Claude.
- Lighthouse com nota de 90 ou mais em desempenho e acessibilidade.
- Links dos dois idiomas sem erro 404.

## 8. Ordem de execução
1. Logo (o Junior escolhe).
2. Gravações e mídias.
3. Site Astro.
4. API + Postgres.
5. Publicação na Railway.
6. (Projeto seguinte) Painel administrativo.
