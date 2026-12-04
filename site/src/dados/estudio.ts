// Dados do estúdio. Para trocar o nome ou o contato, mude só este arquivo.
export const nomeEstudio = 'JUMAG GAME STUDIOS';
export const nomeCurto = 'JUMAG';
export const lema = 'Play · Create · Inspire';
// PROVISÓRIO: confirmar com o Junior
export const emailContato = 'juniorcarlito20@hotmail.com';
export const urlSite = 'https://jumag.up.railway.app';
export const anoFundacao = 2026;

export const apiUrl: string = import.meta.env?.PUBLIC_API_URL ?? '';

export const whatsapp = '5577991953389';
export const telefoneExibicao = '(77) 99195-3389';
export const urlGithub = 'https://github.com/juniorcarlito20';
export const urlLinkedin = 'https://linkedin.com/in/junior-rodrigues-b63b4640b';
/** Troque para true quando os jogos estiverem publicados na Google Play. */
export const playStoreAtiva = false;
/** Base dos downloads de APK (GitHub Releases). Troque aqui para mudar de host. */
export const urlDownloads = 'https://github.com/juniorcarlito20/jumag-jogos/releases/download/v1.0.0';
export const urlWhatsapp = (idioma: 'pt' | 'en') =>
  `https://wa.me/${whatsapp}?text=${encodeURIComponent(idioma === 'pt' ? 'Olá! Vim pelo site da JUMAG.' : 'Hi! I found you through the JUMAG website.')}`;
