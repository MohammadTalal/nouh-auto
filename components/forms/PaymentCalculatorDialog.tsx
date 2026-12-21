"use client";

import type { ComponentProps, ReactNode } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PaymentCalculator } from "./PaymentCalculator";

type Props = {
  defaults: ComponentProps<typeof PaymentCalculator>["defaults"];
  // the opening button's look and text come from the page
  className: string;
  children: ReactNode;
};

// the payment calculator in a popup, opened from a button on the car page
export function PaymentCalculatorDialog({
  defaults,
  className,
  children,
}: Props) {
  return (
    <Dialog>
      <DialogTrigger className={className}>{children}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto p-5 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Payment calculator
          </DialogTitle>
        </DialogHeader>
        <PaymentCalculator defaults={defaults} layout="stacked" />
        <DialogFooter className="-mx-5 -mb-5">
          <DialogClose
            className={cn(
              buttonVariants({ variant: "outline" }),
              "btn-plain h-11 px-5",
            )}
          >
            Close
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
