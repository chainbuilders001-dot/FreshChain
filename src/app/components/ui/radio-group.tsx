"use client";

import * as React from "react";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { CircleIcon } from "lucide-react";
import { motion } from "motion/react";

import { cn } from "./utils";

function RadioGroup({
  className,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return (
    <RadioGroupPrimitive.Root
      data-slot="radio-group"
      className={cn("grid gap-3", className)}
      {...props}
    />
  );
}

export interface RadioProps
  extends React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item> {
  hoverScale?: number;
  tapScale?: number;
}

const Radio = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  RadioProps
>(({ className, hoverScale = 1.06, tapScale = 0.94, ...props }, ref) => {
  return (
    <motion.div
      whileHover={{ scale: hoverScale }}
      whileTap={{ scale: tapScale }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className="inline-flex items-center justify-center shrink-0"
    >
      <RadioGroupPrimitive.Item
        ref={ref}
        data-slot="radio"
        className={cn(
          "aspect-square size-5 shrink-0 rounded-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-emerald-600 shadow-xs transition-all outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-emerald-600 dark:data-[state=checked]:border-emerald-500 cursor-pointer select-none relative flex items-center justify-center",
          className
        )}
        {...props}
      >
        <RadioGroupPrimitive.Indicator
          data-slot="radio-indicator"
          className="flex items-center justify-center"
        >
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 28 }}
          >
            <CircleIcon className="fill-emerald-600 text-emerald-600 dark:fill-emerald-500 dark:text-emerald-500 size-2.5" />
          </motion.div>
        </RadioGroupPrimitive.Indicator>
      </RadioGroupPrimitive.Item>
    </motion.div>
  );
});

Radio.displayName = "Radio";

const RadioGroupItem = Radio;

export { RadioGroup, Radio, RadioGroupItem };
