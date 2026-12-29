import { useEffect, useRef, useState } from 'react';
import { TextField } from '../components/Field';
import { maskCep, maskCpf, maskPhone, onlyDigits } from '../lib/format';
import { lookupCep } from '../lib/viacep';
import type { BuyerValues, FieldErrors } from './validation';

interface BuyerFieldsProps {
  values: BuyerValues;
  errors: FieldErrors;
  onChange: (patch: Partial<BuyerValues>) => void;
  onBlur: (field: keyof BuyerValues) => void;
}

type CepStatus = 'idle' | 'loading' | 'not_found';

const CEP_HINTS: Record<CepStatus, string | undefined> = {
  idle: undefined,
  loading: 'Buscando endereço…',
  not_found: 'Não achamos este CEP. Preencha o endereço.',
};

export function BuyerFields({ values, errors, onChange, onBlur }: BuyerFieldsProps) {
  const [cepStatus, setCepStatus] = useState<CepStatus>('idle');
  const lookup = useRef<AbortController>(null);

  useEffect(() => () => lookup.current?.abort(), []);

  const field = (name: keyof BuyerValues, mask = (value: string) => value) => ({
    id: name,
    name,
    value: values[name],
    error: errors[name],
    required: true,
    onChange: (event: { target: { value: string } }) =>
      onChange({ [name]: mask(event.target.value) }),
    onBlur: () => onBlur(name),
  });

  async function handleCepChange(raw: string) {
    const cep = maskCep(raw);
    onChange({ cep });
    lookup.current?.abort();
    if (onlyDigits(cep).length !== 8) return setCepStatus('idle');

    const controller = new AbortController();
    lookup.current = controller;
    setCepStatus('loading');
    const address = await lookupCep(cep, controller.signal);
    if (controller.signal.aborted) return;

    setCepStatus(address ? 'idle' : 'not_found');
    if (!address) return;
    // Só preenche o que o serviço devolveu: CEP de cidade pequena vem sem rua.
    const found = Object.entries(address).filter(([, value]) => value);
    onChange(Object.fromEntries(found));
  }

  return (
    <>
      <fieldset className="section grid">
        <legend className="section-title">Seus dados</legend>
        <TextField {...field('name')} label="Nome completo" autoComplete="name" className="full" />
        <TextField
          {...field('email')}
          label="E-mail"
          type="email"
          autoComplete="email"
          className="full"
        />
        <TextField {...field('cpf', maskCpf)} label="CPF" inputMode="numeric" autoComplete="off" />
        <TextField
          {...field('phone', maskPhone)}
          label="Celular com DDD"
          type="tel"
          autoComplete="tel-national"
        />
      </fieldset>

      <fieldset className="section grid">
        <legend className="section-title">Entrega</legend>
        <TextField
          {...field('cep')}
          label="CEP"
          inputMode="numeric"
          autoComplete="postal-code"
          hint={CEP_HINTS[cepStatus]}
          onChange={(event) => void handleCepChange(event.target.value)}
        />
        <TextField {...field('number')} label="Número e complemento" autoComplete="address-line2" />
        <TextField
          {...field('street')}
          label="Rua ou avenida"
          autoComplete="address-line1"
          className="full"
        />
        <TextField {...field('city')} label="Cidade" autoComplete="address-level2" />
        <TextField
          {...field('state', (value) => value.toUpperCase().slice(0, 2))}
          label="Estado (sigla)"
          autoComplete="address-level1"
        />
      </fieldset>
    </>
  );
}
