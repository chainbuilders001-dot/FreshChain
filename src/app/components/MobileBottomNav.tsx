import React from 'react';
import { Store, Compass, PackageCheck, ShoppingCart } from 'lucide-react';

interface MobileBottomNavProps {
  currentPath: string;
  cartCount: number;
  isCartOpen: boolean;
  isOrdersOpen: boolean;
  onNavigate: (path: string) => void;
  onOpenCart: () => void;
  onOpenOrders: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentPath,
  cartCount,
  isCartOpen,
  isOrdersOpen,
  onNavigate,
  onOpenCart,
  onOpenOrders,
}) => {
  const isMarket = currentPath === '/consumer' || currentPath === '/consumer/' || currentPath === '/consumer/market';
  const isExplore = currentPath === '/consumer/explore';
  const isOrders = currentPath === '/consumer/orders' || (isOrdersOpen && !isCartOpen);
  const isCart = currentPath === '/consumer/cart' || isCartOpen;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-t border-gray-200 dark:border-gray-800 px-2 py-1 shadow-lg">
      <div className="grid grid-cols-4 items-center justify-between text-center max-w-md mx-auto">
        {/* Tab 1: Market */}
        <button
          onClick={() => {
            onNavigate('/consumer');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          type="button"
          className={`flex flex-col items-center justify-center py-1.5 text-xs font-medium transition-all cursor-pointer ${
            isMarket && !isCartOpen && !isOrdersOpen ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-gray-500 dark:text-gray-400'
          }`}
        >
          <Store className="w-5 h-5 mb-0.5" />
          <span>Market</span>
        </button>

        {/* Tab 2: Explore */}
        <button
          onClick={() => {
            onNavigate('/consumer/explore');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          type="button"
          className={`flex flex-col items-center justify-center py-1.5 text-xs font-medium transition-all cursor-pointer ${
            isExplore && !isCartOpen && !isOrdersOpen ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-gray-500 dark:text-gray-400'
          }`}
        >
          <Compass className="w-5 h-5 mb-0.5 text-gray-500 dark:text-gray-400" />
          <span>Explore</span>
        </button>

        {/* Tab 3: Orders (Active Track & History - Grounded direct touch target) */}
        <button
          onClick={onOpenOrders}
          type="button"
          className={`flex flex-col items-center justify-center py-1.5 text-xs font-medium transition-all cursor-pointer ${
            isOrders ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-gray-500 dark:text-gray-400'
          }`}
        >
          <PackageCheck className="w-5 h-5 mb-0.5" />
          <span>Orders</span>
        </button>

        {/* Tab 4: Cart (Opens Cart Drawer) */}
        <button
          onClick={onOpenCart}
          type="button"
          className={`flex flex-col items-center justify-center py-1.5 text-xs font-medium transition-all cursor-pointer ${
            isCart ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-gray-500 dark:text-gray-400'
          }`}
        >
          <div className="relative flex items-center justify-center">
            <ShoppingCart className="w-5 h-5 mb-0.5" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-emerald-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full border border-emerald-300 min-w-[16px] text-center leading-none shadow-xs">
                {cartCount}
              </span>
            )}
          </div>
          <span>Cart</span>
        </button>
      </div>
    </div>
  );
};
