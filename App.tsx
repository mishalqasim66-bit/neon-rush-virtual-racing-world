import { useCallback, useEffect, useRef, useState } from 'react';
import { GarageDock } from './components/GarageDock';
import { GameHud } from './components/GameHud';
import { HomeOverlay } from './components/HomeOverlay';
import { LobbyOverlay } from './components/LobbyOverlay';
import { ProfileOverlay } from './components/ProfileOverlay';
import { SettingsModal } from './components/SettingsModal';
import { ShopOverlay } from './components/ShopOverlay';
import {
  DEFAULT_SETTINGS,
  INITIAL_PLAYER_PROFILE,
  xpRequiredForLevel,
} from './data/gameData';
import { NeonRushEngine } from './three/NeonRushEngine';
import {
  AccessoryId,
  CameraMode,
  EmoteId,
  FootwearId,
  GameSettings,
  LiveryId,
  OutfitId,
  PageId,
  PlayerProfile,
  ProjectedLobbyTag,
  RaceResult,
  RaceTelemetry,
  ShopCategory,
  WristGearId,
} from './types';
import { soundFX } from './utils/sound';

const PROFILE_STORAGE_KEY = 'neon_rush_profile_v1';
const SETTINGS_STORAGE_KEY = 'neon_rush_settings_v1';

const INITIAL_TELEMETRY: RaceTelemetry = {
  countdownText: '3',
  raceStarted: false,
  paused: false,
  drifting: false,
  lap: 1,
  totalLaps: 3,
  position: 1,
  totalRacers: 3,
  speedKmh: 0,
  gear: 1,
  rpmPct: 22,
  boost: 100,
  elapsedMs: 0,
  currentLapMs: 0,
  bestLapMs: null,
  sectorPct: 0,
  minimapCars: [],
};

function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return INITIAL_PLAYER_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      ...INITIAL_PLAYER_PROFILE,
      ...parsed,
      ownedOutfits: parsed.ownedOutfits?.length
        ? parsed.ownedOutfits
        : INITIAL_PLAYER_PROFILE.ownedOutfits,
      ownedAccessories: parsed.ownedAccessories?.length
        ? parsed.ownedAccessories
        : INITIAL_PLAYER_PROFILE.ownedAccessories,
      ownedFootwear: parsed.ownedFootwear?.length
        ? parsed.ownedFootwear
        : INITIAL_PLAYER_PROFILE.ownedFootwear,
      ownedWristGear: parsed.ownedWristGear?.length
        ? parsed.ownedWristGear
        : INITIAL_PLAYER_PROFILE.ownedWristGear,
      ownedLiveries: parsed.ownedLiveries?.length
        ? parsed.ownedLiveries
        : INITIAL_PLAYER_PROFILE.ownedLiveries,
      avatar: {
        ...INITIAL_PLAYER_PROFILE.avatar,
        ...(parsed.avatar ?? {}),
      },
    };
  } catch {
    return INITIAL_PLAYER_PROFILE;
  }
}

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<GameSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<NeonRushEngine | null>(null);

  const [activePage, setActivePage] = useState<PageId>('home');
  const [profile, setProfile] = useState<PlayerProfile>(loadProfile);
  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [engineReady, setEngineReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [racePaused, setRacePaused] = useState(false);
  const [telemetry, setTelemetry] = useState<RaceTelemetry>(INITIAL_TELEMETRY);
  const [minimapPoints, setMinimapPoints] = useState<{ x: number; z: number }[]>([]);
  const [raceResult, setRaceResult] = useState<RaceResult | null>(null);
  const [lobbyTags, setLobbyTags] = useState<ProjectedLobbyTag[]>([]);
  const [selectedLobbySlot, setSelectedLobbySlot] = useState<number | null>(null);

  const profileRef = useRef(profile);
  profileRef.current = profile;

  const handleRaceFinish = useCallback((result: Omit<RaceResult, 'leveledUp'>) => {
    const cur = profileRef.current;
    let nextLevel = cur.level;
    let nextXp = cur.xp + result.xpEarned;
    while (nextXp >= xpRequiredForLevel(nextLevel)) {
      nextXp -= xpRequiredForLevel(nextLevel);
      nextLevel += 1;
    }
    const leveledUp = nextLevel > cur.level;

    setProfile((prev) => {
      let level = prev.level;
      let xp = prev.xp + result.xpEarned;
      while (xp >= xpRequiredForLevel(level)) {
        xp -= xpRequiredForLevel(level);
        level += 1;
      }
      const bestLapMs =
        prev.bestLapMs === null
          ? result.bestLapMs
          : Math.min(prev.bestLapMs, result.bestLapMs);

      return {
        ...prev,
        level,
        xp,
        demoCoins: prev.demoCoins + result.coinsEarned,
        wins: prev.wins + (result.placement === 1 && result.totalRacers > 1 ? 1 : 0),
        racesCompleted: prev.racesCompleted + 1,
        points: prev.points + result.pointsEarned,
        bestLapMs,
      };
    });

    setRaceResult({ ...result, leveledUp });
  }, []);

  // Mount Three.js engine once inside isolated container
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new NeonRushEngine(container, profileRef.current.avatar, settings, {
      onReady: () => setEngineReady(true),
      onTelemetry: (t) => setTelemetry(t),
      onRaceFinish: handleRaceFinish,
      onLobbyTags: (tags) => setLobbyTags(tags),
      onLobbySelectSlot: (slotIndex) => setSelectedLobbySlot(slotIndex),
      onPauseChange: (paused) => setRacePaused(paused),
      onContextLost: (lost) => setContextLost(lost),
    });

    engineRef.current = engine;
    setMinimapPoints(engine.getMinimapPoints());

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Intentionally mounted once so React HUD state never resets the WebGL context
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync profile changes to storage & 3D engine
  useEffect(() => {
    engineRef.current?.updateAvatar(profile.avatar);
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota issues
    }
  }, [profile]);

  // Sync settings to audio & 3D engine
  useEffect(() => {
    soundFX.setEnabled(settings.soundEnabled);
    engineRef.current?.updateSettings(settings);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota issues
    }
  }, [settings]);

  useEffect(() => {
    engineRef.current?.setUiModalOpen(settingsOpen);
  }, [settingsOpen]);

  const handleNavigate = useCallback((page: PageId) => {
    soundFX.playClick();
    if (page === 'race') {
      setRaceResult(null);
      setRacePaused(false);
      setTelemetry(INITIAL_TELEMETRY);
    }
    if (page !== 'lobby') {
      setSelectedLobbySlot(null);
    }
    setActivePage(page);
    engineRef.current?.setPage(page);
    if (page === 'garage') {
      engineRef.current?.setGarageFocus('driver');
    } else if (page === 'shop') {
      engineRef.current?.setGarageFocus('car');
    }
  }, []);

  const handleUpdateAvatar = useCallback((patch: Partial<PlayerProfile['avatar']>) => {
    soundFX.playClick();
    setProfile((prev) => ({
      ...prev,
      avatar: { ...prev.avatar, ...patch },
    }));
  }, []);

  const handleUpdateName = useCallback((name: string) => {
    soundFX.playClick();
    setProfile((prev) => ({ ...prev, name }));
  }, []);

  const handlePurchase = useCallback(
    (category: ShopCategory, itemId: string, price: number) => {
      soundFX.playPurchase();
      setProfile((prev) => {
        if (prev.demoCoins < price) return prev;
        const nextCoins = prev.demoCoins - price;

        if (category === 'outfit') {
          const id = itemId as OutfitId;
          if (prev.ownedOutfits.includes(id)) return prev;
          return {
            ...prev,
            demoCoins: nextCoins,
            ownedOutfits: [...prev.ownedOutfits, id],
            avatar: { ...prev.avatar, outfitId: id },
          };
        }

        if (category === 'accessory') {
          const id = itemId as AccessoryId;
          if (prev.ownedAccessories.includes(id)) return prev;
          return {
            ...prev,
            demoCoins: nextCoins,
            ownedAccessories: [...prev.ownedAccessories, id],
            avatar: { ...prev.avatar, accessoryId: id },
          };
        }

        if (category === 'footwear') {
          const id = itemId as FootwearId;
          if (prev.ownedFootwear.includes(id)) return prev;
          return {
            ...prev,
            demoCoins: nextCoins,
            ownedFootwear: [...prev.ownedFootwear, id],
            avatar: { ...prev.avatar, footwearId: id },
          };
        }

        if (category === 'wristgear') {
          const id = itemId as WristGearId;
          if (prev.ownedWristGear.includes(id)) return prev;
          return {
            ...prev,
            demoCoins: nextCoins,
            ownedWristGear: [...prev.ownedWristGear, id],
            avatar: { ...prev.avatar, wristGearId: id },
          };
        }

        const id = itemId as LiveryId;
        if (prev.ownedLiveries.includes(id)) return prev;
        return {
          ...prev,
          demoCoins: nextCoins,
          ownedLiveries: [...prev.ownedLiveries, id],
          avatar: { ...prev.avatar, liveryId: id },
        };
      });
    },
    []
  );

  const handleEquip = useCallback((category: ShopCategory, itemId: string) => {
    soundFX.playClick();
    setProfile((prev) => {
      if (category === 'outfit') {
        return { ...prev, avatar: { ...prev.avatar, outfitId: itemId as OutfitId } };
      }
      if (category === 'accessory') {
        return {
          ...prev,
          avatar: { ...prev.avatar, accessoryId: itemId as AccessoryId },
        };
      }
      if (category === 'footwear') {
        return {
          ...prev,
          avatar: { ...prev.avatar, footwearId: itemId as FootwearId },
        };
      }
      if (category === 'wristgear') {
        return {
          ...prev,
          avatar: { ...prev.avatar, wristGearId: itemId as WristGearId },
        };
      }
      return { ...prev, avatar: { ...prev.avatar, liveryId: itemId as LiveryId } };
    });
  }, []);

  const handleRestartRace = useCallback(() => {
    soundFX.playClick();
    setRaceResult(null);
    setRacePaused(false);
    setTelemetry(INITIAL_TELEMETRY);
    engineRef.current?.restartRace();
  }, []);

  const handleTogglePause = useCallback(() => {
    soundFX.playClick();
    engineRef.current?.togglePause();
  }, []);

  const handleCycleCamera = useCallback(() => {
    soundFX.playClick();
    if (engineRef.current) {
      setCameraMode(engineRef.current.cycleCameraMode());
    }
  }, []);

  const handleReadyStatesChange = useCallback((states: boolean[]) => {
    engineRef.current?.setLobbyReadyStates(states);
  }, []);

  const handleLobbySelectSlot = useCallback((slotIndex: number | null) => {
    soundFX.playClick();
    setSelectedLobbySlot(slotIndex);
    engineRef.current?.setLobbyFocusSlot(slotIndex);
  }, []);

  const handleTriggerEmote = useCallback((emote: EmoteId) => {
    soundFX.playClick();
    engineRef.current?.triggerEmote(emote, 0);
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    soundFX.playClick();
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetProgress = useCallback(() => {
    soundFX.playClick();
    setProfile(INITIAL_PLAYER_PROFILE);
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#070911] text-[#E6E9F0] select-none">
      {/* Isolated Full-Viewport 3D WebGL Canvas Mount */}
      <div ref={mountRef} className="fixed inset-0 z-0" />

      {/* Initial Engine Loading Backdrop */}
      {!engineReady && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#070911] text-slate-200">
          <div className="font-display text-2xl font-bold tracking-wider text-white mb-3">
            NEON RUSH
          </div>
          <div className="w-7 h-7 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
          <p className="mt-3 text-xs text-slate-400">Initializing 3D Circuit & Garage...</p>
        </div>
      )}

      {/* WebGL Context Lost Recovery Banner */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070911]/95 p-6 text-center">
          <div className="max-w-sm rounded-2xl bg-[#0D101B] border border-white/15 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              3D Graphics Context Paused
            </h2>
            <p className="mt-2 text-xs text-slate-400">
              Your graphics driver temporarily suspended WebGL. Reload or switch to Eco mode in Settings.
            </p>
          </div>
        </div>
      )}

      {/* Active Game Mode Overlays */}
      {engineReady && activePage === 'home' && (
        <HomeOverlay
          profile={profile}
          onNavigate={handleNavigate}
          onOpenSettings={() => {
            soundFX.playClick();
            setSettingsOpen(true);
          }}
        />
      )}

      {engineReady && activePage === 'garage' && (
        <GarageDock
          profile={profile}
          onUpdateAvatar={handleUpdateAvatar}
          onFocusChange={(focus) => engineRef.current?.setGarageFocus(focus)}
          onRotatePreset={(yaw) => engineRef.current?.setGarageAngle(yaw)}
          onZoom={(delta) => engineRef.current?.adjustGarageZoom(delta)}
          onToggleWalkPreview={(walk) => engineRef.current?.setGarageWalkPreview(walk)}
          onTriggerEmote={handleTriggerEmote}
          onNavigate={handleNavigate}
        />
      )}

      {engineReady && activePage === 'lobby' && (
        <LobbyOverlay
          profile={profile}
          projectedTags={lobbyTags}
          selectedSlot={selectedLobbySlot}
          onSelectSlot={handleLobbySelectSlot}
          onZoom={(delta) => engineRef.current?.adjustLobbyZoom(delta)}
          onResetCamera={() => engineRef.current?.resetLobbyCamera()}
          onTriggerEmote={handleTriggerEmote}
          onReadyStatesChange={handleReadyStatesChange}
          onNavigate={handleNavigate}
        />
      )}

      {engineReady && activePage === 'shop' && (
        <ShopOverlay
          profile={profile}
          onPurchase={handlePurchase}
          onEquip={handleEquip}
          onFocusChange={(focus) => engineRef.current?.setGarageFocus(focus)}
          onNavigate={handleNavigate}
        />
      )}

      {engineReady && activePage === 'profile' && (
        <ProfileOverlay
          profile={profile}
          onUpdateName={handleUpdateName}
          onNavigate={handleNavigate}
        />
      )}

      {engineReady && activePage === 'race' && (
        <GameHud
          telemetry={telemetry}
          minimapPoints={minimapPoints}
          cameraMode={cameraMode}
          paused={racePaused}
          raceResult={raceResult}
          profile={profile}
          onCycleCamera={handleCycleCamera}
          onTogglePause={handleTogglePause}
          onOpenSettings={() => {
            soundFX.playClick();
            setSettingsOpen(true);
          }}
          onRestartRace={handleRestartRace}
          onExitRace={handleNavigate}
          onTouchInput={(key, active) => engineRef.current?.setTouchInput(key, active)}
        />
      )}

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onResetProgress={handleResetProgress}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
