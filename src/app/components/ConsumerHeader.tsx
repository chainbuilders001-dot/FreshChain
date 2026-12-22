import React from 'react';
import { Search, ShoppingBag, Truck } from 'lucide-react';
import { AnimatedBell } from './ui/AnimateIcon';

interface ConsumerHeaderProps {
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
  onNavigate: (path: string) => void;
  onOpenTrackOrder: () => void;
  onOpenCart: () => void;
  onOpenNotifications: () => void;
  cartCount: number;
  initials: string;
  avatarUrl?: string;
}

export const ConsumerHeader: React.FC<ConsumerHeaderProps> = ({
  searchQuery = '',
  setSearchQuery,
  onNavigate,
  onOpenTrackOrder,
  onOpenCart,
  onOpenNotifications,
  cartCount,
  initials,
  avatarUrl,
}) => {
  return (
    <header className="bg-blue-700 dark:bg-blue-900 text-white sticky top-0 z-40 shadow-md">
      <div className="max-w-7xl mx-auto px-3 py-2 sm:px-4 sm:py-3.5">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 cursor-pointer" onClick={() => onNavigate('/consumer')}>
            <div className="w-7 h-7 sm:w-8 sm:h-8 bg-blue-600 dark:bg-blue-800 rounded-lg flex items-center justify-center">
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
            </div>
            <span className="font-bold text-sm sm:text-base tracking-tight">FreshChain Market</span>
          </div>

          {setSearchQuery && (
            <div className="hidden md:flex flex-1 max-w-md mx-6 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-300" />
              <input 
                value={searchQuery} 
                onChange={e => setSearchQuery(e.target.value)} 
                placeholder="Search produce, farmers..." 
                className="w-full bg-blue-600/50 dark:bg-blue-800/50 border border-blue-500 text-white placeholder-blue-300 pl-9 pr-4 py-2 rounded-xl text-sm focus:outline-none focus:bg-blue-600" 
              />
            </div>
          )}

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Desktop Only Track Order Button */}
            <button
              onClick={onOpenTrackOrder}
              type="button"
              className="hidden md:inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-medium px-4 py-2 rounded-full text-sm transition-all shadow-xs cursor-pointer"
            >
              <Truck className="w-4 h-4" />
              <span>Track Order</span>
            </button>

            {/* Desktop Cart Button */}
            <button 
              onClick={onOpenCart} 
              type="button"
              className="hidden md:flex relative p-2 hover:bg-blue-600 rounded-lg transition-all cursor-pointer"
              title="Shopping Cart"
            >
              <ShoppingBag className="w-6 h-6" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-orange-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Notifications Bell Button */}
            <button 
              onClick={onOpenNotifications}
              type="button"
              className="relative p-2 hover:bg-blue-600 rounded-lg transition-all cursor-pointer"
              title="Notifications"
            >
              <AnimatedBell animateOnHover className="w-5 h-5 text-white" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-blue-700 animate-pulse" />
            </button>

            {/* User Profile Avatar Button */}
            <button 
              onClick={() => onNavigate('/consumer/profile')} 
              type="button"
              className="w-9 h-9 bg-blue-500 dark:bg-blue-700 rounded-full flex items-center justify-center text-white text-xs font-bold font-sans overflow-hidden border border-blue-400/30 hover:scale-105 transition-all cursor-pointer" 
              title="My Profile"
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt="Consumer Avatar" className="w-full h-full object-cover" />
              ) : (
                initials
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
