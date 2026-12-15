import type { CSSProperties } from 'react';
import { tint } from '../model.ts';

export function Filters({ projects, selected, onSelect }: { projects: string[]; selected: string; onSelect: (p: string) => void }) {
  return (
    <div className="filters">
      {['all', ...projects].map((p) => (
        <button key={p} className={`chip${p === selected ? ' on' : ''}`} style={{ '--sw': p === 'all' ? '#ECE8E1' : tint(p, projects) } as CSSProperties} onClick={() => onSelect(p)}>{p}</button>
      ))}
    </div>
  );
}
