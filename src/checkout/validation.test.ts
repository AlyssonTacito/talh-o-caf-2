import { describe, expect, it } from 'vitest';
import { maskCardNumber, maskCep, maskCpf, maskPhone } from '../lib/format';
import {
  EMPTY_BUYER,
  isCardExpired,
  isValidCardNumber,
  isValidCpf,
  validateBuyer,
  validateCard,
} from './validation';

describe('CPF', () => {
  it('aceita CPF válido com ou sem máscara', () => {
    expect(isValidCpf('110.323.418-82')).toBe(true);
    expect(isValidCpf('11032341882')).toBe(true);
  });

  it.each(['110.323.418-83', '111.111.111-11', '123', ''])('recusa %s', (cpf) => {
    expect(isValidCpf(cpf)).toBe(false);
  });
});

describe('cartão', () => {
  it('confere o dígito verificador', () => {
    expect(isValidCardNumber('4111 1111 1111 1111')).toBe(true);
    expect(isValidCardNumber('4111 1111 1111 1112')).toBe(false);
  });

  it('considera o cartão válido até o fim do mês impresso', () => {
    expect(isCardExpired('12', '2026', new Date(2026, 11, 31, 23, 59))).toBe(false);
    expect(isCardExpired('12', '2026', new Date(2027, 0, 1))).toBe(true);
  });

  it('aponta cada campo incorreto', () => {
    const errors = validateCard({
      cardName: '',
      cardNumber: '4111',
      cardMonth: '',
      cardYear: '',
      cardCvv: '1',
    });
    expect(Object.keys(errors).sort()).toEqual([
      'cardCvv',
      'cardMonth',
      'cardName',
      'cardNumber',
      'cardYear',
    ]);
  });
});

describe('dados de quem compra', () => {
  it('exige todos os campos', () => {
    expect(Object.keys(validateBuyer(EMPTY_BUYER))).toHaveLength(9);
  });

  it('aceita dados completos', () => {
    expect(
      validateBuyer({
        name: 'Ana Souza',
        email: 'ana@exemplo.com',
        cpf: '110.323.418-82',
        phone: '(35) 98765-4321',
        cep: '37472-000',
        street: 'Rua das Flores',
        number: 'S/N',
        city: 'Carmo de Minas',
        state: 'MG',
      }),
    ).toEqual({});
  });
});

describe('máscaras', () => {
  it('formata enquanto a pessoa digita', () => {
    expect(maskCpf('11032341882')).toBe('110.323.418-82');
    expect(maskPhone('35987654321')).toBe('(35) 98765-4321');
    expect(maskPhone('3532221111')).toBe('(35) 3222-1111');
    expect(maskCep('37472000')).toBe('37472-000');
    expect(maskCardNumber('4111111111111111')).toBe('4111 1111 1111 1111');
  });
});
