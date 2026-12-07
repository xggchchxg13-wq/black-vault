import { Component, type ReactNode } from 'react';

/**
 * Catches a crash inside a scenario's game UI, so a bad view shows a way back instead of a blank page.
 * The usual cause is a server older than this page (the online function not redeployed after an update).
 */
export class GameGuard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('game screen crashed:', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="container center-page game-crash" role="alert">
        <h2>الشاشة دي ما فتحتش.</h2>
        <p className="panel-note">جرّبوا تاني. لو فضلت كده، قولوا للمضيف: غالبًا السيرفر محتاج يتحدّث.</p>
        <button type="button" className="btn btn-primary" onClick={() => this.setState({ failed: false })}>
          جرّبوا تاني
        </button>
      </div>
    );
  }
}
