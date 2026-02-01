"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useMemo } from "react";

interface BitBreakdownProps {
  address: number;
  pageSize: number; // in bytes (power of 2)
  addressBits?: number;
}

export function BitBreakdown({
  address,
  pageSize,
  addressBits = 16,
}: BitBreakdownProps) {
  const { offsetBits, pageBits, binaryString, pageNumber, offset } =
    useMemo(() => {
      const offsetBits = Math.log2(pageSize);
      const pageBits = addressBits - offsetBits;
      const binaryString = address.toString(2).padStart(addressBits, "0");
      const pageNumber = Math.floor(address / pageSize);
      const offset = address % pageSize;

      return { offsetBits, pageBits, binaryString, pageNumber, offset };
    }, [address, pageSize, addressBits]);

  const bits = binaryString.split("");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">
          Virtual Address: <span className="font-mono text-foreground">0x{address.toString(16).toUpperCase().padStart(4, "0")}</span>
        </span>
        <span className="text-sm text-muted-foreground">
          Decimal: <span className="font-mono text-foreground">{address}</span>
        </span>
      </div>

      {/* Bit visualization */}
      <div className="flex flex-wrap justify-center gap-1">
        <AnimatePresence mode="popLayout">
          {bits.map((bit, index) => {
            const isPageBit = index < pageBits;
            return (
              <motion.div
                key={`${index}-${bit}`}
                layout
                initial={{ opacity: 0, scale: 0.5, y: -20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.5, y: 20 }}
                transition={{
                  type: "spring",
                  stiffness: 300,
                  damping: 25,
                  delay: index * 0.02,
                }}
                className={`flex h-8 w-6 items-center justify-center rounded font-mono text-sm font-bold transition-colors ${
                  isPageBit
                    ? "bg-electric-blue/30 text-electric-blue border border-electric-blue/50"
                    : "bg-neon-purple/30 text-neon-purple border border-neon-purple/50"
                }`}
              >
                {bit}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Labels */}
      <div className="flex justify-center gap-8">
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-sm bg-electric-blue/50" />
          <span className="text-xs text-muted-foreground">
            Page Number ({pageBits} bits) = <span className="font-mono text-electric-blue">{pageNumber}</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-sm bg-neon-purple/50" />
          <span className="text-xs text-muted-foreground">
            Offset ({offsetBits} bits) = <span className="font-mono text-neon-purple">{offset}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
