import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { GameSettings } from '../types';

interface SettingsModalProps {
  open: boolean;
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onUpdateSettings,
  onResetProgress,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmReset(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#090C14]/95 border border-white/15 p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <h2 id="settings-modal-title" className="font-display text-xl font-bold text-white">
              Settings
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Optimize performance, audio, and race configuration.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Audio */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-white">Sound Effects</div>
              <div className="text-xs text-slate-400">
                Synthesized Web Audio race countdown and UI chimes
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                settings.soundEnabled
                  ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35'
                  : 'bg-white/5 text-slate-400 border-white/10'
              }`}
            >
              {settings.soundEnabled ? (
                <>
                  <Volume2 className="w-4 h-4" />
                  Enabled
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4" />
                  Muted
                </>
              )}
            </button>
          </div>

          {/* Graphics / Low-RAM Mode */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-white">3D Graphics Quality</div>
              <div className="text-xs text-slate-400">
                Eco mode disables shadows and skid marks for low-RAM PCs
              </div>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#090B11] border border-white/10 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => onUpdateSettings({ graphicsMode: 'eco' })}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  settings.graphicsMode === 'eco'
                    ? 'bg-white/15 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Eco
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ graphicsMode: 'standard' })}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  settings.graphicsMode === 'standard'
                    ? 'bg-white/15 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Standard
              </button>
            </div>
          </div>

          {/* AI Opponents */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-white">Simulated AI Opponents</div>
              <div className="text-xs text-slate-400">
                Include 2 local simulated opponents on the circuit
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ aiOpponentsEnabled: !settings.aiOpponentsEnabled })
              }
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                settings.aiOpponentsEnabled
                  ? 'bg-violet-500/20 text-violet-200 border-violet-500/40'
                  : 'bg-white/5 text-slate-400 border-white/10'
              }`}
            >
              {settings.aiOpponentsEnabled ? '2 AI Racers On' : 'Solo Time Trial'}
            </button>
          </div>

          {/* Steering Sensitivity */}
          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="font-semibold text-white">Steering Sensitivity</span>
              <span className="font-mono-tabular text-xs text-cyan-300">
                {settings.steeringSensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min={0.7}
              max={1.4}
              step={0.1}
              value={settings.steeringSensitivity}
              onChange={(e) =>
                onUpdateSettings({ steeringSensitivity: Number(e.target.value) })
              }
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Reset Demo Progress */}
          <div className="border-t border-white/10 pt-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-white">Reset Demo Save</div>
              <div className="text-xs text-slate-400">
                Restore 500 Demo Coins and default starter items
              </div>
            </div>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-3.5 py-2 text-xs font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Reset Data
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1.5 text-xs text-slate-300 bg-white/5 hover:bg-white/10 rounded-lg"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-sm font-semibold text-white bg-white/12 hover:bg-white/20 rounded-lg transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
