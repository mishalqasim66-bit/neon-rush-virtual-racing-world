import React, { useMemo, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Flag,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Zap,
} from 'lucide-react';
import { formatLapTime } from '../data/gameData';
import { CameraMode, PageId, PlayerProfile, RaceResult, RaceTelemetry } from '../types';

interface GameHudProps {
  telemetry: RaceTelemetry;
  minimapPoints: { x: number; z: number }[];
  cameraMode: CameraMode;
  paused: boolean;
  raceResult: RaceResult | null;
  profile: PlayerProfile;
  onCycleCamera: () => void;
  onTogglePause: () => void;
  onOpenSettings: () => void;
  onRestartRace: () => void;
  onExitRace: (target: PageId) => void;
  onTouchInput: (
    key: 'left' | 'right' | 'gas' | 'brake' | 'boost',
    active: boolean
  ) => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  telemetry,
  minimapPoints,
  cameraMode,
  paused,
  raceResult,
  profile,
  onCycleCamera,
  onTogglePause,
  onOpenSettings,
  onRestartRace,
  onExitRace,
  onTouchInput,
}) => {
  const [pressedTouch, setPressedTouch] = useState<Record<string, boolean>>({});

  const setTouchState = (
    key: 'left' | 'right' | 'gas' | 'brake' | 'boost',
    active: boolean
  ) => {
    setPressedTouch((prev) => (prev[key] === active ? prev : { ...prev, [key]: active }));
    onTouchInput(key, active);
  };

  const mapTransform = useMemo(() => {
    if (minimapPoints.length === 0) {
      return { path: '', toMap: (_x: number, _z: number) => ({ mx: 70, my: 50 }) };
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const p of minimapPoints) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    const pad = 14;
    const w = 144 - pad * 2;
    const h = 104 - pad * 2;
    const spanX = maxX - minX || 1;
    const spanZ = maxZ - minZ || 1;
    const scale = Math.min(w / spanX, h / spanZ);
    const ox = (144 - spanX * scale) / 2;
    const oy = (104 - spanZ * scale) / 2;

    const toMap = (x: number, z: number) => ({
      mx: ox + (x - minX) * scale,
      my: oy + (z - minZ) * scale,
    });

    const d = minimapPoints
      .map((p, idx) => {
        const { mx, my } = toMap(p.x, p.z);
        return `${idx === 0 ? 'M' : 'L'} ${mx.toFixed(1)} ${my.toFixed(1)}`;
      })
      .join(' ');

    return { path: `${d} Z`, toMap };
  }, [minimapPoints]);

  const ordinal = (pos: number) => (pos === 1 ? '1st' : pos === 2 ? '2nd' : '3rd');
  const camLabel =
    cameraMode === 'chase' ? 'Chase' : cameraMode === 'far' ? 'Far' : 'Hood';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-6">
      {/* Top Row: Race Telemetry (Left) + Minimap & Action Buttons (Right) */}
      <div className="flex items-start justify-between gap-3">
        <div className="pointer-events-auto rounded-xl bg-[#090C14]/88 border border-white/12 px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-wrap items-center gap-4 sm:gap-6">
          <div>
            <div className="text-[10px] sm:text-[11px] text-slate-400">Position</div>
            <div className="font-mono-tabular text-lg sm:text-xl font-bold text-cyan-300">
              {ordinal(telemetry.position)}
              <span className="text-xs font-normal text-slate-400">
                {' '}
                / {telemetry.totalRacers}
              </span>
            </div>
          </div>

          <div className="h-7 w-px bg-white/10 hidden sm:block" />

          <div>
            <div className="text-[10px] sm:text-[11px] text-slate-400">Lap</div>
            <div className="font-mono-tabular text-lg sm:text-xl font-bold text-white">
              {telemetry.lap}
              <span className="text-xs font-normal text-slate-400">
                {' '}
                / {telemetry.totalLaps}
              </span>
            </div>
          </div>

          <div className="h-7 w-px bg-white/10 hidden sm:block" />

          <div>
            <div className="text-[10px] sm:text-[11px] text-slate-400">Race Time</div>
            <div className="font-mono-tabular text-lg sm:text-xl font-bold text-white">
              {formatLapTime(telemetry.elapsedMs)}
            </div>
          </div>

          <div className="hidden md:block">
            <div className="text-[11px] text-slate-400">Best Lap</div>
            <div className="font-mono-tabular text-base font-semibold text-slate-200">
              {formatLapTime(telemetry.bestLapMs)}
            </div>
          </div>

          {telemetry.drifting && (
            <span className="px-2 py-0.5 rounded bg-violet-500/25 border border-violet-400/50 text-[10px] font-bold tracking-wider text-violet-200 uppercase">
              Drift
            </span>
          )}
        </div>

        {/* Top-Right Minimap & Quick Buttons */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="rounded-xl bg-[#090C14]/88 border border-white/12 p-1.5 hidden sm:block">
            <svg width="144" height="104" viewBox="0 0 144 104" aria-label="Circuit Minimap">
              {mapTransform.path && (
                <path
                  d={mapTransform.path}
                  fill="none"
                  stroke="rgba(148,163,184,0.45)"
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />
              )}
              {telemetry.minimapCars.map((c) => {
                const { mx, my } = mapTransform.toMap(c.x, c.z);
                return (
                  <circle
                    key={c.id}
                    cx={mx}
                    cy={my}
                    r={c.isPlayer ? 4.2 : 3}
                    fill={c.isPlayer ? '#22D3EE' : '#A78BFA'}
                    stroke="#07080D"
                    strokeWidth="1.2"
                  />
                );
              })}
            </svg>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onCycleCamera}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-200 bg-[#090C14]/88 hover:bg-[#141827] border border-white/12 rounded-lg transition-colors whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5 text-cyan-300" />
              <span className="hidden sm:inline">{camLabel} (C)</span>
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white bg-[#090C14]/88 hover:bg-[#141827] border border-white/12 rounded-lg transition-colors whitespace-nowrap"
              aria-label="Pause Race"
            >
              <Pause className="w-3.5 h-3.5 text-cyan-300" />
              <span className="hidden sm:inline">Pause (Esc)</span>
            </button>
            <button
              type="button"
              onClick={onRestartRace}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white bg-[#090C14]/88 hover:bg-[#141827] border border-white/12 rounded-lg transition-colors whitespace-nowrap"
              aria-label="Restart Race"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Restart</span>
            </button>
          </div>
        </div>
      </div>

      {/* Center Countdown Banner */}
      {telemetry.countdownText && !raceResult && !paused && (
        <div className="self-center rounded-2xl bg-[#090C14]/90 border border-cyan-400/35 px-10 py-5 text-center">
          <div className="text-xs text-slate-400 mb-1">Vespera Night Circuit</div>
          <div className="font-display text-6xl font-bold tracking-tight text-cyan-300">
            {telemetry.countdownText}
          </div>
        </div>
      )}

      {/* In-Game Pause Menu Modal */}
      {paused && !raceResult && (
        <div
          className="pointer-events-auto self-center w-full max-w-sm rounded-2xl bg-[#090C14]/95 border border-white/15 p-6 text-center shadow-2xl"
          role="dialog"
          aria-modal="true"
          aria-label="Race Paused"
        >
          <h2 className="font-display text-2xl font-bold text-white">Race Paused</h2>
          <p className="mt-1 text-xs text-slate-400">
            Vespera Night Circuit · Lap {telemetry.lap} / {telemetry.totalLaps}
          </p>

          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={onTogglePause}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 rounded-xl transition-all"
            >
              <Play className="w-4 h-4" />
              Resume Race
            </button>

            <button
              type="button"
              onClick={onRestartRace}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-white/10 hover:bg-white/16 rounded-xl transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Restart Race
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-200 bg-white/6 hover:bg-white/12 rounded-xl transition-colors"
            >
              <Settings className="w-4 h-4" />
              Settings
            </button>

            <button
              type="button"
              onClick={() => onExitRace('lobby')}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-300 bg-white/5 hover:bg-white/10 rounded-xl transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Exit to Lobby
            </button>
          </div>
        </div>
      )}

      {/* Post-Race Finish Modal */}
      {raceResult && (
        <div className="pointer-events-auto self-center w-full max-w-md rounded-2xl bg-[#090C14]/95 border border-white/15 p-6 sm:p-7 text-center shadow-2xl">
          <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
            <Flag className="w-5 h-5" />
          </div>
          <h2 className="font-display text-2xl font-bold text-white">
            Finish · {ordinal(raceResult.placement)} Place
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            {raceResult.leveledUp
              ? `Driver Level Up! You reached Level ${profile.level}.`
              : 'Race results recorded to your Driver Profile.'}
          </p>

          <div className="mt-5 space-y-2.5 rounded-xl bg-[#0D101B] border border-white/8 p-4 text-sm tabular-nums">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Total Time</span>
              <span className="font-mono-tabular font-semibold text-white">
                {formatLapTime(raceResult.totalTimeMs)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Best Lap</span>
              <span className="font-mono-tabular font-semibold text-white">
                {formatLapTime(raceResult.bestLapMs)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-white/10 pt-2.5">
              <span className="text-slate-400">Demo Coins Earned</span>
              <span className="font-mono-tabular font-bold text-cyan-300">
                +{raceResult.coinsEarned} Coins
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Season Points</span>
              <span className="font-mono-tabular font-semibold text-violet-300">
                +{raceResult.pointsEarned} Pts
              </span>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onRestartRace}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 rounded-lg transition-all whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Restart Race
            </button>
            <button
              type="button"
              onClick={() => onExitRace('shop')}
              className="px-4 py-2.5 text-sm font-medium text-slate-200 bg-white/10 hover:bg-white/15 rounded-lg transition-colors whitespace-nowrap"
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => onExitRace('lobby')}
              className="px-4 py-2.5 text-sm font-medium text-slate-300 bg-white/5 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap"
            >
              Lobby
            </button>
          </div>
        </div>
      )}

      {/* Bottom Row: Desktop Hints / Mobile Split Touch Controls + Digital Speedometer */}
      <div className="flex flex-col gap-2.5 md:flex-row md:items-end md:justify-between">
        {/* Desktop Keyboard Hints */}
        <div className="hidden md:block pointer-events-auto rounded-lg bg-[#090C14]/84 border border-white/10 px-3.5 py-2 text-xs text-slate-300">
          <span className="text-white font-semibold">WASD / Arrows</span> Drive ·{' '}
          <span className="text-white font-semibold">Shift / Space</span> Nitro ·{' '}
          <span className="text-white font-semibold">C</span> Camera ·{' '}
          <span className="text-white font-semibold">R</span> Restart ·{' '}
          <span className="text-white font-semibold">Esc</span> Pause
        </div>

        {/* Speedometer Cluster (Compact above pedals on mobile, bottom-right on desktop) */}
        <div className="pointer-events-auto self-end md:order-2 rounded-2xl bg-[#090C14]/90 border border-white/12 px-4 py-2.5 sm:px-5 sm:py-3.5 min-w-[175px] sm:min-w-[210px]">
          <div className="flex items-baseline justify-between gap-4">
            <div className="font-mono-tabular text-3xl sm:text-4xl font-bold tracking-tight text-white">
              {telemetry.speedKmh}
            </div>
            <div className="text-right">
              <div className="text-[10px] sm:text-[11px] text-slate-400">KM/H</div>
              <div className="font-mono-tabular text-xs font-semibold text-cyan-300">
                Gear {telemetry.gear}
              </div>
            </div>
          </div>

          {/* RPM Bar */}
          <div className="mt-1.5 sm:mt-2 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-75"
              style={{ width: `${telemetry.rpmPct}%` }}
            />
          </div>

          {/* Nitro Boost Bar */}
          <div className="mt-2 flex items-center justify-between text-[10px] sm:text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Zap className="w-3 h-3 text-violet-400" />
              Nitro Boost
            </span>
            <span className="font-mono-tabular text-violet-300 font-semibold">
              {telemetry.boost}%
            </span>
          </div>
          <div className="mt-1 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-violet-500 transition-all duration-75"
              style={{ width: `${telemetry.boost}%` }}
            />
          </div>
        </div>

        {/* Mobile / Tablet Responsive Non-Overlapping Touch Controls */}
        <div className="flex md:hidden items-center justify-between gap-3 w-full select-none pointer-events-auto touch-none">
          {/* Left-hand Steering Pad */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={() => setTouchState('left', true)}
              onPointerUp={() => setTouchState('left', false)}
              onPointerLeave={() => setTouchState('left', false)}
              onPointerCancel={() => setTouchState('left', false)}
              aria-pressed={Boolean(pressedTouch.left)}
              aria-label="Steer Left"
              className={`min-h-[54px] min-w-[54px] flex items-center justify-center rounded-xl border transition-colors ${
                pressedTouch.left
                  ? 'bg-cyan-500/35 border-cyan-300 text-white scale-95'
                  : 'bg-[#090C14]/90 border-white/15 text-slate-100'
              }`}
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onPointerDown={() => setTouchState('right', true)}
              onPointerUp={() => setTouchState('right', false)}
              onPointerLeave={() => setTouchState('right', false)}
              onPointerCancel={() => setTouchState('right', false)}
              aria-pressed={Boolean(pressedTouch.right)}
              aria-label="Steer Right"
              className={`min-h-[54px] min-w-[54px] flex items-center justify-center rounded-xl border transition-colors ${
                pressedTouch.right
                  ? 'bg-cyan-500/35 border-cyan-300 text-white scale-95'
                  : 'bg-[#090C14]/90 border-white/15 text-slate-100'
              }`}
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* Right-hand Pedals & Nitro */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={() => setTouchState('brake', true)}
              onPointerUp={() => setTouchState('brake', false)}
              onPointerLeave={() => setTouchState('brake', false)}
              onPointerCancel={() => setTouchState('brake', false)}
              aria-pressed={Boolean(pressedTouch.brake)}
              className={`min-h-[54px] px-3.5 rounded-xl border text-xs font-semibold transition-colors ${
                pressedTouch.brake
                  ? 'bg-rose-500/40 border-rose-400 text-white scale-95'
                  : 'bg-[#090C14]/90 border-white/15 text-slate-100'
              }`}
            >
              Brake
            </button>
            <button
              type="button"
              onPointerDown={() => setTouchState('boost', true)}
              onPointerUp={() => setTouchState('boost', false)}
              onPointerLeave={() => setTouchState('boost', false)}
              onPointerCancel={() => setTouchState('boost', false)}
              aria-pressed={Boolean(pressedTouch.boost)}
              className={`min-h-[54px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                pressedTouch.boost
                  ? 'bg-violet-500 border-violet-300 text-white scale-95'
                  : 'bg-violet-600/85 border-violet-400/40 text-white'
              }`}
            >
              <Zap className="w-4 h-4" />
              Nitro
            </button>
            <button
              type="button"
              onPointerDown={() => setTouchState('gas', true)}
              onPointerUp={() => setTouchState('gas', false)}
              onPointerLeave={() => setTouchState('gas', false)}
              onPointerCancel={() => setTouchState('gas', false)}
              aria-pressed={Boolean(pressedTouch.gas)}
              className={`min-h-[54px] px-5 rounded-xl border text-xs font-bold transition-colors ${
                pressedTouch.gas
                  ? 'bg-cyan-400 border-cyan-200 text-slate-950 scale-95'
                  : 'bg-cyan-600/90 border-cyan-400/50 text-white'
              }`}
            >
              Gas
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
