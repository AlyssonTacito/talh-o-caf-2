import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

const address = { logradouro: 'Rua das Flores', localidade: 'Carmo de Minas', uf: 'MG' };

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(address))));
});
afterEach(() => vi.unstubAllGlobals());

const payButton = () => screen.findByRole('button', { name: /^Pagar/ });

async function fillForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Nome completo'), 'Ana Souza');
  await user.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com');
  await user.type(screen.getByLabelText('CPF'), '11032341882');
  await user.type(screen.getByLabelText('Celular com DDD'), '35987654321');
  await user.type(screen.getByLabelText('CEP'), '37472000');
  await user.type(screen.getByLabelText('Número e complemento'), '10');
  await waitFor(() => expect(screen.getByLabelText('Cidade')).toHaveValue('Carmo de Minas'));
  await fillCard(user);
}

async function fillCard(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Número do cartão'), '4111111111111111');
  await user.type(screen.getByLabelText('Nome no cartão'), 'ANA SOUZA');
  await user.selectOptions(screen.getByLabelText('Mês'), '12');
  await user.selectOptions(screen.getByLabelText('Ano'), String(new Date().getFullYear() + 2));
  await user.type(screen.getByLabelText('CVV'), '123');
}

describe('checkout em modo demonstração', () => {
  it('atualiza o total quando o pedido muda', async () => {
    const user = userEvent.setup();
    render(<App config={{ mode: 'demo' }} demoDelayMs={0} />);
    await user.click(screen.getByRole('radio', { name: /Gesha/ }));
    await user.click(screen.getByRole('radio', { name: /500 g/ }));
    await user.click(screen.getByRole('button', { name: 'Adicionar um pacote' }));
    expect(await payButton()).toHaveTextContent(/330,00/);
  });

  it('mostra os erros e leva o foco ao primeiro campo inválido', async () => {
    const user = userEvent.setup();
    render(<App config={{ mode: 'demo' }} demoDelayMs={0} />);
    await user.click(await payButton());
    expect(screen.getByRole('alert')).toHaveTextContent('Falta corrigir 14 campos.');
    expect(screen.getByLabelText('Nome completo')).toHaveFocus();
    expect(screen.getByLabelText('CPF')).toHaveAccessibleDescription(/Confira o CPF/);
  });

  it('conclui a simulação sem afirmar que houve aprovação', async () => {
    const user = userEvent.setup();
    render(<App config={{ mode: 'demo' }} demoDelayMs={30} />);
    await fillForm(user);
    await user.click(await payButton());
    expect(screen.getByRole('button', { name: /Enviando pagamento/ })).toBeDisabled();
    const heading = await screen.findByRole('heading', { name: 'Simulação concluída' });
    expect(heading).toHaveFocus();
    expect(document.body).not.toHaveTextContent(/aprovado/i);
  });

  it('depois de uma recusa, mantém os dados e apaga o cartão', async () => {
    const user = userEvent.setup();
    render(<App config={{ mode: 'demo' }} demoDelayMs={0} />);
    await user.selectOptions(screen.getByLabelText('Resultado a simular'), 'failed');
    await fillForm(user);
    await user.click(await payButton());
    expect(await screen.findByRole('heading', { name: 'O pagamento não passou' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(screen.getByLabelText('Nome completo')).toHaveValue('Ana Souza');
    expect(screen.getByLabelText('Número do cartão')).toHaveValue('');
  });

  it('permite cancelar e retomar o pedido', async () => {
    const user = userEvent.setup();
    render(<App config={{ mode: 'demo' }} demoDelayMs={0} />);
    await payButton();
    await user.click(screen.getByRole('button', { name: 'Cancelar pedido' }));
    expect(screen.getByRole('heading', { name: 'Pedido cancelado' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Retomar pedido' }));
    expect(await payButton()).toBeEnabled();
  });

  it('deixa preencher o endereço à mão se o ViaCEP falhar', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const user = userEvent.setup();
    render(<App config={{ mode: 'demo' }} demoDelayMs={0} />);
    await user.type(screen.getByLabelText('CEP'), '37472000');
    expect(await screen.findByText(/Não achamos este CEP/)).toBeVisible();
    expect(screen.getByLabelText('Cidade')).toBeEnabled();
  });
});

it('bloqueia o pagamento e explica quando a configuração é inválida', async () => {
  render(<App config={{ mode: 'invalid', reason: 'Falta preencher a chave.' }} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Falta preencher a chave.');
  expect(await payButton()).toBeDisabled();
});
