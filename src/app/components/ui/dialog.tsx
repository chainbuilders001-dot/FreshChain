"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { motion } from "motion/react";

import { cn } from "./utils";

export type DialogDirection = "top" | "bottom" | "left" | "right";

function Dialog({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogBackdrop({
  className,
  transition = { duration: 0.2, ease: "easeInOut" },
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay> & { transition?: Record<string, any> }) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-backdrop"
      className={cn(
        "fixed inset-0 z-50 bg-black/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
        className
      )}
      {...props}
    />
  );
}

const getDirectionVariants = (from: DialogDirection = "top") => {
  switch (from) {
    case "bottom":
      return {
        initial: { y: 60, opacity: 0, scale: 0.95 },
        animate: { y: 0, opacity: 1, scale: 1 },
        exit: { y: 60, opacity: 0, scale: 0.95 },
      };
    case "left":
      return {
        initial: { x: -60, opacity: 0, scale: 0.95 },
        animate: { x: 0, opacity: 1, scale: 1 },
        exit: { x: -60, opacity: 0, scale: 0.95 },
      };
    case "right":
      return {
        initial: { x: 60, opacity: 0, scale: 0.95 },
        animate: { x: 0, opacity: 1, scale: 1 },
        exit: { x: 0, opacity: 1, scale: 1 },
      };
    case "top":
    default:
      return {
        initial: { y: -60, opacity: 0, scale: 0.95 },
        animate: { y: 0, opacity: 1, scale: 1 },
        exit: { y: -60, opacity: 0, scale: 0.95 },
      };
  }
};

export interface DialogPanelProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  from?: DialogDirection;
  transition?: Record<string, any>;
}

const DialogPanel = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  DialogPanelProps
>(({ className, from = "top", transition = { type: "spring", stiffness: 150, damping: 25 }, children, ...props }, ref) => {
  const variants = getDirectionVariants(from);

  return (
    <DialogPortal>
      <DialogBackdrop />
      <DialogPrimitive.Content
        ref={ref}
        data-slot="dialog-panel"
        asChild
        {...props}
      >
        <motion.div
          initial={variants.initial}
          animate={variants.animate}
          exit={variants.exit}
          transition={transition}
          className={cn(
            "fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-800 text-gray-900 dark:text-gray-100 sm:max-w-lg",
            className
          )}
        >
          {children}
          <DialogPrimitive.Close className="absolute top-4 right-4 rounded-xl p-1.5 opacity-70 hover:opacity-100 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all cursor-pointer">
            <X className="w-4 h-4 text-gray-500 dark:text-gray-400" />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        </motion.div>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});
DialogPanel.displayName = "DialogPanel";

function DialogContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogBackdrop />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 shadow-2xl duration-200 sm:max-w-lg",
          className
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close className="absolute top-4 right-4 rounded-xl p-1.5 opacity-70 hover:opacity-100 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all cursor-pointer">
          <X className="w-4 h-4 text-gray-500 dark:text-gray-400" />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-1.5 text-center sm:text-left", className)}
      {...props}
    />
  );
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end mt-2",
        className
      )}
      {...props}
    />
  );
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-lg font-bold text-gray-900 dark:text-gray-100", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-xs text-gray-500 dark:text-gray-400 leading-relaxed", className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogTrigger,
  DialogPortal,
  DialogClose,
  DialogBackdrop,
  DialogPanel,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
