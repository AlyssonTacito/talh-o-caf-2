import { SelectField } from '../components/Field';
import { DEMO_SCENARIOS, type DemoScenario } from '../payments/demoGateway';

interface DemoControlsProps {
  scenario: DemoScenario;
  onChange: (scenario: DemoScenario) => void;
}

export function DemoControls({ scenario, onChange }: DemoControlsProps) {
  return (
    <div className="demo">
      <p>
        <strong>Modo demonstração.</strong> Nenhum pagamento é feito e a Pagsmile não é chamada.
        Cartão de teste: 4111 1111 1111 1111, CVV 123 e qualquer validade futura.
      </p>
      <SelectField
        id="demo-scenario"
        label="Resultado a simular"
        value={scenario}
        onChange={(event) => onChange(event.target.value as DemoScenario)}
      >
        {DEMO_SCENARIOS.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </SelectField>
    </div>
  );
}
