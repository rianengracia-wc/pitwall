export function Controls({ high, onQuality, onReset }: { high: boolean; onQuality: () => void; onReset: () => void }) {
  return (
    <div className="controls">
      <button className="chip on" onClick={onReset}>Reset view</button>
      <button className="chip on" onClick={onQuality}>Quality: {high ? 'high' : 'low'}</button>
      <span className="hint">Drag to orbit · scroll to zoom · click an agent</span>
    </div>
  );
}
