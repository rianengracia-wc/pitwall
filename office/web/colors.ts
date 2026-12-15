import type { State } from '../tickets.ts';

// One colour per state, used by the scoreboard, panel, card, minimap, zone labels, rings and agent tags.
export const STATE_COLOR: Record<State, string> = {
  planned: '#5B8DEF', 'in-progress': '#17E0B5', fixing: '#FF9F43', qa: '#FF4655',
  'pr-open': '#C77DFF', waiting: '#8aa0b4', 'needs-you': '#FFD34E', done: '#7BD88F',
};
