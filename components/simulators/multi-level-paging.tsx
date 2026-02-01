"use client";

import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GlassCard } from "@/components/glass-card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dices, Play, RotateCcw, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Level1Entry {
  index: number;
  valid: boolean;
  level2Index: number;
}

interface Level2Entry {
  index: number;
  pageNumber: number;
  frameNumber: number;
  valid: boolean;
}

export function MultiLevelPagingSimulator() {
  const [addressBits] = useState(16);
  const [level1Bits, setLevel1Bits] = useState(4);
  const [level2Bits, setLevel2Bits] = useState(4);
  const [offsetBits, setOffsetBits] = useState(8);
  const [virtualAddress, setVirtualAddress] = useState(0x1234);
  const [level1Table, setLevel1Table] = useState<Level1Entry[]>([]);
  const [level2Tables, setLevel2Tables] = useState<Map<number, Level2Entry[]>>(new Map());
  const [isTranslating, setIsTranslating] = useState(false);
  const [activeLevel, setActiveLevel] = useState<0 | 1 | 2 | 3>(-1 as 0 | 1 | 2 | 3);
  const [highlightedL1, setHighlightedL1] = useState<number | null>(null);
  const [highlightedL2, setHighlightedL2] = useState<number | null>(null);
  const [translationResult, setTranslationResult] = useState<{
    physicalAddress: number;
    pageFault: boolean;
    level: string;
  } | null>(null);
  const [hexInput, setHexInput] = useState(virtualAddress.toString(16).toUpperCase());

  // Calculate derived values
  const l1Index = (virtualAddress >> (level2Bits + offsetBits)) & ((1 << level1Bits) - 1);
  const l2Index = (virtualAddress >> offsetBits) & ((1 << level2Bits) - 1);
  const offset = virtualAddress & ((1 << offsetBits) - 1);

  // Initialize page tables
  const initializeTables = useCallback(() => {
    const l1Size = 1 << level1Bits;
    const l2Size = 1 << level2Bits;

    const l1: Level1Entry[] = [];
    const l2Map = new Map<number, Level2Entry[]>();

    for (let i = 0; i < l1Size; i++) {
      const valid = Math.random() > 0.3;
      l1.push({
        index: i,
        valid,
        level2Index: valid ? i : -1,
      });

      if (valid) {
        const l2Entries: Level2Entry[] = [];
        for (let j = 0; j < l2Size; j++) {
          const frameValid = Math.random() > 0.3;
          l2Entries.push({
            index: j,
            pageNumber: i * l2Size + j,
            frameNumber: frameValid ? Math.floor(Math.random() * 64) : -1,
            valid: frameValid,
          });
        }
        l2Map.set(i, l2Entries);
      }
    }

    setLevel1Table(l1);
    setLevel2Tables(l2Map);
    setTranslationResult(null);
    setActiveLevel(-1 as 0 | 1 | 2 | 3);
    setHighlightedL1(null);
    setHighlightedL2(null);
  }, [level1Bits, level2Bits]);

  useEffect(() => {
    initializeTables();
  }, [initializeTables]);

  const translateAddress = async () => {
    setIsTranslating(true);
    setTranslationResult(null);

    // Step 1: CPU extracts indices
    setActiveLevel(0);
    await new Promise((r) => setTimeout(r, 800));

    // Step 2: Level 1 lookup
    setActiveLevel(1);
    setHighlightedL1(l1Index);
    await new Promise((r) => setTimeout(r, 1000));

    const l1Entry = level1Table[l1Index];
    if (!l1Entry || !l1Entry.valid) {
      toast.error("Level 1 Page Fault!", {
        description: `Level 1 entry ${l1Index} is invalid.`,
      });
      setTranslationResult({
        physicalAddress: -1,
        pageFault: true,
        level: "Level 1",
      });
      setIsTranslating(false);
      return;
    }

    // Step 3: Level 2 lookup
    setActiveLevel(2);
    setHighlightedL2(l2Index);
    await new Promise((r) => setTimeout(r, 1000));

    const l2Table = level2Tables.get(l1Entry.level2Index);
    const l2Entry = l2Table?.[l2Index];

    if (!l2Entry || !l2Entry.valid) {
      toast.error("Level 2 Page Fault!", {
        description: `Level 2 entry ${l2Index} is invalid.`,
      });
      setTranslationResult({
        physicalAddress: -1,
        pageFault: true,
        level: "Level 2",
      });
      setIsTranslating(false);
      return;
    }

    // Step 4: Calculate physical address
    setActiveLevel(3);
    await new Promise((r) => setTimeout(r, 800));

    const physicalAddress = (l2Entry.frameNumber << offsetBits) | offset;

    toast.success("Multi-Level Translation Complete!", {
      description: `VA 0x${virtualAddress.toString(16).toUpperCase()} → PA 0x${physicalAddress.toString(16).toUpperCase()}`,
    });

    setTranslationResult({
      physicalAddress,
      pageFault: false,
      level: "Success",
    });

    setActiveLevel(-1 as 0 | 1 | 2 | 3);
    setIsTranslating(false);
  };

  const randomizeAddress = () => {
    const maxAddr = (1 << addressBits) - 1;
    const addr = Math.floor(Math.random() * maxAddr);
    setVirtualAddress(addr);
    setHexInput(addr.toString(16).toUpperCase());
    setTranslationResult(null);
    setHighlightedL1(null);
    setHighlightedL2(null);
  };

  const handleDecimalChange = (val: string) => {
    const dec = parseInt(val) || 0;
    const clamped = Math.max(0, Math.min((1 << addressBits) - 1, dec));
    setVirtualAddress(clamped);
    setHexInput(clamped.toString(16).toUpperCase());
  };

  const handleHexChange = (val: string) => {
    setHexInput(val);
    const dec = parseInt(val, 16);
    if (!isNaN(dec)) {
      const clamped = Math.max(0, Math.min((1 << addressBits) - 1, dec));
      setVirtualAddress(clamped);
    }
  };

  const binaryString = virtualAddress.toString(2).padStart(addressBits, "0");
  const l1Bits = binaryString.slice(0, level1Bits);
  const l2BitsStr = binaryString.slice(level1Bits, level1Bits + level2Bits);
  const offsetBitsStr = binaryString.slice(level1Bits + level2Bits);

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
          <h3 className="text-lg font-semibold text-foreground">Configuration</h3>
          <p className="text-sm text-muted-foreground">
            Two-level hierarchical page table
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">
              Level 1 Index Bits: <span className="font-mono text-electric-blue">{level1Bits}</span>
            </Label>
            <Slider
              value={[level1Bits]}
              onValueChange={([v]) => {
                setLevel1Bits(v);
                setOffsetBits(addressBits - v - level2Bits);
              }}
              min={2}
              max={6}
              step={1}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">
              Level 2 Index Bits: <span className="font-mono text-neon-purple">{level2Bits}</span>
            </Label>
            <Slider
              value={[level2Bits]}
              onValueChange={([v]) => {
                setLevel2Bits(v);
                setOffsetBits(addressBits - level1Bits - v);
              }}
              min={2}
              max={6}
              step={1}
            />
          </div>

          <div className="rounded-lg bg-muted/30 p-3 text-sm">
            <p className="text-muted-foreground">
              Offset Bits: <span className="font-mono text-success">{offsetBits}</span>
            </p>
            <p className="text-muted-foreground">
              Page Size: <span className="font-mono text-foreground">{1 << offsetBits}</span> bytes
            </p>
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
                placeholder="Decimal"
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
            onClick={translateAddress}
            disabled={isTranslating}
            className="flex-1 bg-electric-blue hover:bg-electric-blue/80 text-primary-foreground"
          >
            <Play className="mr-2 h-4 w-4" />
            Translate
          </Button>
          <Button
            variant="outline"
            onClick={initializeTables}
            className="border-glass-border bg-transparent"
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset
          </Button>
        </div>
      </GlassCard>

      {/* Address Breakdown */}
      <GlassCard className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Address Structure</h3>
          <p className="text-sm text-muted-foreground">
            {addressBits}-bit virtual address breakdown
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-0.5">
          {l1Bits.split("").map((bit, i) => (
            <motion.div
              key={`l1-${i}`}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.02 }}
              className={cn(
                "flex h-8 w-6 items-center justify-center rounded font-mono text-sm font-bold",
                "bg-electric-blue/30 text-electric-blue border border-electric-blue/50",
                activeLevel === 1 && "animate-pulse"
              )}
            >
              {bit}
            </motion.div>
          ))}
          {l2BitsStr.split("").map((bit, i) => (
            <motion.div
              key={`l2-${i}`}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: (level1Bits + i) * 0.02 }}
              className={cn(
                "flex h-8 w-6 items-center justify-center rounded font-mono text-sm font-bold",
                "bg-neon-purple/30 text-neon-purple border border-neon-purple/50",
                activeLevel === 2 && "animate-pulse"
              )}
            >
              {bit}
            </motion.div>
          ))}
          {offsetBitsStr.split("").map((bit, i) => (
            <motion.div
              key={`off-${i}`}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: (level1Bits + level2Bits + i) * 0.02 }}
              className="flex h-8 w-6 items-center justify-center rounded font-mono text-sm font-bold bg-success/30 text-success border border-success/50"
            >
              {bit}
            </motion.div>
          ))}
        </div>

        <div className="flex flex-wrap justify-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-sm bg-electric-blue/50" />
            <span className="text-muted-foreground">
              L1 Index = <span className="font-mono text-electric-blue">{l1Index}</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-sm bg-neon-purple/50" />
            <span className="text-muted-foreground">
              L2 Index = <span className="font-mono text-neon-purple">{l2Index}</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-sm bg-success/50" />
            <span className="text-muted-foreground">
              Offset = <span className="font-mono text-success">{offset}</span>
            </span>
          </div>
        </div>
      </GlassCard>

      {/* Translation Flow */}
      <GlassCard className="lg:col-span-2 space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Hierarchical Translation</h3>
          <p className="text-sm text-muted-foreground">
            Two-level page walk visualization
          </p>
        </div>

        <div className="flex items-center justify-center gap-4">
          {/* CPU */}
          <motion.div
            animate={{ scale: activeLevel === 0 ? 1.1 : 1 }}
            className={cn(
              "flex flex-col items-center gap-2"
            )}
          >
            <div className={cn(
              "flex h-16 w-20 items-center justify-center rounded-xl border transition-all",
              activeLevel === 0 ? "border-electric-blue bg-electric-blue/20 glow-blue" : "border-glass-border bg-glass"
            )}>
              <span className="text-xs font-medium">CPU</span>
            </div>
          </motion.div>

          <ChevronRight className="h-5 w-5 text-muted-foreground" />

          {/* Level 1 Table */}
          <motion.div
            animate={{ scale: activeLevel === 1 ? 1.05 : 1 }}
            className="flex flex-col items-center gap-2"
          >
            <div className={cn(
              "rounded-xl border p-3 transition-all",
              activeLevel === 1 ? "border-electric-blue bg-electric-blue/10" : "border-glass-border bg-glass"
            )}>
              <p className="mb-2 text-xs font-medium text-center">L1 Table</p>
              <div className="flex flex-col gap-1 max-h-32 overflow-y-auto">
                {level1Table.slice(0, 8).map((entry) => (
                  <div
                    key={entry.index}
                    className={cn(
                      "flex items-center gap-2 rounded px-2 py-1 text-xs font-mono",
                      highlightedL1 === entry.index
                        ? "bg-electric-blue/30 text-electric-blue"
                        : "bg-muted/30"
                    )}
                  >
                    <span>{entry.index}</span>
                    <span className={entry.valid ? "text-success" : "text-destructive"}>
                      {entry.valid ? "V" : "X"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          <ChevronRight className="h-5 w-5 text-muted-foreground" />

          {/* Level 2 Table */}
          <motion.div
            animate={{ scale: activeLevel === 2 ? 1.05 : 1 }}
            className="flex flex-col items-center gap-2"
          >
            <div className={cn(
              "rounded-xl border p-3 transition-all",
              activeLevel === 2 ? "border-neon-purple bg-neon-purple/10" : "border-glass-border bg-glass"
            )}>
              <p className="mb-2 text-xs font-medium text-center">L2 Table</p>
              <div className="flex flex-col gap-1 max-h-32 overflow-y-auto">
                {(level2Tables.get(highlightedL1 ?? 0) ?? []).slice(0, 8).map((entry) => (
                  <div
                    key={entry.index}
                    className={cn(
                      "flex items-center gap-2 rounded px-2 py-1 text-xs font-mono",
                      highlightedL2 === entry.index
                        ? "bg-neon-purple/30 text-neon-purple"
                        : "bg-muted/30"
                    )}
                  >
                    <span>{entry.index}</span>
                    <span>→</span>
                    <span>{entry.valid ? entry.frameNumber : "—"}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          <ChevronRight className="h-5 w-5 text-muted-foreground" />

          {/* RAM */}
          <motion.div
            animate={{ scale: activeLevel === 3 ? 1.1 : 1 }}
          >
            <div className={cn(
              "flex h-16 w-20 items-center justify-center rounded-xl border transition-all",
              activeLevel === 3 ? "border-success bg-success/20" : "border-glass-border bg-glass"
            )}>
              <span className="text-xs font-medium">RAM</span>
            </div>
          </motion.div>
        </div>

        <AnimatePresence>
          {translationResult && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={cn(
                "mt-4 rounded-lg border p-4 text-center",
                translationResult.pageFault
                  ? "border-destructive/50 bg-destructive/10"
                  : "border-success/50 bg-success/10"
              )}
            >
              {translationResult.pageFault ? (
                <p className="text-destructive font-medium">
                  {translationResult.level} Page Fault
                </p>
              ) : (
                <p className="text-success font-medium font-mono">
                  Physical Address: 0x{translationResult.physicalAddress.toString(16).toUpperCase().padStart(4, "0")}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>
    </motion.div>
  );
}
