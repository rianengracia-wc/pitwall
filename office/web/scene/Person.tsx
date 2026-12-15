import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Group, Mesh, Object3D } from 'three';
import type { RefObject } from 'react';
import { AgentTag } from './AgentTag.tsx';
import type { Ticket } from '../../tickets.ts';
import { poseFor, stepToward } from './actors.ts';
import { route } from './path.ts';
import { heightAt } from '../world/terrain.ts';
import { applyOffsets, offsetsFor } from './poses.ts';

const URL = '/models/Soldier.glb', SCALE = 1.6, WALK = 4.5, RUN = 9, RUN_OVER = 20;   // run when more than 20 units of route remain
const BONE_NAMES = ['LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'Spine', 'Head'];

export type PersonProps = { ticket: Ticket; tint: string; start: [number, number]; target: [number, number]; leaving?: boolean; onGone?: () => void; poseOverride?: ReturnType<typeof poseFor>; labels?: boolean; tagOk?: RefObject<Set<string>> };

function Rigged({ ticket, tint, start, target, leaving, onGone, poseOverride, labels, tagOk }: PersonProps) {
  const gltf = useGLTF(URL);
  const body = useMemo(() => clone(gltf.scene), [gltf.scene]);
  const root = useRef<Group>(null), pos = useRef<[number, number]>(start), path = useRef(route(start, target)), goal = useRef(String(target)), face = useRef(0), clock = useRef(Math.random() * 6), current = useRef('Idle');
  const { actions } = useAnimations(gltf.animations, root);
  const bones = useMemo(() => Object.fromEntries(BONE_NAMES.map((n) => [n, body.getObjectByName('mixamorig' + n) as Object3D | undefined])), [body]);

  useEffect(() => { actions.Idle?.reset().play(); }, [actions]);
  useEffect(() => { body.traverse((o) => { (o as Mesh).castShadow = true; }); }, [body]);

  useFrame((_, dt) => {
    const g = root.current; if (!g) return;
    if (goal.current !== String(target)) { goal.current = String(target); path.current = route(pos.current, target); }
    let left = Math.hypot(path.current[0][0] - pos.current[0], path.current[0][1] - pos.current[1]);
    for (let i = 1; i < path.current.length; i++) left += Math.hypot(path.current[i][0] - path.current[i - 1][0], path.current[i][1] - path.current[i - 1][1]);
    const running = left > RUN_OVER;
    const hop = stepToward(pos.current, path.current[0], Math.min(dt, 0.1), running ? RUN : WALK);
    if (hop.arrived && path.current.length > 1) path.current.shift();
    const r = { ...hop, arrived: hop.arrived && path.current.length === 1 };
    pos.current = r.pos;
    const pose = poseOverride ?? poseFor(ticket.state, ticket.workerAlive);
    const want = r.arrived ? 'Idle' : running ? 'Run' : 'Walk';
    if (want !== current.current) { actions[current.current]?.fadeOut(0.25); actions[want]?.reset().fadeIn(0.25).play(); current.current = want; }
    const heading = r.arrived ? (ticket.state === 'qa' ? Math.PI : 0) : r.heading;
    face.current += Math.atan2(Math.sin(heading - face.current), Math.cos(heading - face.current)) * Math.min(1, dt * 8);
    clock.current += dt;
    const o = r.arrived ? offsetsFor(pose, clock.current) : { rots: [], lift: 0 };
    g.position.set(r.pos[0], heightAt(r.pos[0], r.pos[1]) + o.lift, r.pos[1]); g.rotation.y = face.current;
    applyOffsets(g, bones, o);
    if (r.arrived && leaving) onGone?.();
  });

  return (
    <group ref={root} position={[start[0], 0, start[1]]} scale={SCALE}>
      <group rotation={[0, Math.PI, 0]}><primitive object={body} /></group>
      <AgentTag ticket={ticket} tint={tint} y={2.15} at={root} labels={labels} tagOk={tagOk} />
    </group>
  );
}

function Fallback({ ticket, tint, target, leaving, onGone, labels, tagOk }: PersonProps) {
  const me = useRef<Group>(null);
  useEffect(() => { if (leaving) onGone?.(); }, [leaving, onGone]);   // a figure told to leave must still go, even without the model
  return (
    <group ref={me} position={[target[0], heightAt(target[0], target[1]), target[1]]}>
      <mesh position={[0, 1.3, 0]} castShadow><capsuleGeometry args={[0.4, 1.2, 4, 8]} /><meshStandardMaterial color={tint} /></mesh>
      <mesh position={[0, 2.5, 0]} castShadow><sphereGeometry args={[0.35, 12, 12]} /><meshStandardMaterial color="#ECE8E1" /></mesh>
      <AgentTag ticket={ticket} tint={tint} y={3.2} at={me} labels={labels} tagOk={tagOk} />
    </group>
  );
}

class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? this.props.fallback : this.props.children; }
}

export function Person(p: PersonProps) {
  return <Guard fallback={<Fallback {...p} />}><Suspense fallback={null}><Rigged {...p} /></Suspense></Guard>;
}
useGLTF.preload(URL);
