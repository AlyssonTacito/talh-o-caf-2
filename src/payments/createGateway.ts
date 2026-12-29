import type { PaymentConfig } from './config';
import { createDemoGateway, type DemoScenario } from './demoGateway';
import { createPagsmileGateway } from './pagsmileGateway';
import { PaymentSetupError, type PaymentGateway } from './types';

/** Único ponto que decide qual gateway usar. O restante da aplicação só conhece PaymentGateway. */
export function createGateway(
  config: PaymentConfig,
  getScenario: () => DemoScenario,
  demoDelayMs?: number,
): PaymentGateway {
  if (config.mode === 'demo') return createDemoGateway(getScenario, demoDelayMs);
  if (config.mode === 'sandbox') return createPagsmileGateway(config.pagsmile);
  return {
    mode: 'sandbox',
    prepare: () => Promise.reject(new PaymentSetupError(config.reason)),
  };
}
