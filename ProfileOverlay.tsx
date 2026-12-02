import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Edit3, Trophy } from 'lucide-react';
import {
  CHARACTERS,
  LIVERIES,
  SIMULATED_LEADERBOARD,
  formatLapTime,
  xpRequiredForLevel,
} from '../data/gameData';
import { LeaderboardEntry, PageId, PlayerProfile } from '../types';

interface ProfileOverlayProps {
  profile: PlayerProfile;
  onUpdateName: (name: string) => void;
  onNavigate: (page: PageId) => void;
}

export const ProfileOverlay: React.FC<ProfileOverlayProps> = ({
  profile,
  onUpdateName,
  onNavigate,
}) => {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(profile.name);
  const [filter, setFilter] = useState<'all' | 'top3'>('all');

  const character =
    CHARACTERS.find((c) => c.id === profile.avatar.characterId) ?? CHARACTERS[0];
  const livery = LIVERIES.find((l) => l.id === profile.avatar.liveryId) ?? LIVERIES[0];
  const neededXp = xpRequiredForLevel(profile.level);
  const xpPct = Math.min(100, Math.round((profile.xp / neededXp) * 100));

  const entries: LeaderboardEntry[] = useMemo(() => {
    const local: LeaderboardEntry = {
      id: 'local',
      name: profile.name,
      level: profile.level,
      wins: profile.wins,
      points: profile.points,
      bestLapMs: profile.bestLapMs,
      isLocal: true,
      isSimulated: false,
    };
    const sorted = [local, ...SIMULATED_LEADERBOARD].sort((a, b) => b.points - a.points);
    return filter === 'top3' ? sorted.slice(0, 3) : sorted;
  }, [filter, profile]);

  const saveName = () => {
    const clean = draftName.trim().slice(0, 18);
    if (clean) onUpdateName(clean);
    else setDraftName(profile.name);
    setEditing(false);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <div className="pointer-events-auto rounded-xl bg-[#090C14]/90 border border-white/12 px-4 py-2.5 flex items-center gap-4">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Menu
          </button>
          <div className="h-4 w-px bg-white/12" />
          <span className="font-display text-sm font-bold text-white">
            Driver Record & Rankings
          </span>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('garage')}
          className="pointer-events-auto px-3.5 py-2 text-xs font-semibold text-white bg-[#090C14]/90 hover:bg-[#141827] border border-white/12 rounded-lg transition-colors"
        >
          Customize 3D Avatar
        </button>
      </div>

      {/* Right-aligned translucent Profile & Leaderboard panel keeping 3D Driver visible on Left */}
      <div className="pointer-events-auto self-end w-full max-w-lg max-h-[calc(100vh-110px)] overflow-y-auto rounded-2xl bg-[#090C14]/92 border border-white/12 p-5 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            {editing ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  maxLength={18}
                  aria-label="Driver Name"
                  className="w-full rounded-lg bg-[#0D101B] border border-cyan-400/60 px-3 py-1.5 text-sm font-semibold text-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={saveName}
                  className="p-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white"
                  aria-label="Save driver name"
                >
                  <Check className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h2 className="font-display text-2xl font-bold text-white truncate">
                  {profile.name}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setDraftName(profile.name);
                    setEditing(true);
                  }}
                  className="p-1 text-slate-400 hover:text-white"
                  aria-label="Edit driver name"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </div>
            )}
            <p className="text-xs text-slate-400 mt-0.5">
              {character.name} · {livery.name}
            </p>
          </div>
          <div className="text-right tabular-nums shrink-0">
            <div className="text-xs font-semibold text-cyan-300">Level {profile.level}</div>
            <div className="text-[11px] text-slate-400">
              {profile.xp} / {neededXp} XP
            </div>
          </div>
        </div>

        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-violet-500 to-cyan-400"
            style={{ width: `${xpPct}%` }}
          />
        </div>

        <div className="grid grid-cols-4 gap-2.5 text-center tabular-nums">
          <div className="rounded-lg bg-[#0D101B] border border-white/8 p-2.5">
            <div className="text-[11px] text-slate-400">Coins</div>
            <div className="font-mono-tabular text-sm font-bold text-cyan-300 mt-0.5">
              {profile.demoCoins}
            </div>
          </div>
          <div className="rounded-lg bg-[#0D101B] border border-white/8 p-2.5">
            <div className="text-[11px] text-slate-400">Wins</div>
            <div className="font-mono-tabular text-sm font-bold text-white mt-0.5">
              {profile.wins}
            </div>
          </div>
          <div className="rounded-lg bg-[#0D101B] border border-white/8 p-2.5">
            <div className="text-[11px] text-slate-400">Points</div>
            <div className="font-mono-tabular text-sm font-bold text-violet-300 mt-0.5">
              {profile.points}
            </div>
          </div>
          <div className="rounded-lg bg-[#0D101B] border border-white/8 p-2.5">
            <div className="text-[11px] text-slate-400">Best Lap</div>
            <div className="font-mono-tabular text-xs font-bold text-white mt-1">
              {formatLapTime(profile.bestLapMs)}
            </div>
          </div>
        </div>

        {/* Leaderboard */}
        <div>
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Trophy className="w-4 h-4 text-cyan-400" />
              Season Leaderboard
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-[#0D101B] border border-white/8 rounded-lg">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md ${
                  filter === 'all' ? 'bg-white/14 text-white' : 'text-slate-400'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setFilter('top3')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md ${
                  filter === 'top3' ? 'bg-white/14 text-white' : 'text-slate-400'
                }`}
              >
                Top 3
              </button>
            </div>
          </div>

          <div className="divide-y divide-white/8 text-xs tabular-nums">
            {entries.map((e, i) => (
              <div
                key={e.id}
                className={`py-2.5 px-2 flex items-center justify-between gap-2 rounded-md ${
                  e.isLocal ? 'bg-cyan-500/12' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-tabular font-semibold text-slate-400 w-5">
                    #{i + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">{e.name}</div>
                    <div className="text-[10px] text-slate-400">
                      {e.isLocal ? 'Local Player' : 'Simulated Driver'} · Lvl {e.level}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono-tabular font-bold text-cyan-300">
                    {e.points} pts
                  </div>
                  <div className="font-mono-tabular text-[10px] text-slate-400">
                    {e.wins}W · {formatLapTime(e.bestLapMs)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
