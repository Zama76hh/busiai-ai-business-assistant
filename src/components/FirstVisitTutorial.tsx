import { useEffect, useState } from "react";
import { BookOpen, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const steps = [
  {
    title: "Set up your shop",
    body: "Choose your business type, add your location and PayShap number, then switch your shop between open and closed from the dashboard.",
  },
  {
    title: "Add what you sell",
    body: "Add each product or service with its price in the Menu section. busiAI uses these details when it answers customer questions.",
  },
  {
    title: "Share your shop",
    body: "Use your shop link or QR code so customers can open your page, see your offers and start a chat without needing an account.",
  },
  {
    title: "Answer customer chats",
    body: "New messages appear in Customer chats. Reply there whenever you want to take over from the AI and speak directly with a customer.",
  },
  {
    title: "Follow orders and receipts",
    body: "The Orders section shows what customers ordered, totals and payment status. Your dashboard also keeps digital receipts for customer orders.",
  },
  {
    title: "Use your AI tools",
    body: "Try Write a reply for me for a quick answer, check your reply and sales stats, and choose a plan that fits your shop. Your paid-plan trial lasts 30 days.",
  },
];

export function FirstVisitTutorial({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const storageKey = `busiai-guide-complete:${userId}`;
  const step = steps[stepIndex] ?? steps[0]!;

  useEffect(() => {
    try {
      setOpen(window.localStorage.getItem(storageKey) !== "yes");
    } catch {
      setOpen(true);
    }
  }, [storageKey]);

  function finish() {
    try {
      window.localStorage.setItem(storageKey, "yes");
    } catch {
      // The guide stays usable if this browser blocks saved preferences.
    }
    setOpen(false);
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setStepIndex(0);
          setOpen(true);
        }}
      >
        <BookOpen />
        Take a tour
      </Button>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (nextOpen) setOpen(true);
          else finish();
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl sm:max-w-lg">
          <DialogHeader>
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
              Step {stepIndex + 1} of {steps.length}
            </p>
            <DialogTitle className="text-2xl font-extrabold">{step.title}</DialogTitle>
            <DialogDescription className="text-sm leading-6">{step.body}</DialogDescription>
          </DialogHeader>
          <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div
              className="h-full rounded-full bg-primary transition-[width]"
              style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }}
            />
          </div>
          <DialogFooter className="flex-row items-center justify-between gap-2 sm:justify-between">
            <Button variant="ghost" onClick={finish}>
              Skip tour
            </Button>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setStepIndex((current) => Math.max(0, current - 1))}
                disabled={stepIndex === 0}
              >
                <ChevronLeft />
                Back
              </Button>
              {stepIndex < steps.length - 1 ? (
                <Button onClick={() => setStepIndex((current) => Math.min(steps.length - 1, current + 1))}>
                  Next
                  <ChevronRight />
                </Button>
              ) : (
                <Button onClick={finish}>
                  <Check />
                  Finish
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}