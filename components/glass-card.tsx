"use client";

import React from "react"

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: "blue" | "purple" | "none";
  hover?: boolean;
}

export function GlassCard({
  children,
  className,
  glowColor = "none",
  hover = true,
}: GlassCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={cn(
        "glass-card rounded-xl p-4",
        hover && "glass-card-hover",
        glowColor === "blue" && "border-electric-blue/50 glow-blue",
        glowColor === "purple" && "border-neon-purple/50 glow-purple",
        className
      )}
    >
      {children}
    </motion.div>
  );
}
