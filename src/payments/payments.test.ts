import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readPaymentConfig } from './config';
import { createPagsmileGateway } from './pagsmileGateway';
import type { Payer } from './types';

const payer: Payer = {
  email: 'ana@exemplo.com',
  phone: '5535987654321',
  document: '11032341882',
  postalCode: '37472000',
};
const config = { appId: 'app', publicKey: 'Pagsmile_pk_teste', prepayId: 'prepay' };

describe('readPaymentConfig', () => {
  const full = {
    VITE_PAGSMILE_APP_ID: 'app',
    VITE_PAGSMILE_PUBLIC_KEY: 'Pagsmile_pk_teste',
    VITE_PAGSMILE_PREPAY_ID: 'prepay',
  };

  it('usa a demonstração quando não há chaves', () => {
    expect(readPaymentConfig({})).toEqual({ mode: 'demo' });
  });

  it('usa o sandbox com a configuração completa', () => {
    expect(readPaymentConfig(full)).toEqual({ mode: 'sandbox', pagsmile: config });
  });

  it('diz o que falta quando está incompleta', () => {
    const result = readPaymentConfig({ ...full, VITE_PAGSMILE_PREPAY_ID: '' });
    expect(result).toMatchObject({ mode: 'invalid' });
    expect(result).toHaveProperty('reason', expect.stringContaining('VITE_PAGSMILE_PREPAY_ID'));
  });

  it('recusa chave secreta no navegador', () => {
    const result = readPaymentConfig({ ...full, VITE_PAGSMILE_PUBLIC_KEY: 'Pagsmile_sk_segredo' });
    expect(result.mode).toBe('invalid');
    expect(JSON.stringify(result)).not.toContain('segredo');
  });
});

describe('createPagsmileGateway', () => {
  const createOrder = vi.fn();
  const setPublishableKey = vi.fn();

  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    setPublishableKey.mockResolvedValue({ createOrder });
    window.Pagsmile = { setPublishableKey };
  });

  afterEach(() => {
    delete window.Pagsmile;
    vi.useRealTimers();
    vi.restoreAllMocks();
    createOrder.mockReset();
    setPublishableKey.mockReset();
  });

  it('inicializa o SDK em sandbox, com os IDs dos campos', async () => {
    await createPagsmileGateway(config).prepare();
    expect(setPublishableKey).toHaveBeenCalledWith(
      expect.objectContaining({
        app_id: 'app',
        env: 'sandbox',
        region_code: 'BRA',
        prepay_id: 'prepay',
        fields: expect.objectContaining({ card_number: { id_selector: 'card-number' } }),
      }),
    );
  });

  it('trata success como enviado e manda os dados do pagador', async () => {
    createOrder.mockResolvedValue({ status: 'success', query: true });
    const session = await createPagsmileGateway(config).prepare();
    await expect(session.pay(payer)).resolves.toEqual({ status: 'submitted' });
    expect(createOrder).toHaveBeenCalledWith(
      expect.objectContaining({ payer_id: '11032341882', postal_code: '37472000' }),
    );
  });

  it('traduz a recusa do SDK', async () => {
    createOrder.mockRejectedValue({ status: 'failed', message: 'Insufficient funds' });
    const session = await createPagsmileGateway(config).prepare();
    await expect(session.pay(payer)).resolves.toEqual({
      status: 'failed',
      message: 'O cartão não tem limite suficiente para esta compra.',
    });
  });

  it('não chama de falha um pagamento sem resposta', async () => {
    createOrder.mockReturnValue(new Promise(() => {}));
    const session = await createPagsmileGateway(config).prepare();
    vi.useFakeTimers();
    const outcome = session.pay(payer);
    await vi.advanceTimersByTimeAsync(90_000);
    await expect(outcome).resolves.toEqual({ status: 'unknown' });
  });

  it('explica quando a configuração é recusada', async () => {
    setPublishableKey.mockRejectedValue({ status: 'failed', message: 'invalid app' });
    await expect(createPagsmileGateway(config).prepare()).rejects.toThrow(/recusou a configuração/);
  });
});
