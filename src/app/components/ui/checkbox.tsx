"use client";

import * as React from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { CheckIcon } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { motion } from "motion/react";

import { cn } from "./utils";

const checkboxVariants = cva(
  "peer inline-flex items-center justify-center shrink-0 rounded-lg border border-gray-300 dark:border-gray-700 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer select-none shadow-xs",
  {
    variants: {
      variant: {
        default:
          "bg-white dark:bg-gray-800 data-[state=checked]:bg-emerald-600 data-[state=checked]:text-white data-[state=checked]:border-emerald-600 dark:data-[state=checked]:bg-emerald-600 dark:data-[state=checked]:border-emerald-600",
        accent:
          "bg-white dark:bg-gray-800 data-[state=checked]:bg-gradient-to-tr data-[state=checked]:from-emerald-500 data-[state=checked]:to-teal-500 data-[state=checked]:text-white data-[state=checked]:border-emerald-500 shadow-emerald-500/20 shadow-sm",
      },
      size: {
        default: "size-5 rounded-lg",
        sm: "size-4 rounded-md",
        lg: "size-6 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface CheckboxProps
  extends React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>,
    VariantProps<typeof checkboxVariants> {}

const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  CheckboxProps
>(({ className, variant, size, ...props }, ref) => {
  return (
    <motion.div
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className="inline-flex items-center justify-center"
    >
      <CheckboxPrimitive.Root
        ref={ref}
        data-slot="checkbox"
        className={cn(checkboxVariants({ variant, size, className }))}
        {...props}
      >
        <CheckboxPrimitive.Indicator
          data-slot="checkbox-indicator"
          className="flex items-center justify-center text-current"
        >
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
          >
            <CheckIcon
              className={cn(
                size === "sm" ? "size-3" : size === "lg" ? "size-4" : "size-3.5",
                "stroke-[3]"
              )}
            />
          </motion.div>
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
    </motion.div>
  );
});

Checkbox.displayName = "Checkbox";

export { Checkbox, checkboxVariants };
