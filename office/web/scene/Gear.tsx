import { Component, Suspense, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal, useFrame } from '@react-three/fiber';
import { Clone, useGLTF } from '@react-three/drei';
import { Vector3, type Group, type Object3D } from 'three';
import type { Body, Gear as GearName, Role } from '../roles.ts';

const model = (id: string) => `/war/models/${id}/${id}.gltf`;

class Guard extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? null : this.props.children; }   // a gear model that fails simply is not drawn
}

// Gear hangs off a bone. Its local scale is the figure's scale divided by the bone's world scale, measured every frame: that stays correct while a figure grows in or the rig is rescaled, where a one-off measurement could lock in a huge size.
function Mount({ bone, figure, children, pos = [0, 0, 0], rot = [0, 0, 0] }: { bone: Object3D; figure: RefObject<Group | null>; children: ReactNode; pos?: [number, number, number]; rot?: [number, number, number] }) {
  const g = useRef<Group>(null), a = useRef(new Vector3()), b = useRef(new Vector3());
  useFrame(() => {
    const f = figure.current; if (!f || !g.current) return;
    f.updateWorldMatrix(true, false); bone.updateWorldMatrix(true, false); f.getWorldScale(a.current); bone.getWorldScale(b.current);
    if (b.current.x > 1e-9) g.current.scale.setScalar(a.current.x / b.current.x);
  });
  return createPortal(<group ref={g} position={pos} rotation={rot} scale={0.0001}>{children}</group>, bone);
}

const Box = ({ s, p = [0, 0, 0], c }: { s: [number, number, number]; p?: [number, number, number]; c: string }) => <mesh position={p} castShadow><boxGeometry args={s} /><meshStandardMaterial color={c} roughness={0.8} /></mesh>;
function Prop({ id, s = 1 }: { id: string; s?: number }) {
  const { scene } = useGLTF(model(id));
  return <Clone object={scene} scale={s} castShadow />;
}

export function Gear({ role, body, model: root, figure }: { role: Role; body: Body; model: Object3D; figure: RefObject<Group | null> }) {
  const bone = (n: string) => root.getObjectByName('mixamorig' + n);
  const items: Record<GearName, () => ReactNode> = {
    rifle: () => { const b = bone('RightHand'); return b && <Mount bone={b} figure={figure} pos={[0, 0.1, 0.03]} rot={[0, 0, Math.PI / 2]}><Guard><Suspense fallback={null}><Prop id="bolt_action_rifle_7_62" s={1.5} /></Suspense></Guard></Mount>; },
    pistol: () => { const b = bone('RightHand'); return b && <Mount bone={b} figure={figure} pos={[0, 0.08, 0.03]} rot={[0, 0, Math.PI / 2]}><Guard><Suspense fallback={null}><Prop id="service_pistol" s={1.7} /></Suspense></Guard></Mount>; },
    medbox: () => { const b = bone('LeftHand'); return b && <Mount bone={b} figure={figure} pos={[0, 0.12, 0]} rot={[0, 0, 0]}><Guard><Suspense fallback={null}><Prop id="medical_box" s={0.9} /></Suspense></Guard></Mount>; },
    helmet: () => { const b = bone('Head'); const yellow = role.kind === 'engineer'; return b && (body === 'woman' || yellow) && <Mount bone={b} figure={figure} pos={[0, 0.17, 0.02]}><mesh castShadow><sphereGeometry args={[0.15, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={yellow ? '#f2c21b' : role.kind === 'medic' ? '#e8e6e0' : '#4a5238'} roughness={0.7} /></mesh></Mount>; },
    cap: () => { const b = bone('Head'); return b && <Mount bone={b} figure={figure} pos={[0, 0.27, 0.02]}><Box s={[0.36, 0.08, 0.36]} c="#3d4630" /><Box s={[0.32, 0.03, 0.14]} p={[0, -0.03, 0.2]} c="#1d1f18" /></Mount>; },
    armband: () => { const b = bone('LeftArm'); return b && <Mount bone={b} figure={figure} pos={[0, 0.12, 0]}><mesh><cylinderGeometry args={[0.075, 0.075, 0.07, 12]} /><meshStandardMaterial color="#ece8e1" /></mesh><Box s={[0.03, 0.05, 0.16]} p={[0.07, 0, 0]} c="#c0392b" /><Box s={[0.03, 0.16, 0.05]} p={[0.07, 0, 0]} c="#c0392b" /></Mount>; },
    radio: () => { const b = bone('Spine2'); return b && <Mount bone={b} figure={figure} pos={[0, 0.08, -0.2]}><Box s={[0.28, 0.34, 0.12]} c="#2c3a30" /><mesh position={[0.1, 0.3, 0]}><cylinderGeometry args={[0.01, 0.01, 0.5, 5]} /><meshStandardMaterial color="#111" /></mesh></Mount>; },
    clipboard: () => { const b = bone('LeftHand'); return b && <Mount bone={b} figure={figure} pos={[0, 0.1, 0.06]}><Box s={[0.2, 0.28, 0.02]} c="#7a5a36" /><Box s={[0.17, 0.24, 0.022]} p={[0, 0, 0.002]} c="#ece8e1" /></Mount>; },
    toolbox: () => { const b = bone('LeftHand'); return b && <Mount bone={b} figure={figure} pos={[0, 0.15, 0]}><Box s={[0.32, 0.14, 0.14]} c="#c0392b" /><Box s={[0.12, 0.03, 0.03]} p={[0, 0.09, 0]} c="#222" /></Mount>; },
  };
  return <>{role.gear.map((g) => <group key={g}>{items[g]()}</group>)}</>;
}
