"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GlassCard } from "@/components/glass-card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Play, RotateCcw, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Algorithm = "fifo" | "lru" | "optimal";

interface FrameState {
  page: number | null;
  loadTime: number;
  lastUsed: number;
}

interface StepResult {
  pageRequested: number;
  frames: (number | null)[];
  fault: boolean;
  replaced: number | null;
  algorithm: Algorithm;
}

export function PageReplacementSimulator() {
  const [numFrames, setNumFrames] = useState(3);
  const [algorithm, setAlgorithm] = useState<Algorithm>("fifo");
  const [referenceString, setReferenceString] = useState<number[]>([7, 0, 1, 2, 0, 3, 0, 4, 2, 3]);
  const [newPage, setNewPage] = useState("");
  const [frames, setFrames] = useState<FrameState[]>([]);
  const [stepResults, setStepResults] = useState<StepResult[]>([]);
  const [currentStep, setCurrentStep] = useState(-1);
  const [isRunning, setIsRunning] = useState(false);
  const [stats, setStats] = useState({ faults: 0, hits: 0 });

  // Initialize frames
  const initializeFrames = useCallback(() => {
    const initial: FrameState[] = Array.from({ length: numFrames }, () => ({
      page: null,
      loadTime: 0,
      lastUsed: 0,
    }));
    setFrames(initial);
    setStepResults([]);
    setCurrentStep(-1);
    setStats({ faults: 0, hits: 0 });
  }, [numFrames]);

  // FIFO replacement
  const fifoReplace = (
    frames: FrameState[],
    page: number,
    time: number
  ): { newFrames: FrameState[]; replaced: number | null; fault: boolean } => {
    // Check if page already in memory
    const existingIndex = frames.findIndex((f) => f.page === page);
    if (existingIndex !== -1) {
      return { newFrames: frames, replaced: null, fault: false };
    }

    // Check for empty frame
    const emptyIndex = frames.findIndex((f) => f.page === null);
    if (emptyIndex !== -1) {
      const newFrames = [...frames];
      newFrames[emptyIndex] = { page, loadTime: time, lastUsed: time };
      return { newFrames, replaced: null, fault: true };
    }

    // Find oldest (FIFO)
    const oldestIndex = frames.reduce(
      (minIdx, frame, idx, arr) =>
        frame.loadTime < arr[minIdx].loadTime ? idx : minIdx,
      0
    );
    const replaced = frames[oldestIndex].page;
    const newFrames = [...frames];
    newFrames[oldestIndex] = { page, loadTime: time, lastUsed: time };
    return { newFrames, replaced, fault: true };
  };

  // LRU replacement
  const lruReplace = (
    frames: FrameState[],
    page: number,
    time: number
  ): { newFrames: FrameState[]; replaced: number | null; fault: boolean } => {
    // Check if page already in memory
    const existingIndex = frames.findIndex((f) => f.page === page);
    if (existingIndex !== -1) {
      const newFrames = [...frames];
      newFrames[existingIndex] = { ...newFrames[existingIndex], lastUsed: time };
      return { newFrames, replaced: null, fault: false };
    }

    // Check for empty frame
    const emptyIndex = frames.findIndex((f) => f.page === null);
    if (emptyIndex !== -1) {
      const newFrames = [...frames];
      newFrames[emptyIndex] = { page, loadTime: time, lastUsed: time };
      return { newFrames, replaced: null, fault: true };
    }

    // Find LRU
    const lruIndex = frames.reduce(
      (minIdx, frame, idx, arr) =>
        frame.lastUsed < arr[minIdx].lastUsed ? idx : minIdx,
      0
    );
    const replaced = frames[lruIndex].page;
    const newFrames = [...frames];
    newFrames[lruIndex] = { page, loadTime: time, lastUsed: time };
    return { newFrames, replaced, fault: true };
  };

  // Optimal replacement
  const optimalReplace = (
    frames: FrameState[],
    page: number,
    time: number,
    futureRefs: number[]
  ): { newFrames: FrameState[]; replaced: number | null; fault: boolean } => {
    // Check if page already in memory
    const existingIndex = frames.findIndex((f) => f.page === page);
    if (existingIndex !== -1) {
      return { newFrames: frames, replaced: null, fault: false };
    }

    // Check for empty frame
    const emptyIndex = frames.findIndex((f) => f.page === null);
    if (emptyIndex !== -1) {
      const newFrames = [...frames];
      newFrames[emptyIndex] = { page, loadTime: time, lastUsed: time };
      return { newFrames, replaced: null, fault: true };
    }

    // Find page used furthest in future
    let victimIndex = 0;
    let furthestUse = -1;

    frames.forEach((frame, idx) => {
      if (frame.page === null) return;
      const nextUse = futureRefs.indexOf(frame.page);
      if (nextUse === -1) {
        // Never used again - perfect victim
        victimIndex = idx;
        furthestUse = Number.POSITIVE_INFINITY;
      } else if (nextUse > furthestUse) {
        victimIndex = idx;
        furthestUse = nextUse;
      }
    });

    const replaced = frames[victimIndex].page;
    const newFrames = [...frames];
    newFrames[victimIndex] = { page, loadTime: time, lastUsed: time };
    return { newFrames, replaced, fault: true };
  };

  const runSimulation = async () => {
    setIsRunning(true);
    initializeFrames();
    
    let currentFrames: FrameState[] = Array.from({ length: numFrames }, () => ({
      page: null,
      loadTime: 0,
      lastUsed: 0,
    }));
    
    const results: StepResult[] = [];
    let faults = 0;
    let hits = 0;

    for (let i = 0; i < referenceString.length; i++) {
      const page = referenceString[i];
      let result: { newFrames: FrameState[]; replaced: number | null; fault: boolean };

      if (algorithm === "fifo") {
        result = fifoReplace(currentFrames, page, i);
      } else if (algorithm === "lru") {
        result = lruReplace(currentFrames, page, i);
      } else {
        const futureRefs = referenceString.slice(i + 1);
        result = optimalReplace(currentFrames, page, i, futureRefs);
      }

      currentFrames = result.newFrames;
      if (result.fault) faults++;
      else hits++;

      results.push({
        pageRequested: page,
        frames: currentFrames.map((f) => f.page),
        fault: result.fault,
        replaced: result.replaced,
        algorithm,
      });

      setFrames([...currentFrames]);
      setStepResults([...results]);
      setCurrentStep(i);
      setStats({ faults, hits });

      await new Promise((r) => setTimeout(r, 500));
    }

    toast.success("Simulation Complete!", {
      description: `${faults} page faults, ${hits} hits (${((hits / referenceString.length) * 100).toFixed(1)}% hit rate)`,
    });

    setIsRunning(false);
  };

  const addPage = () => {
    const page = parseInt(newPage);
    if (!isNaN(page) && page >= 0 && page <= 9) {
      setReferenceString((prev) => [...prev, page]);
      setNewPage("");
    }
  };

  const removePage = (index: number) => {
    setReferenceString((prev) => prev.filter((_, i) => i !== index));
  };

  const generateRandom = () => {
    const length = Math.floor(Math.random() * 10) + 10;
    const random = Array.from({ length }, () => Math.floor(Math.random() * 8));
    setReferenceString(random);
    initializeFrames();
  };

  const hitRate = stats.hits + stats.faults > 0
    ? (stats.hits / (stats.hits + stats.faults)) * 100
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
          <h3 className="text-lg font-semibold text-foreground">Configuration</h3>
          <p className="text-sm text-muted-foreground">
            Page replacement algorithm settings
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">
              Number of Frames: <span className="font-mono text-electric-blue">{numFrames}</span>
            </Label>
            <Slider
              value={[numFrames]}
              onValueChange={([v]) => {
                setNumFrames(v);
                initializeFrames();
              }}
              min={2}
              max={6}
              step={1}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">Algorithm</Label>
            <Select
              value={algorithm}
              onValueChange={(v: Algorithm) => setAlgorithm(v)}
            >
              <SelectTrigger className="bg-input border-glass-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fifo">FIFO (First In, First Out)</SelectItem>
                <SelectItem value="lru">LRU (Least Recently Used)</SelectItem>
                <SelectItem value="optimal">Optimal (Belady{"'"}s)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            onClick={runSimulation}
            disabled={isRunning || referenceString.length === 0}
            className="flex-1 bg-electric-blue hover:bg-electric-blue/80 text-primary-foreground"
          >
            <Play className="mr-2 h-4 w-4" />
            Run Simulation
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              initializeFrames();
              generateRandom();
            }}
            className="border-glass-border"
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
            {algorithm.toUpperCase()} algorithm performance
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-3 text-center">
            <p className="text-2xl font-bold text-destructive">{stats.faults}</p>
            <p className="text-xs text-muted-foreground">Page Faults</p>
          </div>
          <div className="rounded-lg bg-success/10 border border-success/30 p-3 text-center">
            <p className="text-2xl font-bold text-success">{stats.hits}</p>
            <p className="text-xs text-muted-foreground">Hits</p>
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

      {/* Reference String */}
      <GlassCard className="lg:col-span-2 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Reference String</h3>
            <p className="text-sm text-muted-foreground">
              Page request sequence ({referenceString.length} pages)
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={generateRandom}
            className="border-glass-border bg-transparent"
          >
            Generate Random
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          <AnimatePresence mode="popLayout">
            {referenceString.map((page, index) => (
              <motion.div
                key={`${index}-${page}`}
                layout
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className={cn(
                  "group relative flex h-10 w-10 items-center justify-center rounded-lg border font-mono text-sm font-bold transition-all",
                  index === currentStep
                    ? "border-electric-blue bg-electric-blue/20 text-electric-blue scale-110"
                    : index < currentStep
                    ? "border-muted bg-muted/30 text-muted-foreground"
                    : "border-glass-border bg-glass text-foreground"
                )}
              >
                {page}
                <button
                  onClick={() => removePage(index)}
                  className="absolute -right-1 -top-1 hidden h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] text-destructive-foreground group-hover:flex"
                >
                  <Trash2 className="h-2.5 w-2.5" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Add new page */}
          <div className="flex gap-1">
            <Input
              type="number"
              min={0}
              max={9}
              value={newPage}
              onChange={(e) => setNewPage(e.target.value)}
              placeholder="0-9"
              className="h-10 w-14 bg-input border-glass-border font-mono text-center"
              onKeyDown={(e) => e.key === "Enter" && addPage()}
            />
            <Button
              variant="outline"
              size="icon"
              onClick={addPage}
              className="h-10 w-10 border-glass-border bg-transparent"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </GlassCard>

      {/* Frame Visualization */}
      <GlassCard className="lg:col-span-2 space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Memory Frames</h3>
          <p className="text-sm text-muted-foreground">
            Current state of physical memory frames
          </p>
        </div>

        <div className="flex justify-center gap-4">
          {frames.map((frame, index) => (
            <motion.div
              key={index}
              className={cn(
                "flex flex-col items-center gap-2"
              )}
            >
              <span className="text-xs text-muted-foreground">Frame {index}</span>
              <motion.div
                layout
                className={cn(
                  "flex h-16 w-16 items-center justify-center rounded-xl border-2 font-mono text-xl font-bold transition-all",
                  frame.page !== null
                    ? "border-neon-purple bg-neon-purple/20 text-neon-purple"
                    : "border-dashed border-glass-border bg-glass/30 text-muted-foreground"
                )}
              >
                {frame.page !== null ? frame.page : "—"}
              </motion.div>
            </motion.div>
          ))}
        </div>
      </GlassCard>

      {/* Step Results Table */}
      {stepResults.length > 0 && (
        <GlassCard className="lg:col-span-2 space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Simulation Log</h3>
            <p className="text-sm text-muted-foreground">
              Step-by-step replacement history
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-glass-border text-muted-foreground">
                  <th className="px-4 py-2 text-left">Step</th>
                  <th className="px-4 py-2 text-left">Page</th>
                  <th className="px-4 py-2 text-left">Frames</th>
                  <th className="px-4 py-2 text-left">Result</th>
                  <th className="px-4 py-2 text-left">Replaced</th>
                </tr>
              </thead>
              <tbody>
                {stepResults.map((result, index) => (
                  <motion.tr
                    key={index}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className={cn(
                      "border-b border-glass-border/50",
                      index === currentStep && "bg-electric-blue/10"
                    )}
                  >
                    <td className="px-4 py-2 font-mono">{index + 1}</td>
                    <td className="px-4 py-2 font-mono font-bold text-electric-blue">
                      {result.pageRequested}
                    </td>
                    <td className="px-4 py-2 font-mono">
                      [{result.frames.map((f) => f ?? "—").join(", ")}]
                    </td>
                    <td className="px-4 py-2">
                      <span
                        className={cn(
                          "rounded px-2 py-0.5 text-xs font-bold",
                          result.fault
                            ? "bg-destructive/20 text-destructive"
                            : "bg-success/20 text-success"
                        )}
                      >
                        {result.fault ? "FAULT" : "HIT"}
                      </span>
                    </td>
                    <td className="px-4 py-2 font-mono text-muted-foreground">
                      {result.replaced !== null ? result.replaced : "—"}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}
    </motion.div>
  );
}
