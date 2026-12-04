// Números reais do processo de criação. Contagem feita em 25/11/2026
// (fonte: .superpowers/sdd/2026-11-25-site-jumag/task-2b-report.md).
export const processo = {
  // 68 arquivos .md em "meu primeiro jogo/docs/superpowers/plans" + 5 .md em
  // "FUTSAL LEGENDS/docs/planos" (ls *.md | wc -l). Last Shelter: sem pasta de planos.
  planos: 73,
  // 270 arquivos *.test.ts em "meu primeiro jogo/tests" + 140 arquivos test_*.gd
  // em "FUTSAL LEGENDS/testes".
  arquivosDeTeste: 410,
  // 2.632 chamadas it(/test( nos .test.ts + 1.344 funções "func test_" nos .gd = 3.976
  // (contagem por padrão de texto, por isso exibimos "mais de 3.900").
  casosDeTeste: 3900,
  // 8 arquivos .apk em "meu primeiro jogo/saidas" (5 TinyNinjaVillage + 3 Jogo-de-Defesa).
  apks: 8,
  // Os 5 APKs TinyNinjaVillage-*.apk têm data 21/11 (14:20 a 16:43).
  versoesNoMesmoDia: 5,
  jogosEmProducao: 3,
} as const;
