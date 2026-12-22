import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  LayoutDashboard,
  FolderKanban,
  Send,
  TrendingUp,
  Users,
  Plus,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Command,
  Download,
  Upload,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import { HeaderOctopusLogo } from './OctopusMascot';
import { springs } from '../lib/motion';
import { useSound } from '../lib/sounds';

import { WorkspaceMode } from '../types';

export type WorkspaceTab = 'overview' | 'projects' | 'send' | 'people' | 'admin';

interface SpatialRailProps {
  tab: WorkspaceTab;
  workspaceMode: WorkspaceMode;
  onSelectTab: (tab: WorkspaceTab) => void;
  isDark: boolean;
  isOwner: boolean;
  username: string;
  onToggleTheme: (e: React.MouseEvent<HTMLButtonElement>) => void;
  muted: boolean;
  onToggleMute: () => void;
  onLogPayment: () => void;
  onOpenCommand: () => void;
  onExport: () => void;
  onImport: () => void;
  onLogout: () => void;
}

/**
 * Apple visionOS × PlayStation XMB Floating Spatial Glass Rail:
 * - Features Jakub Antalik's single shared travelling tooltip (17-tooltip):
 *   moving between rail buttons smoothly glides ONE glass bubble along Y
 *   on 160ms cubic-bezier(0.22, 1, 0.36, 1) with instant 50ms hide.
 * - Uses exact transitions-ds .t-press--icon (80ms press to 0.95, 150ms release).
 */
export function SpatialRail({
  tab,
  workspaceMode,
  onSelectTab,
  isDark,
  isOwner,
  username,
  onToggleTheme,
  muted,
  onToggleMute,
  onLogPayment,
  onOpenCommand,
  onExport,
  onImport,
  onLogout,
}: SpatialRailProps) {
  const { play } = useSound();
  const baseNav: { id: WorkspaceTab; label: string; Icon: React.ElementType }[] = [
    { id: 'overview', label: workspaceMode === 'incoming' ? 'Earnings' : 'Ledger', Icon: LayoutDashboard },
    { id: 'projects', label: 'Projects', Icon: FolderKanban },
    {
      id: 'send',
      label: workspaceMode === 'incoming' ? 'Get Paid' : 'Send Pay',
      Icon: workspaceMode === 'incoming' ? TrendingUp : Send,
    },
    { id: 'people', label: workspaceMode === 'incoming' ? 'Clients & Shares' : 'People', Icon: Users },
  ];
  const navList = isOwner
    ? [...baseNav, { id: 'admin' as WorkspaceTab, label: 'Owner Admin', Icon: ShieldCheck }]
    : baseNav;
  const railRef = useRef<HTMLElement | null>(null);
  const [tip, setTip] = useState<{ label: string; y: number; visible: boolean }>({
    label: '',
    y: 0,
    visible: false,
  });

  const aimTip = (label: string, el: HTMLElement) => {
    const rail = railRef.current;
    if (!rail) return;
    const rRail = rail.getBoundingClientRect();
    const rBtn = el.getBoundingClientRect();
    const centerY = rBtn.top - rRail.top + rBtn.height / 2;
    setTip({ label, y: centerY, visible: true });
  };

  const hideTip = () => {
    setTip((prev) => ({ ...prev, visible: false }));
  };

  return (
    <>
      {/* Desktop Floating Left Spatial Rail */}
      <aside
        ref={railRef}
        onPointerLeave={hideTip}
        className="hidden lg:flex fixed left-5 top-1/2 -translate-y-1/2 z-40 flex-col items-center gap-3"
      >
        {/* Single Shared Travelling Tooltip Bubble (Jakub 17-tooltip!) */}
        <motion.div
          aria-hidden={!tip.visible}
          animate={{
            opacity: tip.visible ? 1 : 0,
            scale: tip.visible ? 1 : 0.96,
            y: tip.y - 14,
          }}
          transition={{
            opacity: { duration: tip.visible ? 0.14 : 0.06, delay: tip.visible ? 0.04 : 0 },
            scale: { duration: tip.visible ? 0.14 : 0.06 },
            y: { duration: 0.17, ease: [0.22, 1, 0.36, 1] },
          }}
          className="pointer-events-none absolute left-[66px] top-0 z-50"
        >
          <motion.div
            layout
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="glass-rail rounded-full px-3 h-7 inline-flex items-center whitespace-nowrap text-[11.5px] font-semibold"
            style={{ color: 'var(--fg)' }}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={tip.label}
                initial={{ opacity: 0, filter: 'blur(2px)' }}
                animate={{ opacity: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0, filter: 'blur(2px)' }}
                transition={{ duration: 0.12 }}
              >
                {tip.label}
              </motion.span>
            </AnimatePresence>
          </motion.div>
        </motion.div>

        {/* Top Floating Brand Capsule (2D Black & White Octopus) */}
        <button
          type="button"
          onPointerEnter={(e) => aimTip('Inkful Home', e.currentTarget)}
          onClick={() => {
            play('tap');
            onSelectTab('overview');
          }}
          className="glass-rail t-press t-press--icon w-14 h-14 rounded-[20px] flex items-center justify-center cursor-pointer"
          aria-label="Inkful Home"
        >
          <HeaderOctopusLogo isDark={isDark} size={34} />
        </button>

        {/* Main Floating Navigation Capsule */}
        <nav
          aria-label="Primary navigation"
          className="glass-rail rounded-[24px] p-2 flex flex-col items-center gap-1.5"
        >
          {navList.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onPointerEnter={(e) => aimTip(label, e.currentTarget)}
                onClick={() => {
                  play('select');
                  onSelectTab(id);
                }}
                className="t-press t-press--icon relative w-12 h-12 rounded-[16px] flex items-center justify-center cursor-pointer"
                style={{ color: active ? 'var(--fg)' : 'var(--fg-muted)' }}
                aria-label={label}
              >
                {active && (
                  <motion.span
                    layoutId="spatial-rail-droplet"
                    transition={springs.morph}
                    className="liquid-pill absolute inset-0 rounded-[16px]"
                  />
                )}
                <Icon className="w-[19px] h-[19px] relative z-10" />
              </button>
            );
          })}

          <div className="w-7 h-[1px] my-1" style={{ background: 'var(--hairline)' }} />

          {/* Glowing Liquid-Metal Quick Log Button */}
          <button
            type="button"
            onPointerEnter={(e) => aimTip('Log Payment', e.currentTarget)}
            onClick={() => {
              play('open');
              onLogPayment();
            }}
            className="metal-btn t-press t-press--icon relative w-12 h-12 rounded-[16px] flex items-center justify-center cursor-pointer"
            style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
            aria-label="Log new payment"
          >
            <Plus className="w-5 h-5 stroke-[2.4]" />
          </button>
        </nav>

        {/* Bottom Utility Capsule */}
        <div className="glass-rail rounded-[22px] p-1.5 flex flex-col items-center gap-1">
          <button
            type="button"
            onPointerEnter={(e) => aimTip('Quick Jump (⌘K)', e.currentTarget)}
            onClick={() => {
              play('open');
              onOpenCommand();
            }}
            className="t-press t-press--icon w-10 h-10 rounded-[13px] flex items-center justify-center cursor-pointer hover:bg-white/15"
            style={{ color: 'var(--fg-secondary)' }}
            aria-label="Command Palette"
          >
            <Command className="w-4 h-4" />
          </button>

          <button
            type="button"
            onPointerEnter={(e) => aimTip(isDark ? 'Aero Sky Light' : 'Stratosphere Night', e.currentTarget)}
            onClick={onToggleTheme}
            className="t-press t-press--icon w-10 h-10 rounded-[13px] flex items-center justify-center cursor-pointer hover:bg-white/15"
            style={{ color: 'var(--fg-secondary)' }}
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onPointerEnter={(e) => aimTip(muted ? 'Unmute Sounds' : 'Mute Sounds', e.currentTarget)}
            onClick={onToggleMute}
            className="t-press t-press--icon w-10 h-10 rounded-[13px] flex items-center justify-center cursor-pointer hover:bg-white/15"
            style={{ color: muted ? 'var(--fg-muted)' : 'var(--fg-secondary)' }}
            aria-label="Toggle sound"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onPointerEnter={(e) => aimTip('Export Backup', e.currentTarget)}
            onClick={onExport}
            className="t-press t-press--icon w-10 h-10 rounded-[13px] flex items-center justify-center cursor-pointer hover:bg-white/15"
            style={{ color: 'var(--fg-secondary)' }}
            aria-label="Export JSON backup"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onPointerEnter={(e) => aimTip('Import Backup', e.currentTarget)}
            onClick={onImport}
            className="t-press t-press--icon w-10 h-10 rounded-[13px] flex items-center justify-center cursor-pointer hover:bg-white/15"
            style={{ color: 'var(--fg-secondary)' }}
            aria-label="Import JSON backup"
          >
            <Upload className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onPointerEnter={(e) => aimTip(`Sign Out (@${username})`, e.currentTarget)}
            onClick={onLogout}
            className="t-press t-press--icon w-10 h-10 rounded-[13px] flex items-center justify-center cursor-pointer hover:bg-white/15"
            style={{ color: 'var(--danger)' }}
            aria-label="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>

      {/* Mobile Floating Bottom Liquid Glass Dock */}
      <div className="lg:hidden fixed bottom-4 inset-x-4 z-40 flex justify-center pointer-events-none">
        <div className="glass-rail pointer-events-auto rounded-full px-2.5 py-2 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              play('tap');
              onSelectTab('overview');
            }}
            className="t-press t-press--icon w-10 h-10 rounded-full flex items-center justify-center cursor-pointer"
          >
            <HeaderOctopusLogo isDark={isDark} size={26} />
          </button>

          {navList.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  play('select');
                  onSelectTab(id);
                }}
                className="t-press relative px-3.5 py-2 rounded-full flex items-center gap-1.5 text-[12px] font-medium cursor-pointer"
                style={{ color: active ? 'var(--fg)' : 'var(--fg-muted)' }}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-dock-droplet"
                    transition={springs.morph}
                    className="liquid-pill absolute inset-0 rounded-full"
                  />
                )}
                <Icon className="w-4 h-4 relative z-10" />
                <span className="relative z-10 hidden sm:inline">{label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              play('open');
              onLogPayment();
            }}
            className="metal-btn t-press t-press--icon w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ml-0.5"
            style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
            aria-label="Log payment"
          >
            <Plus className="w-4.5 h-4.5" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="t-press t-press--icon w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
            style={{ color: 'var(--fg-secondary)' }}
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </>
  );
}
