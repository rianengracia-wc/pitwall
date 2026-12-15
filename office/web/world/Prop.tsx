import { Component, Suspense, type ReactNode } from 'react';
import { Clone, useGLTF } from '@react-three/drei';
import { heightAt } from './terrain.ts';

type Props = { id: string; x: number; z: number; rot?: number; s?: number; lift?: number };

// A model that fails to load must not take the scene down: it falls back to a plain crate.
class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? this.props.fallback : this.props.children; }
}

function Model({ id, x, z, rot = 0, s = 1.8, lift = 0 }: Props) {
  const { scene } = useGLTF(`/war/models/${id}/${id}.gltf`);
  return <Clone object={scene} position={[x, heightAt(x, z) + lift, z]} rotation-y={rot} scale={s} castShadow receiveShadow />;
}

export function Prop(p: Props) {
  const box = <mesh position={[p.x, heightAt(p.x, p.z) + 0.5, p.z]} castShadow><boxGeometry args={[0.9, 1, 0.9]} /><meshStandardMaterial color="#5a5448" /></mesh>;
  return <Guard fallback={box}><Suspense fallback={null}><Model {...p} /></Suspense></Guard>;
}
