import { onlyDigits } from './format';

export interface CepAddress {
  street: string;
  city: string;
  state: string;
}

/**
 * Busca o endereço no ViaCEP (serviço público). É só uma ajuda de preenchimento:
 * qualquer falha devolve null e a pessoa digita o endereço.
 */
export async function lookupCep(cep: string, signal: AbortSignal): Promise<CepAddress | null> {
  try {
    const response = await fetch(`https://viacep.com.br/ws/${onlyDigits(cep)}/json/`, { signal });
    if (!response.ok) return null;
    const data = await response.json();
    if (data.erro) return null;
    return { street: data.logradouro ?? '', city: data.localidade ?? '', state: data.uf ?? '' };
  } catch {
    return null;
  }
}
