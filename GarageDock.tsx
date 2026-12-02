import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Lock,
  Play,
  RotateCw,
  ShoppingBag,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ACCESSORIES,
  CHARACTERS,
  FOOTWEAR,
  LIVERIES,
  OUTFITS,
  RARITY_META,
  WRIST_GEAR,
} from '../data/gameData';
import { EmoteId, PageId, PlayerProfile } from '../types';

interface GarageDockProps {
  profile: PlayerProfile;
  onUpdateAvatar: (patch: Partial<PlayerProfile['avatar']>) => void;
  onFocusChange: (focus: 'driver' | 'car') => void;
  onRotatePreset: (yaw: number) => void;
  onZoom: (delta: number) => void;
  onToggleWalkPreview: (walk: boolean) => void;
  onTriggerEmote: (emote: EmoteId) => void;
  onNavigate: (page: PageId) => void;
}

type DockTab = 'character' | 'outfit' | 'accessory' | 'gear' | 'livery';

const OUTFIT_CATEGORY_LABEL: Record<string, string> = {
  'racing-suit': 'Racing Suit',
  streetwear: 'Streetwear',
  'futuristic-jacket': 'Aero Jacket',
  hoodie: 'Hoodie',
};

export const GarageDock: React.FC<GarageDockProps> = ({
  profile,
  onUpdateAvatar,
  onFocusChange,
  onRotatePreset,
  onZoom,
  onToggleWalkPreview,
  onTriggerEmote,
  onNavigate,
}) => {
  const [tab, setTab] = useState<DockTab>('character');
  const [collapsed, setCollapsed] = useState(false);
  const [walkPreview, setWalkPreview] = useState(false);

  const activeCharacter =
    CHARACTERS.find((c) => c.id === profile.avatar.characterId) ?? CHARACTERS[0];

  const handleTab = (next: DockTab) => {
    setTab(next);
    onFocusChange(next === 'livery' ? 'car' : 'driver');
  };

  const handleToggleWalk = () => {
    const next = !walkPreview;
    setWalkPreview(next);
    onToggleWalkPreview(next);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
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
              3D Paddock Garage
            </span>
            <span className="ml-2 text-xs text-slate-400 hidden sm:inline">
              · {activeCharacter.name} ({activeCharacter.personality}) · Drag to rotate
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-cyan-300 bg-[#090C14]/88 hover:bg-[#141827] border border-cyan-500/30 rounded-lg transition-colors whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Shop ({profile.demoCoins} Coins)
          </button>
          <button
            type="button"
            onClick={() => onNavigate('race')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 rounded-lg transition-all whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            Drive Now
          </button>
        </div>
      </div>

      {/* Collapsible Bottom Control Dock */}
      <div className="self-center w-full max-w-5xl flex flex-col items-center">
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-[#090C14]/90 border border-white/12 text-[11px] font-medium text-slate-300 hover:text-white transition-colors"
        >
          {collapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              Show Garage Controls
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              Hide Controls
            </>
          )}
        </button>

        {!collapsed && (
          <div className="pointer-events-auto w-full rounded-2xl bg-[#090C14]/90 border border-white/12 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3 pb-3 border-b border-white/10">
              <div className="flex flex-wrap items-center gap-1 bg-[#0D101B] p-1 rounded-lg border border-white/8">
                {(
                  [
                    { id: 'character', label: 'Characters (5)' },
                    { id: 'outfit', label: 'Outfits' },
                    { id: 'accessory', label: 'Head & Eyes' },
                    { id: 'gear', label: 'Shoes & Gloves' },
                    { id: 'livery', label: 'Car Livery' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleTab(t.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      tab === t.id
                        ? 'bg-white/14 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onZoom(-0.14)}
                  className="p-1.5 text-slate-300 bg-white/5 hover:bg-white/12 rounded-md"
                  aria-label="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onZoom(0.14)}
                  className="p-1.5 text-slate-300 bg-white/5 hover:bg-white/12 rounded-md"
                  aria-label="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onRotatePreset(0.35)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-300 bg-white/5 hover:bg-white/12 rounded-md"
                >
                  <RotateCw className="w-3 h-3" />
                  Front
                </button>
                <button
                  type="button"
                  onClick={handleToggleWalk}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors ${
                    walkPreview
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/35'
                      : 'text-slate-300 bg-white/5 hover:bg-white/12'
                  }`}
                >
                  {walkPreview ? 'Walking' : 'Walk Pose'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (walkPreview) {
                      setWalkPreview(false);
                      onToggleWalkPreview(false);
                    }
                    onTriggerEmote('wave');
                  }}
                  className="px-2.5 py-1 text-[11px] font-medium text-slate-300 bg-white/5 hover:bg-white/12 rounded-md"
                >
                  Wave
                </button>
                <button
                  type="button"
                  onClick={() => onFocusChange('driver')}
                  className="px-2.5 py-1 text-[11px] font-medium text-slate-300 bg-white/5 hover:bg-white/12 rounded-md"
                >
                  Driver
                </button>
                <button
                  type="button"
                  onClick={() => onFocusChange('car')}
                  className="px-2.5 py-1 text-[11px] font-medium text-slate-300 bg-white/5 hover:bg-white/12 rounded-md"
                >
                  Car
                </button>
              </div>
            </div>

            {/* Swatches Row */}
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {tab === 'character' &&
                CHARACTERS.map((c) => {
                  const active = profile.avatar.characterId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onUpdateAvatar({ characterId: c.id })}
                      className={`px-3.5 py-2.5 rounded-xl border text-left transition-colors shrink-0 min-w-[165px] ${
                        active
                          ? 'bg-white/12 border-cyan-400/70 text-white'
                          : 'bg-[#0D101B] border-white/8 text-slate-300 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">{c.name}</span>
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: c.accentColor }}
                        />
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{c.role}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">{c.personality}</div>
                    </button>
                  );
                })}

              {tab === 'outfit' &&
                OUTFITS.map((o) => {
                  const owned = profile.ownedOutfits.includes(o.id);
                  const active = profile.avatar.outfitId === o.id;
                  const rMeta = RARITY_META[o.rarity];
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() =>
                        owned ? onUpdateAvatar({ outfitId: o.id }) : onNavigate('shop')
                      }
                      className={`px-3.5 py-2 rounded-xl border flex items-center gap-2.5 transition-colors shrink-0 ${
                        active
                          ? 'bg-white/12 border-cyan-400/70 text-white'
                          : 'bg-[#0D101B] border-white/8 text-slate-300 hover:border-white/20'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-md border border-white/20 shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${o.primaryColor} 55%, ${o.trimColor} 100%)`,
                        }}
                      />
                      <div className="text-left">
                        <div className="text-xs font-semibold flex items-center gap-1.5">
                          {o.name}
                          {!owned && <Lock className="w-3 h-3 text-slate-400" />}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                          <span>{OUTFIT_CATEGORY_LABEL[o.category]}</span>
                          <span>·</span>
                          <span className={rMeta.badgeClass.split(' ')[1]}>{rMeta.label}</span>
                          <span>·</span>
                          <span>
                            {owned ? (active ? 'Equipped' : 'Owned') : `${o.price} Coins`}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}

              {tab === 'accessory' &&
                ACCESSORIES.map((a) => {
                  const owned = profile.ownedAccessories.includes(a.id);
                  const active = profile.avatar.accessoryId === a.id;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() =>
                        owned ? onUpdateAvatar({ accessoryId: a.id }) : onNavigate('shop')
                      }
                      className={`px-3.5 py-2 rounded-xl border text-left transition-colors shrink-0 ${
                        active
                          ? 'bg-white/12 border-cyan-400/70 text-white'
                          : 'bg-[#0D101B] border-white/8 text-slate-300 hover:border-white/20'
                      }`}
                    >
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        {a.name}
                        {!owned && <Lock className="w-3 h-3 text-slate-400" />}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {owned ? (active ? 'Equipped' : 'Owned') : `${a.price} Coins`}
                      </div>
                    </button>
                  );
                })}

              {tab === 'gear' && (
                <>
                  {FOOTWEAR.map((fw) => {
                    const owned = profile.ownedFootwear.includes(fw.id);
                    const active = profile.avatar.footwearId === fw.id;
                    return (
                      <button
                        key={fw.id}
                        type="button"
                        onClick={() =>
                          owned ? onUpdateAvatar({ footwearId: fw.id }) : onNavigate('shop')
                        }
                        className={`px-3.5 py-2 rounded-xl border flex items-center gap-2 text-left transition-colors shrink-0 ${
                          active
                            ? 'bg-white/12 border-cyan-400/70 text-white'
                            : 'bg-[#0D101B] border-white/8 text-slate-300 hover:border-white/20'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-md border border-white/20 shrink-0"
                          style={{
                            background: `linear-gradient(135deg, ${fw.primaryColor} 55%, ${fw.accentColor} 100%)`,
                          }}
                        />
                        <div>
                          <div className="text-xs font-semibold flex items-center gap-1.5">
                            {fw.name}
                            {!owned && <Lock className="w-3 h-3 text-slate-400" />}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Footwear ·{' '}
                            {owned ? (active ? 'Equipped' : 'Owned') : `${fw.price} Coins`}
                          </div>
                        </div>
                      </button>
                    );
                  })}

                  {WRIST_GEAR.map((wg) => {
                    const owned = profile.ownedWristGear.includes(wg.id);
                    const active = profile.avatar.wristGearId === wg.id;
                    return (
                      <button
                        key={wg.id}
                        type="button"
                        onClick={() =>
                          owned ? onUpdateAvatar({ wristGearId: wg.id }) : onNavigate('shop')
                        }
                        className={`px-3.5 py-2 rounded-xl border text-left transition-colors shrink-0 ${
                          active
                            ? 'bg-white/12 border-violet-400/70 text-white'
                            : 'bg-[#0D101B] border-white/8 text-slate-300 hover:border-white/20'
                        }`}
                      >
                        <div className="text-xs font-semibold flex items-center gap-1.5">
                          {wg.name}
                          {!owned && <Lock className="w-3 h-3 text-slate-400" />}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Hands & Watch ·{' '}
                          {owned ? (active ? 'Equipped' : 'Owned') : `${wg.price} Coins`}
                        </div>
                      </button>
                    );
                  })}
                </>
              )}

              {tab === 'livery' &&
                LIVERIES.map((l) => {
                  const owned = profile.ownedLiveries.includes(l.id);
                  const active = profile.avatar.liveryId === l.id;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() =>
                        owned ? onUpdateAvatar({ liveryId: l.id }) : onNavigate('shop')
                      }
                      className={`px-3.5 py-2 rounded-xl border flex items-center gap-2.5 transition-colors shrink-0 ${
                        active
                          ? 'bg-white/12 border-cyan-400/70 text-white'
                          : 'bg-[#0D101B] border-white/8 text-slate-300 hover:border-white/20'
                      }`}
                    >
                      <span
                        className="w-6 h-4 rounded-sm border border-white/20 shrink-0"
                        style={{
                          background: `linear-gradient(90deg, ${l.bodyColor} 60%, ${l.stripeColor} 100%)`,
                        }}
                      />
                      <div className="text-left">
                        <div className="text-xs font-semibold flex items-center gap-1.5">
                          {l.name}
                          {!owned && <Lock className="w-3 h-3 text-slate-400" />}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {owned ? (active ? 'Equipped' : 'Owned') : `${l.price} Coins`}
                        </div>
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
