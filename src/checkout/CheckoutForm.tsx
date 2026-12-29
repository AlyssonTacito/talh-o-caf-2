import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { formatCents, onlyDigits } from '../lib/format';
import type { GatewayMode, Payer } from '../payments/types';
import { BuyerFields } from './BuyerFields';
import { CardFields, readCard } from './CardFields';
import type { CheckoutState } from './useCheckout';
import {
  validateBuyer,
  validateBuyerField,
  validateCard,
  type BuyerValues,
  type FieldErrors,
  type FieldName,
} from './validation';

interface CheckoutFormProps {
  state: CheckoutState;
  mode: GatewayMode;
  buyer: BuyerValues;
  totalCents: number;
  onBuyerChange: (patch: Partial<BuyerValues>) => void;
  onPay: (payer: Payer) => void;
  onCancel: () => void;
  onRetrySetup: () => void;
  /** Controles que só existem no modo demonstração. */
  demoControls?: ReactNode;
}

export function CheckoutForm({
  state,
  mode,
  buyer,
  totalCents,
  onBuyerChange,
  onPay,
  onCancel,
  onRetrySetup,
  demoControls,
}: CheckoutFormProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitCount, setSubmitCount] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const processing = state.phase === 'processing';
  const errorCount = Object.keys(errors).length;

  // Depois de um envio inválido, leva o foco ao primeiro campo com erro na ordem da tela.
  useEffect(() => {
    if (submitCount === 0) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [submitCount]);

  const setFieldError = (field: FieldName, message: string | undefined) =>
    setErrors((current) => {
      const { [field]: _removed, ...rest } = current;
      return message ? { ...rest, [field]: message } : rest;
    });

  function handleBuyerChange(patch: Partial<BuyerValues>) {
    onBuyerChange(patch);
    // Some com o erro assim que a pessoa corrige; não acusa erro no meio da digitação.
    for (const [field, value] of Object.entries(patch) as [keyof BuyerValues, string][]) {
      if (errors[field] && !validateBuyerField(field, value)) setFieldError(field, undefined);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.phase !== 'ready') return;

    const found = { ...validateBuyer(buyer), ...validateCard(readCard(event.currentTarget)) };
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setSubmitCount((count) => count + 1);
      return;
    }
    onPay({
      email: buyer.email.trim(),
      phone: `55${onlyDigits(buyer.phone)}`,
      document: onlyDigits(buyer.cpf),
      postalCode: onlyDigits(buyer.cep),
    });
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate aria-busy={processing}>
      <fieldset className="plain" disabled={processing}>
        <BuyerFields
          values={buyer}
          errors={errors}
          onChange={handleBuyerChange}
          onBlur={(field) => {
            if (buyer[field]) setFieldError(field, validateBuyerField(field, buyer[field]));
          }}
        />

        <fieldset className="section">
          <legend className="section-title">Pagamento com cartão</legend>
          {demoControls}
          {state.phase === 'ready' && state.session.orderAmount && (
            <p className="note">
              Sandbox da Pagsmile: o valor cobrado é o do pedido criado na gateway,{' '}
              <strong>{state.session.orderAmount}</strong>, e não o total da etiqueta.
            </p>
          )}
          <CardFields errors={errors} onEdit={(field) => errors[field] && setFieldError(field, undefined)} />
          <p className="fine-print">
            {mode === 'demo'
              ? 'Nesta demonstração, os dados do cartão não saem desta página. Use só números de teste.'
              : 'Ambiente de testes: use só cartões de teste. Os dados vão direto para a Pagsmile e não ficam salvos aqui.'}
          </p>
        </fieldset>
      </fieldset>

      {state.phase === 'setup_error' && (
        <div className="alert" role="alert">
          <p>{state.message}</p>
          <button type="button" className="button-secondary" onClick={onRetrySetup}>
            Tentar de novo
          </button>
        </div>
      )}

      {errorCount > 0 && (
        <p className="alert" role="alert">
          {errorCount === 1 ? 'Falta corrigir 1 campo.' : `Falta corrigir ${errorCount} campos.`}
        </p>
      )}

      <div className="actions">
        <button
          type="submit"
          className="button-primary"
          disabled={state.phase !== 'ready'}
        >
          {(processing || state.phase === 'preparing') && (
            <span className="spinner" aria-hidden="true" />
          )}
          {state.phase === 'preparing' && 'Preparando pagamento…'}
          {processing && 'Enviando pagamento…'}
          {(state.phase === 'ready' || state.phase === 'setup_error') &&
            `Pagar ${formatCents(totalCents)}`}
        </button>
        {!processing && (
          <button type="button" className="button-secondary" onClick={onCancel}>
            Cancelar pedido
          </button>
        )}
      </div>
      <p className="processing-note" role="status">
        {processing && 'Pagamento iniciado. Não feche esta página até ver o resultado.'}
      </p>
    </form>
  );
}
