"use client";

import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GlassCard } from "@/components/glass-card";
import { FlowVisualization } from "@/components/visualizers/flow-visualization";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Dices, Play, RotateCcw, Zap } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface TLBEntry {
  pageNumber: number;
  frameNumber: number;
  valid: boolean;
  lastUsed: number;
}

interface AccessLog {
  address: number;
  pageNumber: number;
  hit: boolean;
  timestamp: number;
}

export function TLBSimulation() {
  const [tlbSize, setTlbSize] = useState(4);
  const [pageSize, setPageSize] = useState(256);
  const [virtualAddress, setVirtualAddress] = useState(1234);
  const [tlb, setTlb] = useState<TLBEntry[]>([]);
  const [accessLog, setAccessLog] = useState<AccessLog[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeStep, setActiveStep] = useState(-1);
  const [currentTlbHit, setCurrentTlbHit] = useState<boolean | undefined>(undefined);
  const [stats, setStats] = useState({ hits: 0, misses: 0 });
  const [accessCount, setAccessCount] = useState(0);
  const [hexInput, setHexInput] = useState(virtualAddress.toString(16).toUpperCase());

  // Initialize TLB
  const initializeTLB = useCallback(() => {
    const entries: TLBEntry[] = [];
    for (let i = 0; i < tlbSize; i++) {
      entries.push({
        pageNumber: -1,
        frameNumber: -1,
        valid: false,
        lastUsed: 0,
      });
    }
    setTlb(entries);
    setAccessLog([]);
    setStats({ hits: 0, misses: 0 });
    setAccessCount(0);
    setActiveStep(-1);
    setCurrentTlbHit(undefined);
  }, [tlbSize]);

  useEffect(() => {
    initializeTLB();
  }, [initializeTLB]);

  const lookupTLB = async () => {
    setIsProcessing(true);
    setCurrentTlbHit(undefined);

    const pageNumber = Math.floor(virtualAddress / pageSize);
    const newAccessCount = accessCount + 1;
    setAccessCount(newAccessCount);

    // Step 1: CPU sends request
    setActiveStep(0);
    await new Promise((r) => setTimeout(r, 600));

    // Step 2: Check TLB
    setActiveStep(1);
    await new Promise((r) => setTimeout(r, 800));

    const tlbEntry = tlb.find(
      (e) => e.valid && e.pageNumber === pageNumber
    );

    if (tlbEntry) {
      // TLB HIT!
      setCurrentTlbHit(true);
      toast.success("TLB Hit!", {
        description: `Page ${pageNumber} found in TLB! Frame: ${tlbEntry.frameNumber}`,
        icon: <Zap className="h-4 w-4" />,
      });

      // Update LRU
      setTlb((prev) =>
        prev.map((e) =>
          e.pageNumber === pageNumber
            ? { ...e, lastUsed: newAccessCount }
            : e
        )
      );

      setStats((prev) => ({ ...prev, hits: prev.hits + 1 }));
      setAccessLog((prev) => [
        { address: virtualAddress, pageNumber, hit: true, timestamp: Date.now() },
        ...prev.slice(0, 19),
      ]);

      // Skip to RAM
      await new Promise((r) => setTimeout(r, 400));
      setActiveStep(3);
      await new Promise((r) => setTimeout(r, 600));
    } else {
      // TLB MISS
      setCurrentTlbHit(false);
      toast.error("TLB Miss!", {
        description: `Page ${pageNumber} not in TLB. Consulting page table...`,
      });

      setStats((prev) => ({ ...prev, misses: prev.misses + 1 }));

      // Step 3: Page Table lookup
      setActiveStep(2);
      await new Promise((r) => setTimeout(r, 800));

      // Add to TLB (LRU replacement)
      const frameNumber = Math.floor(Math.random() * 64);

      setTlb((prev) => {
        const newTlb = [...prev];
        // Find invalid entry or LRU entry
        let replaceIndex = newTlb.findIndex((e) => !e.valid);
        if (replaceIndex === -1) {
          // Find LRU
          replaceIndex = newTlb.reduce(
            (minIdx, entry, idx, arr) =>
              entry.lastUsed < arr[minIdx].lastUsed ? idx : minIdx,
            0
          );
        }
        newTlb[replaceIndex] = {
          pageNumber,
          frameNumber,
          valid: true,
          lastUsed: newAccessCount,
        };
        return newTlb;
      });

      setAccessLog((prev) => [
        { address: virtualAddress, pageNumber, hit: false, timestamp: Date.now() },
        ...prev.slice(0, 19),
      ]);

      // Step 4: RAM access
      setActiveStep(3);
      await new Promise((r) => setTimeout(r, 600));
    }

    setActiveStep(-1);
    setIsProcessing(false);
  };

  const randomizeAddress = () => {
    const addr = Math.floor(Math.random() * 65536);
    setVirtualAddress(addr);
    setHexInput(addr.toString(16).toUpperCase());
  };

  const handleDecimalChange = (val: string) => {
    const dec = parseInt(val) || 0;
    setVirtualAddress(dec);
    setHexInput(dec.toString(16).toUpperCase());
  };

  const handleHexChange = (val: string) => {
    setHexInput(val);
    const dec = parseInt(val, 16);
    if (!isNaN(dec)) {
      setVirtualAddress(dec);
    }
  };

  const runSequence = async () => {
    setIsProcessing(true);

    // Generate a sequence with some locality
    const basePages = Array.from({ length: 3 }, () =>
      Math.floor(Math.random() * 16)
    );

    for (let i = 0; i < 10; i++) {
      const page = basePages[Math.floor(Math.random() * basePages.length)];
      const offset = Math.floor(Math.random() * pageSize);
      const addr = page * pageSize + offset;
      setVirtualAddress(addr);
      await new Promise((r) => setTimeout(r, 100));
      await lookupTLB();
      await new Promise((r) => setTimeout(r, 300));
    }

    setIsProcessing(false);
  };

  const hitRate = stats.hits + stats.misses > 0
    ? (stats.hits / (stats.hits + stats.misses)) * 100
    : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="grid gap-6 lg:grid-cols-2"
    >
      {/* Configuration */}
      <GlassCard className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground">TLB Configuration</h3>
          <p className="text-sm text-muted-foreground">
            Translation Lookaside Buffer settings
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">
              TLB Entries: <span className="font-mono text-neon-purple">{tlbSize}</span>
            </Label>
            <Slider
              value={[tlbSize]}
              onValueChange={([v]) => setTlbSize(v)}
              min={2}
              max={16}
              step={1}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">
              Page Size: <span className="font-mono text-electric-blue">{pageSize}</span> bytes
            </Label>
            <Slider
              value={[Math.log2(pageSize)]}
              onValueChange={([v]) => setPageSize(Math.pow(2, v))}
              min={6}
              max={12}
              step={1}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">
              Virtual Address (Decimal / Hex)
            </Label>
            <div className="flex gap-2">
              <Input
                type="number"
                value={virtualAddress}
                onChange={(e) => handleDecimalChange(e.target.value)}
                className="font-mono bg-input border-glass-border"
              />
              <div className="flex items-center rounded-md bg-input border border-glass-border px-2">
                <span className="text-muted-foreground text-sm pr-1">0x</span>
                <Input
                  type="text"
                  value={hexInput}
                  onChange={(e) => handleHexChange(e.target.value.replace(/^0x/i, ""))}
                  className="font-mono bg-transparent border-0 p-0 h-8 uppercase w-20"
                  placeholder="Hex"
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={randomizeAddress}
                className="shrink-0 border-glass-border hover:bg-neon-purple/20 bg-transparent"
              >
                <Dices className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            onClick={lookupTLB}
            disabled={isProcessing}
            className="flex-1 bg-electric-blue hover:bg-electric-blue/80 text-primary-foreground"
          >
            <Play className="mr-2 h-4 w-4" />
            Lookup
          </Button>
          <Button
            onClick={runSequence}
            disabled={isProcessing}
            variant="outline"
            className="border-neon-purple/50 hover:bg-neon-purple/20 text-neon-purple bg-transparent"
          >
            <Zap className="mr-2 h-4 w-4" />
            Run 10x
          </Button>
          <Button
            variant="outline"
            onClick={initializeTLB}
            className="border-glass-border bg-transparent"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </GlassCard>

      {/* Statistics */}
      <GlassCard className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Statistics</h3>
          <p className="text-sm text-muted-foreground">
            TLB performance metrics
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-lg bg-success/10 border border-success/30 p-3 text-center">
            <p className="text-2xl font-bold text-success">{stats.hits}</p>
            <p className="text-xs text-muted-foreground">Hits</p>
          </div>
          <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-3 text-center">
            <p className="text-2xl font-bold text-destructive">{stats.misses}</p>
            <p className="text-xs text-muted-foreground">Misses</p>
          </div>
          <div className="rounded-lg bg-neon-purple/10 border border-neon-purple/30 p-3 text-center">
            <p className="text-2xl font-bold text-neon-purple">{hitRate.toFixed(1)}%</p>
            <p className="text-xs text-muted-foreground">Hit Rate</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Hit Rate</span>
            <span className="font-mono text-foreground">{hitRate.toFixed(1)}%</span>
          </div>
          <Progress value={hitRate} className="h-2" />
        </div>
      </GlassCard>

      {/* Flow Visualization */}
      <GlassCard className="lg:col-span-2 space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Memory Access Flow</h3>
          <p className="text-sm text-muted-foreground">
            CPU → TLB → Page Table → RAM
          </p>
        </div>
        <FlowVisualization
          steps={["cpu", "tlb", "pagetable", "ram"]}
          activeStep={activeStep}
          tlbHit={currentTlbHit}
        />
      </GlassCard>

      {/* TLB Contents */}
      <GlassCard className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">TLB Contents</h3>
          <p className="text-sm text-muted-foreground">
            Current cache entries (LRU replacement)
          </p>
        </div>

        <div className="space-y-2">
          {tlb.map((entry, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className={cn(
                "flex items-center justify-between rounded-lg border px-4 py-2 transition-all",
                entry.valid
                  ? "border-neon-purple/30 bg-neon-purple/10"
                  : "border-glass-border bg-glass/30"
              )}
            >
              <div className="flex items-center gap-4">
                <span className="text-xs text-muted-foreground">#{index}</span>
                {entry.valid ? (
                  <>
                    <span className="font-mono text-sm">
                      Page <span className="text-electric-blue">{entry.pageNumber}</span>
                    </span>
                    <span className="text-muted-foreground">→</span>
                    <span className="font-mono text-sm">
                      Frame <span className="text-neon-purple">{entry.frameNumber}</span>
                    </span>
                  </>
                ) : (
                  <span className="text-sm text-muted-foreground italic">Empty</span>
                )}
              </div>
              {entry.valid && (
                <span className="text-xs text-muted-foreground">
                  LRU: {entry.lastUsed}
                </span>
              )}
            </motion.div>
          ))}
        </div>
      </GlassCard>

      {/* Access Log */}
      <GlassCard className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Access Log</h3>
          <p className="text-sm text-muted-foreground">
            Recent memory accesses
          </p>
        </div>

        <div className="space-y-1 max-h-64 overflow-y-auto">
          <AnimatePresence mode="popLayout">
            {accessLog.map((log, index) => (
              <motion.div
                key={log.timestamp}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className={cn(
                  "flex items-center justify-between rounded px-3 py-2 text-sm",
                  log.hit ? "bg-success/10" : "bg-destructive/10"
                )}
              >
                <span className="font-mono text-foreground">
                  0x{log.address.toString(16).toUpperCase().padStart(4, "0")}
                </span>
                <span className="text-muted-foreground">
                  Page {log.pageNumber}
                </span>
                <span className={cn(
                  "font-bold text-xs px-2 py-0.5 rounded",
                  log.hit ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"
                )}>
                  {log.hit ? "HIT" : "MISS"}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
          {accessLog.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-8">
              No accesses yet
            </p>
          )}
        </div>
      </GlassCard>
    </motion.div>
  );
}
