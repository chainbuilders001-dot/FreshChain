"use client";

import * as React from "react";
import { motion, type HTMLMotionProps } from "motion/react";
import { X, Bell, Loader2, type LucideProps } from "lucide-react";
import { cn } from "./utils";

export interface AnimateIconProps {
  children: React.ReactNode;
  animateOnHover?: boolean;
  className?: string;
}

export function AnimateIcon({
  children,
  animateOnHover = false,
  className,
}: AnimateIconProps) {
  return (
    <motion.span
      className={cn("inline-flex items-center justify-center shrink-0", className)}
      whileHover={animateOnHover ? { scale: 1.15, rotate: 5 } : undefined}
      whileTap={animateOnHover ? { scale: 0.9 } : undefined}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
    >
      {children}
    </motion.span>
  );
}

export interface IconProps extends LucideProps {
  animateOnHover?: boolean;
}

export function AnimatedX({ animateOnHover = false, className, ...props }: IconProps) {
  return (
    <motion.span
      className="inline-flex items-center justify-center shrink-0"
      whileHover={animateOnHover ? { rotate: 90, scale: 1.15 } : undefined}
      whileTap={animateOnHover ? { scale: 0.85 } : undefined}
      transition={{ type: "spring", stiffness: 350, damping: 20 }}
    >
      <X className={cn("size-5", className)} {...props} />
    </motion.span>
  );
}

export function AnimatedBell({ animateOnHover = false, className, ...props }: IconProps) {
  return (
    <motion.span
      className="inline-flex items-center justify-center shrink-0"
      whileHover={
        animateOnHover
          ? {
              rotate: [0, -15, 15, -10, 10, 0],
              scale: 1.12,
            }
          : undefined
      }
      whileTap={animateOnHover ? { scale: 0.9 } : undefined}
      transition={{ duration: 0.5, ease: "easeInOut" }}
    >
      <Bell className={cn("size-5", className)} {...props} />
    </motion.span>
  );
}

export function AnimatedLoader({ animateOnHover = false, className, ...props }: IconProps) {
  return (
    <motion.span
      className="inline-flex items-center justify-center shrink-0"
      animate={{ rotate: 360 }}
      transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
      whileHover={animateOnHover ? { scale: 1.2 } : undefined}
    >
      <Loader2 className={cn("size-5", className)} {...props} />
    </motion.span>
  );
}
