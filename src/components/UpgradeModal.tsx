import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PAYSTACK_LINKS } from "@/lib/plans";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lostMoneyText: string;
}

export function UpgradeModal({ open, onOpenChange, lostMoneyText }: Props) {
  const [choice, setChoice] = useState<"hustler" | "growth">("growth");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl font-extrabold">You've used all 50 free replies</DialogTitle>
          <DialogDescription>{lostMoneyText}</DialogDescription>
        </DialogHeader>

        <div className="mt-2 space-y-3">
          <button
            type="button"
            onClick={() => setChoice("hustler")}
            className={cn(
              "w-full rounded-2xl border-2 p-4 text-left transition-colors",
              choice === "hustler" ? "border-primary bg-primary/5" : "border-border hover:border-primary/40",
            )}
          >
            <p className="font-bold">Small shop?</p>
            <p className="text-sm text-muted-foreground">R100/month gets you 400 replies</p>
          </button>
          <button
            type="button"
            onClick={() => setChoice("growth")}
            className={cn(
              "relative w-full rounded-2xl border-2 p-4 text-left transition-colors",
              choice === "growth" ? "border-primary bg-primary/5 shadow-glow" : "border-border hover:border-primary/40",
            )}
          >
            <span className="absolute -top-2.5 right-4 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">
              Best value
            </span>
            <p className="font-bold">Busy shop?</p>
            <p className="text-sm text-muted-foreground">R199 = 1,200 replies — 3× more for R99 extra</p>
          </button>
        </div>

        <div className="mt-4 grid gap-2">
          {choice === "growth" ? (
            <Button asChild variant="plan-solid" size="xl">
              <a href={PAYSTACK_LINKS.growth} target="_blank" rel="noreferrer">
                Get Growth — R199/month
              </a>
            </Button>
          ) : (
            <Button asChild variant="plan-outline" size="lg">
              <a href={PAYSTACK_LINKS.hustler} target="_blank" rel="noreferrer">
                Get Hustler — R100/month
              </a>
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            Not now
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
