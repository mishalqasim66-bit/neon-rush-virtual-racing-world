export type PageId = 'home' | 'garage' | 'lobby' | 'race' | 'shop' | 'profile';

export type CharacterId = 'kaelen' | 'sora' | 'marek' | 'ren' | 'elena';

export type OutfitCategory =
  | 'racing-suit'
  | 'streetwear'
  | 'futuristic-jacket'
  | 'hoodie';

export type OutfitId =
  | 'obsidian-suit'
  | 'silver-apex'
  | 'violet-flux'
  | 'cyan-circuit'
  | 'titanium-pro'
  | 'midnight-hoodie'
  | 'neon-street-set'
  | 'cyber-aero-jacket'
  | 'phantom-apex-hoodie';

export type AccessoryId =
  | 'none'
  | 'titanium-visor'
  | 'aero-comms'
  | 'quantum-hud'
  | 'holo-helmet'
  | 'noir-sunglasses'
  | 'chrome-hairpin'
  | 'cyber-headband';

export type FootwearId =
  | 'racing-boots'
  | 'designer-sneakers'
  | 'cyber-high-tops';

export type WristGearId =
  | 'standard-gloves'
  | 'carbon-gloves'
  | 'holo-watch'
  | 'chrono-gloves';

export type LiveryId =
  | 'obsidian-silver'
  | 'violet-eclipse'
  | 'cyan-velocity'
  | 'titanium-stealth';

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export type ShopCategory =
  | 'outfit'
  | 'accessory'
  | 'footwear'
  | 'wristgear'
  | 'livery';

export type CameraMode = 'chase' | 'far' | 'hood';

export type EmoteId = 'none' | 'wave' | 'salute' | 'victory';

export interface CharacterDefinition {
  id: CharacterId;
  name: string;
  gender: 'male' | 'female';
  role: string;
  personality: string;
  bio: string;
  skinTone: string;
  hairColor: string;
  hairHighlight: string;
  eyeColor: string;
  accentColor: string;
}

export interface OutfitDefinition {
  id: OutfitId;
  name: string;
  category: OutfitCategory;
  rarity: Rarity;
  description: string;
  primaryColor: string;
  secondaryColor: string;
  trimColor: string;
  price: number;
}

export interface AccessoryDefinition {
  id: AccessoryId;
  name: string;
  kind: 'none' | 'visor' | 'comms' | 'sunglasses' | 'helmet' | 'hair-accessory';
  rarity: Rarity;
  description: string;
  accentColor: string;
  price: number;
}

export interface FootwearDefinition {
  id: FootwearId;
  name: string;
  rarity: Rarity;
  description: string;
  primaryColor: string;
  soleColor: string;
  accentColor: string;
  price: number;
}

export interface WristGearDefinition {
  id: WristGearId;
  name: string;
  rarity: Rarity;
  description: string;
  hasGloves: boolean;
  hasWatch: boolean;
  accentColor: string;
  price: number;
}

export interface LiveryDefinition {
  id: LiveryId;
  name: string;
  rarity: Rarity;
  description: string;
  bodyColor: string;
  stripeColor: string;
  glowColor: string;
  price: number;
}

export interface AvatarConfig {
  characterId: CharacterId;
  outfitId: OutfitId;
  accessoryId: AccessoryId;
  footwearId: FootwearId;
  wristGearId: WristGearId;
  liveryId: LiveryId;
}

export interface PlayerProfile {
  name: string;
  level: number;
  xp: number;
  demoCoins: number;
  wins: number;
  racesCompleted: number;
  points: number;
  bestLapMs: number | null;
  ownedOutfits: OutfitId[];
  ownedAccessories: AccessoryId[];
  ownedFootwear: FootwearId[];
  ownedWristGear: WristGearId[];
  ownedLiveries: LiveryId[];
  avatar: AvatarConfig;
}

export interface DemoLobbySlot {
  slotIndex: number;
  name: string;
  carName: string;
  isLocal: boolean;
  isSimulated: boolean;
  ready: boolean;
  level: number;
  avatar: AvatarConfig;
}

export interface ProjectedLobbyTag {
  slotIndex: number;
  x: number;
  y: number;
  visible: boolean;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  level: number;
  wins: number;
  points: number;
  bestLapMs: number | null;
  isLocal: boolean;
  isSimulated: boolean;
}

export interface GameSettings {
  soundEnabled: boolean;
  graphicsMode: 'eco' | 'standard';
  aiOpponentsEnabled: boolean;
  steeringSensitivity: number;
}

export interface RaceTelemetry {
  countdownText: string;
  raceStarted: boolean;
  paused: boolean;
  drifting: boolean;
  lap: number;
  totalLaps: number;
  position: number;
  totalRacers: number;
  speedKmh: number;
  gear: number;
  rpmPct: number;
  boost: number;
  elapsedMs: number;
  currentLapMs: number;
  bestLapMs: number | null;
  sectorPct: number;
  minimapCars: {
    id: string;
    x: number;
    z: number;
    angle: number;
    isPlayer: boolean;
  }[];
}

export interface RaceResult {
  placement: number;
  totalRacers: number;
  totalTimeMs: number;
  bestLapMs: number;
  coinsEarned: number;
  pointsEarned: number;
  xpEarned: number;
  leveledUp: boolean;
}
