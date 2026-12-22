import React from 'react';
import { useFreshChainError, ErrorLayer } from '../context/FreshChainErrorContext';
import { AlertTriangle, AlertCircle, X, ShieldAlert, Sprout, ShoppingBag, Truck } from 'lucide-react';

interface LayerBadgeProps {
  layer: ErrorLayer;
}

const LayerBadge: React.FC<LayerBadgeProps> = ({ layer }) => {
  switch (layer) {
    case 'farmer':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
          <Sprout className="w-3.5 h-3.5" />
          <span>Farmer Operations</span>
        </span>
      );
    case 'consumer':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Consumer Portal</span>
        </span>
      );
    case 'rider':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300 border border-orange-300 dark:border-orange-800">
          <Truck className="w-3.5 h-3.5" />
          <span>Logistics & Rider</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>System Security</span>
        </span>
      );
  }
};

export const FreshChainErrorModal: React.FC = () => {
  const { currentError, currentBanner, clearError, clearBanner, onActionClick } = useFreshChainError();

  if (!currentError && !currentBanner) return null;

  return (
    <>
      {/* 1. Non-intrusive Warning Banner */}
      {currentBanner && !currentError && (
        <div className="fixed bottom-4 right-4 z-50 max-w-md w-full px-4 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div className="bg-amber-50 dark:bg-slate-900 border-2 border-amber-400 dark:border-amber-600/80 rounded-2xl p-4 shadow-xl flex items-start justify-between gap-3 text-slate-900 dark:text-slate-100">
            <div className="p-2 bg-amber-100 dark:bg-amber-950/60 rounded-xl text-amber-600 dark:text-amber-400 flex-shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <LayerBadge layer={currentBanner.layer} />
                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  {currentBanner.title}
                </h4>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                {currentBanner.reason}
              </p>
              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={onActionClick}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-extrabold transition-all cursor-pointer shadow-sm"
                >
                  {currentBanner.actionCta}
                </button>
                <button
                  type="button"
                  onClick={clearBanner}
                  className="px-2.5 py-1.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-300 dark:hover:bg-slate-700 transition-all cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={clearBanner}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 2. Blocking Modal Dialog for Critical System Errors */}
      {currentError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative space-y-5 animate-in zoom-in-95 duration-200">
            {/* Modal Top Row */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 rounded-2xl flex-shrink-0">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div>
                  <LayerBadge layer={currentError.layer} />
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight mt-1">
                    {currentError.title}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={clearError}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Structured Explanation Card */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl space-y-3">
              <div>
                <span className="text-[10px] font-black tracking-widest uppercase text-slate-400 dark:text-slate-500">
                  Root Cause Analysis
                </span>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-medium leading-relaxed mt-0.5">
                  {currentError.reason}
                </p>
              </div>

              {currentError.rawDetails && (
                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/80">
                  <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                    System Code: {currentError.code || 'ERR_GENERIC'}
                  </span>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={onActionClick}
                className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl transition-all shadow-md active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{currentError.actionCta}</span>
              </button>

              {currentError.secondaryCta && (
                <button
                  type="button"
                  onClick={onActionClick}
                  className="w-full py-3 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl transition-all text-center cursor-pointer"
                >
                  {currentError.secondaryCta}
                </button>
              )}

              <button
                type="button"
                onClick={clearError}
                className="w-full py-2 text-center text-xs text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 font-medium transition-colors"
              >
                Cancel & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
