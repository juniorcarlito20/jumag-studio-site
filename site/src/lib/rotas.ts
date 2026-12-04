import type { Idioma } from '../dados/jogos';

/** Monta o endereço de uma página no idioma pedido. caminho começa com "/" (ex.: "/imprensa/"). */
export function url(idioma: Idioma, caminho: string): string {
  return idioma === 'pt' ? caminho : `/en${caminho}`;
}
