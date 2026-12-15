import { useEffect, useMemo, useRef, useState } from 'react';
import type { Ticket } from '../tickets.ts';
import { applyFilter, type Who } from './model.ts';
import { useTickets } from './useTickets.ts';
import { Hud } from './ui/Hud.tsx';
import { Filters } from './ui/Filters.tsx';
import { Panel } from './ui/Panel.tsx';
import { Card } from './ui/Card.tsx';
import { Scene, type Fly } from './scene/Scene.tsx';
import { Minimap } from './ui/Minimap.tsx';
import { Lab } from './scene/Lab.tsx';
import { Controls } from './ui/Controls.tsx';
import { Guard } from './ui/Guard.tsx';
import { Feed } from './ui/Feed.tsx';
import { Legend } from './ui/Legend.tsx';
import { feedFor, pushFeed, type FeedItem } from './legend.ts';
import { audio } from './audio.ts';
import { emit } from './world/events.ts';
import { ZONES } from './world/layout.ts';

const hasWebGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

export function App() {
  if (location.search.includes('lab')) return <Lab />;
  const { tickets, updatedAt, error } = useTickets();
  const [choice, setChoice] = useState('all'), [who, setWho] = useState<Who>('all'), [picked, setPicked] = useState<Ticket | null>(null), [now, setNow] = useState(Date.now()), [resets, setResets] = useState(0), [fly, setFly] = useState<Fly | null>(null);
  const [high, setHigh] = useState(() => { try { return localStorage.getItem('office-quality') !== 'low'; } catch { return true; } });
  const toggleQuality = () => setHigh((h) => { try { localStorage.setItem('office-quality', h ? 'low' : 'high'); } catch { /* private window: the choice just is not remembered */ } return !h; });
  const gl = useMemo(hasWebGL, []), [failed, setFailed] = useState(false), canvas = gl && !failed;   // a scene that throws falls back to the flat list
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const [labels, setLabels] = useState(() => { try { return localStorage.getItem('office-labels') !== 'off'; } catch { return true; } });
  const [legend, setLegend] = useState(false), [feed, setFeed] = useState<FeedItem[]>([]), prev = useRef<Ticket[] | null>(null), seq = useRef(0);
  const toggleLabels = () => setLabels((l) => { try { localStorage.setItem('office-labels', l ? 'off' : 'on'); } catch { /* not remembered */ } return !l; });
  const [muted, setMuted] = useState(() => audio.muted());
  const toggleMute = () => { audio.mute(!audio.muted()); setMuted(audio.muted()); };
  useEffect(() => {   // browsers allow sound only after a click or key press
    const go = () => { audio.unlock(); audio.rumble(true); removeEventListener('pointerdown', go); removeEventListener('keydown', go); };
    addEventListener('pointerdown', go); addEventListener('keydown', go);
    return () => { removeEventListener('pointerdown', go); removeEventListener('keydown', go); };
  }, []);
  const go = (x: number, z: number) => { setPicked(null); setFly((f) => ({ x, z, n: (f?.n ?? 0) + 1 })); };
  useEffect(() => {
    if (updatedAt === null) return;
    const before = prev.current, items = feedFor(before, tickets, ++seq.current); prev.current = tickets;
    // one victory blast for each ticket that has just reached done (never on first load, never for a poll that changed nothing)
    if (before) { const was = new Map(before.map((t) => [t.id, t.state])); for (const t of tickets) if (t.state === 'done' && was.has(t.id) && was.get(t.id) !== 'done') emit({ kind: 'victory', x: ZONES.done[0], z: ZONES.done[1] }); }
    if (items.length) setFeed((f) => pushFeed(f, items));
  }, [tickets, updatedAt]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key.toLowerCase() === 'l' && !e.metaKey && !e.ctrlKey && !e.altKey) setLegend((o) => !o); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const projects = useMemo(() => [...new Set(tickets.map((t) => t.project))].sort(), [tickets]);
  const selected = projects.includes(choice) ? choice : 'all';
  const pool = useMemo(() => applyFilter(tickets, selected, who), [tickets, selected, who]);
  const card = picked && pool.find((t) => t.id === picked.id) || null;

  return (
    <>
      {canvas && <Guard onError={() => setFailed(true)}><Scene pool={pool} projects={projects} onPick={setPicked} focus={card} fly={fly} resets={resets} high={high} labels={labels} onGo={go} /></Guard>}
      <Hud pool={pool} />
      <Filters projects={projects} selected={selected} onSelect={setChoice} who={who} onWho={setWho} />
      <div className={`updated${error ? ' bad' : ''}`}>{error ? 'ORCA UNREACHABLE' : updatedAt === null ? 'CONNECTING' : `UPDATED ${Math.round((now - updatedAt) / 1000)}S AGO`}</div>
      {error && <div className="banner">Orca unreachable: {error}</div>}
      {updatedAt !== null && !pool.length && <div className="empty">No active tickets. Waiting for work.</div>}
      {canvas ? <Panel pool={pool} projects={projects} onPick={setPicked} /> : (
        <ul className="list">{pool.map((t) => <li key={t.id}>[{t.project}] [{t.state}] {t.title}{t.workerAlive ? ' (worker alive)' : ''}{t.fixRound ? ` fix round ${t.fixRound}` : ''}{t.prUrl && <> <a href={t.prUrl} style={{ color: '#17E0B5' }}>PR</a></>}</li>)}</ul>
      )}
      <Card ticket={card} projects={projects} />
      {canvas && <Controls high={high} labels={labels} muted={muted} onMute={toggleMute} onLabels={toggleLabels} onLegend={() => setLegend((o) => !o)} onQuality={toggleQuality} onReset={() => { setPicked(null); setFly(null); setResets((n) => n + 1); }} />}
      {canvas && <Minimap pool={pool} projects={projects} onGo={go} />}
      {canvas && labels && <Feed items={feed} onGo={go} />}
      <Legend open={legend} onClose={() => setLegend(false)} />
    </>
  );
}
