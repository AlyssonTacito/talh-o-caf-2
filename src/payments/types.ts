/** IDs dos campos de cartão no DOM. O SDK da Pagsmile lê os valores a partir deles. */
export const CARD_FIELD_IDS = {
  name: 'card-name',
  number: 'card-number',
  month: 'exp-month',
  year: 'exp-year',
  cvv: 'card-cvv',
} as const;

export interface Payer {
  email: string;
  /** Com código do país, só números. Ex.: 5535987654321 */
  phone: string;
  /** CPF, só números. */
  document: string;
  /** CEP, só números. */
  postalCode: string;
}

/**
 * Resultado visto pelo navegador. Não existe "aprovado" de propósito: a Pagsmile
 * só confirma a aprovação por webhook ou consulta autenticada, ambos server-side.
 */
export type PaymentOutcome =
  | { status: 'submitted' }
  | { status: 'failed'; message: string }
  | { status: 'cancelled' }
  /** Sem resposta a tempo: o pagamento pode ou não ter sido processado. */
  | { status: 'unknown' };

export interface PaymentSession {
  /** Valor do pedido registrado na gateway, quando ela informa. */
  orderAmount?: string;
  pay(payer: Payer): Promise<PaymentOutcome>;
}

export type GatewayMode = 'sandbox' | 'demo';

export interface PaymentGateway {
  mode: GatewayMode;
  /** Carrega e inicializa a gateway. Rejeita com PaymentSetupError se não conseguir. */
  prepare(): Promise<PaymentSession>;
}

export class PaymentSetupError extends Error {
  override name = 'PaymentSetupError';
}
