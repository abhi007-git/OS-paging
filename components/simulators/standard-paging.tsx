"use client";

import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GlassCard } from "@/components/glass-card";
import { BitBreakdown } from "@/components/visualizers/bit-breakdown";
import { PageTable } from "@/components/visualizers/page-table";
import { FlowVisualization } from "@/components/visualizers/flow-visualization";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dices, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";

interface PageTableEntry {
  pageNumber: number;
  frameNumber: number;
  valid: boolean;
}

export function StandardPagingSimulator() {
  const [pageSize, setPageSize] = useState(256); // bytes
  const [memorySize, setMemorySize] = useState(4096); // bytes
  const [virtualAddress, setVirtualAddress] = useState(1234);
  const [pageTable, setPageTable] = useState<PageTableEntry[]>([]);
  const [isTranslating, setIsTranslating] = useState(false);
  const [activeStep, setActiveStep] = useState(-1);
  const [translationResult, setTranslationResult] = useState<{
    physicalAddress: number;
    frameNumber: number;
    pageFault: boolean;
  } | null>(null);
  const [hexInput, setHexInput] = useState(virtualAddress.toString(16).toUpperCase());

  // Initialize page table
  const initializePageTable = useCallback(() => {
    const numPages = Math.ceil(memorySize / pageSize);
    const numFrames = numPages;
    const entries: PageTableEntry[] = [];

    for (let i = 0; i < numPages; i++) {
      entries.push({
        pageNumber: i,
        frameNumber: Math.random() > 0.2 ? Math.floor(Math.random() * numFrames) : -1,
        valid: Math.random() > 0.2,
      });
    }

    setPageTable(entries);
    setTranslationResult(null);
    setActiveStep(-1);
  }, [memorySize, pageSize]);

  useEffect(() => {
    initializePageTable();
  }, [initializePageTable]);

  const translateAddress = async () => {
    setIsTranslating(true);
    setTranslationResult(null);

    const pageNumber = Math.floor(virtualAddress / pageSize);
    const offset = virtualAddress % pageSize;

    // Step 1: CPU
    setActiveStep(0);
    await new Promise((r) => setTimeout(r, 800));

    // Step 2: Page Table lookup
    setActiveStep(1);
    await new Promise((r) => setTimeout(r, 800));

    const entry = pageTable.find((e) => e.pageNumber === pageNumber);

    if (!entry || !entry.valid) {
      // Page fault!
      toast.error("Page Fault!", {
        description: `Page ${pageNumber} is not in memory. OS needs to load it from disk.`,
        duration: 4000,
      });
      setTranslationResult({
        physicalAddress: -1,
        frameNumber: -1,
        pageFault: true,
      });
      setActiveStep(-1);
      setIsTranslating(false);
      return;
    }

    // Step 3: RAM access
    setActiveStep(2);
    await new Promise((r) => setTimeout(r, 800));

    const physicalAddress = entry.frameNumber * pageSize + offset;
    setTranslationResult({
      physicalAddress,
      frameNumber: entry.frameNumber,
      pageFault: false,
    });

    toast.success("Translation Complete!", {
      description: `Virtual 0x${virtualAddress.toString(16).toUpperCase()} → Physical 0x${physicalAddress.toString(16).toUpperCase()}`,
    });

    setActiveStep(-1);
    setIsTranslating(false);
  };

  const randomizeAddress = () => {
    const maxAddress = memorySize - 1;
    const addr = Math.floor(Math.random() * maxAddress);
    setVirtualAddress(addr);
    setHexInput(addr.toString(16).toUpperCase());
    setTranslationResult(null);
    setActiveStep(-1);
  };

  const handleDecimalChange = (val: string) => {
    const dec = parseInt(val) || 0;
    const clamped = Math.max(0, Math.min(memorySize - 1, dec));
    setVirtualAddress(clamped);
    setHexInput(clamped.toString(16).toUpperCase());
  };

  const handleHexChange = (val: string) => {
    setHexInput(val);
    const dec = parseInt(val, 16);
    if (!isNaN(dec)) {
      const clamped = Math.max(0, Math.min(memorySize - 1, dec));
      setVirtualAddress(clamped);
    }
  };

  const pageNumber = Math.floor(virtualAddress / pageSize);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="grid gap-6 lg:grid-cols-2"
    >
      {/* Configuration Panel */}
      <GlassCard className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Configuration</h3>
          <p className="text-sm text-muted-foreground">
            Adjust memory parameters
          </p>
        </div>

        <div className="space-y-4">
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
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>64B</span>
              <span>4KB</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">
              Memory Size: <span className="font-mono text-electric-blue">{memorySize}</span> bytes
            </Label>
            <Slider
              value={[Math.log2(memorySize)]}
              onValueChange={([v]) => setMemorySize(Math.pow(2, v))}
              min={10}
              max={16}
              step={1}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>1KB</span>
              <span>64KB</span>
            </div>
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
                  className="font-mono bg-transparent border-0 p-0 h-8 uppercase"
                  placeholder="Hex"
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={randomizeAddress}
                className="shrink-0 border-glass-border hover:bg-neon-purple/20 hover:border-neon-purple/50 bg-transparent"
              >
                <motion.div
                  whileTap={{ rotate: 180 }}
                  transition={{ duration: 0.3 }}
                >
                  <Dices className="h-4 w-4" />
                </motion.div>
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
            onClick={initializePageTable}
            className="border-glass-border hover:bg-muted bg-transparent"
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset
          </Button>
        </div>
      </GlassCard>

      {/* Address Breakdown */}
      <GlassCard className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Address Breakdown</h3>
          <p className="text-sm text-muted-foreground">
            Binary structure visualization
          </p>
        </div>
        <BitBreakdown
          address={virtualAddress}
          pageSize={pageSize}
          addressBits={Math.max(12, Math.ceil(Math.log2(memorySize)))}
        />
      </GlassCard>

      {/* Flow Visualization */}
      <GlassCard className="lg:col-span-2 space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Translation Flow</h3>
          <p className="text-sm text-muted-foreground">
            Watch the address translation process
          </p>
        </div>
        <FlowVisualization
          steps={["cpu", "pagetable", "ram"]}
          activeStep={activeStep}
        />
        <AnimatePresence>
          {translationResult && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`mt-4 rounded-lg border p-4 text-center ${
                translationResult.pageFault
                  ? "border-destructive/50 bg-destructive/10"
                  : "border-success/50 bg-success/10"
              }`}
            >
              {translationResult.pageFault ? (
                <p className="text-destructive font-medium">
                  Page Fault - Address not mapped in memory
                </p>
              ) : (
                <div className="space-y-1">
                  <p className="text-success font-medium">
                    Translation Successful!
                  </p>
                  <p className="font-mono text-sm text-foreground">
                    Physical Address: 0x{translationResult.physicalAddress.toString(16).toUpperCase().padStart(4, "0")}
                    {" "}({translationResult.physicalAddress})
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Frame #{translationResult.frameNumber} + Offset {virtualAddress % pageSize}
                  </p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>

      {/* Page Table */}
      <GlassCard className="lg:col-span-2 space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Page Table</h3>
          <p className="text-sm text-muted-foreground">
            {pageTable.length} pages total • Looking up page #{pageNumber}
          </p>
        </div>
        <PageTable
          entries={pageTable}
          highlightedPage={pageNumber}
          maxHeight="250px"
        />
      </GlassCard>
    </motion.div>
  );
}
