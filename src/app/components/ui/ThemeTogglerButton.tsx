import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../../lib/utils';

export type ThemeMode = 'light' | 'dark' | 'system';
export type TogglerVariant = 'default' | 'accent' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
export type TogglerSize = 'default' | 'sm' | 'lg';
export type TogglerDirection = 'btt' | 'ttb' | 'ltr' | 'rtl';

export interface ThemeTogglerButtonProps extends Omit<React.ComponentProps<'button'>, 'onChange'> {
  variant?: TogglerVariant;
  size?: TogglerSize;
  modes?: ThemeMode[];
  direction?: TogglerDirection;
  onImmediateChange?: (theme: ThemeMode) => void;
  showLabel?: boolean;
}

const variantClasses: Record<TogglerVariant, string> = {
  default: 'bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-500 dark:hover:bg-emerald-600 shadow-sm transition-colors active:scale-95',
  accent: 'bg-indigo-600 hover:bg-indigo-700 text-white dark:bg-indigo-500 dark:hover:bg-indigo-600 shadow-sm transition-colors active:scale-95',
  destructive: 'bg-red-600 hover:bg-red-700 text-white shadow-sm transition-colors active:scale-95',
  outline: 'border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors active:scale-95',
  secondary: 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors active:scale-95',
  ghost: 'bg-transparent hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200 transition-colors active:scale-95',
  link: 'bg-transparent text-emerald-600 dark:text-emerald-400 underline-offset-4 hover:underline',
};

const sizeClasses: Record<TogglerSize, string> = {
  sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-lg',
  default: 'h-9 px-3 text-xs font-bold gap-2 rounded-xl',
  lg: 'h-11 px-4 text-sm font-extrabold gap-2.5 rounded-2xl',
};

const iconSizes: Record<TogglerSize, string> = {
  sm: 'w-3.5 h-3.5',
  default: 'w-4 h-4',
  lg: 'w-5 h-5',
};

export const ThemeTogglerButton: React.FC<ThemeTogglerButtonProps> = ({
  variant = 'default',
  size = 'default',
  modes = ['light', 'dark'],
  direction = 'ltr',
  onImmediateChange,
  showLabel = false,
  className,
  children,
  onClick,
  ...props
}) => {
  const { isDark, toggleDark, t } = useTheme();
  const buttonRef = useRef<HTMLButtonElement>(null);

  const [systemMode, setSystemMode] = React.useState<ThemeMode | null>(null);
  const activeMode: ThemeMode = systemMode || (isDark ? 'dark' : 'light');

  const getNextMode = (): ThemeMode => {
    if (!modes || modes.length === 0) return isDark ? 'light' : 'dark';
    const currentIndex = modes.indexOf(activeMode);
    if (currentIndex === -1) return modes[0];
    return modes[(currentIndex + 1) % modes.length];
  };

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextMode = getNextMode();

    if (onImmediateChange) {
      onImmediateChange(nextMode);
    }

    if (nextMode === 'system') {
      setSystemMode('system');
    } else {
      setSystemMode(null);
    }

    // View Transitions API circular reveal animation if supported
    const isAppearanceTransition =
      typeof document !== 'undefined' &&
      'startViewTransition' in document &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isAppearanceTransition) {
      const rect = buttonRef.current?.getBoundingClientRect() || e.currentTarget.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const transition = (document as any).startViewTransition(() => {
        toggleDark();
      });

      transition.ready.then(() => {
        const clipPath = [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${endRadius}px at ${x}px ${y}px)`,
        ];
        document.documentElement.animate(
          {
            clipPath: isDark ? [...clipPath].reverse() : clipPath,
          },
          {
            duration: 400,
            easing: 'ease-out',
            pseudoElement: isDark
              ? '::view-transition-old(root)'
              : '::view-transition-new(root)',
          }
        );
      });
    } else {
      toggleDark();
    }

    if (onClick) {
      onClick(e);
    }
  };

  // Directional motion variants
  const getVariants = () => {
    switch (direction) {
      case 'rtl':
        return {
          initial: { x: 12, opacity: 0, scale: 0.6, rotate: 45 },
          animate: { x: 0, opacity: 1, scale: 1, rotate: 0 },
          exit: { x: -12, opacity: 0, scale: 0.6, rotate: -45 },
        };
      case 'ttb':
        return {
          initial: { y: -12, opacity: 0, scale: 0.6, rotate: -45 },
          animate: { y: 0, opacity: 1, scale: 1, rotate: 0 },
          exit: { y: 12, opacity: 0, scale: 0.6, rotate: 45 },
        };
      case 'btt':
        return {
          initial: { y: 12, opacity: 0, scale: 0.6, rotate: 45 },
          animate: { y: 0, opacity: 1, scale: 1, rotate: 0 },
          exit: { y: -12, opacity: 0, scale: 0.6, rotate: -45 },
        };
      case 'ltr':
      default:
        return {
          initial: { x: -12, opacity: 0, scale: 0.6, rotate: -45 },
          animate: { x: 0, opacity: 1, scale: 1, rotate: 0 },
          exit: { x: 12, opacity: 0, scale: 0.6, rotate: 45 },
        };
    }
  };

  const motionVariants = getVariants();

  const renderIcon = () => {
    if (activeMode === 'dark') {
      return <Moon className={iconSizes[size]} />;
    }
    if (activeMode === 'system') {
      return <Monitor className={iconSizes[size]} />;
    }
    return <Sun className={iconSizes[size]} />;
  };

  const getModeLabel = () => {
    if (activeMode === 'dark') return t("Switch to Light");
    if (activeMode === 'light') return t("Switch to Dark");
    return t("System Theme");
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={handleToggle}
      className={cn(
        'inline-flex items-center justify-center cursor-pointer select-none font-medium outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 overflow-hidden',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      aria-label={`Switch theme (current: ${activeMode})`}
      {...props}
    >
      <div className="relative flex items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeMode}
            initial={motionVariants.initial}
            animate={motionVariants.animate}
            exit={motionVariants.exit}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="flex items-center justify-center"
          >
            {renderIcon()}
          </motion.div>
        </AnimatePresence>
      </div>

      {showLabel && (
        <span className="whitespace-nowrap">
          {children || getModeLabel()}
        </span>
      )}

      {!showLabel && children && (
        <span className="whitespace-nowrap">
          {children}
        </span>
      )}
    </button>
  );
};
