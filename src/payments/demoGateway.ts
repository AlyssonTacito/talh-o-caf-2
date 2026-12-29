import type { PaymentGateway, PaymentOutcome } from './types';

export type DemoScenario = PaymentOutcome['status'];

export const DEMO_SCENARIOS: readonly { value: DemoScenario; label: string }[] = [
  { value: 'submitted', label: 'Pagamento enviado' },
  { value: 'failed', label: 'Cartão recusado' },
  { value: 'cancelled', label: 'Cancelado na autenticação' },
  { value: 'unknown', label: 'Sem resposta da gateway' },
];

const OUTCOMES: Record<DemoScenario, PaymentOutcome> = {
  submitted: { status: 'submitted' },
  failed: { status: 'failed', message: 'O cartão não tem limite suficiente para esta compra.' },
  cancelled: { status: 'cancelled' },
  unknown: { status: 'unknown' },
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * MOCK. Não chama a Pagsmile e não lê os campos de cartão: apenas devolve o
 * resultado escolhido na tela, para demonstrar cada estado da interface.
 */
export function createDemoGateway(getScenario: () => DemoScenario, delayMs = 1600): PaymentGateway {
  return {
    mode: 'demo',
    async prepare() {
      await wait(delayMs / 3);
      return {
        async pay() {
          await wait(delayMs);
          return OUTCOMES[getScenario()];
        },
      };
    },
  };
}
