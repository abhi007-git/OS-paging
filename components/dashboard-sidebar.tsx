"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  Cpu,
  Layers,
  Zap,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export type ViewType =
  | "standard"
  | "multi-level"
  | "tlb"
  | "page-replacement";

interface DashboardSidebarProps {
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
  collapsed: boolean;
  onToggle: () => void;
}

const navItems = [
  {
    id: "standard" as ViewType,
    label: "Standard Paging",
    description: "Basic address translation",
    icon: Cpu,
  },
  {
    id: "multi-level" as ViewType,
    label: "Multi-Level Paging",
    description: "Hierarchical page tables",
    icon: Layers,
  },
  {
    id: "tlb" as ViewType,
    label: "TLB Simulation",
    description: "Cache hits/misses",
    icon: Zap,
  },
  {
    id: "page-replacement" as ViewType,
    label: "Page Replacement",
    description: "FIFO/LRU algorithms",
    icon: RefreshCw,
  },
];

export function DashboardSidebar({
  currentView,
  onViewChange,
  collapsed,
  onToggle,
}: DashboardSidebarProps) {
  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 72 : 280 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="relative flex h-full flex-col border-r border-glass-border bg-sidebar backdrop-blur-xl"
    >
      {/* Header */}
      <div className="flex h-16 items-center gap-3 border-b border-glass-border px-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-electric-blue/20">
          <Cpu className="h-5 w-5 text-electric-blue" />
        </div>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="overflow-hidden"
          >
            <h1 className="text-sm font-semibold text-foreground">
              Memory Visualizer
            </h1>
            <p className="text-xs text-muted-foreground">OS Paging Dashboard</p>
          </motion.div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3">
        <ul className="space-y-1">
          {navItems.map((item, index) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;

            return (
              <motion.li
                key={item.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <button
                  onClick={() => onViewChange(item.id)}
                  className={cn(
                    "group relative flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-all",
                    isActive
                      ? "bg-electric-blue/20 text-electric-blue"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute inset-0 rounded-lg border border-electric-blue/50"
                      style={{
                        boxShadow: "0 0 20px rgba(59, 130, 246, 0.3)",
                      }}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <Icon
                    className={cn(
                      "relative h-5 w-5 shrink-0 transition-colors",
                      isActive && "text-electric-blue"
                    )}
                  />
                  {!collapsed && (
                    <div className="relative overflow-hidden">
                      <span className="block text-sm font-medium">
                        {item.label}
                      </span>
                      <span className="block text-xs text-muted-foreground group-hover:text-muted-foreground">
                        {item.description}
                      </span>
                    </div>
                  )}
                </button>
              </motion.li>
            );
          })}
        </ul>
      </nav>

      {/* Toggle Button */}
      <div className="border-t border-glass-border p-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggle}
          className="w-full justify-center text-muted-foreground hover:text-foreground"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <>
              <ChevronLeft className="h-4 w-4" />
              <span className="ml-2">Collapse</span>
            </>
          )}
        </Button>
      </div>
    </motion.aside>
  );
}
