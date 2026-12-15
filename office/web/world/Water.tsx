import { MAP, WATER_LEVEL } from './terrain.ts';

// One sheet at water level: only the river bed dips below it, so the sheet shows exactly where the river is.
export function Water() {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, WATER_LEVEL, 0]}>
      <planeGeometry args={[MAP.maxX - MAP.minX, MAP.maxZ - MAP.minZ]} />
      <meshStandardMaterial color="#2c3a38" transparent opacity={0.9} roughness={0.12} metalness={0.45} />
    </mesh>
  );
}
