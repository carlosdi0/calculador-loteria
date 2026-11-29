import type { DrawId, DrawInfo } from "@/lib/domain/types";

const TAB_TEXT: Record<DrawId, { name: string; shortDate: string }> = {
  navidad: { name: "Navidad", shortDate: "22 dic" },
  nino: { name: "El Niño", shortDate: "6 ene" },
};

interface Props {
  draws: DrawInfo[];
  selected: DrawId;
  onSelect(draw: DrawId): void;
}

export function DrawTabs({ draws, selected, onSelect }: Props) {
  return (
    <nav className="pestanas" aria-label="Sorteo">
      {draws.map(({ draw }) => (
        <button
          key={draw}
          type="button"
          className={selected === draw ? "activo" : ""}
          aria-current={selected === draw ? "true" : undefined}
          onClick={() => onSelect(draw)}
        >
          {TAB_TEXT[draw].name}
          <small>{TAB_TEXT[draw].shortDate}</small>
        </button>
      ))}
    </nav>
  );
}
