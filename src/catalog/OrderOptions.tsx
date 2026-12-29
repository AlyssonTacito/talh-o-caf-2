import { ChoiceGroup } from '../components/ChoiceGroup';
import { formatCents } from '../lib/format';
import {
  clampQuantity,
  getLot,
  GRINDS,
  LOTS,
  MAX_QUANTITY,
  MIN_QUANTITY,
  WEIGHTS,
  type OrderSelection,
} from './catalog';

interface OrderOptionsProps {
  selection: OrderSelection;
  onChange: (selection: OrderSelection) => void;
  disabled: boolean;
}

export function OrderOptions({ selection, onChange, disabled }: OrderOptionsProps) {
  const update = (patch: Partial<OrderSelection>) => onChange({ ...selection, ...patch });
  const lot = getLot(selection.lotId);

  return (
    <fieldset className="section" disabled={disabled}>
      <legend className="section-title">Escolha o café</legend>

      <ChoiceGroup
        legend="Lote"
        name="lot"
        className="choices-lots"
        value={selection.lotId}
        onChange={(lotId) => update({ lotId })}
        options={LOTS.map((item) => ({
          value: item.id,
          label: (
            <>
              <i className={`swatch swatch-${item.id}`} aria-hidden="true" />
              <strong>{item.variety}</strong>
              <small>{item.notes}</small>
            </>
          ),
        }))}
      />

      <ChoiceGroup
        legend="Peso do pacote"
        name="weight"
        value={selection.weight}
        onChange={(weight) => update({ weight })}
        options={WEIGHTS.map((item) => ({
          value: item.value,
          label: (
            <>
              <strong>{item.label}</strong> <small>{formatCents(lot.priceCents[item.value])}</small>
            </>
          ),
        }))}
      />

      <ChoiceGroup
        legend="Moagem"
        name="grind"
        value={selection.grind}
        onChange={(grind) => update({ grind })}
        options={GRINDS}
      />

      <div className="quantity" role="group" aria-labelledby="quantity-label">
        <span id="quantity-label">Pacotes</span>
        <button
          type="button"
          aria-label="Tirar um pacote"
          disabled={selection.quantity <= MIN_QUANTITY}
          onClick={() => update({ quantity: clampQuantity(selection.quantity - 1) })}
        >
          −
        </button>
        <output aria-live="polite">{selection.quantity}</output>
        <button
          type="button"
          aria-label="Adicionar um pacote"
          disabled={selection.quantity >= MAX_QUANTITY}
          onClick={() => update({ quantity: clampQuantity(selection.quantity + 1) })}
        >
          +
        </button>
        <small>Até {MAX_QUANTITY} por pedido</small>
      </div>
    </fieldset>
  );
}
