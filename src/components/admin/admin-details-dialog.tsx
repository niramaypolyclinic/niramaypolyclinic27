"use client";

import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface DetailBadge {
  label: string;
  variant?: "default" | "secondary" | "destructive" | "outline";
}

export interface DetailField {
  label: string;
  value: ReactNode;
  fullWidth?: boolean;
}

export function AdminDetailsDialog({
  open,
  onOpenChange,
  title,
  subtitle,
  badges,
  fields,
  extra,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  badges?: DetailBadge[];
  fields: DetailField[];
  extra?: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl p-5 sm:p-6">
        <DialogHeader className="space-y-1.5 text-left pr-6">
          <DialogTitle className="text-lg font-bold text-clinic-navy">
            {title}
          </DialogTitle>
          {subtitle && (
            <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
              {subtitle}
            </DialogDescription>
          )}
          {badges && badges.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {badges.map((b, idx) => (
                <Badge key={`${b.label}-${idx}`} variant={b.variant ?? "secondary"}>
                  {b.label}
                </Badge>
              ))}
            </div>
          )}
        </DialogHeader>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {fields.map((field) => (
            <div
              key={field.label}
              className={`rounded-xl border border-border/70 bg-clinic-bg/60 p-3 ${
                field.fullWidth ? "sm:col-span-2" : ""
              }`}
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {field.label}
              </div>
              <div className="mt-1 text-sm font-medium text-clinic-navy break-words">
                {field.value || "—"}
              </div>
            </div>
          ))}
        </div>

        {extra && <div className="space-y-3">{extra}</div>}

        <DialogFooter className="pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
