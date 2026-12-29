import { onlyDigits } from '../lib/format';

export interface BuyerValues {
  name: string;
  email: string;
  cpf: string;
  phone: string;
  cep: string;
  street: string;
  number: string;
  city: string;
  state: string;
}

/** Valores lidos do formulário só no momento do envio. Nunca vão para o estado do React. */
export interface CardValues {
  cardName: string;
  cardNumber: string;
  cardMonth: string;
  cardYear: string;
  cardCvv: string;
}

export type FieldName = keyof BuyerValues | keyof CardValues;
export type FieldErrors = Partial<Record<FieldName, string>>;

export const EMPTY_BUYER: BuyerValues = {
  name: '',
  email: '',
  cpf: '',
  phone: '',
  cep: '',
  street: '',
  number: '',
  city: '',
  state: '',
};

export function isValidCpf(value: string): boolean {
  const digits = onlyDigits(value);
  if (digits.length !== 11 || /^(\d)\1+$/.test(digits)) return false;

  const checkDigit = (length: number) => {
    let sum = 0;
    for (let i = 0; i < length; i++) sum += Number(digits[i]) * (length + 1 - i);
    return ((sum * 10) % 11) % 10;
  };
  return checkDigit(9) === Number(digits[9]) && checkDigit(10) === Number(digits[10]);
}

/** Algoritmo de Luhn: pega erros de digitação antes de chamar a gateway. */
export function isValidCardNumber(value: string): boolean {
  const digits = onlyDigits(value);
  if (digits.length < 13 || digits.length > 19) return false;

  let sum = 0;
  [...digits].reverse().forEach((char, index) => {
    let digit = Number(char);
    if (index % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  });
  return sum % 10 === 0;
}

export function isCardExpired(month: string, year: string, now = new Date()): boolean {
  // O cartão vale até o último dia do mês impresso.
  const firstDayAfterExpiry = new Date(Number(year), Number(month), 1);
  return firstDayAfterExpiry <= now;
}

type Rules<T> = { [K in keyof T]: (value: string) => string | undefined };

const buyerRules: Rules<BuyerValues> = {
  name: (v) => (/\S+\s+\S+/.test(v.trim()) ? undefined : 'Informe nome e sobrenome.'),
  email: (v) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
      ? undefined
      : 'Informe um e-mail completo, como nome@exemplo.com.',
  cpf: (v) => (isValidCpf(v) ? undefined : 'Confira o CPF: os números não formam um CPF válido.'),
  phone: (v) =>
    /^[1-9]{2}\d{8,9}$/.test(onlyDigits(v)) ? undefined : 'Informe o telefone com DDD.',
  cep: (v) => (onlyDigits(v).length === 8 ? undefined : 'O CEP tem 8 números.'),
  street: (v) => (v.trim() ? undefined : 'Informe a rua ou avenida.'),
  number: (v) => (v.trim() ? undefined : 'Informe o número, ou S/N.'),
  city: (v) => (v.trim() ? undefined : 'Informe a cidade.'),
  state: (v) => (/^[A-Za-z]{2}$/.test(v.trim()) ? undefined : 'Use a sigla, como MG.'),
};

export function validateBuyerField(field: keyof BuyerValues, value: string): string | undefined {
  return buyerRules[field](value);
}

export function validateBuyer(values: BuyerValues): FieldErrors {
  const errors: FieldErrors = {};
  for (const field of Object.keys(buyerRules) as (keyof BuyerValues)[]) {
    const message = buyerRules[field](values[field]);
    if (message) errors[field] = message;
  }
  return errors;
}

export function validateCard(card: CardValues, now = new Date()): FieldErrors {
  const errors: FieldErrors = {};
  if (!isValidCardNumber(card.cardNumber)) {
    errors.cardNumber = 'Confira o número do cartão: há algum dígito errado ou faltando.';
  }
  if (!card.cardName.trim()) errors.cardName = 'Informe o nome como está no cartão.';
  if (!card.cardMonth) errors.cardMonth = 'Escolha o mês.';
  if (!card.cardYear) errors.cardYear = 'Escolha o ano.';
  if (card.cardMonth && card.cardYear && isCardExpired(card.cardMonth, card.cardYear, now)) {
    errors.cardMonth = 'Este cartão está vencido.';
  }
  if (!/^\d{3,4}$/.test(card.cardCvv)) errors.cardCvv = 'O código tem 3 ou 4 números.';
  return errors;
}
