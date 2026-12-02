import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Info,
  Play,
  RotateCcw,
  Smile,
  User,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { LIVERIES, OUTFITS, SIMULATED_LOBBY_PLAYERS } from '../data/gameData';
import { EmoteId, PageId, PlayerProfile, ProjectedLobbyTag } from '../types';

interface LobbyOverlayProps {
  profile: PlayerProfile;
  projectedTags: ProjectedLobbyTag[];
  selectedSlot: number | null;
  onSelectSlot: (slotIndex: number | null) => void;
  onZoom: (delta: number) => void;
  onResetCamera: () => void;
  onTriggerEmote: (emote: EmoteId) => void;
  onReadyStatesChange: (states: boolean[]) => void;
  onNavigate: (page: PageId) => void;
}

export const LobbyOverlay: React.FC<LobbyOverlayProps> = ({
  profile,
  projectedTags,
  selectedSlot,
  onSelectSlot,
  onZoom,
  onResetCamera,
  onTriggerEmote,
  onReadyStatesChange,
  onNavigate,
}) => {
  const [localReady, setLocalReady] = useState(false);
  const [simReady, setSimReady] = useState<boolean[]>([true, true, false, true]);
  const [launching, setLaunching] = useState(false);

  const playerLivery =
    LIVERIES.find((l) => l.id === profile.avatar.liveryId) ?? LIVERIES[0];
  const playerOutfit =
    OUTFITS.find((o) => o.id === profile.avatar.outfitId) ?? OUTFITS[0];

  useEffect(() => {
    onReadyStatesChange([localReady, ...simReady]);
  }, [localReady, simReady, onReadyStatesChange]);

  useEffect(() => {
    if (!localReady) return;
    const timer = window.setTimeout(() => {
      setSimReady([true, true, true, true]);
    }, 550);
    return () => window.clearTimeout(timer);
  }, [localReady]);

  const slots = [
    {
      slotIndex: 0,
      tagIndex: 1,
      name: profile.name,
      outfitName: playerOutfit.name,
      carName: playerLivery.name,
      level: profile.level,
      ready: localReady,
      isLocal: true,
    },
    ...SIMULATED_LOBBY_PLAYERS.map((sim, idx) => {
      const simOutfit = OUTFITS.find((o) => o.id === sim.avatar.outfitId) ?? OUTFITS[0];
      return {
        slotIndex: idx + 1,
        tagIndex: idx + 2,
        name: sim.name,
        outfitName: simOutfit.name,
        carName: sim.carName,
        level: sim.level,
        ready: simReady[idx],
        isLocal: false,
      };
    }),
  ];

  const readyCount = slots.filter((s) => s.ready).length;
  const activeDetail =
    selectedSlot !== null ? slots.find((s) => s.slotIndex === selectedSlot) ?? null : null;

  const handleToggleReady = () => {
    if (localReady) {
      setLocalReady(false);
      setSimReady([true, true, false, true]);
    } else {
      setLocalReady(true);
      onTriggerEmote('victory');
    }
  };

  const handleLaunch = () => {
    setLaunching(true);
    window.setTimeout(() => {
      onNavigate('race');
    }, 350);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Header + Camera Controls */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto rounded-xl bg-[#090C14]/88 border border-white/12 px-4 py-2.5 flex items-center gap-4">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Menu
          </button>
          <div className="h-4 w-px bg-white/12" />
          <div>
            <span className="font-display text-sm font-bold text-white">
              3D Garage Lobby · 5 Drivers
            </span>
            <span className="ml-2 text-xs text-cyan-300 tabular-nums">
              {readyCount} / 5 Ready
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="pointer-events-auto rounded-xl bg-[#090C14]/88 border border-white/12 px-3 py-1.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onZoom(-0.15)}
              className="p-1 text-slate-300 hover:text-white rounded hover:bg-white/10"
              aria-label="Zoom In"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onZoom(0.15)}
              className="p-1 text-slate-300 hover:text-white rounded hover:bg-white/10"
              aria-label="Zoom Out"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectSlot(null);
                onResetCamera();
              }}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-200 hover:text-white rounded hover:bg-white/10"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Squad View
            </button>
          </div>

          <div className="pointer-events-auto rounded-xl bg-[#090C14]/88 border border-white/12 px-3.5 py-2 flex items-center gap-2 text-xs text-slate-300">
            <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>Slots 2–5 are simulated AI players, not real online users.</span>
          </div>
        </div>
      </div>

      {/* 3D Projected Clickable Nameplates Over the 5 Standing Anime Drivers */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {slots.map((slot) => {
          const tag = projectedTags.find((t) => t.slotIndex === slot.tagIndex);
          if (!tag || !tag.visible) return null;
          const isFocused = selectedSlot === slot.slotIndex;
          return (
            <button
              key={slot.tagIndex}
              type="button"
              onClick={() => onSelectSlot(isFocused ? null : slot.slotIndex)}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-full transition-transform duration-75 text-left"
              style={{ left: `${tag.x}px`, top: `${tag.y - 8}px` }}
            >
              <div
                className={`rounded-lg px-2.5 py-1.5 border text-center whitespace-nowrap transition-colors ${
                  isFocused
                    ? 'bg-[#0D1322]/96 border-cyan-400 shadow-lg shadow-cyan-950/50'
                    : slot.isLocal
                    ? 'bg-[#090C14]/92 border-cyan-400/55 hover:border-cyan-300'
                    : 'bg-[#090C14]/86 border-white/14 hover:border-white/35'
                }`}
              >
                <div className="text-xs font-semibold text-white leading-tight">
                  {slot.name}
                  <span className="ml-1.5 text-[10px] font-normal text-slate-400">
                    Lvl {slot.level}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                  {slot.isLocal ? 'Local Player' : 'Simulated Player'} · {slot.outfitName}
                </div>
                <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold">
                  {slot.ready ? (
                    <span className="inline-flex items-center gap-1 text-emerald-300">
                      <CheckCircle2 className="w-3 h-3" />
                      Ready
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Clock className="w-3 h-3" />
                      Waiting
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom Dock: 5 Clickable Driver Slots + Emotes + Ready/Start Actions */}
      <div className="self-center w-full max-w-5xl space-y-2.5">
        {activeDetail && (
          <div className="pointer-events-auto mx-auto max-w-md rounded-xl bg-[#090C14]/92 border border-cyan-400/40 px-4 py-2.5 flex items-center justify-between gap-4 text-xs">
            <div>
              <div className="font-semibold text-white">
                {activeDetail.name} ·{' '}
                <span className="text-cyan-300">
                  {activeDetail.isLocal ? 'Local Player' : 'Simulated Player'}
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Outfit: {activeDetail.outfitName} · Car: {activeDetail.carName}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectSlot(null)}
              className="px-2.5 py-1 text-[11px] font-semibold text-slate-200 bg-white/10 hover:bg-white/18 rounded-md"
            >
              Unfocus
            </button>
          </div>
        )}

        <div className="pointer-events-auto rounded-2xl bg-[#090C14]/90 border border-white/12 p-3.5 sm:px-5 space-y-3">
          {/* 5-Slot Selector Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {slots.map((slot) => {
              const active = selectedSlot === slot.slotIndex;
              return (
                <button
                  key={slot.slotIndex}
                  type="button"
                  onClick={() => onSelectSlot(active ? null : slot.slotIndex)}
                  className={`rounded-lg px-2.5 py-2 border text-left transition-colors ${
                    active
                      ? 'bg-cyan-500/15 border-cyan-400/70 text-white'
                      : 'bg-[#0D101B] border-white/8 hover:border-white/25 text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-semibold truncate">{slot.name}</span>
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        slot.ready ? 'bg-emerald-400' : 'bg-slate-500'
                      }`}
                    />
                  </div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">
                    {slot.isLocal ? 'You' : 'Simulated'} · Lvl {slot.level}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-white/10">
            {/* Emote Triggers + Drag/Scroll Hint */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 mr-1">
                <Smile className="w-3.5 h-3.5 text-cyan-300" />
                Emotes:
              </span>
              {(
                [
                  { id: 'wave', label: 'Wave' },
                  { id: 'salute', label: 'Salute' },
                  { id: 'victory', label: 'Pump' },
                ] as const
              ).map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => onTriggerEmote(e.id)}
                  className="px-2.5 py-1 text-[11px] font-medium text-slate-200 bg-white/8 hover:bg-white/15 border border-white/10 rounded-md transition-colors"
                >
                  {e.label}
                </button>
              ))}
              <span className="hidden lg:inline text-[11px] text-slate-500 ml-2">
                Drag to orbit · Scroll to zoom · Click driver to focus
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('garage')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 bg-white/8 hover:bg-white/14 border border-white/10 rounded-lg transition-colors whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5" />
                Customize Driver
              </button>

              <button
                type="button"
                onClick={handleToggleReady}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  localReady
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-violet-600 hover:bg-violet-500 text-white'
                }`}
              >
                {localReady ? 'Team Ready Confirmed' : 'Team Ready'}
              </button>

              <button
                type="button"
                onClick={handleLaunch}
                disabled={launching}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-500 hover:to-violet-500 disabled:opacity-60 rounded-lg transition-all whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                {launching ? 'Starting...' : 'Start Race'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
