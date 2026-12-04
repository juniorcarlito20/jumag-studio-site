// Marcos do diário do Last Shelter, lidos (somente leitura) de
// C:\Projetos\LAST SHELTER\docs\PROGRESSO.md (tabela de tarefas: tarefas 1 a 16
// concluídas; a 17, de fechamento da etapa, ainda está em andamento).
// "testes" = placar "antes → depois" registrado no arquivo.
import type { Dupla } from './jogos';

export type Marco = { n: number; titulo: Dupla; testes: string };
const m = (n: number, pt: string, en: string, testes: string): Marco => ({ n, titulo: { pt, en }, testes });

export const diarioLastShelter: Marco[] = [
  m(1, 'Esqueleto do projeto e medição do celular', 'Project skeleton and phone performance measurement', '3'),
  m(2, 'Relógio do dia e da noite', 'Day and night clock', '3 → 9'),
  m(3, 'Personagem e câmera em terceira pessoa', 'Character and third-person camera', '9 → 13'),
  m(4, 'Controles de toque', 'Touch controls', '13 → 17'),
  m(5, 'Atributos de sobrevivência', 'Survival attributes', '25 → 33'),
  m(6, 'Itens, inventário e mochila', 'Items, inventory and backpack', '33 → 37'),
  m(7, 'Containers e saque', 'Containers and looting', '37 → 39'),
  m(8, 'Portas, trancas e barricadas', 'Doors, locks and barricades', '39 → 42'),
  m(9, 'Zumbis: corpo e inteligência', 'Zombies: body and intelligence', '42 → 47'),
  m(10, 'Combate corpo a corpo', 'Melee combat', '47 → 52'),
  m(11, 'Arma de fogo, mira e barulho', 'Firearm, aiming and noise', '52 → 57'),
  m(12, 'HUD', 'HUD', '57 → 61'),
  m(13, 'Bairro 1: o mundo', 'District 1: the world', '61 → 63'),
  m(14, 'Abrigo: depósito, oficina e telas', 'Shelter: storage, workshop and screens', '63 → 68'),
  m(15, 'Salvar, morrer e voltar', 'Saving, dying and coming back', '68 → 70'),
  m(16, 'Som provisório', 'Placeholder audio', '70 → 72'),
];
