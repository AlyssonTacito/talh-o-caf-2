import type { ReactNode } from 'react';

interface ChoiceGroupProps<T extends string | number> {
  legend: string;
  name: string;
  value: T;
  options: readonly { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
  className?: string;
}

/** Grupo de rádios nativos: setas do teclado e leitor de tela funcionam sem código extra. */
export function ChoiceGroup<T extends string | number>({
  legend,
  name,
  value,
  options,
  onChange,
  className = '',
}: ChoiceGroupProps<T>) {
  return (
    <fieldset className={`choices ${className}`}>
      <legend>{legend}</legend>
      <div className="choices-list">
        {options.map((option) => (
          <label key={option.value} className="choice">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
