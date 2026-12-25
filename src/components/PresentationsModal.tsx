import React, { useEffect, useState } from 'react';
import { Presentation, X, ExternalLink } from 'lucide-react';

interface PresentationsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type DeckId = 'launcher' | 'track_a' | 'track_b';

const DECKS: Record<DeckId, { label: string; badge: string; src: string }> = {
  launcher: {
    label: 'Overview',
    badge: '2 Decks',
    src: '/presentations/index.html',
  },
  track_a: {
    label: 'Track A · User & Mechanism',
    badge: '24 + Cover',
    src: '/presentations/Semantra_v2_Track_A_User_Mechanism.html',
  },
  track_b: {
    label: 'Track B · Technical & Architecture',
    badge: '18 + 3 App.',
    src: '/presentations/Semantra_v2_Track_B_Technical_Architecture.html',
  },
};

export const PresentationsModal: React.FC<PresentationsModalProps> = ({ isOpen, onClose }) => {
  const [activeDeck, setActiveDeck] = useState<DeckId>('launcher');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const current = DECKS[activeDeck];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 md:p-4 font-sans">
      <div className="bg-stone-900 border border-stone-700 rounded-2xl w-full h-full max-w-[1600px] max-h-[96vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Top Bar */}
        <div className="px-4 py-2.5 bg-stone-900 border-b border-stone-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Presentation className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-stone-100 truncate">Semantra v2.0 Presentations</h2>
                <span className="px-1.5 py-0.5 text-[9px] font-mono bg-stone-800 text-emerald-300 border border-stone-700 rounded shrink-0">
                  HTML Slides
                </span>
              </div>
              <p className="text-[10px] text-stone-400 truncate">
                Click inside the slide area for shortcuts: ←/→ · N Notes · G Grid · Q Q&amp;A · F Fullscreen
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {(Object.keys(DECKS) as DeckId[]).map((id) => {
              const deck = DECKS[id];
              const isActive = activeDeck === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveDeck(id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                    isActive
                      ? id === 'track_b'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-emerald-600 text-white'
                      : 'bg-stone-800 text-stone-300 hover:bg-stone-700 border border-stone-700'
                  }`}
                >
                  <span>{deck.label}</span>
                  <span className="text-[9px] font-mono opacity-80 hidden sm:inline">{deck.badge}</span>
                </button>
              );
            })}

            <a
              href={current.src}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-1 px-2.5 py-1.5 rounded-lg text-[11px] font-mono bg-stone-800 text-stone-200 hover:bg-stone-700 border border-stone-700 flex items-center gap-1.5"
              title="Open presentation in its own browser tab"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden md:inline">New Tab</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-stone-400 hover:text-white hover:bg-stone-800 rounded-lg transition-colors cursor-pointer"
              aria-label="Close presentations modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Embedded Interactive Presentation */}
        <div className="flex-1 bg-stone-950 min-h-0">
          <iframe
            key={current.src}
            src={current.src}
            title={`Semantra v2.0 — ${current.label}`}
            className="w-full h-full border-0"
            allow="fullscreen"
          />
        </div>
      </div>
    </div>
  );
};
