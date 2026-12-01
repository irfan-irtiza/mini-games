import React, { useState, useEffect } from 'react';
import { storage, PlayerProfile } from '../utils/storage';
import { sounds } from '../utils/audio';
import { Plus, Check, User, X, Trophy, Flame, Target, Shield } from 'lucide-react';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeProfile: PlayerProfile;
  onProfileChange: (p: PlayerProfile) => void;
}

const AVATAR_COLORS = ['#ff2a3d', '#dc2626', '#f59e0b', '#10b981', '#0ea5e9', '#8b5cf6', '#ec4899'];
const AVATAR_CODES = ['P1', 'GF', 'ACE', 'PRO', 'MAX', 'REX', 'KNG', 'ZEN'];

export const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose, activeProfile, onProfileChange }) => {
  const [data, setData] = useState(() => storage.getData());
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [selectedColor, setSelectedColor] = useState(AVATAR_COLORS[0]);
  const [selectedCode, setSelectedCode] = useState(AVATAR_CODES[0]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCreateProfile = () => {
    if (!newName.trim()) return;
    sounds.playScore();
    const created = storage.createProfile(newName, selectedColor, selectedCode);
    setData(storage.getData());
    onProfileChange(created);
    setIsCreating(false);
    setNewName('');
  };

  const handleSelectProfile = (id: string) => {
    sounds.playClick();
    storage.setActiveProfile(id);
    const updated = storage.getActiveProfile();
    setData(storage.getData());
    onProfileChange(updated);
  };

  const getBadgeText = (p: PlayerProfile) => {
    // Strip legacy emojis cleanly and show crisp initials
    const clean = (p.avatarIcon || '').replace(/[^\w]/g, '').slice(0, 3);
    if (clean.length > 0) return clean.toUpperCase();
    return p.name
      .split(' ')
      .map(w => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  };

  const profileStats = data.stats[activeProfile.id] || {};
  let totalGames = 0;
  let totalWins = 0;
  let bestStreak = 0;

  Object.values(profileStats).forEach(s => {
    totalGames += s.gamesPlayed;
    totalWins += s.wins;
    if (s.bestStreak > bestStreak) bestStreak = s.bestStreak;
  });

  const winRate = totalGames > 0 ? Math.round((totalWins / totalGames) * 100) : 0;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/72 backdrop-blur-xl z-50 flex items-center justify-center p-4 animate-fade-in"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="glass-popover p-6 rounded-3xl max-w-lg w-full flex flex-col gap-5 max-h-[90vh] overflow-y-auto ios-depth-enter"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-red-950/60 border border-red-500/40 flex items-center justify-center text-[#ff2a3d]">
              <User className="w-4 h-4" />
            </div>
            <h3 className="text-base font-extrabold text-white tracking-tight">Player Profiles &amp; Records</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Profile Telemetry Card */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-red-950/35 via-black/70 to-black/80 border border-red-500/25 flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-base font-black text-white shadow-lg border border-white/20 shrink-0 font-mono"
            style={{ backgroundColor: activeProfile.avatarColor || '#ff2a3d' }}
          >
            {getBadgeText(activeProfile)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="text-base font-extrabold text-white truncate">{activeProfile.name}</h4>
              <span className="text-[10px] font-mono text-slate-400 bg-white/[0.06] px-2 py-0.5 rounded-md">
                {totalGames} Matches
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-2.5">
              <div className="glass-well p-2 rounded-xl text-center">
                <span className="text-[9px] text-slate-400 uppercase font-bold flex items-center justify-center gap-1">
                  <Trophy className="w-2.5 h-2.5 text-[#ff2a3d]" /> Wins
                </span>
                <span className="text-sm font-black font-mono text-white">{totalWins}</span>
              </div>
              <div className="glass-well p-2 rounded-xl text-center">
                <span className="text-[9px] text-slate-400 uppercase font-bold flex items-center justify-center gap-1">
                  <Target className="w-2.5 h-2.5 text-emerald-400" /> Rate
                </span>
                <span className="text-sm font-black font-mono text-white">{winRate}%</span>
              </div>
              <div className="glass-well p-2 rounded-xl text-center">
                <span className="text-[9px] text-slate-400 uppercase font-bold flex items-center justify-center gap-1">
                  <Flame className="w-2.5 h-2.5 text-amber-400" /> Streak
                </span>
                <span className="text-sm font-black font-mono text-white">{bestStreak}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Switch Profile Section */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Saved Profiles</span>
            {!isCreating && (
              <button
                onClick={() => setIsCreating(true)}
                className="flex items-center gap-1 text-xs font-bold text-[#ff2a3d] hover:text-red-300 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Profile</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {data.profiles.map(p => {
              const isSelected = p.id === activeProfile.id;
              return (
                <button
                  key={p.id}
                  onClick={() => handleSelectProfile(p.id)}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-red-950/40 border-red-500/50 shadow-md shadow-red-600/15'
                      : 'bg-black/45 border-white/[0.08] hover:border-white/20'
                  }`}
                >
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-black font-mono text-white shrink-0"
                    style={{ backgroundColor: p.avatarColor }}
                  >
                    {getBadgeText(p)}
                  </div>
                  <span className="text-xs font-bold text-slate-200 truncate flex-1">{p.name}</span>
                  {isSelected && <Check className="w-4 h-4 text-[#ff2a3d] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Create Profile Form */}
        {isCreating && (
          <div className="p-4 rounded-2xl bg-black/60 border border-white/10 flex flex-col gap-3 animate-fade-in">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white uppercase tracking-wider">
              <Shield className="w-3.5 h-3.5 text-[#ff2a3d]" />
              <span>New Player Profile</span>
            </div>
            <input
              type="text"
              placeholder="Player name"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500/60"
            />

            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1.5">Accent Color</span>
              <div className="flex gap-2">
                {AVATAR_COLORS.map(c => (
                  <button
                    key={c}
                    onClick={() => setSelectedColor(c)}
                    className={`w-7 h-7 rounded-lg border-2 cursor-pointer transition-transform ${
                      selectedColor === c ? 'border-white scale-110' : 'border-transparent opacity-70'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1.5">Callsign Tag</span>
              <div className="flex flex-wrap gap-1.5">
                {AVATAR_CODES.map(code => (
                  <button
                    key={code}
                    onClick={() => setSelectedCode(code)}
                    className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold border cursor-pointer ${
                      selectedCode === code
                        ? 'bg-[#ff2a3d] border-red-400 text-white'
                        : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 mt-1">
              <button
                onClick={() => setIsCreating(false)}
                className="flex-1 py-2 rounded-xl bg-white/[0.06] text-slate-300 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateProfile}
                className="flex-1 py-2 rounded-xl bg-[#ff2a3d] hover:bg-[#e11d48] text-white text-xs font-bold cursor-pointer"
              >
                Save Profile
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
