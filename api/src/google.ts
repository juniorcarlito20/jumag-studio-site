import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

export interface IdentidadeGoogle { email: string; nome: string | null }
/** Verifica um ID token do Google. Devolve null se qualquer checagem falhar. */
export type Verificador = (token: string, audiencias: string[]) => Promise<IdentidadeGoogle | null>;

const EMISSORES = ['https://accounts.google.com', 'accounts.google.com'];

/** `jwks` é injetável para os testes; em produção usa as chaves públicas do Google. */
export function criarVerificadorGoogle(jwks?: JWTVerifyGetKey): Verificador {
  const chaves = jwks ?? createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
  return async (token, audiencias) => {
    if (!token || audiencias.length === 0) return null;
    try {
      const { payload } = await jwtVerify(token, chaves, { issuer: EMISSORES, audience: audiencias, algorithms: ['RS256'] });
      if (payload.email_verified !== true || typeof payload.email !== 'string') return null;
      return { email: payload.email.toLowerCase(), nome: typeof payload.name === 'string' ? payload.name.slice(0, 200) : null };
    } catch {
      return null;
    }
  };
}
