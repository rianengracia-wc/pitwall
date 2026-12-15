import { Component, type ReactNode } from 'react';

// Catches a failed scene (a missing texture or sky, a lost GPU context) so the HUD and list survive instead of the whole page unmounting.
export class Guard extends Component<{ onError: () => void; children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.bad ? null : this.props.children; }
}
