import { PaymentSetupError } from './types';

const SDK_URL = 'https://res.pagsmile.com/lib/js/pagsmile.min.js';
const LOAD_TIMEOUT_MS = 15_000;

export interface PagsmileCreateOrderParams {
  email: string;
  phone: string;
  postal_code: string;
  payer_id: string;
  address: { country_code: string };
}

export interface PagsmileClient {
  createOrder(params: PagsmileCreateOrderParams): Promise<{ status: string; query?: boolean }>;
}

export interface PagsmileSdk {
  setPublishableKey(options: {
    app_id: string;
    public_key: string;
    env: 'sandbox';
    region_code: 'BRA';
    prepay_id: string;
    fields: Record<string, { id_selector: string }>;
  }): Promise<PagsmileClient>;
  /** Não documentado: preenchido pelo SDK após a inicialização. Tratar como opcional. */
  state?: { channel?: { pay_amount?: string | number; pay_currency?: string } };
}

declare global {
  interface Window {
    Pagsmile?: PagsmileSdk;
  }
}

let pending: Promise<PagsmileSdk> | undefined;

/** Carrega o SDK oficial uma única vez. Depois de uma falha, permite nova tentativa. */
export function loadPagsmile(): Promise<PagsmileSdk> {
  if (window.Pagsmile) return Promise.resolve(window.Pagsmile);

  pending ??= new Promise<PagsmileSdk>((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      pending = undefined;
      reject(new PaymentSetupError('Não foi possível carregar a Pagsmile. Confira sua conexão.'));
    };
    const timer = setTimeout(fail, LOAD_TIMEOUT_MS);

    script.src = SDK_URL;
    script.async = true;
    script.onerror = fail;
    script.onload = () => {
      if (!window.Pagsmile) return fail();
      clearTimeout(timer);
      resolve(window.Pagsmile);
    };
    document.head.append(script);
  });
  return pending;
}
