import { useEffect, useRef, useState } from 'react';
import type { ScenarioClientProps } from '@bv/engine';
import type { TrainView } from '../shared.ts';
import { createScene } from './scene.ts';
import { createFlow } from './flow.ts';
import './game.css';

/**
 * The Last Train on a team's device: the 3D sleeper car with the case panel over it.
 * The scene and flow are plain DOM code; React only mounts them and passes each new view in.
 */
export default function LastTrainGame({ view, send }: ScenarioClientProps) {
  const root = useRef<HTMLDivElement>(null);
  const flow = useRef<{ update(v: TrainView): void; dispose(): void } | null>(null);
  const sendRef = useRef(send);
  sendRef.current = send;
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    const el = root.current!;
    // Sit just under the platform's team bar.
    const place = () => {
      const bar = document.querySelector('.team-bar');
      el.style.setProperty('--lt-top', `${Math.max(0, Math.round(bar?.getBoundingClientRect().bottom ?? 0))}px`);
    };
    place();
    addEventListener('resize', place);
    const scene = createScene(el);
    let done = false;
    const close = () => {
      if (done) return;
      done = true;
      f.dispose();
      scene.dispose();
      setClosed(true);
    };
    const f = createFlow(el, scene.api, (a: unknown) => sendRef.current(a), close);
    flow.current = f;
    return () => {
      removeEventListener('resize', place);
      flow.current = null;
      if (!done) {
        done = true;
        f.dispose();
        scene.dispose();
      }
    };
  }, []);

  useEffect(() => {
    flow.current?.update(view as TrainView);
  }, [view]);

  return <div ref={root} className="lt" hidden={closed} />;
}
