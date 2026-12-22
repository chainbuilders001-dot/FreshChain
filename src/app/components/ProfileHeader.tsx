import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Sprout, Truck, ShoppingBag, ShieldCheck } from 'lucide-react';

export type ProfileRole = 'farmer' | 'rider' | 'consumer';

export interface ProfileHeaderProps {
  role: ProfileRole;
  isDark?: boolean;
  onBackClick?: () => void;
  activeSubView?: string;
}

interface RoleConfig {
  backText: string;
  backPath: string;
  title: string;
  description: string;
  badgeText: string;
  icon: React.ReactNode;
  accentBg: string;
  accentText: string;
  borderAccent: string;
}

const ROLE_CONFIGS: Record<ProfileRole, RoleConfig> = {
  farmer: {
    backText: '← Back to Farmer Dashboard',
    backPath: '/farmer',
    title: 'Farmer Profile & Settings',
    description: 'Configure your FreshChain agriculture hub parameters.',
    badgeText: 'Verified Farmer',
    icon: <Sprout className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
    accentBg: 'bg-emerald-50 dark:bg-emerald-950/30',
    accentText: 'text-emerald-600 dark:text-emerald-400',
    borderAccent: 'border-emerald-200 dark:border-emerald-800/60',
  },
  rider: {
    backText: '← Back to Logistics Hub',
    backPath: '/rider',
    title: 'Rider Profile & Settings',
    description: 'Manage your delivery vehicle parameters, metrics, and duty availability.',
    badgeText: 'Logistics Partner',
    icon: <Truck className="w-5 h-5 text-orange-600 dark:text-orange-400" />,
    accentBg: 'bg-orange-50 dark:bg-orange-950/30',
    accentText: 'text-orange-600 dark:text-orange-400',
    borderAccent: 'border-orange-200 dark:border-orange-800/60',
  },
  consumer: {
    backText: '← Back to Market',
    backPath: '/marketplace',
    title: 'Consumer Profile & Settings',
    description: 'Manage your personal settings, health metrics, and order destinations.',
    badgeText: 'Consumer Portal',
    icon: <ShoppingBag className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
    accentBg: 'bg-blue-50 dark:bg-blue-950/30',
    accentText: 'text-blue-600 dark:text-blue-400',
    borderAccent: 'border-blue-200 dark:border-blue-800/60',
  },
};

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  role,
  isDark = false,
  onBackClick,
  activeSubView,
}) => {
  const navigate = useNavigate();
  const config = ROLE_CONFIGS[role] || ROLE_CONFIGS.farmer;

  const handleBack = () => {
    if (onBackClick) {
      onBackClick();
    } else {
      navigate(config.backPath);
    }
  };

  const isSubViewActive = activeSubView && activeSubView !== 'main';

  return (
    <header className={`w-full ${isSubViewActive ? 'hidden md:block' : ''}`}>
      {/* 1. Global Header Strip Layout (h-14) - Fixed to Top */}
      <div
        className={`fixed top-0 left-0 right-0 z-40 h-14 px-4 sm:px-6 flex items-center justify-between border-b backdrop-blur-md transition-colors duration-200 ${
          isDark
            ? 'bg-slate-900/90 border-slate-800 text-white'
            : 'bg-white/90 border-slate-200/80 text-slate-900'
        }`}
      >
        {/* Top Nav Left Action */}
        <div className="flex items-center sm:min-w-[140px] min-w-0">
          <button
            type="button"
            onClick={handleBack}
            className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${config.accentBg} ${config.accentText} hover:opacity-80 active:scale-95`}
          >
            <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
            <span className="whitespace-nowrap hidden sm:inline">{config.backText}</span>
            <span className="whitespace-nowrap sm:hidden">Back</span>
          </button>
        </div>

        {/* Center: Brand Logo */}
        <div
          className="flex items-center justify-center gap-1 font-black text-sm sm:text-base tracking-tight text-slate-900 dark:text-white cursor-pointer px-1"
          onClick={() => navigate('/')}
        >
          <span>FreshChain</span>
        </div>

        {/* Top Nav Right Symmetry Action / Badge */}
        <div className="flex items-center justify-end sm:min-w-[140px] min-w-0">
          <span
            className={`inline-flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-[11px] font-extrabold px-2 sm:px-2.5 py-1 rounded-full border ${config.accentBg} ${config.accentText} ${config.borderAccent}`}
          >
            <ShieldCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0" />
            <span className="hidden sm:inline">{config.badgeText}</span>
          </span>
        </div>
      </div>

      {/* 2. Canvas Title Wrapper Layout - Sitting right beneath fixed header */}
      <div className="pt-14 sm:pt-18 px-3 sm:px-6 max-w-7xl mx-auto pb-1.5 sm:pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 border-b border-slate-200/60 dark:border-slate-800 pb-3 sm:pb-4">
          <div className="space-y-0.5 sm:space-y-1">
            <div className="flex items-center gap-2">
              <div className={`p-1 sm:p-1.5 rounded-lg ${config.accentBg}`}>
                {config.icon}
              </div>
              <h1 className="text-base sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                {config.title}
              </h1>
            </div>
            <p className="text-[11px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium pl-0.5">
              {config.description}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};
