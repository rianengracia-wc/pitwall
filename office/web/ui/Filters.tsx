import type { CSSProperties } from 'react';
import { tint, type Who } from '../model.ts';

const WHO: [Who, string][] = [['all', 'All'], ['needs-you', 'Needs me'], ['waiting', 'Waiting on others']];

export function Filters({ projects, selected, onSelect, who, onWho }: { projects: string[]; selected: string; onSelect: (p: string) => void; who: Who; onWho: (w: Who) => void }) {
  return (
    <div className="filters">
      {['all', ...projects].map((p) => (
        <button key={p} className={`chip${p === selected ? ' on' : ''}`} style={{ '--sw': p === 'all' ? '#ECE8E1' : tint(p, projects) } as CSSProperties} onClick={() => onSelect(p)}>{p}</button>
      ))}
      {WHO.map(([w, label]) => <button key={w} className={`chip${w === who ? ' on' : ''}`} onClick={() => onWho(w)}>{label}</button>)}
    </div>
  );
}
