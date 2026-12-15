import { WATER_LEVEL } from './terrain.ts';

// One sheet at water level, far larger than the map so the south coast opens onto sea and the map's edges stand in water: only the river bed dips below it, so the sheet shows exactly where the river is.
export function Water() {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, WATER_LEVEL, 0]}>
      <planeGeometry args={[1600, 1600]} />
      <meshStandardMaterial color="#2c3a38" transparent opacity={0.9} roughness={0.12} metalness={0.45} />
    </mesh>
  );
}
