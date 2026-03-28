/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  auth,
  db,
  googleProvider,
  signInWithPopup,
  signOut,
  collection,
  doc,
  setDoc,
  getDoc,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp
} from './firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { motion, AnimatePresence } from 'motion/react';
import {
  MemoryStick as Memory,
  Search,
  MessageSquare,
  User,
  Menu,
  ArrowRight,
  ArrowLeft,
  ShoppingCart,
  Cpu,
  HardDrive,
  Monitor,
  Zap,
  TrendingUp,
  Info,
  AlertTriangle,
  Mic,
  Paperclip,
  Send,
  Sparkles,
  LogOut,
  LayoutGrid,
  Camera,
  Heart,
  Sun,
  Moon,
  SlidersHorizontal,
  X,
  GitCompare,
  Bell,
  ChevronDown,
  ChevronUp,
  Star,
  Flame,
  DollarSign,
  History,
  BookMarked,
  BrainCircuit,
  Gamepad2,
  Code2,
  Palette,
  GraduationCap,
  Briefcase,
  CheckCircle2,
  TrendingDown,
  Filter,
  ExternalLink,
} from 'lucide-react';
import { cn } from './lib/utils';
import { generateLaptopInsights, generateLaptopImage, chatWithCurator, generateCaseSimulations, generateELI5 } from './services/geminiService';
import ReactMarkdown from 'react-markdown';
import { Laptop, Message, FilterState, SearchHistoryEntry, AspectRatio } from './types';
import { MOCK_TRENDING, BEST_UNDER_50K, BEST_FOR_CODING } from './data/mockData';

// ─── Theme ───────────────────────────────────────────────────────────────────

function useTheme() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem('sc-theme');
    return saved ? saved === 'dark' : true;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.remove('light');
      localStorage.setItem('sc-theme', 'dark');
    } else {
      root.classList.add('light');
      localStorage.setItem('sc-theme', 'light');
    }
  }, [dark]);

  return { dark, toggle: () => setDark(d => !d) };
}

// ─── Constants ────────────────────────────────────────────────────────────────

const USAGE_OPTIONS = [
  { id: 'Student', label: 'Student', icon: GraduationCap },
  { id: 'Gaming', label: 'Gaming', icon: Gamepad2 },
  { id: 'Coding', label: 'Coding', icon: Code2 },
  { id: 'Design', label: 'Design', icon: Palette },
  { id: 'General', label: 'General', icon: Briefcase },
];

const BRAND_OPTIONS = ['Any', 'Dell ⭐', 'Lenovo', 'HP', 'Asus', 'Apple', 'MSI', 'Acer'];
const RAM_OPTIONS = ['Any', '8GB', '16GB', '32GB'];
const STORAGE_OPTIONS = ['Any', 'SSD', 'HDD'];
const GPU_OPTIONS = ['Any', 'Integrated', 'Dedicated'];

const DEFAULT_FILTERS: FilterState = {
  budgetMin: 20000,
  budgetMax: 150000,
  usage: 'General',
  brand: 'Any',
  ram: 'Any',
  storage: 'Any',
  gpu: 'Any',
  portability: 3,
};

// ─── Error Boundary ───────────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error: any }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: any) { return { hasError: true, error }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-6 text-center">
          <div className="max-w-md space-y-4">
            <AlertTriangle className="w-16 h-16 text-error mx-auto" />
            <h1 className="text-2xl font-headline font-bold">Something went wrong</h1>
            <p className="text-on-surface-variant">{this.state.error?.message || 'An unexpected error occurred.'}</p>
            <button onClick={() => window.location.reload()} className="gradient-button px-6 py-2 rounded-xl font-bold">Reload Application</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Badge Component ──────────────────────────────────────────────────────────

const BadgeLabel = ({ badge }: { badge?: string | null }) => {
  if (!badge) return null;
  if (badge === 'topPick') return <span className="badge-top-pick px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1"><Star className="w-3 h-3 fill-current" />Top Pick</span>;
  if (badge === 'bestValue') return <span className="badge-best-value px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1"><DollarSign className="w-3 h-3" />Best Value</span>;
  if (badge === 'trending') return <span className="badge-trending px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1"><Flame className="w-3 h-3" />Trending</span>;
  return null;
};

// ─── Confidence Score ─────────────────────────────────────────────────────────

const ConfidenceScore = ({ score, size = 'md' }: { score: number; size?: 'sm' | 'md' | 'lg' }) => {
  const color = score >= 90 ? 'text-green-400' : score >= 75 ? 'text-yellow-400' : 'text-orange-400';
  if (size === 'sm') {
    return (
      <div className="flex items-center gap-1.5">
        <div className="relative w-8 h-8">
          <svg viewBox="0 0 36 36" className="w-8 h-8 -rotate-90">
            <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeWidth="3" className="text-outline-variant opacity-30" />
            <circle cx="18" cy="18" r="15" fill="none" strokeWidth="3" strokeDasharray={`${(score / 100) * 94.2} 94.2`} className={color} strokeLinecap="round" />
          </svg>
          <span className={`absolute inset-0 flex items-center justify-center text-[8px] font-bold ${color}`}>{score}</span>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative w-16 h-16">
        <svg viewBox="0 0 36 36" className="w-16 h-16 -rotate-90">
          <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-outline-variant opacity-30" />
          <circle cx="18" cy="18" r="15" fill="none" strokeWidth="2.5" strokeDasharray={`${(score / 100) * 94.2} 94.2`} className={color} strokeLinecap="round" />
        </svg>
        <span className={`absolute inset-0 flex items-center justify-center text-sm font-bold ${color}`}>{score}%</span>
      </div>
      <span className="text-[10px] uppercase tracking-widest text-on-surface-variant">AI Match</span>
    </div>
  );
};

// ─── Theme Toggle ─────────────────────────────────────────────────────────────

const ThemeToggle = ({ dark, onToggle }: { dark: boolean; onToggle: () => void }) => (
  <button
    onClick={onToggle}
    className={cn(
      "relative w-14 h-7 rounded-full border transition-all duration-300 flex items-center",
      dark ? "bg-surface-container-high border-outline-variant/30" : "bg-yellow-100 border-yellow-300"
    )}
    aria-label="Toggle theme"
  >
    <motion.div
      animate={{ x: dark ? 2 : 28 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      className={cn("w-5 h-5 rounded-full flex items-center justify-center shadow-md", dark ? "bg-white" : "bg-yellow-400")}
    >
      {dark ? <Moon className="w-3 h-3 text-black" /> : <Sun className="w-3 h-3 text-yellow-800" />}
    </motion.div>
  </button>
);

// ─── Navbar ───────────────────────────────────────────────────────────────────

const Navbar = ({ user, onSignOut, onSignIn, currentTab, setTab, searchQuery, setSearchQuery, dark, onThemeToggle }: {
  user: any; onSignOut: () => void; onSignIn: () => void; currentTab: string; setTab: (t: string) => void;
  searchQuery: string; setSearchQuery: (q: string) => void; dark: boolean; onThemeToggle: () => void;
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navLinks = ['home', 'search', 'chat', 'lab', 'about'];

  return (
    <header className={cn(
      "w-full top-0 sticky z-50 backdrop-blur-md border-b shadow-sm transition-colors",
      dark ? "bg-black/80 border-white/10" : "bg-white/90 border-black/10"
    )}>
      <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 w-full max-w-7xl mx-auto gap-4">
        <div className="flex items-center gap-2.5 cursor-pointer shrink-0" onClick={() => setTab('home')}>
          <Memory className="text-primary w-7 h-7" />
          <span className="hidden sm:inline text-on-surface font-headline font-bold tracking-tighter text-xl">Silicon Curator</span>
        </div>

        <div className="flex-1 max-w-sm mx-4 hidden lg:block">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant group-focus-within:text-on-surface transition-colors" />
            <input
              type="text"
              placeholder="Search laptops..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-surface-container border border-outline-variant rounded-full py-2 pl-10 pr-4 text-on-surface text-sm focus:outline-none focus:border-outline transition-all placeholder:text-on-surface-variant"
            />
          </div>
        </div>

        <div className="hidden md:flex items-center gap-6">
          <nav className="flex gap-5">
            {navLinks.map((tab) => (
              <button key={tab} onClick={() => setTab(tab)} className={cn(
                "font-headline font-medium transition-colors capitalize text-sm",
                currentTab === tab ? "text-on-surface" : "text-on-surface-variant hover:text-on-surface"
              )}>
                {tab}
              </button>
            ))}
          </nav>
          <ThemeToggle dark={dark} onToggle={onThemeToggle} />
          {user ? (
            <div className="flex items-center gap-3">
              <button onClick={() => setTab('profile')} className="flex items-center gap-2">
                <img src={user.photoURL} alt="" className="w-8 h-8 rounded-full border border-outline-variant" />
              </button>
              <button onClick={onSignOut} className="text-on-surface-variant hover:text-error transition-colors">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button onClick={onSignIn} className="gradient-button px-4 py-1.5 rounded-full text-sm font-bold">
              Sign In
            </button>
          )}
        </div>

        <div className="flex md:hidden items-center gap-3">
          <ThemeToggle dark={dark} onToggle={onThemeToggle} />
          <button onClick={() => setMobileOpen(o => !o)} className="text-on-surface">
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden md:hidden border-t border-outline-variant/30">
            <div className="px-4 py-4 space-y-2">
              {navLinks.map((tab) => (
                <button key={tab} onClick={() => { setTab(tab); setMobileOpen(false); }} className={cn(
                  "w-full text-left px-3 py-2 rounded-lg capitalize font-medium transition-colors",
                  currentTab === tab ? "bg-surface-container text-on-surface" : "text-on-surface-variant"
                )}>{tab}</button>
              ))}
              {user ? (
                <button onClick={onSignOut} className="w-full text-left px-3 py-2 text-error font-medium">Sign Out</button>
              ) : (
                <button onClick={onSignIn} className="w-full gradient-button px-3 py-2 rounded-lg font-bold text-center">Sign In with Google</button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

// ─── Bottom Nav ───────────────────────────────────────────────────────────────

const BottomNav = ({ currentTab, setTab }: { currentTab: string; setTab: (t: string) => void }) => (
  <nav className="fixed bottom-0 w-full z-50 rounded-t-2xl bg-background/95 backdrop-blur-xl border-t border-outline-variant/20 shadow-2xl md:hidden">
    <div className="flex justify-around items-center px-2 pb-safe pt-2 pb-4">
      {[
        { id: 'home', icon: <LayoutGrid className="w-5 h-5" />, label: 'Home' },
        { id: 'search', icon: <Search className="w-5 h-5" />, label: 'Search' },
        { id: 'chat', icon: <MessageSquare className="w-5 h-5" />, label: 'Chat' },
        { id: 'lab', icon: <Camera className="w-5 h-5" />, label: 'Lab' },
        { id: 'profile', icon: <User className="w-5 h-5" />, label: 'Profile' },
      ].map((item) => (
        <button key={item.id} onClick={() => setTab(item.id)} className={cn(
          "flex flex-col items-center justify-center px-3 py-1.5 rounded-xl transition-all",
          currentTab === item.id ? "bg-surface-container-high text-on-surface" : "text-on-surface-variant"
        )}>
          {item.icon}
          <span className="text-[10px] mt-0.5 font-medium">{item.label}</span>
        </button>
      ))}
    </div>
  </nav>
);

// ─── Filter Panel ─────────────────────────────────────────────────────────────

const FilterPanel = ({ filters, onChange, onApply, onReset, loading }: {
  filters: FilterState;
  onChange: (f: Partial<FilterState>) => void;
  onApply: () => void;
  onReset: () => void;
  loading: boolean;
}) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="mb-6">
      <button
        onClick={() => setOpen(o => !o)}
        className={cn(
          "flex items-center gap-2 px-4 py-2 rounded-xl border font-medium text-sm transition-all",
          "bg-surface-container border-outline-variant text-on-surface hover:bg-surface-container-high"
        )}
      >
        <Filter className="w-4 h-4" />
        Smart Filters
        {open ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-3 p-5 rounded-2xl border border-outline-variant bg-surface-container space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Budget Range */}
                <div className="md:col-span-2 space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">Budget Range</label>
                    <span className="text-sm font-headline font-bold text-on-surface">₹{filters.budgetMin.toLocaleString()} – ₹{filters.budgetMax.toLocaleString()}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-[10px] text-on-surface-variant mb-1 block">Min ₹</span>
                      <input type="range" min={10000} max={filters.budgetMax - 10000} step={5000} value={filters.budgetMin}
                        onChange={e => onChange({ budgetMin: +e.target.value })}
                        className="w-full accent-primary cursor-pointer"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-on-surface-variant mb-1 block">Max ₹</span>
                      <input type="range" min={filters.budgetMin + 10000} max={300000} step={5000} value={filters.budgetMax}
                        onChange={e => onChange({ budgetMax: +e.target.value })}
                        className="w-full accent-primary cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {/* Usage */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">Usage Type</label>
                  <div className="flex flex-wrap gap-2">
                    {USAGE_OPTIONS.map(({ id, label, icon: Icon }) => (
                      <button key={id} onClick={() => onChange({ usage: id })} className={cn(
                        "px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-all",
                        filters.usage === id ? "bg-primary text-on-primary border-primary" : "bg-surface-container-high border-outline-variant text-on-surface-variant hover:border-outline"
                      )}>
                        <Icon className="w-3 h-3" />{label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Brand */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">Brand Preference</label>
                  <div className="flex flex-wrap gap-2">
                    {BRAND_OPTIONS.map(b => (
                      <button key={b} onClick={() => onChange({ brand: b })} className={cn(
                        "px-3 py-1.5 rounded-lg border text-xs font-medium transition-all",
                        filters.brand === b ? "bg-primary text-on-primary border-primary" : "bg-surface-container-high border-outline-variant text-on-surface-variant hover:border-outline"
                      )}>{b}</button>
                    ))}
                  </div>
                </div>

                {/* RAM */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">RAM</label>
                  <div className="flex gap-2">
                    {RAM_OPTIONS.map(r => (
                      <button key={r} onClick={() => onChange({ ram: r })} className={cn(
                        "px-3 py-1.5 rounded-lg border text-xs font-medium transition-all",
                        filters.ram === r ? "bg-primary text-on-primary border-primary" : "bg-surface-container-high border-outline-variant text-on-surface-variant"
                      )}>{r}</button>
                    ))}
                  </div>
                </div>

                {/* Storage + GPU */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">Storage / GPU</label>
                  <div className="flex gap-2 flex-wrap">
                    {STORAGE_OPTIONS.map(s => (
                      <button key={s} onClick={() => onChange({ storage: s })} className={cn(
                        "px-3 py-1.5 rounded-lg border text-xs font-medium transition-all",
                        filters.storage === s ? "bg-primary text-on-primary border-primary" : "bg-surface-container-high border-outline-variant text-on-surface-variant"
                      )}>{s}</button>
                    ))}
                    <span className="text-on-surface-variant text-xs self-center">|</span>
                    {GPU_OPTIONS.map(g => (
                      <button key={g} onClick={() => onChange({ gpu: g })} className={cn(
                        "px-3 py-1.5 rounded-lg border text-xs font-medium transition-all",
                        filters.gpu === g ? "bg-primary text-on-primary border-primary" : "bg-surface-container-high border-outline-variant text-on-surface-variant"
                      )}>{g}</button>
                    ))}
                  </div>
                </div>

                {/* Portability Slider */}
                <div className="md:col-span-2 space-y-2">
                  <div className="flex justify-between">
                    <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">Portability vs Performance</label>
                    <span className="text-xs text-on-surface-variant">{filters.portability <= 2 ? '⚡ Max Performance' : filters.portability >= 4 ? '🏃 Max Portable' : '⚖️ Balanced'}</span>
                  </div>
                  <input type="range" min={1} max={5} step={1} value={filters.portability}
                    onChange={e => onChange({ portability: +e.target.value })}
                    className="w-full accent-primary cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-on-surface-variant">
                    <span>Performance Beast</span><span>Ultraportable</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-2 border-t border-outline-variant/30">
                <button onClick={onApply} disabled={loading} className="flex-1 gradient-button py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60">
                  {loading ? <Sparkles className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  {loading ? 'Finding laptops...' : 'Find Laptops'}
                </button>
                <button onClick={onReset} className="px-4 py-2.5 rounded-xl border border-outline-variant text-on-surface-variant hover:text-on-surface text-sm font-medium transition-colors">
                  Reset
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ─── Laptop Card ──────────────────────────────────────────────────────────────

const LaptopCard = ({ laptop, onView, onCompare, isFav, onToggleFav, inCompare }: {
  laptop: Laptop;
  onView: () => void;
  onCompare: () => void;
  isFav: boolean;
  onToggleFav: () => void;
  inCompare: boolean;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    className={cn(
      "group relative bg-surface-container-low rounded-3xl p-5 cursor-pointer border transition-all duration-300",
      "hover:-translate-y-1 hover:shadow-2xl",
      inCompare ? "border-primary ring-2 ring-primary/30" : "border-outline-variant/20 hover:border-outline-variant/50"
    )}
    onClick={onView}
  >
    {/* Badges */}
    <div className="absolute top-4 left-4 z-10">
      <BadgeLabel badge={laptop.badge} />
    </div>

    {/* Fav + Compare */}
    <div className="absolute top-4 right-4 z-10 flex gap-2" onClick={e => e.stopPropagation()}>
      <button onClick={onToggleFav} className={cn(
        "w-8 h-8 rounded-full flex items-center justify-center transition-all",
        isFav ? "bg-red-500/20 text-red-400" : "bg-surface-container-high text-on-surface-variant hover:text-red-400"
      )}>
        <Heart className={cn("w-4 h-4", isFav ? "fill-current" : "")} />
      </button>
      <button onClick={onCompare} className={cn(
        "w-8 h-8 rounded-full flex items-center justify-center transition-all",
        inCompare ? "bg-primary text-on-primary" : "bg-surface-container-high text-on-surface-variant hover:text-on-surface"
      )}>
        <GitCompare className="w-4 h-4" />
      </button>
    </div>

    {/* Image */}
    <div className="mb-4 mt-6 h-36 flex items-center justify-center overflow-hidden rounded-2xl bg-surface-container">
      {laptop.image ? (
        <img src={laptop.image} alt={laptop.name} className="h-full w-full object-contain group-hover:scale-105 transition-transform duration-500" referrerPolicy="no-referrer" />
      ) : (
        <div className="flex items-center justify-center w-full h-full">
          <Monitor className="w-16 h-16 text-on-surface-variant opacity-20" />
        </div>
      )}
    </div>

    <div className="space-y-3">
      {/* Name + Score */}
      <div className="flex justify-between items-start gap-2">
        <div className="flex-1 min-w-0">
          <h3 className="font-headline font-bold text-on-surface text-lg leading-tight truncate">{laptop.name}</h3>
          {laptop.brand && <p className="text-xs text-on-surface-variant">{laptop.brand}</p>}
        </div>
        <ConfidenceScore score={laptop.confidenceScore ?? laptop.matchScore} size="sm" />
      </div>

      {/* Confidence text */}
      <p className="text-[11px] text-on-surface-variant leading-relaxed line-clamp-2 italic">"{laptop.verdict}"</p>

      {/* Price */}
      <div className="flex items-baseline gap-2">
        <span className="font-headline font-bold text-xl text-on-surface">₹{laptop.price.toLocaleString()}</span>
        <span className="text-xs text-on-surface-variant line-through">₹{Math.round(laptop.price * 1.12).toLocaleString()}</span>
      </div>

      {/* Specs */}
      <div className="grid grid-cols-3 gap-1.5">
        {[
          { icon: Cpu, val: laptop.specs.cpu.split(' ').slice(-2).join(' ') },
          { icon: Memory, val: laptop.specs.ram },
          { icon: Monitor, val: laptop.specs.gpu.split(' ').slice(-2).join(' ') },
        ].map(({ icon: Icon, val }, i) => (
          <div key={i} className="bg-surface-container rounded-lg p-2 text-center">
            <Icon className="w-3 h-3 text-on-surface-variant mx-auto mb-0.5" />
            <span className="text-[10px] text-on-surface font-medium truncate block">{val}</span>
          </div>
        ))}
      </div>

      {/* Tags */}
      {laptop.tags && (
        <div className="flex flex-wrap gap-1">
          {laptop.tags.slice(0, 3).map(tag => (
            <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant border border-outline-variant/30">{tag}</span>
          ))}
        </div>
      )}

      <button className="w-full py-2.5 gradient-button rounded-xl text-sm font-bold transition-all active:scale-95">
        View Details →
      </button>
    </div>
  </motion.div>
);

// ─── Compare Bar ──────────────────────────────────────────────────────────────

const CompareBar = ({ laptops, onRemove, onCompare, onClear }: {
  laptops: Laptop[]; onRemove: (id: string) => void; onCompare: () => void; onClear: () => void;
}) => {
  if (laptops.length < 1) return null;
  return (
    <motion.div
      initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }}
      className="fixed bottom-16 md:bottom-0 left-0 right-0 z-40 p-3"
    >
      <div className="max-w-3xl mx-auto bg-surface-container-highest border border-outline-variant rounded-2xl p-3 flex items-center gap-3 shadow-2xl">
        <div className="flex-1 flex gap-2 overflow-x-auto no-scrollbar">
          {laptops.map(l => (
            <div key={l.id} className="flex items-center gap-1.5 bg-surface-container rounded-lg px-2 py-1 shrink-0">
              <span className="text-xs font-medium text-on-surface truncate max-w-[120px]">{l.name}</span>
              <button onClick={() => onRemove(l.id)} className="text-on-surface-variant hover:text-error transition-colors">
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
        <button onClick={onClear} className="text-on-surface-variant text-xs hover:text-on-surface">Clear</button>
        <button onClick={onCompare} disabled={laptops.length < 2}
          className="gradient-button px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-50 shrink-0 flex items-center gap-1">
          <GitCompare className="w-3.5 h-3.5" /> Compare ({laptops.length})
        </button>
      </div>
    </motion.div>
  );
};

// ─── Compare View ─────────────────────────────────────────────────────────────

const CompareView = ({ laptops, onBack }: { laptops: Laptop[]; onBack: () => void }) => {
  const specs: (keyof Laptop['specs'])[] = ['cpu', 'ram', 'gpu', 'display', 'storage'];
  const labels: Record<string, string> = { cpu: 'Processor', ram: 'Memory', gpu: 'GPU', display: 'Display', storage: 'Storage' };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 pb-32">
      <button onClick={onBack} className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface mb-8 text-sm font-medium transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <h2 className="font-headline text-3xl font-bold mb-8">Side-by-Side Comparison</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] border-collapse">
          <thead>
            <tr>
              <th className="text-left p-4 text-on-surface-variant text-sm font-medium w-32">Spec</th>
              {laptops.map(l => (
                <th key={l.id} className="p-4 text-center">
                  <div className="space-y-1">
                    <BadgeLabel badge={l.badge} />
                    <p className="font-headline font-bold text-on-surface">{l.name}</p>
                    <p className="font-headline text-lg font-bold">₹{l.price.toLocaleString()}</p>
                    <ConfidenceScore score={l.confidenceScore ?? l.matchScore} size="sm" />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {specs.map((spec, i) => (
              <tr key={spec} className={cn("border-t border-outline-variant/20", i % 2 === 0 ? "bg-surface-container/30" : "")}>
                <td className="p-4 text-on-surface-variant text-sm font-medium">{labels[spec]}</td>
                {laptops.map(l => (
                  <td key={l.id} className="p-4 text-center text-sm text-on-surface font-medium">{l.specs[spec]}</td>
                ))}
              </tr>
            ))}
            <tr className="border-t border-outline-variant/20">
              <td className="p-4 text-on-surface-variant text-sm font-medium">AI Match</td>
              {laptops.map(l => (
                <td key={l.id} className="p-4 text-center">
                  <span className={cn("text-lg font-bold", (l.confidenceScore ?? l.matchScore) >= 90 ? "text-green-400" : "text-yellow-400")}>
                    {l.confidenceScore ?? l.matchScore}%
                  </span>
                </td>
              ))}
            </tr>
            <tr className="border-t border-outline-variant/20">
              <td className="p-4 text-on-surface-variant text-sm font-medium">Verdict</td>
              {laptops.map(l => (
                <td key={l.id} className="p-4 text-center text-xs text-on-surface-variant italic">"{l.verdict}"</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ─── Price Drop Alert ─────────────────────────────────────────────────────────

const PriceDropAlert = ({ laptop, onDismiss }: { laptop: Laptop; onDismiss: () => void }) => (
  <motion.div
    initial={{ opacity: 0, x: 100 }}
    animate={{ opacity: 1, x: 0 }}
    exit={{ opacity: 0, x: 100 }}
    className="fixed top-20 right-4 z-50 max-w-xs w-full"
  >
    <div className="bg-surface-container-highest border border-green-500/30 rounded-2xl p-4 shadow-2xl">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center shrink-0">
          <TrendingDown className="w-4 h-4 text-green-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-green-400 uppercase tracking-wider">Price Drop Alert 📉</p>
          <p className="text-sm font-medium text-on-surface mt-0.5 truncate">{laptop.name}</p>
          <p className="text-xs text-on-surface-variant">Dropped by ₹{Math.round(laptop.price * 0.04).toLocaleString()} — Act fast!</p>
        </div>
        <button onClick={onDismiss} className="text-on-surface-variant hover:text-on-surface shrink-0">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  </motion.div>
);

// ─── Mini Laptop Card (for home sections) ─────────────────────────────────────

const MiniLaptopCard = ({ laptop, onClick }: { laptop: Laptop; onClick: () => void }) => (
  <div
    onClick={onClick}
    className="min-w-[220px] sm:min-w-[240px] bg-surface-container-low border border-outline-variant/20 rounded-2xl p-4 cursor-pointer hover:-translate-y-1 hover:shadow-xl transition-all duration-300 flex-shrink-0"
  >
    <div className="flex justify-between items-start mb-3">
      <BadgeLabel badge={laptop.badge} />
      <ConfidenceScore score={laptop.confidenceScore ?? laptop.matchScore} size="sm" />
    </div>
    <div className="h-24 flex items-center justify-center mb-3">
      <Monitor className="w-12 h-12 text-on-surface-variant opacity-20" />
    </div>
    <h4 className="font-headline font-bold text-on-surface text-sm truncate">{laptop.name}</h4>
    <p className="text-xs text-on-surface-variant truncate mb-2">{laptop.specs.cpu}</p>
    <p className="font-headline font-bold text-on-surface">₹{laptop.price.toLocaleString()}</p>
    {laptop.tags && (
      <div className="flex gap-1 mt-2 flex-wrap">
        {laptop.tags.slice(0, 2).map(t => (
          <span key={t} className="text-[10px] px-1.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant">{t}</span>
        ))}
      </div>
    )}
  </div>
);

// ─── Home View ────────────────────────────────────────────────────────────────

const HomeView = ({ onStartFinding, onChatClick, onViewLaptop }: {
  onStartFinding: () => void;
  onChatClick: () => void;
  onViewLaptop: (l: Laptop) => void;
}) => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-32">
    {/* Hero */}
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center mb-20">
      <div className="lg:col-span-7 space-y-6">
        <div className="inline-flex items-center px-3 py-1.5 rounded-full bg-surface-container border border-outline-variant/40">
          <Sparkles className="w-3.5 h-3.5 text-on-surface mr-2" />
          <span className="text-on-surface-variant text-[10px] font-bold tracking-widest uppercase">Neural Engine v4.0 Active</span>
        </div>
        <h1 className="font-headline text-5xl md:text-7xl font-bold tracking-tight text-on-surface leading-[1.1]">
          Find Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-on-surface to-on-surface-variant">Perfect</span><br />Laptop
        </h1>
        <p className="text-lg text-on-surface-variant max-w-xl leading-relaxed">
          AI-powered laptop recommendations tailored to your workflow, budget, and preferences — with real-time pricing in India.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button onClick={onStartFinding}
            className="gradient-button font-headline font-bold px-8 py-3.5 rounded-xl text-base shadow-xl hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2">
            Start Finding <ArrowRight className="w-5 h-5" />
          </button>
          <button onClick={onChatClick}
            className="border border-outline-variant text-on-surface font-headline font-bold px-8 py-3.5 rounded-xl text-base transition-all flex items-center justify-center gap-2 hover:bg-surface-container">
            <MessageSquare className="w-5 h-5" /> Ask AI Curator
          </button>
        </div>
        <div className="pt-8 grid grid-cols-3 gap-6">
          {[['12k+', 'Benchmarks'], ['99.8%', 'Match Rate'], ['24/7', 'AI Support']].map(([val, label]) => (
            <div key={label}>
              <div className="text-2xl font-headline font-bold text-on-surface">{val}</div>
              <div className="text-[10px] uppercase tracking-widest text-on-surface-variant mt-1">{label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-5 relative hidden lg:block">
        <div className="glass-morphism ai-shimmer p-6 rounded-[2rem] shadow-2xl relative">
          <div className="absolute -top-5 -right-5 w-20 h-20 rounded-full bg-surface-bright flex flex-col items-center justify-center border-4 border-background shadow-lg">
            <span className="font-headline text-xl font-bold text-on-surface">98%</span>
            <span className="text-[9px] font-bold text-on-surface-variant uppercase">AI Match</span>
          </div>
          <div className="bg-surface-container rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center">
                <Cpu className="w-5 h-5 text-on-surface" />
              </div>
              <div>
                <p className="text-xs text-on-surface-variant">Top Recommendation</p>
                <p className="font-headline font-bold text-on-surface">Dell XPS 15</p>
              </div>
              <span className="ml-auto font-headline font-bold text-on-surface">₹1,49,999</span>
            </div>
            {[['CPU', 'Intel i7-13700H'], ['RAM', '16GB DDR5'], ['GPU', 'RTX 4060']].map(([k, v]) => (
              <div key={k} className="flex justify-between text-sm">
                <span className="text-on-surface-variant">{k}</span>
                <span className="font-medium text-on-surface">{v}</span>
              </div>
            ))}
            <div className="pt-2 border-t border-outline-variant/20">
              <p className="text-xs text-green-400 font-medium">✓ 96% match — Perfect for development & design</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    {/* Trending Laptops */}
    <section className="mb-16">
      <div className="flex items-center justify-between mb-5">
        <h2 className="font-headline text-2xl font-bold text-on-surface flex items-center gap-2">
          <Flame className="w-5 h-5 text-orange-400" /> Trending Laptops
        </h2>
        <button onClick={onStartFinding} className="text-sm text-on-surface-variant hover:text-on-surface font-medium flex items-center gap-1">
          See all <ChevronDown className="w-4 h-4 rotate-[-90deg]" />
        </button>
      </div>
      <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
        {MOCK_TRENDING.map(l => (
          <MiniLaptopCard key={l.id} laptop={l} onClick={() => onViewLaptop(l)} />
        ))}
      </div>
    </section>

    {/* Best Under 50k */}
    <section className="mb-16">
      <div className="flex items-center justify-between mb-5">
        <h2 className="font-headline text-2xl font-bold text-on-surface flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-green-400" /> Best Under ₹50,000
        </h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {BEST_UNDER_50K.map(l => (
          <div key={l.id} onClick={() => onViewLaptop(l)}
            className="bg-surface-container-low border border-outline-variant/20 rounded-2xl p-4 cursor-pointer hover:-translate-y-1 hover:shadow-xl transition-all duration-300 flex gap-4 items-start">
            <div className="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center shrink-0">
              <Monitor className="w-5 h-5 text-on-surface-variant" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <BadgeLabel badge={l.badge} />
              </div>
              <h4 className="font-headline font-bold text-on-surface truncate">{l.name}</h4>
              <p className="text-xs text-on-surface-variant">{l.specs.cpu}</p>
              <p className="font-headline font-bold text-on-surface mt-1">₹{l.price.toLocaleString()}</p>
            </div>
            <ConfidenceScore score={l.confidenceScore ?? l.matchScore} size="sm" />
          </div>
        ))}
      </div>
    </section>

    {/* Best for Coding */}
    <section className="mb-16">
      <div className="flex items-center justify-between mb-5">
        <h2 className="font-headline text-2xl font-bold text-on-surface flex items-center gap-2">
          <Code2 className="w-5 h-5 text-blue-400" /> Best for Coding
        </h2>
      </div>
      <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
        {BEST_FOR_CODING.map(l => (
          <MiniLaptopCard key={l.id} laptop={l} onClick={() => onViewLaptop(l)} />
        ))}
      </div>
    </section>

    {/* CTA */}
    <section>
      <div className="bg-surface-container-low rounded-3xl p-8 flex flex-col md:flex-row items-center justify-between gap-6 border border-outline-variant/20">
        <div className="space-y-2">
          <h2 className="font-headline text-2xl font-bold text-on-surface">Not sure where to start?</h2>
          <p className="text-on-surface-variant">Chat with our AI Curator for a personalized recommendation in seconds.</p>
        </div>
        <button onClick={onChatClick}
          className="gradient-button px-8 py-3 rounded-2xl font-bold flex items-center gap-2 hover:scale-105 transition-all shrink-0">
          <MessageSquare className="w-5 h-5" /> Start AI Chat
        </button>
      </div>
    </section>
  </div>
);

// ─── Search View ──────────────────────────────────────────────────────────────

const SearchView = ({ filters, onFilterChange, onSearch, onReset, isSearching, recommendations, globalQuery, onView, favorites, onToggleFav, compareList, onToggleCompare }: {
  filters: FilterState;
  onFilterChange: (f: Partial<FilterState>) => void;
  onSearch: () => void;
  onReset: () => void;
  isSearching: boolean;
  recommendations: Laptop[];
  globalQuery: string;
  onView: (l: Laptop) => void;
  favorites: string[];
  onToggleFav: (id: string) => void;
  compareList: Laptop[];
  onToggleCompare: (l: Laptop) => void;
}) => {
  const filtered = recommendations.filter(l =>
    l.name.toLowerCase().includes(globalQuery.toLowerCase()) ||
    l.verdict.toLowerCase().includes(globalQuery.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-32">
      <div className="mb-6">
        <h2 className="font-headline text-3xl font-bold text-on-surface mb-1">AI Recommendations</h2>
        <p className="text-on-surface-variant">Configure your preferences and get personalized laptop recommendations</p>
      </div>

      <FilterPanel filters={filters} onChange={onFilterChange} onApply={onSearch} onReset={onReset} loading={isSearching} />

      {/* Quick filters */}
      <div className="flex gap-2 mb-6 overflow-x-auto no-scrollbar pb-1">
        {['All', 'Under ₹60k', 'Gaming', 'Coding', 'Ultraportable', 'Dell'].map((f, i) => (
          <button key={f} className={cn(
            "px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-all",
            i === 0 ? "bg-primary text-on-primary border-primary" : "border-outline-variant text-on-surface-variant hover:border-outline bg-surface-container"
          )}>{f}</button>
        ))}
      </div>

      {isSearching ? (
        <div className="flex flex-col items-center justify-center py-24 space-y-4">
          <div className="relative">
            <Sparkles className="w-14 h-14 text-on-surface animate-pulse" />
            <div className="absolute inset-0 bg-on-surface/10 blur-xl rounded-full animate-ping" />
          </div>
          <p className="text-on-surface font-headline text-lg animate-pulse">Curating your perfect setup...</p>
          <p className="text-on-surface-variant text-sm">Analyzing {filters.usage} workflows under ₹{filters.budgetMax.toLocaleString()}</p>
        </div>
      ) : filtered.length > 0 ? (
        <>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-on-surface-variant">{filtered.length} laptops found</p>
            {filters.brand !== 'Any' && (
              <span className="text-xs bg-primary/10 text-on-surface border border-outline-variant px-2.5 py-1 rounded-full">
                {filters.brand} priority boost active ⭐
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map(laptop => (
              <LaptopCard
                key={laptop.id}
                laptop={laptop}
                onView={() => onView(laptop)}
                onCompare={() => onToggleCompare(laptop)}
                isFav={favorites.includes(laptop.id)}
                onToggleFav={() => onToggleFav(laptop.id)}
                inCompare={compareList.some(c => c.id === laptop.id)}
              />
            ))}
            {/* Ask AI card */}
            <div className="bg-surface-container-low rounded-3xl p-5 flex flex-col justify-between border border-outline-variant/20">
              <div>
                <BrainCircuit className="w-9 h-9 text-on-surface mb-3" />
                <h3 className="font-headline text-lg font-bold text-on-surface mb-2">Need a deeper analysis?</h3>
                <p className="text-on-surface-variant text-sm">Tell our AI Curator your exact requirements for a hyper-personalized recommendation.</p>
              </div>
              <button className="mt-4 w-full py-2.5 gradient-button rounded-xl font-bold text-sm flex items-center justify-center gap-2">
                <MessageSquare className="w-4 h-4" /> Ask AI Curator
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="text-center py-24 space-y-4">
          <Search className="w-14 h-14 text-on-surface-variant mx-auto opacity-30" />
          <h3 className="font-headline text-xl font-bold text-on-surface">No results yet</h3>
          <p className="text-on-surface-variant">Use the filters above and click "Find Laptops" to get AI-powered recommendations</p>
          <button onClick={onSearch} className="gradient-button px-6 py-2.5 rounded-xl font-bold text-sm mx-auto flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> Find Laptops Now
          </button>
        </div>
      )}
    </div>
  );
};

// ─── Details View ─────────────────────────────────────────────────────────────

const DetailsView = ({ laptop, onBack, isFav, onToggleFav, onTrackPrice }: {
  laptop: Laptop;
  onBack: () => void;
  isFav: boolean;
  onToggleFav: () => void;
  onTrackPrice: () => void;
}) => {
  const [simulations, setSimulations] = useState<string[]>(laptop.caseSimulations ?? []);
  const [loadingSims, setLoadingSims] = useState(false);
  const [eli5, setEli5] = useState<string>('');
  const [loadingEli5, setLoadingEli5] = useState(false);
  const [showEli5, setShowEli5] = useState(false);

  const fetchSims = async () => {
    if (simulations.length > 0) return;
    setLoadingSims(true);
    try {
      const sims = await generateCaseSimulations(laptop.name, laptop.specs);
      setSimulations(sims);
    } catch { /* ignore */ }
    finally { setLoadingSims(false); }
  };

  useEffect(() => { fetchSims(); }, [laptop.id]);

  const handleEli5 = async () => {
    setShowEli5(true);
    if (eli5) return;
    setLoadingEli5(true);
    try {
      const text = await generateELI5(laptop.name, laptop.verdict, laptop.specs);
      setEli5(text);
    } catch { /* ignore */ }
    finally { setLoadingEli5(false); }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-32">
      <button onClick={onBack} className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface mb-8 text-sm font-medium transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Recommendations
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Image */}
        <div className="lg:col-span-6">
          <div className="relative rounded-3xl overflow-hidden bg-surface-container-low border border-outline-variant/20 group">
            {laptop.image ? (
              <img src={laptop.image} alt={laptop.name} className="w-full aspect-video object-contain group-hover:scale-105 transition-transform duration-700" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-full aspect-video flex items-center justify-center">
                <Monitor className="w-24 h-24 text-on-surface-variant opacity-20" />
              </div>
            )}
          </div>
        </div>

        {/* Right: Info */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <BadgeLabel badge={laptop.badge} />
              <span className="text-xs text-on-surface-variant">{laptop.brand}</span>
            </div>
            <h2 className="font-headline text-4xl font-extrabold tracking-tight text-on-surface leading-tight">{laptop.name}</h2>
            <p className="text-on-surface-variant mt-2 leading-relaxed">"{laptop.verdict}"</p>
          </div>

          {/* Price + Confidence */}
          <div className="flex items-center justify-between">
            <div>
              <span className="font-headline text-4xl font-bold text-on-surface">₹{laptop.price.toLocaleString()}</span>
              <span className="ml-3 text-on-surface-variant line-through text-lg">₹{Math.round(laptop.price * 1.12).toLocaleString()}</span>
            </div>
            <ConfidenceScore score={laptop.confidenceScore ?? laptop.matchScore} size="md" />
          </div>

          {/* AI Confidence text */}
          <div className="bg-surface-container rounded-2xl p-4 border border-outline-variant/20">
            <p className="text-sm font-bold text-green-400 mb-1">
              {laptop.confidenceScore ?? laptop.matchScore}% Match
            </p>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Ideal for {laptop.tags?.join(', ')} use cases. Scored based on specs-to-workflow alignment, value for money, and current market pricing.
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button className="flex-1 gradient-button py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2">
              <ShoppingCart className="w-4 h-4" /> Buy Now
            </button>
            <button onClick={onToggleFav} className={cn(
              "px-4 py-3 rounded-xl border font-bold text-sm flex items-center gap-2 transition-all",
              isFav ? "bg-red-500/20 border-red-500/30 text-red-400" : "border-outline-variant text-on-surface-variant hover:text-on-surface"
            )}>
              <Heart className={cn("w-4 h-4", isFav ? "fill-current" : "")} />
            </button>
            <button onClick={onTrackPrice} className="px-4 py-3 rounded-xl border border-outline-variant text-on-surface-variant hover:text-on-surface font-bold text-sm flex items-center gap-2 transition-all">
              <Bell className="w-4 h-4" /> Track
            </button>
          </div>

          {/* ELI5 */}
          <div>
            <button onClick={handleEli5} className="text-sm font-bold text-on-surface-variant hover:text-on-surface flex items-center gap-2 transition-colors">
              <BrainCircuit className="w-4 h-4" /> Explain Like I'm 5 🧒
            </button>
            <AnimatePresence>
              {showEli5 && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <div className="mt-3 bg-surface-container rounded-xl p-4 border border-outline-variant/20">
                    {loadingEli5 ? (
                      <div className="flex items-center gap-2 text-on-surface-variant">
                        <Sparkles className="w-4 h-4 animate-spin" />
                        <span className="text-sm">Simplifying...</span>
                      </div>
                    ) : (
                      <p className="text-sm text-on-surface leading-relaxed">{eli5}</p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Specs */}
      <section className="mt-12">
        <h3 className="font-headline text-2xl font-bold text-on-surface mb-6">Technical Blueprint</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            { icon: Cpu, label: 'Processor', value: laptop.specs.cpu },
            { icon: Memory, label: 'Memory', value: laptop.specs.ram },
            { icon: HardDrive, label: 'Storage', value: laptop.specs.storage },
            { icon: Monitor, label: 'Display', value: laptop.specs.display },
            { icon: Zap, label: 'GPU', value: laptop.specs.gpu },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="bg-surface-container-low border border-outline-variant/20 rounded-2xl p-4 space-y-2">
              <Icon className="w-5 h-5 text-on-surface-variant" />
              <p className="text-[10px] uppercase tracking-widest text-on-surface-variant">{label}</p>
              <p className="font-headline font-bold text-on-surface text-sm leading-tight">{value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Case Simulations */}
      <section className="mt-12">
        <h3 className="font-headline text-2xl font-bold text-on-surface mb-2">Real-World Usage Simulations</h3>
        <p className="text-on-surface-variant text-sm mb-6">AI-generated performance scenarios based on specs</p>
        {loadingSims ? (
          <div className="flex items-center gap-2 text-on-surface-variant">
            <Sparkles className="w-4 h-4 animate-spin" />
            <span className="text-sm">Generating simulations...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {simulations.map((sim, i) => (
              <div key={i} className="bg-surface-container-low border border-outline-variant/20 rounded-xl p-4 flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
                <p className="text-sm text-on-surface leading-relaxed">{sim}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* AI Brief */}
      <section className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-morphism p-6 rounded-3xl border border-outline-variant/20">
          <div className="flex items-center gap-2 mb-5">
            <TrendingUp className="w-5 h-5 text-green-400" />
            <h4 className="font-headline text-lg font-bold text-on-surface">Strategic Advantages</h4>
          </div>
          <ul className="space-y-3">
            {laptop.advantages.map((adv, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
                <p className="text-sm text-on-surface-variant">{adv}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-surface-container-low border border-outline-variant/20 p-6 rounded-3xl">
          <div className="flex items-center gap-2 mb-5">
            <AlertTriangle className="w-5 h-5 text-yellow-400" />
            <h4 className="font-headline text-lg font-bold text-on-surface">Risk Assessment</h4>
          </div>
          <ul className="space-y-3">
            {laptop.risks.map((risk, i) => (
              <li key={i} className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
                <p className="text-sm text-on-surface-variant">{risk}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
};

// ─── Chat View ────────────────────────────────────────────────────────────────

const ChatView = ({ user, messages, input, setInput, onSend, isTyping, chatEndRef, onSignIn }: {
  user: any; messages: Message[]; input: string; setInput: (s: string) => void;
  onSend: () => void; isTyping: boolean; chatEndRef: React.RefObject<HTMLDivElement>; onSignIn: () => void;
}) => {
  const quickReplies = [
    'Best laptop under ₹70k for coding',
    'Compare Dell XPS vs MacBook',
    'Gaming laptop under ₹1 lakh',
    'Lightweight laptop for travel',
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] max-w-4xl mx-auto w-full px-4">
      {/* Header */}
      <div className="py-4 border-b border-outline-variant/20 flex items-center gap-3 mb-2">
        <div className="w-9 h-9 rounded-xl bg-surface-container-highest flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-on-surface" />
        </div>
        <div>
          <h3 className="font-headline font-bold text-on-surface">Silicon AI Curator</h3>
          <p className="text-[10px] text-green-400 uppercase tracking-wider">● Online</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-5 no-scrollbar py-4 pb-36">
        {!user && (
          <div className="bg-surface-container-low border border-outline-variant/20 rounded-2xl p-5 text-center space-y-3">
            <User className="w-10 h-10 text-on-surface-variant mx-auto" />
            <p className="font-medium text-on-surface">Sign in to save your chat history</p>
            <button onClick={onSignIn} className="gradient-button px-6 py-2 rounded-xl text-sm font-bold">Sign in with Google</button>
          </div>
        )}
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center space-y-4 opacity-50">
            <MessageSquare className="w-14 h-14" />
            <div>
              <h3 className="text-lg font-headline font-bold">Start a conversation</h3>
              <p className="text-sm text-on-surface-variant">Ask about specs, benchmarks, or comparisons</p>
            </div>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={cn("flex flex-col", msg.role === 'user' ? "items-end" : "items-start")}>
            {msg.role === 'model' && (
              <div className="flex items-center gap-2 mb-1.5">
                <div className="w-7 h-7 rounded-lg bg-surface-container-highest flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-on-surface fill-current" />
                </div>
                <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Silicon AI</span>
              </div>
            )}
            <div className={cn(
              "max-w-[88%] px-5 py-3.5 rounded-2xl text-sm leading-relaxed",
              msg.role === 'user'
                ? "bg-surface-container-highest text-on-surface rounded-tr-none"
                : "bg-surface-container-low border border-outline-variant/20 text-on-surface rounded-tl-none"
            )}>
              <div className="prose prose-sm max-w-none text-on-surface">
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              </div>
            </div>
            <span className="text-[9px] text-on-surface-variant mt-1 px-1">
              {msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
            </span>
          </div>
        ))}
        {isTyping && (
          <div className="flex items-center gap-2 text-on-surface-variant">
            <div className="w-7 h-7 rounded-lg bg-surface-container-highest flex items-center justify-center">
              <Sparkles className="w-4 h-4 animate-pulse" />
            </div>
            <div className="flex gap-1">
              {[0, 1, 2].map(i => (
                <div key={i} className="w-1.5 h-1.5 rounded-full bg-on-surface-variant animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input */}
      <div className="fixed bottom-0 left-0 w-full z-40 bg-gradient-to-t from-background via-background/95 to-transparent pt-8 pb-4 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex gap-2 mb-2 overflow-x-auto no-scrollbar">
            {quickReplies.map(q => (
              <button key={q} onClick={() => setInput(q)}
                className="whitespace-nowrap text-[10px] px-3 py-1.5 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface hover:border-outline transition-all uppercase tracking-wider">
                {q}
              </button>
            ))}
          </div>
          <div className="relative flex items-center bg-surface-container-high border border-outline-variant rounded-2xl px-4 py-2 shadow-xl">
            <button className="p-2 text-on-surface-variant hover:text-on-surface transition-colors">
              <Paperclip className="w-4 h-4" />
            </button>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && onSend()}
              className="flex-1 bg-transparent border-none focus:ring-0 text-on-surface placeholder:text-on-surface-variant px-3 py-2 text-sm"
              placeholder="Ask about specs, pricing, comparisons..."
            />
            <button onClick={onSend} disabled={!input.trim()}
              className="h-9 w-9 flex items-center justify-center gradient-button rounded-xl shadow-md hover:scale-105 active:scale-90 transition-all disabled:opacity-40">
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Lab View ─────────────────────────────────────────────────────────────────

const LabView = ({ prompt, setPrompt, aspectRatio, setAspectRatio, generatedImage, isGenerating, onGenerate }: {
  prompt: string; setPrompt: (p: string) => void;
  aspectRatio: AspectRatio; setAspectRatio: (a: AspectRatio) => void;
  generatedImage: string | null; isGenerating: boolean; onGenerate: () => void;
}) => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 pb-32 space-y-8">
    <div>
      <h2 className="text-3xl font-headline font-bold text-on-surface">Image Lab</h2>
      <p className="text-on-surface-variant mt-1">Generate AI visualizations of laptop designs</p>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <div className="space-y-5">
        <div>
          <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant block mb-2">Design Prompt</label>
          <textarea value={prompt} onChange={e => setPrompt(e.target.value)}
            placeholder="Describe your dream laptop (e.g., 'A carbon fiber gaming laptop with RGB and dual screens')"
            className="w-full h-32 bg-surface-container border border-outline-variant rounded-2xl p-4 text-on-surface text-sm focus:outline-none focus:border-outline transition-colors resize-none placeholder:text-on-surface-variant"
          />
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-widest text-on-surface-variant block mb-2">Aspect Ratio</label>
          <div className="grid grid-cols-5 gap-2">
            {(["1:1", "3:4", "4:3", "9:16", "16:9"] as AspectRatio[]).map(r => (
              <button key={r} onClick={() => setAspectRatio(r)} className={cn(
                "py-2 rounded-xl border text-xs font-mono transition-all",
                aspectRatio === r ? "bg-primary text-on-primary border-primary" : "bg-surface-container border-outline-variant text-on-surface-variant hover:border-outline"
              )}>{r}</button>
            ))}
          </div>
        </div>
        <button onClick={onGenerate} disabled={isGenerating || !prompt.trim()}
          className="w-full py-4 rounded-2xl gradient-button disabled:opacity-50 font-bold transition-all shadow-lg flex items-center justify-center gap-2">
          {isGenerating ? <Sparkles className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
          {isGenerating ? 'Generating...' : 'Generate Visualization'}
        </button>
      </div>

      <div className="relative aspect-square lg:aspect-auto lg:min-h-[400px] bg-surface-container-low rounded-3xl border border-outline-variant/20 overflow-hidden flex items-center justify-center">
        {generatedImage ? (
          <img src={generatedImage} alt="Generated" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
        ) : (
          <div className="text-center space-y-3 px-8">
            <div className="w-14 h-14 bg-surface-container rounded-2xl flex items-center justify-center mx-auto">
              <Camera className="w-7 h-7 text-on-surface-variant opacity-40" />
            </div>
            <p className="text-on-surface-variant text-sm">Your visualization will appear here</p>
          </div>
        )}
        {isGenerating && (
          <div className="absolute inset-0 bg-background/70 backdrop-blur-sm flex items-center justify-center">
            <div className="text-center space-y-3">
              <Sparkles className="w-10 h-10 text-on-surface animate-pulse mx-auto" />
              <p className="text-on-surface text-xs uppercase tracking-widest">Synthesizing pixels...</p>
            </div>
          </div>
        )}
      </div>
    </div>
  </div>
);

// ─── About View ───────────────────────────────────────────────────────────────

const AboutView = () => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 pb-32 space-y-10">
    <div>
      <h2 className="text-4xl font-headline font-bold text-on-surface">About Silicon Curator</h2>
      <p className="text-on-surface-variant text-lg mt-3 leading-relaxed">An advanced AI platform to help you find the perfect laptop through machine learning, real-time benchmarks, and personalized recommendations.</p>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {[
        { icon: Cpu, title: 'Neural Intelligence', desc: 'Uses Gemini 2.0 Flash to analyze thousands of data points, ensuring up-to-date hardware insights.' },
        { icon: Zap, title: 'Real-time Benchmarks', desc: 'Live search integration verifies pricing and availability so you never miss a deal.' },
        { icon: BrainCircuit, title: 'Weighted Scoring', desc: 'Multi-factor scoring: budget alignment, performance, brand trust, and workflow suitability.' },
        { icon: Search, title: 'Smart Filtering', desc: 'Filter by usage, RAM, GPU, brand preference, and portability for hyper-personalized results.' },
      ].map(({ icon: Icon, title, desc }) => (
        <div key={title} className="p-6 rounded-3xl bg-surface-container-low border border-outline-variant/20 space-y-3">
          <Icon className="w-8 h-8 text-on-surface" />
          <h3 className="text-lg font-headline font-bold text-on-surface">{title}</h3>
          <p className="text-on-surface-variant text-sm">{desc}</p>
        </div>
      ))}
    </div>
  </div>
);

// ─── Contact View ─────────────────────────────────────────────────────────────

const ContactView = () => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 pb-32 space-y-10">
    <div>
      <h2 className="text-4xl font-headline font-bold text-on-surface">Contact Us</h2>
      <p className="text-on-surface-variant text-lg mt-2">Have questions or feedback? We're here to help.</p>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
      <div className="space-y-6">
        {[
          { icon: Send, title: 'Email Support', desc: 'support@siliconcurator.ai' },
          { icon: MessageSquare, title: 'Community Discord', desc: 'Join our expert community' },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-surface-container flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5 text-on-surface" />
            </div>
            <div>
              <h4 className="font-headline font-bold text-on-surface">{title}</h4>
              <p className="text-on-surface-variant text-sm">{desc}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="bg-surface-container-low p-6 rounded-3xl border border-outline-variant/20 space-y-5">
        <textarea placeholder="How can we help?" className="w-full h-28 bg-surface-container border border-outline-variant rounded-2xl p-4 text-on-surface text-sm focus:outline-none focus:border-outline transition-colors resize-none placeholder:text-on-surface-variant" />
        <button className="w-full py-3 rounded-2xl gradient-button font-bold transition-all">Send Message</button>
      </div>
    </div>
  </div>
);

// ─── Profile View ─────────────────────────────────────────────────────────────

const ProfileView = ({ user, favorites, searchHistory, onClearHistory }: {
  user: any; favorites: Laptop[]; searchHistory: SearchHistoryEntry[]; onClearHistory: () => void;
}) => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 pb-32 space-y-10">
    <div className="flex items-center gap-5">
      <img src={user.photoURL} alt={user.displayName} className="w-20 h-20 rounded-2xl border-2 border-outline-variant shadow-xl" />
      <div>
        <h2 className="text-3xl font-headline font-bold text-on-surface">{user.displayName}</h2>
        <p className="text-on-surface-variant">{user.email}</p>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="p-6 rounded-3xl bg-surface-container-low border border-outline-variant/20 space-y-4">
        <div className="flex items-center gap-2">
          <BookMarked className="w-5 h-5 text-on-surface" />
          <h3 className="font-headline font-bold text-on-surface text-lg">Saved Laptops ({favorites.length})</h3>
        </div>
        {favorites.length > 0 ? (
          <div className="space-y-3">
            {favorites.slice(0, 4).map(l => (
              <div key={l.id} className="flex items-center gap-3 p-2 rounded-xl bg-surface-container">
                <Heart className="w-4 h-4 text-red-400 fill-current shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-on-surface truncate">{l.name}</p>
                  <p className="text-xs text-on-surface-variant">₹{l.price.toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-on-surface-variant text-sm">No saved laptops yet. Tap ❤️ on any laptop card.</p>
        )}
      </div>

      <div className="p-6 rounded-3xl bg-surface-container-low border border-outline-variant/20 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-on-surface" />
            <h3 className="font-headline font-bold text-on-surface text-lg">Search History</h3>
          </div>
          {searchHistory.length > 0 && (
            <button onClick={onClearHistory} className="text-xs text-on-surface-variant hover:text-error transition-colors">Clear</button>
          )}
        </div>
        {searchHistory.length > 0 ? (
          <div className="space-y-2">
            {searchHistory.slice(0, 5).map((h, i) => (
              <div key={i} className="flex items-center gap-2 p-2 rounded-xl bg-surface-container">
                <Search className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-on-surface truncate">{h.filters.usage} • ₹{h.filters.budgetMax.toLocaleString()}</p>
                  <p className="text-[10px] text-on-surface-variant">{new Date(h.timestamp).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-on-surface-variant text-sm">No search history yet.</p>
        )}
      </div>
    </div>
  </div>
);

// ─── Footer ───────────────────────────────────────────────────────────────────

const Footer = () => (
  <footer className="w-full bg-background border-t border-outline-variant/20 py-10 mt-auto">
    <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6">
      <div className="flex items-center gap-2.5">
        <Memory className="text-on-surface w-5 h-5" />
        <span className="text-on-surface font-headline font-bold tracking-tighter text-lg">Silicon Curator</span>
      </div>
      <p className="text-on-surface-variant text-sm">© {new Date().getFullYear()} Silicon Curator. All rights reserved.</p>
      <div className="flex gap-6">
        <a href="#" className="text-on-surface-variant hover:text-on-surface text-sm transition-colors">Terms</a>
        <a href="#" className="text-on-surface-variant hover:text-on-surface text-sm transition-colors">Privacy</a>
      </div>
    </div>
  </footer>
);

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [user, loading] = useAuthState(auth);
  const { dark, toggle: toggleTheme } = useTheme();
  const [currentTab, setCurrentTab] = useState('home');
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [selectedLaptop, setSelectedLaptop] = useState<Laptop | null>(null);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [recommendations, setRecommendations] = useState<Laptop[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imagePrompt, setImagePrompt] = useState('');
  const [imageAspectRatio, setImageAspectRatio] = useState<AspectRatio>('16:9');
  const [favorites, setFavorites] = useState<string[]>(() => JSON.parse(localStorage.getItem('sc-favs') ?? '[]'));
  const [compareList, setCompareList] = useState<Laptop[]>([]);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryEntry[]>(() => JSON.parse(localStorage.getItem('sc-history') ?? '[]'));
  const [priceAlert, setPriceAlert] = useState<Laptop | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Persist favorites
  useEffect(() => { localStorage.setItem('sc-favs', JSON.stringify(favorites)); }, [favorites]);

  // Firestore user sync + chat listener
  useEffect(() => {
    if (!user) return;
    setDoc(doc(db, 'users', user.uid), {
      uid: user.uid, displayName: user.displayName, email: user.email, photoURL: user.photoURL,
    }, { merge: true });
    const q = query(collection(db, 'users', user.uid, 'chats'), orderBy('timestamp', 'asc'));
    const unsub = onSnapshot(q, snap => setChatMessages(snap.docs.map(d => d.data() as Message)));
    return unsub;
  }, [user]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatMessages]);

  const handleSignIn = async () => {
    try { await signInWithPopup(auth, googleProvider); } catch (e) { console.error(e); }
  };
  const handleSignOut = () => signOut(auth);

  const handleSearch = useCallback(async () => {
    setIsSearching(true);
    setCurrentTab('search');
    const workflowMap: Record<string, string> = {
      Gaming: 'Gamer', Coding: 'Software Developer', Design: 'Creative Designer',
      Student: 'Student', General: 'General User',
    };
    try {
      const brandClean = filters.brand.replace(' ⭐', '');
      const results = await generateLaptopInsights({ ...filters, brand: brandClean, workflow: workflowMap[filters.usage] ?? 'General User' });
      const withImages = await Promise.all(results.map(async (l: any, i: number) => {
        const img = await generateLaptopImage(l.name);
        return { ...l, id: `ai-${i}-${Date.now()}`, image: img };
      }));
      setRecommendations(withImages);
      // Save to history
      const entry: SearchHistoryEntry = { query: `${filters.usage} • ₹${filters.budgetMax.toLocaleString()}`, filters: { ...filters }, timestamp: Date.now() };
      setSearchHistory(prev => {
        const next = [entry, ...prev].slice(0, 10);
        localStorage.setItem('sc-history', JSON.stringify(next));
        return next;
      });
    } catch (e) { console.error(e); }
    finally { setIsSearching(false); }
  }, [filters]);

  const sendMessage = async () => {
    if (!chatInput.trim()) return;
    const userMsg: Message = { role: 'user', content: chatInput, timestamp: serverTimestamp() };
    setChatInput('');
    if (user) {
      await addDoc(collection(db, 'users', user.uid, 'chats'), userMsg);
    } else {
      setChatMessages(prev => [...prev, userMsg]);
    }
    setIsTyping(true);
    try {
      const response = await chatWithCurator([...chatMessages, userMsg]);
      const modelMsg: Message = { role: 'model', content: response, timestamp: serverTimestamp() };
      if (user) {
        await addDoc(collection(db, 'users', user.uid, 'chats'), modelMsg);
      } else {
        setChatMessages(prev => [...prev, modelMsg]);
      }
    } catch (e) { console.error(e); }
    finally { setIsTyping(false); }
  };

  const toggleFavorite = (id: string) => {
    setFavorites(prev => prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]);
  };

  const toggleCompare = (laptop: Laptop) => {
    setCompareList(prev => {
      if (prev.some(l => l.id === laptop.id)) return prev.filter(l => l.id !== laptop.id);
      if (prev.length >= 3) return prev;
      return [...prev, laptop];
    });
  };

  const viewLaptop = (laptop: Laptop) => {
    setSelectedLaptop(laptop);
    setCurrentTab('details');
  };

  const trackPrice = (laptop: Laptop) => {
    setTimeout(() => {
      setPriceAlert(laptop);
      setTimeout(() => setPriceAlert(null), 6000);
    }, Math.random() * 3000 + 2000);
  };

  const allLaptops = [...recommendations, ...MOCK_TRENDING, ...BEST_UNDER_50K, ...BEST_FOR_CODING];
  const favoriteLaptops = allLaptops.filter(l => favorites.includes(l.id));

  if (loading) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <Sparkles className="w-10 h-10 text-on-surface animate-pulse" />
    </div>
  );

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-background transition-colors">
        <Navbar
          user={user} onSignOut={handleSignOut} onSignIn={handleSignIn}
          currentTab={currentTab} setTab={setCurrentTab}
          searchQuery={globalSearchQuery} setSearchQuery={setGlobalSearchQuery}
          dark={dark} onThemeToggle={toggleTheme}
        />

        <main className="flex-1 overflow-x-hidden">
          <AnimatePresence mode="wait">
            {currentTab === 'home' && (
              <motion.div key="home" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <HomeView
                  onStartFinding={() => { setCurrentTab('search'); }}
                  onChatClick={() => setCurrentTab('chat')}
                  onViewLaptop={viewLaptop}
                />
              </motion.div>
            )}

            {currentTab === 'search' && (
              <motion.div key="search" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <SearchView
                  filters={filters}
                  onFilterChange={changes => setFilters(prev => ({ ...prev, ...changes }))}
                  onSearch={handleSearch}
                  onReset={() => setFilters(DEFAULT_FILTERS)}
                  isSearching={isSearching}
                  recommendations={recommendations}
                  globalQuery={globalSearchQuery}
                  onView={viewLaptop}
                  favorites={favorites}
                  onToggleFav={toggleFavorite}
                  compareList={compareList}
                  onToggleCompare={toggleCompare}
                />
              </motion.div>
            )}

            {currentTab === 'details' && selectedLaptop && (
              <motion.div key="details" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <DetailsView
                  laptop={selectedLaptop}
                  onBack={() => setCurrentTab('search')}
                  isFav={favorites.includes(selectedLaptop.id)}
                  onToggleFav={() => toggleFavorite(selectedLaptop.id)}
                  onTrackPrice={() => trackPrice(selectedLaptop)}
                />
              </motion.div>
            )}

            {currentTab === 'compare' && (
              <motion.div key="compare" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <CompareView laptops={compareList} onBack={() => setCurrentTab('search')} />
              </motion.div>
            )}

            {currentTab === 'chat' && (
              <motion.div key="chat" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <ChatView
                  user={user} messages={chatMessages} input={chatInput}
                  setInput={setChatInput} onSend={sendMessage} isTyping={isTyping}
                  chatEndRef={chatEndRef} onSignIn={handleSignIn}
                />
              </motion.div>
            )}

            {currentTab === 'lab' && (
              <motion.div key="lab" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <LabView
                  prompt={imagePrompt} setPrompt={setImagePrompt}
                  aspectRatio={imageAspectRatio} setAspectRatio={setImageAspectRatio}
                  generatedImage={generatedImage} isGenerating={isGeneratingImage}
                  onGenerate={async () => {
                    setIsGeneratingImage(true);
                    try { const img = await generateLaptopImage(imagePrompt, imageAspectRatio); setGeneratedImage(img); }
                    catch (e) { console.error(e); }
                    finally { setIsGeneratingImage(false); }
                  }}
                />
              </motion.div>
            )}

            {currentTab === 'about' && (
              <motion.div key="about" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <AboutView />
              </motion.div>
            )}

            {currentTab === 'contact' && (
              <motion.div key="contact" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <ContactView />
              </motion.div>
            )}

            {currentTab === 'profile' && (
              <motion.div key="profile" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                {user ? (
                  <ProfileView
                    user={user}
                    favorites={favoriteLaptops}
                    searchHistory={searchHistory}
                    onClearHistory={() => { setSearchHistory([]); localStorage.removeItem('sc-history'); }}
                  />
                ) : (
                  <div className="max-w-md mx-auto px-6 py-24 text-center space-y-5">
                    <User className="w-14 h-14 text-on-surface-variant mx-auto opacity-40" />
                    <h2 className="font-headline text-2xl font-bold text-on-surface">Sign in to view profile</h2>
                    <p className="text-on-surface-variant">Save laptops, track searches, and get personalized recommendations.</p>
                    <button onClick={handleSignIn} className="gradient-button px-8 py-3 rounded-xl font-bold">Sign in with Google</button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <Footer />
        <BottomNav currentTab={currentTab} setTab={setCurrentTab} />

        {/* Compare Bar */}
        <AnimatePresence>
          {compareList.length > 0 && (
            <CompareBar
              laptops={compareList}
              onRemove={id => setCompareList(prev => prev.filter(l => l.id !== id))}
              onCompare={() => setCurrentTab('compare')}
              onClear={() => setCompareList([])}
            />
          )}
        </AnimatePresence>

        {/* Price Drop Alert */}
        <AnimatePresence>
          {priceAlert && (
            <PriceDropAlert laptop={priceAlert} onDismiss={() => setPriceAlert(null)} />
          )}
        </AnimatePresence>
      </div>
    </ErrorBoundary>
  );
}
