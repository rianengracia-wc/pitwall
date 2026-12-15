export function Controls({ high, labels, onQuality, onLabels, onLegend, onReset }: { high: boolean; labels: boolean; onQuality: () => void; onLabels: () => void; onLegend: () => void; onReset: () => void }) {
  return (
    <div className="controls">
      <button className="chip on" onClick={onReset}>Reset view</button>
      <button className="chip on" onClick={onQuality}>Quality: {high ? 'high' : 'low'}</button>
      <button className="chip on" onClick={onLabels}>Labels: {labels ? 'on' : 'off'}</button>
      <button className="chip on" onClick={onLegend}>Legend (L)</button>
      <span className="hint">Drag to orbit · WASD to pan · scroll to zoom · click an agent or a label</span>
    </div>
  );
}
