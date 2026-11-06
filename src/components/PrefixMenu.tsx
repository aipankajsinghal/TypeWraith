export interface PrefixMenuOption {
  combo: string;
  label: string;
}

export interface PrefixMenuProps {
  prefix: string;
  options: PrefixMenuOption[];
}

export default function PrefixMenu({ prefix, options }: PrefixMenuProps) {
  return (
    <div
      data-testid="prefix-menu"
      className="absolute bottom-4 left-4 z-10 max-w-lg border border-(--fg) bg-(--bg) p-3 text-xs text-(--fg) shadow-lg"
    >
      <div className="mb-2 text-(--dim)">{prefix} — choose a command</div>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-1">
        {options.map((option) => (
          <li key={`${option.combo}-${option.label}`} className="flex gap-3">
            <span className="w-10 shrink-0 text-(--accent)">{option.combo}</span>
            <span>{option.label}</span>
          </li>
        ))}
        {options.length === 0 ? <li className="text-(--dim)">No commands</li> : null}
      </ul>
    </div>
  );
}
