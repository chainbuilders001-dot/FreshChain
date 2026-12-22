"use client";

import * as React from "react";
import * as ProgressPrimitive from "@radix-ui/react-progress";
import { motion, useSpring, useTransform } from "motion/react";

import { cn } from "./utils";

interface ProgressContextValue {
  value: number;
  max: number;
}

const ProgressContext = React.createContext<ProgressContextValue>({
  value: 0,
  max: 100,
});

export interface ProgressProps
  extends React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> {
  value?: number;
  max?: number;
}

function Progress({
  className,
  value = 0,
  max = 100,
  children,
  ...props
}: ProgressProps) {
  return (
    <ProgressContext.Provider value={{ value, max }}>
      <ProgressPrimitive.Root
        data-slot="progress"
        value={value}
        max={max}
        className={cn("w-full space-y-2", className)}
        {...props}
      >
        {children ? (
          children
        ) : (
          <ProgressTrack />
        )}
      </ProgressPrimitive.Root>
    </ProgressContext.Provider>
  );
}

function ProgressLabel({
  className,
  children,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="progress-label"
      className={cn("text-xs font-semibold text-gray-700 dark:text-gray-300", className)}
      {...props}
    >
      {children}
    </span>
  );
}

export interface ProgressValueProps extends React.ComponentProps<"span"> {
  transition?: { stiffness?: number; damping?: number };
}

function ProgressValue({
  className,
  transition = { stiffness: 80, damping: 20 },
  ...props
}: ProgressValueProps) {
  const { value, max } = React.useContext(ProgressContext);
  const percentage = Math.round((Math.min(Math.max(value, 0), max) / max) * 100);

  const spring = useSpring(percentage, transition);
  const [displayValue, setDisplayValue] = React.useState(percentage);

  React.useEffect(() => {
    spring.set(percentage);
  }, [percentage, spring]);

  React.useEffect(() => {
    return spring.on("change", (latest) => {
      setDisplayValue(Math.round(latest));
    });
  }, [spring]);

  return (
    <span
      data-slot="progress-value"
      className={cn("text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400", className)}
      {...props}
    >
      {displayValue}%
    </span>
  );
}

function ProgressTrack({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const { value, max } = React.useContext(ProgressContext);
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  return (
    <div
      data-slot="progress-track"
      className={cn(
        "relative h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200/60 dark:border-gray-700/60",
        className
      )}
      {...props}
    >
      <motion.div
        data-slot="progress-indicator"
        className="h-full bg-gradient-to-r from-emerald-600 to-teal-500 rounded-full"
        initial={{ width: 0 }}
        animate={{ width: `${percentage}%` }}
        transition={{ type: "spring", stiffness: 100, damping: 20 }}
      />
    </div>
  );
}

export { Progress, ProgressLabel, ProgressValue, ProgressTrack };
