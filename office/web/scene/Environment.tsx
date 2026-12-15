import { useMemo } from 'react';
import { CanvasTexture, RepeatWrapping } from 'three';
import { Environment as Env, Lightformer } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { WALLS, type Wall } from './path.ts';
import { ZONES } from '../model.ts';
import { Box } from './kit.tsx';

const NEON: Record<string, string> = { planned: '#5B8DEF', building: '#17E0B5', fixing: '#FF9F43', qa: '#FF4655', 'pr-open': '#17E0B5', waiting: '#8aa0b4', 'needs-you': '#FF4655', done: '#FFD34E' };

const heightOf = (w: Wall) => (w.z === -8.5 ? 5 : w.z === 8.5 ? 0.9 : w.w > w.d ? 1.1 : 3.2);   // cutaway: east-west walls stay low so the camera sees in
const rnd = (k: number) => (Math.sin(k * 127.1) + 1) / 2;

function useTiles() {
  return useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d')!; g.fillStyle = '#17222c'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#223140'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128);
    const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(36, 22); return t;
  }, []);
}

export function Environment({ high = true }: { high?: boolean }) {
  const tiles = useTiles();
  return (
    <>
      <color attach="background" args={['#070d14']} />
      <fog attach="fog" args={['#0b121a', 34, 80]} />
      <hemisphereLight args={['#9fb4c8', '#0b121a', 0.9]} />
      <directionalLight position={[10, 26, 14]} intensity={1.6} castShadow={high} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004}
        shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={24} shadow-camera-bottom={-24} shadow-camera-near={1} shadow-camera-far={80} />
      <pointLight position={[9, 5, -4]} color="#FF4655" intensity={90} distance={16} decay={1.6} />
      <pointLight position={[1, 5, 4]} color="#17E0B5" intensity={70} distance={16} decay={1.6} />
      <pointLight position={[16, 6, 0]} color="#FFD34E" intensity={70} distance={16} decay={1.6} />
      <Env resolution={128} background={false}>
        <Lightformer intensity={2} position={[0, 8, 6]} scale={[14, 4, 1]} color="#9fb4c8" />
        <Lightformer intensity={2.5} position={[10, 5, -6]} scale={[6, 3, 1]} color="#FF4655" />
      </Env>

      <mesh position={[-2, -0.2, 0]} receiveShadow><boxGeometry args={[80, 0.4, 46]} /><meshStandardMaterial map={tiles} roughness={0.75} /></mesh>
      {Object.entries(ZONES).map(([state, [x, z]]) => (
        <group key={state}>
          <Box at={[x, 0.04, z]} size={[6.2, 0.08, 6.6]} color={state === 'needs-you' ? '#2a1519' : '#1d2a35'} />
          {[[6.2, 0.1, 0, -3.3], [6.2, 0.1, 0, 3.3], [0.1, 6.6, -3.1, 0], [0.1, 6.6, 3.1, 0]].map(([w, d, dx, dz], i) => <Box key={i} at={[x + dx, 0.1, z + dz]} size={[w, 0.06, d]} color={NEON[state]} glow={NEON[state]} />)}
        </group>
      ))}
      <Box at={[-4, 0.07, HALL]} size={[30, 0.04, 0.12]} color="#17E0B5" glow="#17E0B5" />

      {WALLS.map((w, i) => { const h = heightOf(w); return (
        <group key={i}>
          <Box at={[w.x, h / 2, w.z]} size={[w.w, h, w.d]} color="#16212b" />
          <Box at={[w.x, h + 0.04, w.z]} size={[w.w, 0.08, w.d + 0.04]} color={h > 4 ? '#FF4655' : '#17E0B5'} glow={h > 4 ? '#FF4655' : '#17E0B5'} />
        </group>); })}
      {[-14, -7, 1, 9].map((x) => <Box key={x} at={[x, 2.9, -8.25]} size={[3, 1.4, 0.1]} color="#0f2c3c" glow="#1a6b8c" />)}
      <Box at={[-18, 3.6, 0.5]} size={[0.5, 0.4, 3.2]} color="#17E0B5" glow="#17E0B5" />

      {Array.from({ length: 16 }, (_, k) => { const h = 9 + rnd(k) * 16; return (
        <group key={k}>
          <Box at={[-24 + k * 3.6, h / 2, -14 - rnd(k + 3) * 5]} size={[3, h, 3]} color="#0c141c" />
          {[0, 1, 2].map((r) => rnd(k * 7 + r) > 0.35 && <Box key={r} at={[-24 + k * 3.6 + (rnd(k + r) - 0.5) * 2, 2 + rnd(k * 3 + r) * (h - 3), -12.4 - rnd(k + 3) * 5]} size={[0.5, 0.35, 0.05]} color="#ffd77a" glow="#ffd77a" />)}
        </group>); })}

      {high && <EffectComposer><Bloom luminanceThreshold={1} intensity={0.55} mipmapBlur /></EffectComposer>}
    </>
  );
}
const HALL = 0.5;
