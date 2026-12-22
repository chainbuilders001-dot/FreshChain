"use client";

import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { motion } from "motion/react";

import { cn } from "./utils";

function Tabs({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex flex-col gap-2 w-full", className)}
      {...props}
    />
  );
}

function TabsList({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        "inline-flex h-11 items-center justify-start rounded-2xl bg-gray-100 dark:bg-gray-800/80 p-1 text-gray-500 dark:text-gray-400 gap-1 overflow-x-auto max-w-full",
        className
      )}
      {...props}
    />
  );
}

export interface TabsTabProps
  extends React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> {
  value: string;
}

const TabsTab = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  TabsTabProps
>(({ className, value, children, ...props }, ref) => {
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      value={value}
      data-slot="tabs-tab"
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-xl px-3.5 py-1.5 text-sm font-semibold transition-all outline-none disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 data-[state=active]:bg-white dark:data-[state=active]:bg-gray-900 data-[state=active]:text-emerald-600 dark:data-[state=active]:text-emerald-400 data-[state=active]:shadow-sm border border-transparent data-[state=active]:border-gray-200/80 dark:data-[state=active]:border-gray-700/80",
        className
      )}
      {...props}
    >
      {children}
    </TabsPrimitive.Trigger>
  );
});
TabsTab.displayName = "TabsTab";

const TabsTrigger = TabsTab;

export interface TabsPanelsProps
  extends Omit<React.ComponentProps<"div">, "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart"> {
  mode?: "auto-height" | "layout";
  transition?: Record<string, any>;
}

function TabsPanels({
  className,
  children,
  mode = "auto-height",
  transition = { type: "spring", stiffness: 200, damping: 25 },
  ...props
}: TabsPanelsProps) {
  return (
    <motion.div
      data-slot="tabs-panels"
      layout={mode === "layout"}
      transition={transition}
      className={cn("relative w-full overflow-hidden", className)}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export interface TabsPanelProps
  extends React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content> {
  transition?: Record<string, any>;
}

const TabsPanel = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  TabsPanelProps
>(
  (
    {
      className,
      value,
      transition = { duration: 0.3, ease: "easeInOut" },
      children,
      ...props
    },
    ref
  ) => {
    return (
      <TabsPrimitive.Content
        ref={ref}
        value={value}
        data-slot="tabs-panel"
        className={cn("focus-visible:outline-none w-full", className)}
        {...props}
      >
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={transition}
        >
          {children}
        </motion.div>
      </TabsPrimitive.Content>
    );
  }
);
TabsPanel.displayName = "TabsPanel";

const TabsContent = TabsPanel;

export { Tabs, TabsList, TabsTab, TabsTrigger, TabsPanels, TabsPanel, TabsContent };
