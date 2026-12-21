import React, { useState } from 'react';
import { ArrowLeft, ChevronRight, Edit, Camera, ShieldCheck } from 'lucide-react';

export interface MobileProfileSection {
  id: string;
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  badge?: string | React.ReactNode;
  content: React.ReactNode;
}

export interface MobileProfileStackProps {
  userRole: 'Farmer' | 'Consumer' | 'Rider';
  userName: string;
  userSubtext?: string;
  roleBadgeText?: string;
  roleBadgeTheme?: 'emerald' | 'blue' | 'orange';
  avatarUrl?: string;
  avatarInitials?: string;
  sections: MobileProfileSection[];
  onEditProfile?: () => void;
  onAvatarClick?: () => void;
  isDark?: boolean;
  externalActiveSubView?: string;
  onSubViewChange?: (id: string) => void;
}

export const MobileProfileStack: React.FC<MobileProfileStackProps> = ({
  userRole,
  userName,
  userSubtext,
  roleBadgeText,
  roleBadgeTheme = 'emerald',
  avatarUrl,
  avatarInitials = 'FC',
  sections,
  onEditProfile,
  onAvatarClick,
  isDark = false,
  externalActiveSubView,
  onSubViewChange,
}) => {
  const [internalSubView, setInternalSubView] = useState<string>('main');

  const activeSubView = externalActiveSubView !== undefined ? externalActiveSubView : internalSubView;

  const handleSelectSection = (id: string) => {
    if (onSubViewChange) {
      onSubViewChange(id);
    } else {
      setInternalSubView(id);
    }
  };

  const handleBackToMain = () => {
    if (onSubViewChange) {
      onSubViewChange('main');
    } else {
      setInternalSubView('main');
    }
  };

  const getThemeBadgeClass = () => {
    switch (roleBadgeTheme) {
      case 'emerald':
        return 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case 'blue':
        return 'bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800';
      case 'orange':
        return 'bg-orange-100 dark:bg-orange-950/80 text-orange-800 dark:text-orange-300 border-orange-200 dark:border-orange-800';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700';
    }
  };

  const activeSection = sections.find((s) => s.id === activeSubView);

  return (
    <div className="block md:hidden w-full max-w-full overflow-hidden transition-all duration-200">
      {/* ROOT MAIN SETTINGS LIST */}
      {activeSubView === 'main' ? (
        <div className="space-y-3.5 sm:space-y-4 animate-in fade-in duration-200 max-w-full overflow-hidden">
          {/* Mobile Profile Header Card */}
          <div
            className={`p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border shadow-sm max-w-full overflow-hidden ${
              isDark ? 'bg-slate-800/90 border-slate-700' : 'bg-white border-slate-200/80'
            }`}
          >
            <div className="flex items-center gap-3 sm:gap-4 max-w-full">
              {/* User Avatar with Edit Trigger */}
              <div className="relative group flex-shrink-0">
                <button
                  type="button"
                  onClick={onAvatarClick}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-700 border-2 border-slate-200 dark:border-slate-600 flex items-center justify-center font-extrabold text-base sm:text-lg text-slate-700 dark:text-slate-200 shadow-xs cursor-pointer"
                >
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={userName} className="w-full h-full object-cover" />
                  ) : (
                    <span>{avatarInitials}</span>
                  )}
                  {onAvatarClick && (
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-xl sm:rounded-2xl">
                      <Camera className="w-4 h-4 text-white" />
                    </div>
                  )}
                </button>
              </div>

              {/* User Identity Info */}
              <div className="flex-1 min-w-0 overflow-hidden">
                <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                  <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-slate-100 truncate min-w-0">
                    {userName}
                  </h2>
                  <ShieldCheck className="w-4 h-4 text-blue-500 flex-shrink-0" />
                </div>

                {userSubtext && (
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium truncate mt-0.5 min-w-0">
                    {userSubtext}
                  </p>
                )}

                {roleBadgeText && (
                  <div className="mt-1 flex items-center gap-2 max-w-full overflow-hidden">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border truncate max-w-full ${getThemeBadgeClass()}`}
                    >
                      {roleBadgeText}
                    </span>
                  </div>
                )}
              </div>

              {/* Quick Edit Profile Button */}
              {onEditProfile && (
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors cursor-pointer flex-shrink-0"
                  title="Edit Account Information"
                >
                  <Edit className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* iOS / WhatsApp Style Vertical List Settings Group */}
          <div
            className={`rounded-2xl sm:rounded-3xl border shadow-sm overflow-hidden divide-y max-w-full ${
              isDark
                ? 'bg-slate-800/90 border-slate-700 divide-slate-700/60'
                : 'bg-white border-slate-200/80 divide-slate-100'
            }`}
          >
            <div className="px-3.5 sm:px-5 py-2.5 sm:py-3 bg-slate-50/60 dark:bg-slate-900/40 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {userRole} Account Options
              </span>
            </div>

            {sections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => handleSelectSection(sec.id)}
                className={`w-full p-3 sm:p-4 flex items-center justify-between gap-2.5 sm:gap-3 text-left transition-colors cursor-pointer max-w-full overflow-hidden ${
                  isDark
                    ? 'hover:bg-slate-700/50 active:bg-slate-700'
                    : 'hover:bg-slate-50 active:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1 overflow-hidden">
                  <div className="p-2 sm:p-2.5 rounded-xl sm:rounded-2xl bg-slate-100 dark:bg-slate-700/80 flex items-center justify-center flex-shrink-0 shadow-xs">
                    {sec.icon}
                  </div>
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate min-w-0">
                        {sec.title}
                      </h3>
                      {sec.badge && (
                        <span className="text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 flex-shrink-0">
                          {sec.badge}
                        </span>
                      )}
                    </div>
                    {sec.subtitle && (
                      <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium truncate mt-0.5 min-w-0">
                        {sec.subtitle}
                      </p>
                    )}
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* SUB-VIEW SCREEN WITH STICKY BACK ARROW HEADER */
        <div className="animate-in slide-in-from-right-4 duration-200 space-y-3 sm:space-y-4 max-w-full overflow-hidden">
          {/* Sticky Sub-view Navigation Bar */}
          <div
            className={`sticky top-14 z-30 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border shadow-sm flex items-center justify-between gap-2 backdrop-blur-md max-w-full ${
              isDark ? 'bg-slate-800/95 border-slate-700 text-white' : 'bg-white/95 border-slate-200/80 text-slate-900'
            }`}
          >
            <button
              type="button"
              onClick={handleBackToMain}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-xs font-bold transition-all cursor-pointer flex-shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-600 dark:text-slate-300" />
              <span>Back</span>
            </button>

            <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100 truncate tracking-tight min-w-0 text-center">
              {activeSection?.title || 'Section Details'}
            </h3>

            <div className="w-10 sm:w-14 flex-shrink-0" /> {/* Spacer balance */}
          </div>

          {/* Sub-view Content Card Container */}
          <div
            className={`rounded-2xl sm:rounded-3xl border shadow-sm overflow-hidden p-3 sm:p-6 w-full max-w-full break-words ${
              isDark ? 'bg-slate-800/90 border-slate-700' : 'bg-white border-slate-200/80'
            }`}
          >
            {activeSection ? activeSection.content : <div className="text-center py-8 text-slate-400">Section not found.</div>}
          </div>
        </div>
      )}
    </div>
  );
};
