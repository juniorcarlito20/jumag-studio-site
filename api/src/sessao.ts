import { createHmac, timingSafeEqual } from 'node:crypto';

export const COOKIE_SESSAO = 'jumag_sessao';
export const VALIDADE_MS = 7 * 86_400_000;

const assinar = (segredo: string, dados: string) => createHmac('sha256', segredo).update(dados).digest('base64url');

/** Valor do cookie: base64url({email,exp}) + "." + HMAC-SHA256. */
export function assinarSessao(segredo: string, email: string, exp: number) {
  const dados = Buffer.from(JSON.stringify({ email, exp })).toString('base64url');
  return `${dados}.${assinar(segredo, dados)}`;
}

/** Devolve o e-mail se a assinatura confere e não venceu; senão null. */
export function lerSessao(segredo: string, valor: string | undefined, agora = Date.now()): string | null {
  if (!valor) return null;
  const [dados, sig, resto] = valor.split('.');
  if (!dados || !sig || resto !== undefined) return null;
  const esperado = Buffer.from(assinar(segredo, dados));
  const recebido = Buffer.from(sig);
  if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido)) return null;
  try {
    const { email, exp } = JSON.parse(Buffer.from(dados, 'base64url').toString());
    if (typeof email !== 'string' || typeof exp !== 'number' || exp <= agora) return null;
    return email;
  } catch {
    return null;
  }
}
