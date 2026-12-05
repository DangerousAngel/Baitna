import { useGameStore, type GameSettings, type Quality } from '@/game/store';

interface MenuOverlayProps {
  onReturnToRoom: () => void;
  onLeaveSeat: () => void;
}

const CONTROLS: Array<[string, string]> = [
  ['W A S D / Arrow keys', 'Walk, relative to the camera'],
  ['Space', 'Jump (or get up while seated)'],
  ['Drag', 'Orbit the camera'],
  ['Scroll', 'Zoom in and out'],
  ['E', 'Sit down or lie down when prompted, or get up'],
  ['M', 'Mute or unmute your microphone'],
  ['Esc', 'Open or close the menu, or get up while seated'],
];

export function MenuOverlay({ onReturnToRoom, onLeaveSeat }: MenuOverlayProps) {
  const menu = useGameStore((state) => state.menu);
  const setMenu = useGameStore((state) => state.setMenu);
  if (menu === 'none') return null;

  return (
    <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-stone-950/45 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl bg-stone-50 p-6 text-stone-900 shadow-2xl sm:p-8"
      >
        {menu === 'pause' && (
          <PauseMenu
            onResume={() => setMenu('none')}
            onSettings={() => setMenu('settings')}
            onControls={() => setMenu('controls')}
            onReturnToRoom={onReturnToRoom}
            onLeaveSeat={onLeaveSeat}
          />
        )}
        {menu === 'settings' && <SettingsPanel onBack={() => setMenu('pause')} />}
        {menu === 'controls' && <ControlsPanel onBack={() => setMenu('pause')} />}
      </div>
    </div>
  );
}

interface PauseMenuProps {
  onResume: () => void;
  onSettings: () => void;
  onControls: () => void;
  onReturnToRoom: () => void;
  onLeaveSeat: () => void;
}

function PauseMenu({ onResume, onSettings, onControls, onReturnToRoom, onLeaveSeat }: PauseMenuProps) {
  return (
    <div>
      <h2 className="font-serif text-2xl text-stone-900">Paused</h2>
      <p className="mt-1 text-sm text-stone-600">Your place in the home is saved automatically.</p>
      <div className="mt-6 flex flex-col gap-2">
        <MenuButton primary onClick={onResume}>Resume</MenuButton>
        <MenuButton onClick={onSettings}>Settings</MenuButton>
        <MenuButton onClick={onControls}>Controls</MenuButton>
        <MenuButton onClick={onReturnToRoom}>Return to center</MenuButton>
        <MenuButton onClick={onLeaveSeat}>Leave home</MenuButton>
      </div>
    </div>
  );
}

interface SettingsPanelProps {
  onBack: () => void;
}

function SettingsPanel({ onBack }: SettingsPanelProps) {
  const settings = useGameStore((state) => state.settings);
  const updateSettings = useGameStore((state) => state.updateSettings);
  const setQuality = (quality: Quality) => updateSettings({ quality });
  const setNumber = (key: keyof Pick<GameSettings, 'sensitivity' | 'zoomSpeed'>, value: string) =>
    updateSettings({ [key]: Number(value) });

  return (
    <div>
      <h2 className="font-serif text-2xl text-stone-900">Settings</h2>
      <div className="mt-6 flex flex-col gap-5">
        <SliderField label="Camera sensitivity" value={settings.sensitivity} onChange={(v) => setNumber('sensitivity', v)} />
        <SliderField label="Zoom speed" value={settings.zoomSpeed} onChange={(v) => setNumber('zoomSpeed', v)} />
        <div>
          <span className="text-sm font-medium text-stone-800">Graphics quality</span>
          <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl bg-stone-200/70 p-1" role="radiogroup">
            {(['low', 'high'] as const).map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={settings.quality === option}
                onClick={() => setQuality(option)}
                className={`rounded-lg py-2 text-sm font-medium capitalize transition ${
                  settings.quality === option ? 'bg-white text-stone-900 shadow' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-8">
        <MenuButton onClick={onBack}>Back</MenuButton>
      </div>
    </div>
  );
}

interface SliderFieldProps {
  label: string;
  value: number;
  onChange: (value: string) => void;
}

function SliderField({ label, value, onChange }: SliderFieldProps) {
  return (
    <label className="block">
      <span className="flex items-center justify-between text-sm font-medium text-stone-800">
        {label}
        <span className="tabular-nums text-stone-500">{value.toFixed(1)}x</span>
      </span>
      <input
        type="range"
        min={0.4}
        max={2.5}
        step={0.1}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 w-full accent-stone-800"
      />
    </label>
  );
}

interface ControlsPanelProps {
  onBack: () => void;
}

function ControlsPanel({ onBack }: ControlsPanelProps) {
  return (
    <div>
      <h2 className="font-serif text-2xl text-stone-900">Controls</h2>
      <ul className="mt-6 divide-y divide-stone-200">
        {CONTROLS.map(([keys, action]) => (
          <li key={keys} className="flex items-start justify-between gap-4 py-3 text-sm">
            <kbd className="rounded-md bg-stone-200 px-2 py-0.5 font-mono text-xs text-stone-800">{keys}</kbd>
            <span className="text-right text-stone-600">{action}</span>
          </li>
        ))}
      </ul>
      <div className="mt-8">
        <MenuButton onClick={onBack}>Back</MenuButton>
      </div>
    </div>
  );
}

interface MenuButtonProps {
  children: string;
  onClick: () => void;
  primary?: boolean;
}

function MenuButton({ children, onClick, primary = false }: MenuButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-xl px-4 py-3 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 ${
        primary ? 'bg-stone-900 text-stone-50 hover:bg-stone-800' : 'bg-stone-200 text-stone-900 hover:bg-stone-300'
      }`}
    >
      {children}
    </button>
  );
}
