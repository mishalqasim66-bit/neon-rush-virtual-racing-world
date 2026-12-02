import React from 'react';
import { Coins, Play, Settings, ShoppingBag, Trophy, User, Users } from 'lucide-react';
import { CHARACTERS, LIVERIES, formatLapTime } from '../data/gameData';
import { PageId, PlayerProfile } from '../types';

interface HomeOverlayProps {
  profile: PlayerProfile;
  onNavigate: (page: PageId) => void;
  onOpenSettings: () => void;
}

export const HomeOverlay: React.FC<HomeOverlayProps> = ({
  profile,
  onNavigate,
  onOpenSettings,
}) => {
  const character =
    CHARACTERS.find((c) => c.id === profile.avatar.characterId) ?? CHARACTERS[0];
  const livery = LIVERIES.find((l) => l.id === profile.avatar.liveryId) ?? LIVERIES[0];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10">
      {/* Top Bar: Minimal Game Brand + Compact Driver Status */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto">
          <div className="font-display text-xs font-semibold tracking-[0.22em] text-cyan-300 uppercase">
            Social Racing World
          </div>
          <h1 className="mt-1 font-display text-4xl sm:text-6xl font-bold tracking-tight text-white">
            NEON RUSH
          </h1>
        </div>

        <div className="pointer-events-auto rounded-xl bg-[#090C14]/88 border border-white/12 px-4 py-2.5 flex items-center gap-5 tabular-nums">
          <div className="hidden sm:block">
            <div className="text-[11px] text-slate-400">Driver</div>
            <div className="text-xs font-semibold text-white">
              {profile.name} · Lvl {profile.level}
            </div>
          </div>
          <div className="hidden sm:block h-6 w-px bg-white/10" />
          <div className="flex items-center gap-2">
            <Coins className="w-4 h-4 text-cyan-400" />
            <div>
              <div className="text-[11px] text-slate-400">Demo Coins</div>
              <div className="font-mono-tabular text-sm font-bold text-cyan-300">
                {profile.demoCoins}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Game Menu Bar (Leaves 3D Car & Avatar Clear in Center) */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('race')}
            className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-bold text-white bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 rounded-xl transition-all shadow-lg shadow-cyan-950/40 whitespace-nowrap"
          >
            <Play className="w-4 h-4" />
            Play
          </button>

          <button
            type="button"
            onClick={() => onNavigate('lobby')}
            className="inline-flex items-center gap-2 px-4 py-3.5 text-sm font-semibold text-white bg-[#090C14]/88 hover:bg-[#141827] border border-white/15 rounded-xl transition-colors whitespace-nowrap"
          >
            <Users className="w-4 h-4 text-cyan-300" />
            Lobby
          </button>

          <button
            type="button"
            onClick={() => onNavigate('garage')}
            className="inline-flex items-center gap-2 px-4 py-3.5 text-sm font-medium text-slate-200 bg-[#090C14]/88 hover:bg-[#141827] border border-white/12 rounded-xl transition-colors whitespace-nowrap"
          >
            <User className="w-4 h-4" />
            Garage
          </button>

          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="inline-flex items-center gap-2 px-4 py-3.5 text-sm font-medium text-slate-200 bg-[#090C14]/88 hover:bg-[#141827] border border-white/12 rounded-xl transition-colors whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4" />
            Shop
          </button>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="inline-flex items-center gap-2 px-4 py-3.5 text-sm font-medium text-slate-200 bg-[#090C14]/88 hover:bg-[#141827] border border-white/12 rounded-xl transition-colors whitespace-nowrap"
          >
            <Trophy className="w-4 h-4" />
            Profile
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 px-4 py-3.5 text-sm font-medium text-slate-200 bg-[#090C14]/88 hover:bg-[#141827] border border-white/12 rounded-xl transition-colors whitespace-nowrap"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
        </div>

        <div className="pointer-events-auto rounded-xl bg-[#090C14]/84 border border-white/10 px-4 py-2.5 text-xs text-slate-300 flex items-center gap-4 tabular-nums self-start lg:self-end">
          <span>
            {character.name} · <strong className="text-white">{livery.name}</strong>
          </span>
          <span className="h-3.5 w-px bg-white/12" />
          <span>
            Best Lap: <strong className="font-mono-tabular text-cyan-300">{formatLapTime(profile.bestLapMs)}</strong>
          </span>
        </div>
      </div>
    </div>
  );
};
