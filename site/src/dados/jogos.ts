// Fatos tirados de: meu primeiro jogo/docs/ROADMAP.md, FUTSAL LEGENDS/DOCUMENTO-BASE.md
// e LAST SHELTER/DOCUMENTO-BASE.md. Nada inventado.
import { urlDownloads, playStoreAtiva } from './estudio.ts';
export type Idioma = 'pt' | 'en';
export type Dupla<T = string> = { pt: T; en: T };
/** `en: true` = existe também `<arquivo>-en.webp` (título em inglês na própria imagem). */
export type Captura = { arquivo: string; pt: string; en: string; versaoEn?: boolean };
/** Nome do arquivo da captura no idioma pedido. */
export const arquivoCaptura = (c: Captura, idioma: Idioma) => (idioma === 'en' && c.versaoEn ? `${c.arquivo}-en` : c.arquivo);
export type Jogo = {
  slug: string;
  nome: string;
  cor: string;
  /** Link da ficha na Google Play (quando a situação é 'disponivel'). */
  playStore?: string;
  /** Download direto do APK (enquanto a Play Store não está ativa). */
  apk?: { url: string; tamanhoMb: number; versao: string };
  situacao: 'em-breve' | 'disponivel' | 'desenvolvimento';
  motor: string;
  genero: Dupla;
  resumo: Dupla;
  descricaoCurta: Dupla;
  descricaoLonga: Dupla;
  recursos: { pt: string[]; en: string[] };
  ficha: { rotulo: Dupla; valor: Dupla }[];
  pasta: string;
  trailer: boolean;
  /** Captura usada como imagem de destaque (cartão e topo da página). */
  destaque: string;
  capturas: Captura[];
  evolucao?: { nivel: number; arquivo: string }[];
};

const d = (pt: string, en: string): Dupla => ({ pt, en });
const situacaoAtual = playStoreAtiva
  ? d('Disponível na Google Play', 'Available on Google Play')
  : d('Disponível para Android', 'Available for Android');

export const jogos: Jogo[] = [
  {
    slug: 'tiny-ninja-village',
    nome: 'Tiny Ninja Village',
    cor: '#FF7A1A',
    situacao: 'disponivel',
    playStore: 'https://play.google.com/store/apps/details?id=com.junior.tinyninjavillage',
    apk: { url: `${urlDownloads}/tiny-ninja-village-1.0.0.apk`, tamanhoMb: 166, versao: '1.0.0' },
    motor: 'React Native + Skia',
    genero: d('Estratégia de vila 2,5D', '2.5D village strategy'),
    resumo: d(
      'Construa e evolua sua vila ninja, treine tropas e defenda o que é seu em batalhas cheias de tiros e explosões.',
      'Build and grow your ninja village, train troops and defend what is yours in battles full of shots and explosions.'
    ),
    descricaoCurta: d(
      'Estratégia de vila 2,5D para Android: evolua sua vila ninja, treine 9 tropas e acompanhe uma história em capítulos.',
      '2.5D village strategy for Android: grow your ninja village, train 9 troops and follow a chaptered story.'
    ),
    descricaoLonga: d(
      'Tiny Ninja Village é um jogo de estratégia de vila em visual 2,5D, feito em React Native com Skia. O jogador constrói a vila peça por peça, evolui as construções com andaime e cobrança de recursos, treina o exército no quartel e o lança em batalhas com tropas animadas, defesas que vigiam e miram, tiros e explosões. Há 9 tropas com habilidades próprias, uma história em capítulos com narrador e 16 desafios que recompensam com ouro e experiência, nunca com gemas. Um editor permite arrastar e soltar as peças da vila, e a vila viva tem moradores e bichos.',
      'Tiny Ninja Village is a 2.5D village strategy game built with React Native and Skia. Players build the village piece by piece, upgrade buildings with scaffolding and resource costs, train an army at the barracks and send it into battles with animated troops, defenses that watch and aim, shots and explosions. There are 9 troops with their own abilities, a chaptered story with a narrator and 16 challenges that reward gold and experience, never gems. An editor lets you drag and drop village pieces, and the living village has residents and animals.'
    ),
    recursos: {
      pt: [
        '9 tropas com habilidades próprias (médica que segue o grupo, ninja da fumaça, atirador que prioriza defesas)',
        'Vila 2,5D construída peça por peça, que evolui de nível com andaime e cobrança de recursos',
        'Defesas que vigiam e miram, com tiros, explosões e ruínas',
        'História em capítulos com narrador e 16 desafios (ouro e XP, nunca gemas)',
        'Editor de vila: arrastar e soltar com grade verde e vermelha',
        'Vila viva: moradores, bichos e toques na tela',
        'Economia completa: coletar recursos, quartel que treina, centro de treinamento, construtores',
        'Músicas, efeitos e som próprio para cada tropa',
      ],
      en: [
        '9 troops with their own abilities (a medic that follows the group, a smoke ninja, a shooter that targets defenses first)',
        '2.5D village built piece by piece, upgraded level by level with scaffolding and resource costs',
        'Defenses that watch and aim, with shots, explosions and ruins',
        'Chaptered story with a narrator and 16 challenges (gold and XP, never gems)',
        'Village editor: drag and drop with a green and red grid',
        'Living village: residents, animals and touch reactions',
        'Full economy: collect resources, a barracks that trains, a training center, builders',
        'Music, effects and a distinct sound for each troop',
      ],
    },
    ficha: [
      { rotulo: d('Gênero', 'Genre'), valor: d('Estratégia de vila 2,5D', '2.5D village strategy') },
      { rotulo: d('Tecnologia', 'Technology'), valor: d('React Native + Skia', 'React Native + Skia') },
      { rotulo: d('Plataforma', 'Platform'), valor: d('Android', 'Android') },
      { rotulo: d('Situação', 'Status'), valor: situacaoAtual },
    ],
    pasta: 'tiny-ninja-village',
    trailer: true,
    destaque: 'vila-nivel-9',
    capturas: [
      { arquivo: 'ataque-explosao', pt: 'Ataque com tiros e explosões', en: 'Attack with shots and explosions' },
      { arquivo: 'tropas', pt: 'As tropas da vila', en: 'The village troops' },
      { arquivo: 'selecao-exercito', pt: 'Escolha do exército', en: 'Army selection' },
      { arquivo: 'mestra-haru', pt: 'A Mestra Haru em diálogo', en: 'Master Haru in dialogue' },
      { arquivo: 'historia-mapa', pt: 'Mapa da história', en: 'Story map' },
    ],
    evolucao: [3, 5, 8, 9].map((nivel) => ({ nivel, arquivo: `vila-nivel-${nivel}` })),
  },
  {
    slug: 'futsal-legends',
    nome: 'Futsal Legends',
    cor: '#22C55E',
    situacao: 'disponivel',
    playStore: 'https://play.google.com/store/apps/details?id=com.futsallegends.jogo',
    apk: { url: `${urlDownloads}/futsal-legends-1.0.0.apk`, tamanhoMb: 337, versao: '1.0.0' },
    motor: 'Godot 4',
    genero: d('Futsal arcade 5x5 em 3D', '5v5 arcade futsal in 3D'),
    resumo: d(
      'Crie seu atleta, monte seu time e viva uma carreira até virar lenda do futsal, em partidas rápidas de 2 a 4 minutos.',
      'Create your athlete, build your team and live a career until you become a futsal legend, in fast 2 to 4 minute matches.'
    ),
    descricaoCurta: d(
      'Futsal arcade 5x5 em 3D com atleta personalizável, modo carreira e partidas de 2 a 4 minutos.',
      '5v5 arcade futsal in 3D with a customizable athlete, career mode and 2 to 4 minute matches.'
    ),
    descricaoLonga: d(
      'Futsal Legends é um jogo de futsal arcade competitivo, em 3D, feito em Godot 4. As partidas são 5 contra 5, com quatro jogadores de linha e um goleiro por equipe, duram de 2 a 4 minutos e têm passes, chutes, dribles, marcação, desarmes e tiros livres. Cada pessoa cria o próprio atleta, com nome, aparência, número, uniformes, chuteiras e comemorações, e o acompanha em um modo carreira com experiência, evolução de atributos e competições cada vez mais difíceis. A proposta preserva o equilíbrio competitivo: raridade não deve significar vitória garantida para quem paga.',
      'Futsal Legends is a competitive arcade futsal game in 3D, built with Godot 4. Matches are 5 vs 5, with four outfield players and a goalkeeper per team, last 2 to 4 minutes and feature passes, shots, dribbles, marking, tackles and free kicks. Everyone creates their own athlete, with name, looks, number, kits, boots and celebrations, and follows them through a career mode with experience, attribute growth and ever harder competitions. The design protects competitive balance: rarity should never mean a guaranteed win for paying players.'
    ),
    recursos: {
      pt: [
        'Partidas 5 contra 5 com goleiros de comportamento próprio, de 2 a 4 minutos',
        'Atleta personalizável: aparência, número, uniformes, chuteiras e comemorações',
        'Modo carreira com experiência, evolução de atributos e competições crescentes',
        'Companheiros controlados por IA, com movimentação e cobertura defensiva',
        'Passes, chutes, dribles, desarmes e tiros livres',
        'Sistema de raridade pensado para preservar o equilíbrio competitivo',
        'Formações e estilos de jogo diferentes',
      ],
      en: [
        '5v5 matches with goalkeepers that have their own behavior, 2 to 4 minutes long',
        'Customizable athlete: looks, number, kits, boots and celebrations',
        'Career mode with experience, attribute growth and rising competitions',
        'AI teammates with movement and defensive cover',
        'Passes, shots, dribbles, tackles and free kicks',
        'Rarity system designed to protect competitive balance',
        'Different formations and play styles',
      ],
    },
    ficha: [
      { rotulo: d('Gênero', 'Genre'), valor: d('Futsal arcade 5x5 em 3D', '5v5 arcade futsal in 3D') },
      { rotulo: d('Tecnologia', 'Technology'), valor: d('Godot 4', 'Godot 4') },
      { rotulo: d('Plataforma', 'Platform'), valor: d('Android', 'Android') },
      { rotulo: d('Situação', 'Status'), valor: situacaoAtual },
    ],
    pasta: 'futsal-legends',
    trailer: true,
    destaque: 'fl-destaque',
    capturas: [
      { arquivo: 'fl-partida', pt: 'Partidas 5x5 em quadra', en: '5v5 matches on court', versaoEn: true },
      { arquivo: 'fl-partida-rapida', pt: 'Partida rápida: escolha o nível', en: 'Quick match: pick your level', versaoEn: true },
      { arquivo: 'fl-carreira', pt: 'Rumo ao título na carreira', en: 'Career: road to the title', versaoEn: true },
      { arquivo: 'fl-amigos', pt: 'Jogue com amigos', en: 'Play with friends', versaoEn: true },
      { arquivo: 'fl-treino', pt: 'Treine faltas e pênaltis', en: 'Practice free kicks and penalties', versaoEn: true },
      { arquivo: 'fl-customizacao', pt: 'Personalize time e atleta', en: 'Customize team and player', versaoEn: true },
      { arquivo: 'fl-uniformes', pt: 'Escolha o uniforme do seu time', en: 'Choose your team kit', versaoEn: true },
    ],
  },
  {
    slug: 'last-shelter',
    nome: 'Last Shelter',
    cor: '#E2552D',
    situacao: 'disponivel',
    playStore: 'https://play.google.com/store/apps/details?id=com.lastshelter.jogo',
    apk: { url: `${urlDownloads}/last-shelter-1.0.apk`, tamanhoMb: 235, versao: '1.0' },
    motor: 'Godot 4',
    genero: d('Sobrevivência zumbi TPS', 'TPS zombie survival'),
    resumo: d(
      'Explore uma cidade abandonada de dia, volte ao abrigo antes de a noite cair e sobreviva.',
      'Explore an abandoned city by day, return to your shelter before night falls and survive.'
    ),
    descricaoCurta: d(
      'Sobrevivência zumbi em terceira pessoa, em 3D estilizado: explore, colete, retorne e sobreviva. Primeira versão, com novidades a caminho.',
      'Third-person zombie survival in stylized 3D: explore, collect, return and survive. First release, with more on the way.'
    ),
    descricaoLonga: d(
      'Last Shelter é um jogo de sobrevivência em terceira pessoa num mundo dominado por zumbis, feito em Godot 4 com gráficos 3D estilizados. O jogador usa um abrigo como base: de dia sai para explorar uma cidade abandonada atrás de alimentos, remédios, armas, ferramentas e materiais, e precisa voltar antes de a noite transformar a cidade em um lugar muito perigoso. Em casa, guarda o que achou, fabrica equipamentos e melhora as estruturas. Slogan provisório: Explore, colete, retorne e sobreviva. Esta é a primeira versão: o jogo continua recebendo novidades.',
      'Last Shelter is a third-person survival game set in a world overrun by zombies, built with Godot 4 and stylized 3D graphics. The player uses a shelter as a base: by day they explore an abandoned city for food, medicine, weapons, tools and materials, and must return before night turns the city into a very dangerous place. Back home they store their finds, craft equipment and upgrade structures. Working slogan: Explore, collect, return and survive. This is the first release: the game keeps getting new content.'
    ),
    recursos: {
      pt: [
        'Câmera em terceira pessoa, com ajuste de ombro no combate',
        'Ciclo de dia e noite: a noite torna a cidade muito mais perigosa',
        'Exploração de uma cidade abandonada atrás de recursos',
        'Abrigo como base: depósito, oficina e melhorias',
        'Inventário e mochila com espaço limitado',
        'Combate corpo a corpo e com arma de fogo, com mira e barulho que atrai zumbis',
        'Zumbis com inteligência própria',
        'Moradores no abrigo, cada um com sua rotina, papel e pedidos',
        'Hordas que atacam o abrigo: todos ajudam a defender',
      ],
      en: [
        'Third-person camera with an over-the-shoulder adjustment in combat',
        'Day and night cycle: night makes the city far more dangerous',
        'Exploration of an abandoned city in search of resources',
        'Shelter as a base: storage, workshop and upgrades',
        'Inventory and backpack with limited space',
        'Melee and firearm combat, with aiming and noise that draws zombies',
        'Zombies with their own AI',
        'Shelter residents, each with a routine, a role and requests',
        'Hordes that attack the shelter: everyone helps defend it',
      ],
    },
    ficha: [
      { rotulo: d('Gênero', 'Genre'), valor: d('Sobrevivência zumbi TPS', 'TPS zombie survival') },
      { rotulo: d('Tecnologia', 'Technology'), valor: d('Godot 4', 'Godot 4') },
      { rotulo: d('Plataforma', 'Platform'), valor: d('Android', 'Android') },
      { rotulo: d('Situação', 'Status'), valor: situacaoAtual },
    ],
    pasta: 'last-shelter',
    trailer: true,
    destaque: 'ls-destaque',
    capturas: [
      { arquivo: 'ls-horda_ataca', pt: 'A horda está chegando', en: 'The horde is coming' },
      { arquivo: 'ls-todos_defendem', pt: 'Cada morador tem seu papel', en: 'Every resident has a role' },
      { arquivo: 'ls-pedidos_moradores', pt: 'Pedidos dos moradores', en: 'Resident requests' },
      { arquivo: 'ls-rotina_abrigo', pt: 'Um abrigo vivo', en: 'A living shelter' },
      { arquivo: 'ls-acampamento_corvos', pt: 'O acampamento dos Corvos', en: 'The Crows camp' },
      { arquivo: 'ls-noite', pt: 'Sobreviva à noite', en: 'Survive the night' },
      { arquivo: 'rua-central', pt: 'Rua central', en: 'Central street' },
      { arquivo: 'hospital-aerea', pt: 'Hospital visto de cima', en: 'Hospital from above' },
      { arquivo: 'hospital-entrada', pt: 'Entrada do hospital', en: 'Hospital entrance' },
      { arquivo: 'rua-hospital', pt: 'Rua do hospital', en: 'Hospital street' },
      { arquivo: 'interior-corredor', pt: 'Corredor interno', en: 'Inner corridor' },
      { arquivo: 'interior-enfermaria', pt: 'Enfermaria', en: 'Infirmary' },
      { arquivo: 'jogador-hospital', pt: 'Jogador no hospital', en: 'Player at the hospital' },
    ],
  },
];

export const jogoPorSlug = (slug: string) => jogos.find((j) => j.slug === slug)!;
