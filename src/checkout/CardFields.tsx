import { SelectField, TextField } from '../components/Field';
import { maskCardNumber, onlyDigits } from '../lib/format';
import { CARD_FIELD_IDS } from '../payments/types';
import type { CardValues, FieldErrors, FieldName } from './validation';

const MONTHS = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0'));

export function readCard(form: HTMLFormElement): CardValues {
  const read = (id: string) =>
    form.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)?.value ?? '';
  return {
    cardName: read(CARD_FIELD_IDS.name),
    cardNumber: read(CARD_FIELD_IDS.number),
    cardMonth: read(CARD_FIELD_IDS.month),
    cardYear: read(CARD_FIELD_IDS.year),
    cardCvv: read(CARD_FIELD_IDS.cvv),
  };
}

interface CardFieldsProps {
  errors: FieldErrors;
  onEdit: (field: FieldName) => void;
}

/**
 * Campos não controlados: número e CVV ficam só no DOM, de onde o SDK os lê.
 * Não passam pelo estado do React, não são salvos nem registrados em log.
 * Também não têm "name", então um envio comum do formulário não os incluiria.
 */
export function CardFields({ errors, onEdit }: CardFieldsProps) {
  const firstYear = new Date().getFullYear();

  return (
    <div className="grid">
      <TextField
        id={CARD_FIELD_IDS.number}
        label="Número do cartão"
        inputMode="numeric"
        autoComplete="cc-number"
        className="full"
        required
        error={errors.cardNumber}
        onChange={(event) => {
          event.target.value = maskCardNumber(event.target.value);
          onEdit('cardNumber');
        }}
      />
      <TextField
        id={CARD_FIELD_IDS.name}
        label="Nome no cartão"
        autoComplete="cc-name"
        className="full"
        required
        error={errors.cardName}
        onChange={() => onEdit('cardName')}
      />
      <div className="card-row full">
        <SelectField
          id={CARD_FIELD_IDS.month}
          label="Mês"
          autoComplete="cc-exp-month"
          required
          error={errors.cardMonth}
          onChange={() => onEdit('cardMonth')}
        >
          <option value="">Mês</option>
          {MONTHS.map((month) => (
            <option key={month}>{month}</option>
          ))}
        </SelectField>
        <SelectField
          id={CARD_FIELD_IDS.year}
          label="Ano"
          autoComplete="cc-exp-year"
          required
          error={errors.cardYear}
          onChange={() => onEdit('cardYear')}
        >
          <option value="">Ano</option>
          {Array.from({ length: 15 }, (_, index) => (
            <option key={index}>{firstYear + index}</option>
          ))}
        </SelectField>
        <TextField
          id={CARD_FIELD_IDS.cvv}
          label="CVV"
          inputMode="numeric"
          autoComplete="cc-csc"
          maxLength={4}
          required
          error={errors.cardCvv}
          onChange={(event) => {
            event.target.value = onlyDigits(event.target.value);
            onEdit('cardCvv');
          }}
        />
      </div>
    </div>
  );
}
