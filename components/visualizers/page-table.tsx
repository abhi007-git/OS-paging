"use client";

import { motion } from "framer-motion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface PageTableEntry {
  pageNumber: number;
  frameNumber: number;
  valid: boolean;
  dirty?: boolean;
  referenced?: boolean;
}

interface PageTableProps {
  entries: PageTableEntry[];
  highlightedPage?: number;
  maxHeight?: string;
}

export function PageTable({
  entries,
  highlightedPage,
  maxHeight = "300px",
}: PageTableProps) {
  return (
    <div className="rounded-lg border border-glass-border bg-glass/50">
      {/* Header */}
      <div className="grid grid-cols-4 gap-2 border-b border-glass-border bg-muted/30 px-4 py-2 text-xs font-medium text-muted-foreground">
        <span>Page #</span>
        <span>Frame #</span>
        <span>Valid</span>
        <span>Status</span>
      </div>

      {/* Entries */}
      <ScrollArea style={{ maxHeight }} className="p-2">
        <div className="space-y-1">
          {entries.map((entry, index) => {
            const isHighlighted = highlightedPage === entry.pageNumber;

            return (
              <motion.div
                key={entry.pageNumber}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.03 }}
                className={cn(
                  "relative grid grid-cols-4 gap-2 rounded-md px-4 py-2 text-sm transition-all",
                  isHighlighted
                    ? "bg-electric-blue/20 text-electric-blue"
                    : "bg-transparent hover:bg-muted/30"
                )}
              >
                {isHighlighted && (
                  <motion.div
                    layoutId="highlight"
                    className="absolute inset-0 rounded-md border border-electric-blue/50"
                    style={{
                      boxShadow: "0 0 15px rgba(59, 130, 246, 0.4)",
                    }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <span className="relative font-mono">
                  {entry.pageNumber.toString().padStart(2, "0")}
                </span>
                <span className="relative font-mono">
                  {entry.valid ? entry.frameNumber.toString().padStart(2, "0") : "—"}
                </span>
                <span className="relative">
                  <span
                    className={cn(
                      "inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold",
                      entry.valid
                        ? "bg-success/20 text-success"
                        : "bg-destructive/20 text-destructive"
                    )}
                  >
                    {entry.valid ? "1" : "0"}
                  </span>
                </span>
                <span className="relative flex gap-1">
                  {entry.dirty && (
                    <span className="rounded bg-warning/20 px-1.5 py-0.5 text-xs text-warning">
                      D
                    </span>
                  )}
                  {entry.referenced && (
                    <span className="rounded bg-neon-purple/20 px-1.5 py-0.5 text-xs text-neon-purple">
                      R
                    </span>
                  )}
                </span>
              </motion.div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
