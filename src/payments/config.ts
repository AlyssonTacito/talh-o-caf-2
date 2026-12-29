export interface PagsmileConfig {
  appId: string;
  publicKey: string;
  prepayId: string;
}

export type PaymentConfig =
  | { mode: 'demo' }
  | { mode: 'sandbox'; pagsmile: PagsmileConfig }
  | { mode: 'invalid'; reason: string };

type Env = Record<string, unknown>;

const KEYS = ['VITE_PAGSMILE_APP_ID', 'VITE_PAGSMILE_PUBLIC_KEY', 'VITE_PAGSMILE_PREPAY_ID'] as const;

/**
 * Sem nenhuma chave: modo demonstração. Com todas: sandbox. Configuração pela
 * metade é erro, para ninguém achar que está testando a gateway sem estar.
 */
export function readPaymentConfig(env: Env): PaymentConfig {
  const [appId, publicKey, prepayId] = KEYS.map((key) => String(env[key] ?? '').trim()) as [
    string,
    string,
    string,
  ];

  if (!appId && !publicKey && !prepayId) return { mode: 'demo' };

  const missing = KEYS.filter((key) => !String(env[key] ?? '').trim());
  if (missing.length > 0) {
    return { mode: 'invalid', reason: `Falta preencher no .env.local: ${missing.join(', ')}.` };
  }
  // Tudo que começa com VITE_ vai para o bundle público. Uma chave secreta
  // colada aqui por engano ficaria exposta, então só a chave pública é aceita.
  if (!publicKey.startsWith('Pagsmile_pk_')) {
    return {
      mode: 'invalid',
      reason:
        'VITE_PAGSMILE_PUBLIC_KEY precisa ser a chave pública (começa com Pagsmile_pk_). Nunca use a chave secreta no navegador.',
    };
  }
  return { mode: 'sandbox', pagsmile: { appId, publicKey, prepayId } };
}
