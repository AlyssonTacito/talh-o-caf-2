import { describe, expect, it } from 'vitest';
import { clampQuantity, getTotalCents, MAX_QUANTITY } from './catalog';

describe('catálogo', () => {
  it('multiplica o preço do peso escolhido pela quantidade', () => {
    expect(getTotalCents({ lotId: 'catuai', weight: 500, grind: 'coado', quantity: 3 })).toBe(23700);
  });

  it('mantém a quantidade dentro do limite de venda', () => {
    expect(clampQuantity(0)).toBe(1);
    expect(clampQuantity(99)).toBe(MAX_QUANTITY);
  });
});
