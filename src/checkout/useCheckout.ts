import { useCallback, useEffect, useState } from 'react';
import {
  PaymentSetupError,
  type Payer,
  type PaymentGateway,
  type PaymentOutcome,
  type PaymentSession,
} from '../payments/types';

export type CheckoutState =
  | { phase: 'preparing' }
  | { phase: 'setup_error'; message: string }
  | { phase: 'ready'; session: PaymentSession }
  | { phase: 'processing'; session: PaymentSession }
  | { phase: 'done'; outcome: PaymentOutcome };

/** Máquina de estados do pagamento: preparar, pagar e mostrar o resultado. */
export function useCheckout(gateway: PaymentGateway) {
  const [state, setState] = useState<CheckoutState>({ phase: 'preparing' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    gateway.prepare().then(
      (session) => {
        if (!ignore) setState({ phase: 'ready', session });
      },
      (error: unknown) => {
        if (ignore) return;
        const message =
          error instanceof PaymentSetupError
            ? error.message
            : 'Não foi possível preparar o pagamento.';
        setState({ phase: 'setup_error', message });
      },
    );
    return () => {
      ignore = true;
    };
  }, [gateway, attempt]);

  const pay = useCallback(
    async (payer: Payer) => {
      // Só paga a partir de "ready": um segundo clique não gera outra cobrança.
      if (state.phase !== 'ready') return;
      const { session } = state;
      setState({ phase: 'processing', session });
      const outcome = await session.pay(payer);
      setState({ phase: 'done', outcome });
    },
    [state],
  );

  const cancel = useCallback(() => {
    setState({ phase: 'done', outcome: { status: 'cancelled' } });
  }, []);

  const restart = useCallback(() => {
    setState({ phase: 'preparing' });
    setAttempt((current) => current + 1);
  }, []);

  return { state, pay, cancel, restart };
}
