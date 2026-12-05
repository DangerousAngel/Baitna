import { useEffect, useRef } from 'react';

export interface InputState {
  held: Set<string>;
  presses: Set<string>;
}

const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyE', 'KeyM', 'Space', 'Escape',
]);

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
}

export function useKeyboardInput() {
  const input = useRef<InputState>({ held: new Set(), presses: new Set() });

  useEffect(() => {
    const state = input.current;
    const onDown = (event: KeyboardEvent) => {
      if (!GAME_KEYS.has(event.code) || isTypingTarget(event.target)) return;
      if (event.code !== 'KeyM') {
        event.preventDefault();
      }
      if (!event.repeat) state.presses.add(event.code);
      state.held.add(event.code);
    };
    const onUp = (event: KeyboardEvent) => {
      state.held.delete(event.code);
    };
    const onBlur = () => state.held.clear();
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  return input;
}
