import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { cn } from './utils';

export interface PsychologicalProgressBarProps {
  isLoading?: boolean;
  actualProgress?: number; // 0 to 100 if controlled
  onComplete?: () => void;
  className?: string;
  label?: string;
  sublabel?: string;
}

export const PsychologicalProgressBar: React.FC<PsychologicalProgressBarProps> = ({
  isLoading = true,
  actualProgress,
  onComplete,
  className,
  label = 'Uploading File...',
  sublabel = 'Perceived speed ease-out curve active'
}) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isLoading) {
      setProgress(100);
      if (onComplete) onComplete();
      return;
    }

    if (actualProgress !== undefined) {
      setProgress(actualProgress);
      return;
    }

    // Psychological ease-out curve:
    // Step 1: Rapid spurt from 0 to 75 in ~300ms
    const timer1 = setTimeout(() => {
      setProgress(75);
    }, 150);

    // Step 2: Gentle slow crawl from 75 to 92
    const timer2 = setTimeout(() => {
      setProgress(88);
    }, 600);

    // Step 3: Nearly finished 95
    const timer3 = setTimeout(() => {
      setProgress(96);
    }, 1200);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, [isLoading, actualProgress, onComplete]);

  return (
    <div className={cn("w-full space-y-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 rounded-xl shadow-xs", className)}>
      <div className="flex justify-between items-center text-xs font-semibold">
        <span className="text-gray-800 dark:text-gray-200">{label}</span>
        <span className="font-mono text-emerald-600 dark:text-emerald-400 font-extrabold">{Math.round(progress)}%</span>
      </div>

      <div className="relative w-full h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 rounded-full shadow-xs"
          initial={{ width: '0%' }}
          animate={{ width: `${progress}%` }}
          transition={{
            duration: progress <= 75 ? 0.3 : 0.8,
            ease: [0.16, 1, 0.3, 1] // Ease-out cubic curve
          }}
        />
      </div>

      {sublabel && (
        <p className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center justify-between">
          <span>{sublabel}</span>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">⚡ Fast-Start Active</span>
        </p>
      )}
    </div>
  );
};
