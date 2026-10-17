"use client";

import * as React from "react";
import { Landmark, PiggyBank } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StatCard } from "@/components/stat-card";
import { CountUp } from "@/components/count-up";
import { Money } from "@/components/money";

export interface SavedAccountLine {
  id: string;
  name: string;
  bank: string;
  saved: number;
}

/**
 * The "Saved" KPI. Shows the total set aside across the savings / investment
 * accounts you've selected in Settings, and opens a breakdown of each one. You
 * choose which accounts count, so this is never a blanket "all savings" figure.
 */
export function SavedCard({ total, accounts }: { total: number; accounts: SavedAccountLine[] }) {
  const [open, setOpen] = React.useState(false);
  const has = accounts.length > 0;

  const hint = !has
    ? "Pick accounts in Settings"
    : accounts.length === 1
      ? accounts[0].name
      : accounts.map((a) => a.name).join(" + ");

  return (
    <>
      <StatCard
        label="Saved"
        value={<CountUp value={total} cents />}
        hint={hint}
        accent="positive"
        icon={<PiggyBank />}
        iconClassName="bg-positive"
        onClick={() => setOpen(true)}
      />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Money you&apos;ve set aside</DialogTitle>
            <DialogDescription>
              Totals for the savings and investment accounts you selected in Settings. Turn more on or off there.
            </DialogDescription>
          </DialogHeader>

          {!has ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No accounts selected yet. In Settings, turn on &ldquo;Count toward Saved&rdquo; for a savings or
              investment account to see it here.
            </p>
          ) : (
            <div className="space-y-3">
              {accounts.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2 text-sm">
                    <Landmark className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{a.name}</span>
                      <span className="text-xs text-muted-foreground">{a.bank}</span>
                    </span>
                  </span>
                  <Money value={a.saved} cents className="shrink-0 font-medium tnum" />
                </div>
              ))}
            </div>
          )}

          <div className="mt-1 flex items-center justify-between border-t-2 border-border pt-3 text-sm font-semibold">
            <span>Total saved</span>
            <Money value={total} cents className="tnum text-positive" />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
