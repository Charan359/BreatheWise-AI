import React from 'react';
import {
  BarChart3,
  CalendarClock,
  Car,
  FileText,
  Globe,
  Home,
  LayoutDashboard,
  Leaf,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Users,
  Wind,
  X,
} from 'lucide-react';
import { SIDEBAR_NAV_ITEMS, NavItemConfig } from '../../constants';
import { useAppContext } from '../../contexts/AppContext';
import { cn } from '../../utils/cn';

const ICON_MAP: Record<NavItemConfig['iconName'], React.FC<{ className?: string }>> = {
  LayoutDashboard,
  Wind,
  Sparkles,
  CalendarClock,
  Home,
  Users,
  Car,
  Target,
  Globe,
  BarChart3,
  Trophy,
  ShieldCheck,
  FileText,
  Settings,
};

export const Sidebar: React.FC = () => {
  const { activePage, setActivePage, mobileMenuOpen, setMobileMenuOpen } = useAppContext();

  const handleNavClick = (pageId: NavItemConfig['id']) => {
    setActivePage(pageId);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full w-64 flex-col bg-[#0B1A2E] text-slate-300 select-none">
      {/* Brand Logo */}
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <button
          onClick={() => handleNavClick('overview')}
          className="flex items-center gap-2.5 text-left focus:outline-none"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-500 shadow-md shadow-teal-500/20">
            <Leaf className="h-5 w-5 text-white" strokeWidth={2.3} />
          </div>
          <span className="text-[18px] font-bold tracking-tight text-white">
            BreatheWise <span className="text-teal-400">AI</span>
          </span>
        </button>

        {/* Close button on mobile */}
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Main Navigation">
        {SIDEBAR_NAV_ITEMS.map((item) => {
          const Icon = ICON_MAP[item.iconName];
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={cn(
                'group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-medium transition-all duration-150',
                isActive
                  ? 'bg-gradient-to-r from-[#0F766E] to-[#0E7490] text-white shadow-sm shadow-teal-950/50'
                  : 'text-slate-300/90 hover:bg-white/[0.07] hover:text-white'
              )}
            >
              <Icon
                className={cn(
                  'h-[18px] w-[18px] shrink-0 transition-colors',
                  isActive ? 'text-teal-200' : 'text-slate-400 group-hover:text-teal-300'
                )}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Eco Cityscape Banner */}
      <div className="p-3.5">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#132944] to-[#0D2136] p-4 border border-white/10">
          <div className="relative z-10 text-center pb-10">
            <p className="text-[13px] font-semibold leading-snug text-white">
              Cleaner Air
            </p>
            <p className="text-[13px] font-semibold leading-snug text-teal-300">
              Greener Tomorrow <span aria-hidden="true">🌱</span>
            </p>
          </div>

          {/* Decorative City & Nature Silhouette SVG */}
          <svg
            viewBox="0 0 220 75"
            className="absolute bottom-0 left-0 right-0 w-full h-14 pointer-events-none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Stars */}
            <circle cx="25" cy="14" r="1.2" fill="#94A3B8" opacity="0.6" />
            <circle cx="65" cy="8" r="1" fill="#94A3B8" opacity="0.5" />
            <circle cx="150" cy="12" r="1.3" fill="#94A3B8" opacity="0.7" />
            <circle cx="195" cy="18" r="1" fill="#94A3B8" opacity="0.5" />

            {/* City Skyline */}
            <rect x="18" y="34" width="14" height="41" fill="#1E3A5F" rx="1" />
            <rect x="35" y="24" width="18" height="51" fill="#23456E" rx="1" />
            <rect x="57" y="38" width="12" height="37" fill="#1E3A5F" rx="1" />
            <rect x="85" y="18" width="22" height="57" fill="#274E7A" rx="1.5" />
            <rect x="112" y="28" width="16" height="47" fill="#1E3A5F" rx="1" />
            <rect x="135" y="36" width="15" height="39" fill="#23456E" rx="1" />
            <rect x="165" y="26" width="18" height="49" fill="#1E3A5F" rx="1" />
            <rect x="187" y="40" width="14" height="35" fill="#23456E" rx="1" />

            {/* Tiny lit windows */}
            <rect x="90" y="24" width="3" height="3" fill="#38BDF8" opacity="0.5" />
            <rect x="98" y="24" width="3" height="3" fill="#38BDF8" opacity="0.4" />
            <rect x="90" y="32" width="3" height="3" fill="#2DD4BF" opacity="0.5" />
            <rect x="40" y="30" width="3" height="3" fill="#38BDF8" opacity="0.4" />
            <rect x="170" y="32" width="3" height="3" fill="#2DD4BF" opacity="0.5" />

            {/* Green hills & trees */}
            <path d="M0 64 Q45 48 95 60 T220 56 L220 75 L0 75 Z" fill="#0F766E" opacity="0.85" />
            <circle cx="24" cy="58" r="7" fill="#10B981" opacity="0.9" />
            <circle cx="42" cy="61" r="6" fill="#059669" opacity="0.95" />
            <circle cx="154" cy="59" r="7" fill="#10B981" opacity="0.9" />
            <circle cx="198" cy="60" r="6" fill="#059669" opacity="0.95" />
          </svg>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:shrink-0">{sidebarContent}</aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
