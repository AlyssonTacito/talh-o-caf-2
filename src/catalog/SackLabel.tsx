import { formatCents } from '../lib/format';
import { getLot, getTotalCents, GRINDS, WEIGHTS, type OrderSelection } from './catalog';

interface SackLabelProps {
  selection: OrderSelection;
  buyerName: string;
  /** Carimbo com o estado do pagamento. */
  stamp?: string;
}

/** Etiqueta da saca: apresenta o lote e serve de resumo do pedido, atualizada ao vivo. */
export function SackLabel({ selection, buyerName, stamp }: SackLabelProps) {
  const lot = getLot(selection.lotId);
  const weight = WEIGHTS.find((item) => item.value === selection.weight)?.label;
  const grind = GRINDS.find((item) => item.value === selection.grind)?.label;

  return (
    <aside className={`label label-${lot.id}`} aria-label="Resumo do pedido">
      <header className="label-top">
        <h1>Talhão</h1>
        <p>Lote {lot.number}</p>
      </header>

      <div className="label-lot">
        <h2>{lot.variety}</h2>
        <p>{lot.notes}</p>
        {stamp && (
          // O mesmo texto é anunciado pelo painel de resultado.
          <span className="stamp" aria-hidden="true">
            {stamp}
          </span>
        )}
      </div>

      <dl className="label-origin">
        <div>
          <dt>Origem</dt>
          <dd>{lot.farm}</dd>
        </div>
        <div>
          <dt>Altitude</dt>
          <dd>{lot.altitude}</dd>
        </div>
        <div>
          <dt>Processo</dt>
          <dd>{lot.process}</dd>
        </div>
      </dl>

      <div className="label-order">
        <p>
          {selection.quantity} × {weight}, {grind?.toLowerCase()}
          <br />
          {buyerName.trim() ? `Separado para ${buyerName.trim()}` : 'Frete incluso'}
        </p>
        <p className="label-total">
          <span className="visually-hidden">Total: </span>
          {formatCents(getTotalCents(selection))}
        </p>
      </div>
    </aside>
  );
}
