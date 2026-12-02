import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, Check, Coins, Lock, ShoppingBag } from 'lucide-react';
import {
  ACCESSORIES,
  FOOTWEAR,
  LIVERIES,
  OUTFITS,
  RARITY_META,
  WRIST_GEAR,
} from '../data/gameData';
import {
  AccessoryId,
  FootwearId,
  LiveryId,
  OutfitId,
  PageId,
  PlayerProfile,
  Rarity,
  ShopCategory,
  WristGearId,
} from '../types';

interface ShopOverlayProps {
  profile: PlayerProfile;
  onPurchase: (category: ShopCategory, itemId: string, price: number) => void;
  onEquip: (category: ShopCategory, itemId: string) => void;
  onFocusChange: (focus: 'driver' | 'car') => void;
  onNavigate: (page: PageId) => void;
}

type FilterTab = 'all' | 'outfit' | 'accessory' | 'gear' | 'livery' | 'owned';

interface UnifiedShopItem {
  id: string;
  category: ShopCategory;
  subLabel: string;
  rarity: Rarity;
  name: string;
  description: string;
  price: number;
  swatchPrimary: string;
  swatchSecondary: string;
}

const OUTFIT_TYPE_LABEL: Record<string, string> = {
  'racing-suit': 'Racing Suit',
  streetwear: 'Streetwear',
  'futuristic-jacket': 'Aero Jacket',
  hoodie: 'Hoodie',
};

export const ShopOverlay: React.FC<ShopOverlayProps> = ({
  profile,
  onPurchase,
  onEquip,
  onFocusChange,
  onNavigate,
}) => {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [pendingConfirm, setPendingConfirm] = useState<UnifiedShopItem | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const catalog: UnifiedShopItem[] = useMemo(() => {
    const outfitItems: UnifiedShopItem[] = OUTFITS.filter((o) => o.price > 0).map((o) => ({
      id: o.id,
      category: 'outfit',
      subLabel: OUTFIT_TYPE_LABEL[o.category] ?? 'Outfit',
      rarity: o.rarity,
      name: o.name,
      description: o.description,
      price: o.price,
      swatchPrimary: o.primaryColor,
      swatchSecondary: o.trimColor,
    }));

    const accessoryItems: UnifiedShopItem[] = ACCESSORIES.filter((a) => a.price > 0).map(
      (a) => ({
        id: a.id,
        category: 'accessory',
        subLabel:
          a.kind === 'hair-accessory'
            ? 'Hair Gear'
            : a.kind === 'sunglasses'
            ? 'Eyewear'
            : a.kind === 'helmet'
            ? 'Helmet'
            : 'Visor',
        rarity: a.rarity,
        name: a.name,
        description: a.description,
        price: a.price,
        swatchPrimary: '#161A26',
        swatchSecondary: a.accentColor,
      })
    );

    const footwearItems: UnifiedShopItem[] = FOOTWEAR.filter((f) => f.price > 0).map((f) => ({
      id: f.id,
      category: 'footwear',
      subLabel: 'Sneakers',
      rarity: f.rarity,
      name: f.name,
      description: f.description,
      price: f.price,
      swatchPrimary: f.primaryColor,
      swatchSecondary: f.accentColor,
    }));

    const wristItems: UnifiedShopItem[] = WRIST_GEAR.filter((w) => w.price > 0).map((w) => ({
      id: w.id,
      category: 'wristgear',
      subLabel: w.hasWatch && w.hasGloves ? 'Watch & Gloves' : w.hasWatch ? 'Watch' : 'Gloves',
      rarity: w.rarity,
      name: w.name,
      description: w.description,
      price: w.price,
      swatchPrimary: '#151924',
      swatchSecondary: w.accentColor,
    }));

    const liveryItems: UnifiedShopItem[] = LIVERIES.filter((l) => l.price > 0).map((l) => ({
      id: l.id,
      category: 'livery',
      subLabel: 'Car Livery',
      rarity: l.rarity,
      name: l.name,
      description: l.description,
      price: l.price,
      swatchPrimary: l.bodyColor,
      swatchSecondary: l.stripeColor,
    }));

    return [...outfitItems, ...accessoryItems, ...footwearItems, ...wristItems, ...liveryItems];
  }, []);

  const isOwned = (item: UnifiedShopItem) => {
    if (item.category === 'outfit') return profile.ownedOutfits.includes(item.id as OutfitId);
    if (item.category === 'accessory')
      return profile.ownedAccessories.includes(item.id as AccessoryId);
    if (item.category === 'footwear')
      return profile.ownedFootwear.includes(item.id as FootwearId);
    if (item.category === 'wristgear')
      return profile.ownedWristGear.includes(item.id as WristGearId);
    return profile.ownedLiveries.includes(item.id as LiveryId);
  };

  const isEquipped = (item: UnifiedShopItem) => {
    if (item.category === 'outfit') return profile.avatar.outfitId === item.id;
    if (item.category === 'accessory') return profile.avatar.accessoryId === item.id;
    if (item.category === 'footwear') return profile.avatar.footwearId === item.id;
    if (item.category === 'wristgear') return profile.avatar.wristGearId === item.id;
    return profile.avatar.liveryId === item.id;
  };

  const filtered = useMemo(() => {
    if (filter === 'all') return catalog;
    if (filter === 'owned') return catalog.filter((i) => isOwned(i));
    if (filter === 'gear')
      return catalog.filter((i) => i.category === 'footwear' || i.category === 'wristgear');
    return catalog.filter((i) => i.category === filter);
  }, [
    catalog,
    filter,
    profile.ownedOutfits,
    profile.ownedAccessories,
    profile.ownedFootwear,
    profile.ownedWristGear,
    profile.ownedLiveries,
  ]);

  const handleFilter = (next: FilterTab) => {
    setFilter(next);
    setPendingConfirm(null);
    if (next === 'livery') onFocusChange('car');
    else onFocusChange('driver');
  };

  const showTempFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  };

  const handleBuyIntent = (item: UnifiedShopItem) => {
    onFocusChange(item.category === 'livery' ? 'car' : 'driver');
    if (profile.demoCoins < item.price) {
      const shortfall = item.price - profile.demoCoins;
      showTempFeedback(
        'error',
        `Insufficient Demo Coins — need ${shortfall} more coins. Complete races to earn Demo Coins.`
      );
      return;
    }
    setPendingConfirm(item);
  };

  const handleConfirmPurchase = () => {
    if (!pendingConfirm) return;
    if (profile.demoCoins < pendingConfirm.price) {
      showTempFeedback('error', 'Insufficient Demo Coins for this item.');
      setPendingConfirm(null);
      return;
    }
    onPurchase(pendingConfirm.category, pendingConfirm.id, pendingConfirm.price);
    showTempFeedback('success', `Purchased & equipped ${pendingConfirm.name}!`);
    setPendingConfirm(null);
  };

  const handleEquipClick = (item: UnifiedShopItem) => {
    onFocusChange(item.category === 'livery' ? 'car' : 'driver');
    onEquip(item.category, item.id);
    showTempFeedback('success', `Equipped ${item.name}`);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Header */}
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
            Cosmetic Paddock Store
          </span>
        </div>

        <div className="pointer-events-auto rounded-xl bg-[#090C14]/90 border border-cyan-500/30 px-4 py-2 flex items-center gap-2.5 tabular-nums">
          <Coins className="w-4 h-4 text-cyan-400" />
          <span className="font-mono-tabular text-sm font-bold text-white">
            {profile.demoCoins} Demo Coins
          </span>
        </div>
      </div>

      {/* Right-aligned Shop Drawer (3D Driver & Car stay visible on Left) */}
      <div className="pointer-events-auto self-end w-full max-w-lg max-h-[calc(100vh-110px)] flex flex-col rounded-2xl bg-[#090C14]/92 border border-white/12 p-4 sm:p-5 overflow-hidden">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D101B] border border-white/8 rounded-lg mb-3">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'outfit', label: 'Outfits' },
              { id: 'accessory', label: 'Head' },
              { id: 'gear', label: 'Shoes & Gear' },
              { id: 'livery', label: 'Cars' },
              { id: 'owned', label: 'Owned' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleFilter(t.id)}
              className={`flex-1 px-2 py-1.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                filter === t.id
                  ? 'bg-white/14 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Status / Insufficient Coins Feedback */}
        {feedback && (
          <div
            role="status"
            className={`mb-2.5 rounded-lg px-3 py-2 text-xs font-medium flex items-center gap-2 border ${
              feedback.type === 'error'
                ? 'bg-rose-500/15 border-rose-500/35 text-rose-200'
                : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
            }`}
          >
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
            ) : (
              <Check className="w-4 h-4 shrink-0 text-emerald-300" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Inline Purchase Confirmation Card */}
        {pendingConfirm && (
          <div className="mb-3 rounded-xl bg-[#101526] border border-cyan-400/45 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-white">
                  Confirm Purchase: {pendingConfirm.name}
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  Spend{' '}
                  <span className="font-mono-tabular font-semibold text-cyan-300">
                    {pendingConfirm.price} Demo Coins
                  </span>{' '}
                  (Remaining: {profile.demoCoins - pendingConfirm.price})
                </div>
              </div>
              <span
                className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${
                  RARITY_META[pendingConfirm.rarity].badgeClass
                }`}
              >
                {RARITY_META[pendingConfirm.rarity].label}
              </span>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-white/8 hover:bg-white/14 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPurchase}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 rounded-lg"
              >
                Confirm Buy
              </button>
            </div>
          </div>
        )}

        {/* Catalog List */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center">
              <ShoppingBag className="w-7 h-7 text-slate-500 mx-auto mb-2" />
              <div className="text-sm font-semibold text-white">No unlocked items yet</div>
              <p className="text-xs text-slate-400 mt-1">
                Purchase cosmetics with your Demo Coins to equip them on your 3D character & car.
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const owned = isOwned(item);
              const equipped = isEquipped(item);
              const canAfford = profile.demoCoins >= item.price;
              const rarityStyle = RARITY_META[item.rarity];

              return (
                <div
                  key={`${item.category}-${item.id}`}
                  className={`rounded-xl bg-[#0D101B] border ${rarityStyle.borderClass} p-3.5 flex items-center justify-between gap-3`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-lg border border-white/15 shrink-0 flex items-end justify-end p-1"
                      style={{
                        background: `linear-gradient(135deg, ${item.swatchPrimary} 52%, ${item.swatchSecondary} 100%)`,
                      }}
                    >
                      {!owned && <Lock className="w-3 h-3 text-white/80" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-semibold text-white truncate">
                          {item.name}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider rounded border ${rarityStyle.badgeClass}`}
                        >
                          {rarityStyle.label}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {item.subLabel} ·{' '}
                        <span className="text-cyan-300 font-mono-tabular">
                          {owned ? 'Owned' : `${item.price} Coins`}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {item.description}
                      </div>
                    </div>
                  </div>

                  {owned ? (
                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => handleEquipClick(item)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg shrink-0 inline-flex items-center gap-1 ${
                        equipped
                          ? 'bg-emerald-500/18 text-emerald-300 border border-emerald-500/30 cursor-default'
                          : 'bg-white/12 hover:bg-white/20 text-white'
                      }`}
                    >
                      {equipped && <Check className="w-3.5 h-3.5" />}
                      {equipped ? 'Equipped' : 'Equip'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleBuyIntent(item)}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg shrink-0 transition-colors ${
                        canAfford
                          ? 'bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 text-white'
                          : 'bg-white/8 hover:bg-white/12 text-slate-300 border border-white/10'
                      }`}
                    >
                      Buy
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
