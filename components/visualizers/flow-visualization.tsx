"use client";

import { motion } from "framer-motion";
import { Cpu, Database, HardDrive, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

interface FlowVisualizationProps {
  steps: ("cpu" | "tlb" | "pagetable" | "ram")[];
  activeStep: number;
  tlbHit?: boolean;
}

const stepConfig = {
  cpu: { icon: Cpu, label: "CPU", color: "electric-blue" },
  tlb: { icon: Zap, label: "TLB", color: "neon-purple" },
  pagetable: { icon: Database, label: "Page Table", color: "electric-blue" },
  ram: { icon: HardDrive, label: "Physical RAM", color: "success" },
};

export function FlowVisualization({
  steps,
  activeStep,
  tlbHit,
}: FlowVisualizationProps) {
  return (
    <div className="flex items-center justify-center gap-4">
      {steps.map((step, index) => {
        const config = stepConfig[step];
        const Icon = config.icon;
        const isActive = index === activeStep;
        const isPast = index < activeStep;
        const isNext = index === activeStep + 1;

        return (
          <div key={step} className="flex items-center gap-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0.5 }}
              animate={{
                scale: isActive ? 1.1 : 1,
                opacity: isPast || isActive ? 1 : 0.5,
              }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className={cn(
                "relative flex flex-col items-center gap-2",
              )}
            >
              <div
                className={cn(
                  "flex h-16 w-16 items-center justify-center rounded-xl border transition-all",
                  isActive && config.color === "electric-blue" &&
                    "border-electric-blue bg-electric-blue/20 glow-blue",
                  isActive && config.color === "neon-purple" &&
                    "border-neon-purple bg-neon-purple/20 glow-purple",
                  isActive && config.color === "success" &&
                    "border-success bg-success/20",
                  !isActive && isPast && "border-glass-border bg-glass",
                  !isActive && !isPast && "border-glass-border/50 bg-glass/30"
                )}
              >
                <Icon
                  className={cn(
                    "h-7 w-7 transition-colors",
                    isActive && config.color === "electric-blue" && "text-electric-blue",
                    isActive && config.color === "neon-purple" && "text-neon-purple",
                    isActive && config.color === "success" && "text-success",
                    !isActive && "text-muted-foreground"
                  )}
                />
              </div>
              <span
                className={cn(
                  "text-xs font-medium transition-colors",
                  isActive ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {config.label}
              </span>
              {step === "tlb" && tlbHit !== undefined && isActive && (
                <motion.span
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "absolute -bottom-6 text-xs font-bold",
                    tlbHit ? "text-success" : "text-destructive"
                  )}
                >
                  {tlbHit ? "HIT!" : "MISS"}
                </motion.span>
              )}
            </motion.div>

            {/* Connector line with pulse */}
            {index < steps.length - 1 && (
              <div className="relative h-0.5 w-12 bg-glass-border">
                {isActive && (
                  <motion.div
                    initial={{ left: 0, opacity: 1 }}
                    animate={{ left: "100%", opacity: 0 }}
                    transition={{
                      duration: 0.5,
                      ease: "easeOut",
                      repeat: Number.POSITIVE_INFINITY,
                      repeatDelay: 0.5,
                    }}
                    className="absolute top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-electric-blue"
                    style={{
                      boxShadow: "0 0 10px rgba(59, 130, 246, 0.8)",
                    }}
                  />
                )}
                {isPast && (
                  <div className="absolute inset-0 bg-electric-blue/50" />
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
