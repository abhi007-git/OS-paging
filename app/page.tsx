"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { DashboardSidebar, type ViewType } from "@/components/dashboard-sidebar";
import { StandardPagingSimulator } from "@/components/simulators/standard-paging";
import { MultiLevelPagingSimulator } from "@/components/simulators/multi-level-paging";
import { TLBSimulation } from "@/components/simulators/tlb-simulation";
import { PageReplacementSimulator } from "@/components/simulators/page-replacement";
import { Cpu, Layers, Zap, RefreshCw, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const viewTitles: Record<ViewType, { title: string; description: string; icon: typeof Cpu }> = {
  standard: {
    title: "Standard Paging",
    description: "Visualize basic virtual-to-physical address translation with page tables",
    icon: Cpu,
  },
  "multi-level": {
    title: "Multi-Level Paging",
    description: "Explore hierarchical two-level page table structure",
    icon: Layers,
  },
  tlb: {
    title: "TLB Simulation",
    description: "Understand Translation Lookaside Buffer cache behavior",
    icon: Zap,
  },
  "page-replacement": {
    title: "Page Replacement",
    description: "Compare FIFO, LRU, and Optimal page replacement algorithms",
    icon: RefreshCw,
  },
};

export default function MemoryVisualizerDashboard() {
  const [currentView, setCurrentView] = useState<ViewType>("standard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentViewInfo = viewTitles[currentView];
  const Icon = currentViewInfo.icon;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <DashboardSidebar
          currentView={currentView}
          onViewChange={setCurrentView}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        />
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 p-0 border-glass-border bg-sidebar">
          <DashboardSidebar
            currentView={currentView}
            onViewChange={(view) => {
              setCurrentView(view);
              setMobileOpen(false);
            }}
            collapsed={false}
            onToggle={() => {}}
          />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {/* Header */}
        <header className="sticky top-0 z-10 border-b border-glass-border bg-background/80 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-4 px-6">
            {/* Mobile menu button */}
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  onClick={() => setMobileOpen(true)}
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
            </Sheet>

            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-3"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-electric-blue/20">
                <Icon className="h-5 w-5 text-electric-blue" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-foreground">
                  {currentViewInfo.title}
                </h1>
                <p className="hidden text-sm text-muted-foreground sm:block">
                  {currentViewInfo.description}
                </p>
              </div>
            </motion.div>
          </div>
        </header>

        {/* Content Area */}
        <div className="p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentView}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              {currentView === "standard" && <StandardPagingSimulator />}
              {currentView === "multi-level" && <MultiLevelPagingSimulator />}
              {currentView === "tlb" && <TLBSimulation />}
              {currentView === "page-replacement" && <PageReplacementSimulator />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
