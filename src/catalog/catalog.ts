export type WeightGrams = 250 | 500 | 1000;
export type GrindId = 'graos' | 'coado' | 'prensa' | 'espresso';
export type LotId = 'catuai' | 'bourbon' | 'gesha';

export interface Lot {
  id: LotId;
  number: string;
  variety: string;
  farm: string;
  altitude: string;
  process: string;
  notes: string;
  /** Preços em centavos, para nunca somar dinheiro em ponto flutuante. */
  priceCents: Record<WeightGrams, number>;
}

export interface OrderSelection {
  lotId: LotId;
  weight: WeightGrams;
  grind: GrindId;
  quantity: number;
}

export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 6;

export const LOTS: readonly Lot[] = [
  {
    id: 'catuai',
    number: '07',
    variety: 'Catuaí Amarelo',
    farm: 'Sítio Pedra Lisa, Carmo de Minas',
    altitude: '1.180 m',
    process: 'Natural',
    notes: 'Mel, laranja madura e castanha',
    priceCents: { 250: 4200, 500: 7900, 1000: 14900 },
  },
  {
    id: 'bourbon',
    number: '12',
    variety: 'Bourbon Vermelho',
    farm: 'Fazenda Boa Grota, Piatã',
    altitude: '1.320 m',
    process: 'Cereja descascado',
    notes: 'Ameixa, cacau e melaço',
    priceCents: { 250: 4800, 500: 9100, 1000: 17200 },
  },
  {
    id: 'gesha',
    number: '03',
    variety: 'Gesha',
    farm: 'Sítio Alto da Bruma, Caparaó',
    altitude: '1.410 m',
    process: 'Lavado',
    notes: 'Jasmim, bergamota e pêssego',
    priceCents: { 250: 8600, 500: 16500, 1000: 31800 },
  },
];

export const WEIGHTS: readonly { value: WeightGrams; label: string }[] = [
  { value: 250, label: '250 g' },
  { value: 500, label: '500 g' },
  { value: 1000, label: '1 kg' },
];

export const GRINDS: readonly { value: GrindId; label: string }[] = [
  { value: 'graos', label: 'Em grãos' },
  { value: 'coado', label: 'Coado' },
  { value: 'prensa', label: 'Prensa francesa' },
  { value: 'espresso', label: 'Espresso' },
];

export function getLot(id: LotId): Lot {
  const lot = LOTS.find((item) => item.id === id);
  if (!lot) throw new Error(`Lote desconhecido: ${id}`);
  return lot;
}

export function clampQuantity(quantity: number): number {
  return Math.min(MAX_QUANTITY, Math.max(MIN_QUANTITY, Math.trunc(quantity)));
}

export function getTotalCents({ lotId, weight, quantity }: OrderSelection): number {
  return getLot(lotId).priceCents[weight] * clampQuantity(quantity);
}
