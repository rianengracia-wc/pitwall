import type { State } from '../tickets.ts';

export type Body = 'soldier' | 'woman';
export type Gear = 'rifle' | 'pistol' | 'medbox' | 'helmet' | 'cap' | 'armband' | 'radio' | 'clipboard' | 'toolbox';
export type Role = { kind: 'officer' | 'engineer' | 'medic' | 'rifleman' | 'guard' | 'civilian' | 'operator' | 'celebrant'; body: Body; gear: Gear[] };

/** A role for the ticket's state: the state is the only reliable signal. Civilians alternate between the two bodies. */
export function roleFor(state: State, index: number): Role {
  switch (state) {
    case 'planned': return { kind: 'officer', body: 'soldier', gear: ['cap', 'pistol', 'clipboard'] };
    case 'in-progress': return { kind: 'engineer', body: 'soldier', gear: ['helmet', 'toolbox'] };
    case 'fixing': return { kind: 'medic', body: 'woman', gear: ['helmet', 'armband', 'medbox'] };
    case 'qa': return { kind: 'rifleman', body: 'soldier', gear: ['helmet', 'rifle'] };
    case 'pr-open': return { kind: 'guard', body: 'soldier', gear: ['helmet', 'rifle'] };
    case 'waiting': return { kind: 'civilian', body: index % 2 === 0 ? 'woman' : 'soldier', gear: [] };
    case 'needs-you': return { kind: 'operator', body: 'soldier', gear: ['helmet', 'radio'] };
    case 'done': return { kind: 'celebrant', body: 'soldier', gear: ['helmet'] };
  }
}
