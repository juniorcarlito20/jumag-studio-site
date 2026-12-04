// Gera public/presskit/jumag-presskit.zip com logos, ícone e capturas dos três jogos.
// Uso: npm run presskit (também roda antes do build). O ZIP não vai para o git.
import { ZipArchive } from 'archiver';
import { createWriteStream, existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { jogos } from '../src/dados/jogos.ts';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const destino = resolve(raiz, 'public/presskit/jumag-presskit.zip');
mkdirSync(dirname(destino), { recursive: true });

const saida = createWriteStream(destino);
const zip = new ZipArchive({ zlib: { level: 9 } });
const pronto = new Promise((ok, falha) => {
  saida.on('close', ok);
  zip.on('error', falha);
});
zip.pipe(saida);

const adicionar = (de, para) => {
  const caminho = resolve(raiz, 'public', de);
  if (!existsSync(caminho)) throw new Error(`Arquivo não encontrado: ${de}`);
  zip.file(caminho, { name: para });
};

for (const f of ['logo.webp', 'logo.svg', 'simbolo.svg', 'icone.png', 'og.png']) adicionar(`marca/${f}`, `logos/${f}`);
for (const j of jogos) {
  for (const c of j.capturas) adicionar(`midia/${j.pasta}/capturas/${c.arquivo}.webp`, `imagens/${j.slug}/${c.arquivo}.webp`);
}

const linhas = [
  'JUMAG GAME STUDIOS - Press kit / Kit de imprensa',
  'Play · Create · Inspire',
  '',
  'Estúdio independente que cria jogos com inteligência artificial.',
  'An independent studio that builds games with artificial intelligence.',
  '',
  ...jogos.flatMap((j) => [`## ${j.nome} (${j.genero.pt} / ${j.genero.en})`, j.descricaoCurta.pt, j.descricaoCurta.en, '']),
  'Imagens de Last Shelter são do desenvolvimento / Last Shelter images are from development.',
];
zip.append(linhas.join('\n'), { name: 'LEIA-ME.txt' });

await zip.finalize();
await pronto;
console.log(`Press kit gerado: ${destino} (${(zip.pointer() / 1024 / 1024).toFixed(1)} MB)`);
