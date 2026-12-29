import { useEffect, useRef } from 'react';
import type { GatewayMode, PaymentOutcome } from '../payments/types';

interface ResultCopy {
  stamp: string;
  title: string;
  body: string;
  action: string;
}

export function describeOutcome(outcome: PaymentOutcome, mode: GatewayMode): ResultCopy {
  switch (outcome.status) {
    case 'submitted':
      return mode === 'demo'
        ? {
            stamp: 'Simulado',
            title: 'Simulação concluída',
            body: 'Aqui a pessoa veria que o pagamento foi enviado. Como esta é uma demonstração, nada foi cobrado e nenhum pedido foi criado.',
            action: 'Fazer outro pedido',
          }
        : {
            stamp: 'Enviado',
            title: 'Pagamento enviado',
            body: 'A Pagsmile recebeu o pagamento e está processando. A aprovação final é confirmada por ela à loja, fora desta página.',
            action: 'Fazer outro pedido',
          };
    case 'failed':
      return {
        stamp: 'Recusado',
        title: 'O pagamento não passou',
        body: `${outcome.message} Seu pedido continua aqui; só o cartão precisa ser digitado de novo.`,
        action: 'Tentar de novo',
      };
    case 'cancelled':
      return {
        stamp: 'Cancelado',
        title: 'Pedido cancelado',
        body: 'Nada foi cobrado. Se mudar de ideia, seus dados e o café escolhido continuam aqui.',
        action: 'Retomar pedido',
      };
    case 'unknown':
      return {
        stamp: 'Em análise',
        title: 'Ainda não temos a resposta',
        body: 'A conexão com a Pagsmile demorou demais e o pagamento pode ter sido processado. Confira a fatura do cartão antes de pagar outra vez.',
        action: 'Voltar ao pedido',
      };
  }
}

interface PaymentResultProps {
  outcome: PaymentOutcome;
  mode: GatewayMode;
  onContinue: () => void;
}

export function PaymentResult({ outcome, mode, onContinue }: PaymentResultProps) {
  const copy = describeOutcome(outcome, mode);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // O formulário some da tela: o foco vai para o resultado, que o leitor de tela anuncia.
  useEffect(() => headingRef.current?.focus(), []);

  return (
    <section className={`result result-${outcome.status}`}>
      <h2 ref={headingRef} tabIndex={-1}>
        {copy.title}
      </h2>
      <p>{copy.body}</p>
      {mode === 'demo' && outcome.status !== 'submitted' && (
        <p className="fine-print">Resultado simulado no modo demonstração.</p>
      )}
      <button type="button" className="button-primary" onClick={onContinue}>
        {copy.action}
      </button>
    </section>
  );
}
