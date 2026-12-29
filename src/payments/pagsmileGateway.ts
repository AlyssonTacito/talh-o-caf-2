import type { PagsmileConfig } from './config';
import { loadPagsmile, type PagsmileSdk } from './loadPagsmile';
import {
  CARD_FIELD_IDS,
  PaymentSetupError,
  type PaymentGateway,
  type PaymentOutcome,
} from './types';

const SETUP_TIMEOUT_MS = 20_000;
const PAY_TIMEOUT_MS = 90_000;
const TIMED_OUT = Symbol('timeout');

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | typeof TIMED_OUT> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<typeof TIMED_OUT>((resolve) => {
    timer = setTimeout(() => resolve(TIMED_OUT), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** O SDK rejeita com { status: 'failed', message }, mas também pode lançar Error ou texto. */
function readSdkMessage(error: unknown): string {
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error) return String(error.message);
  return '';
}

/** Traduz as mensagens conhecidas do SDK. O texto original vai para o console, para diagnóstico. */
export function describeFailure(sdkMessage: string): string {
  const text = sdkMessage.toLowerCase();
  if (text.includes('card number')) return 'A Pagsmile não reconheceu o número do cartão.';
  if (text.includes('cvv')) return 'O código de segurança não foi aceito.';
  if (text.includes('month') || text.includes('year')) return 'A validade do cartão não foi aceita.';
  if (text.includes('insufficient')) return 'O cartão não tem limite suficiente para esta compra.';
  if (text.includes('risk')) return 'A análise de segurança não liberou esta compra.';
  return 'A Pagsmile não concluiu o pagamento. Confira os dados ou use outro cartão.';
}

function readOrderAmount(sdk: PagsmileSdk): string | undefined {
  const channel = sdk.state?.channel;
  if (!channel?.pay_amount || !channel.pay_currency) return undefined;
  return `${channel.pay_currency} ${channel.pay_amount}`;
}

export function createPagsmileGateway(config: PagsmileConfig): PaymentGateway {
  return {
    mode: 'sandbox',

    async prepare() {
      const sdk = await loadPagsmile();
      let client;
      try {
        client = await withTimeout(
          sdk.setPublishableKey({
            app_id: config.appId,
            public_key: config.publicKey,
            // Fixo no código: este projeto nunca fala com o ambiente de produção.
            env: 'sandbox',
            region_code: 'BRA',
            prepay_id: config.prepayId,
            fields: {
              card_name: { id_selector: CARD_FIELD_IDS.name },
              card_number: { id_selector: CARD_FIELD_IDS.number },
              expiration_month: { id_selector: CARD_FIELD_IDS.month },
              expiration_year: { id_selector: CARD_FIELD_IDS.year },
              cvv: { id_selector: CARD_FIELD_IDS.cvv },
            },
          }),
          SETUP_TIMEOUT_MS,
        );
      } catch (error) {
        console.error('Pagsmile, inicialização:', readSdkMessage(error));
        throw new PaymentSetupError(
          'A Pagsmile recusou a configuração desta loja. Confira as chaves e se o prepay_id ainda é válido.',
        );
      }
      if (client === TIMED_OUT) {
        throw new PaymentSetupError('A Pagsmile demorou demais para responder.');
      }

      const readyClient = client;
      return {
        orderAmount: readOrderAmount(sdk),

        async pay(payer): Promise<PaymentOutcome> {
          try {
            const result = await withTimeout(
              readyClient.createOrder({
                email: payer.email,
                phone: payer.phone,
                postal_code: payer.postalCode,
                payer_id: payer.document,
                address: { country_code: 'BRA' },
              }),
              PAY_TIMEOUT_MS,
            );
            if (result === TIMED_OUT) return { status: 'unknown' };
            // "success" quer dizer "recebido, consulte o status" (query: true), não "aprovado".
            if (result.status === 'success') return { status: 'submitted' };
            return { status: 'failed', message: describeFailure('') };
          } catch (error) {
            const sdkMessage = readSdkMessage(error);
            console.error('Pagsmile, pagamento:', sdkMessage);
            return { status: 'failed', message: describeFailure(sdkMessage) };
          }
        },
      };
    },
  };
}
