import type { FeedItem } from '../legend.ts';
import { STATE_COLOR } from '../colors.ts';
import { ZONES } from '../world/layout.ts';

export function Feed({ items, onGo }: { items: FeedItem[]; onGo: (x: number, z: number) => void }) {
  if (!items.length) return null;
  return (
    <div className="feed">
      <h4>What's happening</h4>
      {items.map((i) => <div key={i.id} className="line" style={{ borderLeftColor: STATE_COLOR[i.state] }} onClick={() => onGo(...ZONES[i.state])}>{i.text}</div>)}
    </div>
  );
}
