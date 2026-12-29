import { useRef, useState } from 'react';
import { getTotalCents, type OrderSelection } from './catalog/catalog';
import { OrderOptions } from './catalog/OrderOptions';
import { SackLabel } from './catalog/SackLabel';
import { CheckoutForm } from './checkout/CheckoutForm';
import { DemoControls } from './checkout/DemoControls';
import { describeOutcome, PaymentResult } from './checkout/PaymentResult';
import { useCheckout } from './checkout/useCheckout';
import { EMPTY_BUYER } from './checkout/validation';
import type { PaymentConfig } from './payments/config';
import { createGateway } from './payments/createGateway';
import type { DemoScenario } from './payments/demoGateway';

const INITIAL_SELECTION: OrderSelection = {
  lotId: 'catuai',
  weight: 250,
  grind: 'graos',
  quantity: 1,
};

interface AppProps {
  config: PaymentConfig;
  demoDelayMs?: number;
}

export function App({ config, demoDelayMs }: AppProps) {
  const [selection, setSelection] = useState(INITIAL_SELECTION);
  const [buyer, setBuyer] = useState(EMPTY_BUYER);
  const [scenario, setScenario] = useState<DemoScenario>('submitted');
  const scenarioRef = useRef(scenario);

  // Inicializador preguiçoso: a gateway é criada uma vez e continua a mesma entre renders.
  const [gateway] = useState(() => createGateway(config, () => scenarioRef.current, demoDelayMs));
  const { state, pay, cancel, restart } = useCheckout(gateway);

  const outcome = state.phase === 'done' ? state.outcome : undefined;

  function handleContinue() {
    if (outcome?.status === 'submitted') {
      setSelection(INITIAL_SELECTION);
      setBuyer(EMPTY_BUYER);
    }
    restart();
  }

  return (
    <div className="page">
      <SackLabel
        selection={selection}
        buyerName={buyer.name}
        stamp={outcome && describeOutcome(outcome, gateway.mode).stamp}
      />

      <main className="checkout">
        {outcome ? (
          <PaymentResult outcome={outcome} mode={gateway.mode} onContinue={handleContinue} />
        ) : (
          <>
            <OrderOptions
              selection={selection}
              onChange={setSelection}
              disabled={state.phase === 'processing'}
            />
            <CheckoutForm
              state={state}
              mode={gateway.mode}
              buyer={buyer}
              totalCents={getTotalCents(selection)}
              onBuyerChange={(patch) => setBuyer((current) => ({ ...current, ...patch }))}
              onPay={(payer) => void pay(payer)}
              onCancel={cancel}
              onRetrySetup={restart}
              demoControls={
                gateway.mode === 'demo' && (
                  <DemoControls
                    scenario={scenario}
                    onChange={(next) => {
                      scenarioRef.current = next;
                      setScenario(next);
                    }}
                  />
                )
              }
            />
          </>
        )}
        <footer className="fine-print">
          Loja fictícia, criada para um desafio técnico. Os lotes e sítios não existem e nenhum café
          é enviado.
        </footer>
      </main>
    </div>
  );
}
