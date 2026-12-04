export interface Config {
  googleClientId?: string;
  adminEmails: string[];
  segredo: string;
  clientIdsJogos: string[];
  loginDev: boolean;
  producao: boolean;
}

const lista = (v?: string) => (v ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);

/** Lê as variáveis de ambiente do painel. Sem SESSAO_SEGREDO fora de produção, usa um segredo aleatório do processo. */
export function configDoAmbiente(env: NodeJS.ProcessEnv = process.env): Config {
  return {
    googleClientId: env.GOOGLE_CLIENT_ID || undefined,
    adminEmails: lista(env.ADMIN_EMAILS),
    segredo: env.SESSAO_SEGREDO || (globalThis.crypto.randomUUID() + globalThis.crypto.randomUUID()),
    clientIdsJogos: (env.GOOGLE_CLIENT_IDS_JOGOS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
    loginDev: env.PAINEL_LOGIN_DEV === '1',
    producao: env.NODE_ENV === 'production',
  };
}
