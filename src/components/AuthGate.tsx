import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Crown,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  ArrowRight,
  Sun,
  Moon,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
} from 'lucide-react';
import {
  UserAccount,
  getRememberedIdentifier,
  loadUsers,
  loginAccount,
  registerAccount,
} from '../lib/auth';
import { WorkspaceMode } from '../types';
import { migrateLegacyDataToOwner } from '../lib/storage';
import { HeaderOctopusLogo, OctopusMascot } from './OctopusMascot';
import { VoiceAuroraBar } from './VoiceAuroraBar';
import { parseAuthSpeech } from '../lib/voiceParser';
import { springs } from '../lib/motion';
import { useSound } from '../lib/sounds';

interface AuthGateProps {
  isDark: boolean;
  onToggleTheme: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onAuthenticated: (user: UserAccount, isNewOwner: boolean, mode: WorkspaceMode) => void;
}

export function AuthGate({
  isDark,
  onToggleTheme,
  onAuthenticated,
}: AuthGateProps) {
  const { play } = useSound();
  const hasExistingUsers = loadUsers().length > 0;
  const [mode, setMode] = useState<'login' | 'signup'>(hasExistingUsers ? 'login' : 'signup');

  const [identifier, setIdentifier] = useState(() => getRememberedIdentifier());
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('incoming');
  const [rememberMe, setRememberMe] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const [busy, setBusy] = useState(false);

  const triggerShake = (msg: string) => {
    play('delete');
    setError(msg);
    setShaking(false);
    requestAnimationFrame(() => setShaking(true));
    window.setTimeout(() => setShaking(false), 320);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);

    try {
      if (mode === 'signup') {
        const res = await registerAccount({
          username,
          displayName,
          email,
          password,
          mode: workspaceMode,
          remember: rememberMe,
        });
        if (!res.ok) {
          triggerShake(res.error);
          setBusy(false);
          return;
        }
        const isNewOwner = res.user.role === 'owner';
        if (isNewOwner) {
          migrateLegacyDataToOwner(res.user.id);
        }
        play('coin');
        onAuthenticated(res.user, isNewOwner, workspaceMode);
      } else {
        const res = await loginAccount(identifier, password, {
          remember: rememberMe,
          mode: workspaceMode,
        });
        if (!res.ok) {
          triggerShake(res.error);
          setBusy(false);
          return;
        }
        play('success');
        onAuthenticated(res.user, false, workspaceMode);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-5 py-10">
      {/* Top-right floating theme button */}
      <button
        type="button"
        onClick={onToggleTheme}
        className="glass-rail t-press t-press--icon fixed top-5 right-5 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer z-30"
        style={{ color: 'var(--fg-secondary)' }}
        aria-label="Toggle theme"
      >
        {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      {/* Brand pill */}
      <div className="glass-rail rounded-full px-4 py-2 mb-6 inline-flex items-center gap-2.5">
        <HeaderOctopusLogo isDark={isDark} size={28} />
        <span className="font-display text-[15px] font-semibold tracking-tight">Inkful</span>
      </div>

      {/* Main Liquid Glass Auth Card */}
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97, filter: 'blur(6px)' }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
        transition={springs.smooth}
        className={`glass-panel w-full max-w-[430px] rounded-[28px] p-6 sm:p-7 space-y-5 ${
          shaking ? 't-shake' : ''
        }`}
        style={{ boxShadow: 'var(--shadow-float)' }}
      >
        {/* Octopus + Heading */}
        <div className="flex flex-col items-center text-center space-y-2">
          <OctopusMascot
            mood={error ? 'sad' : mode === 'signup' ? 'happy' : 'idle'}
            size={84}
          />
          <div>
            <h1 className="font-display text-[21px] font-bold tracking-tight">
              {mode === 'signup'
                ? hasExistingUsers
                  ? 'Create your account'
                  : 'Create Owner account'
                : 'Welcome back'}
            </h1>
            <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--fg-muted)' }}>
              {mode === 'signup' && !hasExistingUsers
                ? 'The first account automatically gets full Owner permissions.'
                : mode === 'signup'
                  ? 'Sign up to access your personal Inkful workspace.'
                  : 'Sign in to access your payments, projects & shares.'}
            </p>
          </div>

          {!hasExistingUsers && mode === 'signup' && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold"
              style={{ background: 'var(--roblox-bg)', color: 'var(--roblox)' }}
            >
              <Crown className="w-3.5 h-3.5" />
              Owner Setup · Full Admin Access
            </span>
          )}
        </div>

        {/* Mode Switcher */}
        {hasExistingUsers && (
          <div className="glass-inset grid grid-cols-2 rounded-full p-1">
            {(
              [
                { id: 'login', label: 'Sign In' },
                { id: 'signup', label: 'Create Account' },
              ] as const
            ).map((opt) => {
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    play('select');
                    setError(null);
                    setMode(opt.id);
                  }}
                  className="relative py-1.5 text-[12.5px] font-semibold rounded-full cursor-pointer transition-colors"
                  style={{ color: active ? 'var(--fg)' : 'var(--fg-muted)' }}
                >
                  {active && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={springs.morph}
                      className="liquid-pill absolute inset-0 rounded-full"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Workspace Mode Picker: Getting Paid vs Sending Out */}
        <div className="space-y-1.5">
          <div className="text-[11.5px] font-semibold" style={{ color: 'var(--fg-secondary)' }}>
            What are you tracking today?
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                {
                  id: 'incoming' as const,
                  title: 'Getting Paid',
                  desc: 'Log income & monthly earnings',
                  Icon: ArrowDownLeft,
                  accent: 'var(--cashapp)',
                  accentBg: 'var(--cashapp-bg)',
                },
                {
                  id: 'outgoing' as const,
                  title: 'Sending Out',
                  desc: 'Pay others & split shares',
                  Icon: ArrowUpRight,
                  accent: 'var(--accent)',
                  accentBg: 'var(--other-bg)',
                },
              ] as const
            ).map(({ id, title, desc, Icon, accent, accentBg }) => {
              const active = workspaceMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    play('select');
                    setWorkspaceMode(id);
                  }}
                  className="glass-inset t-press relative rounded-[16px] p-3 text-left cursor-pointer transition-all"
                  style={{
                    border: active ? `1.5px solid ${accent}` : '1px solid var(--border)',
                    background: active ? accentBg : undefined,
                  }}
                >
                  <div className="flex items-center justify-between gap-1.5 mb-1">
                    <span
                      className="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0"
                      style={{
                        background: active ? accent : 'var(--surface-subtle)',
                        color: active ? '#ffffff' : accent,
                      }}
                    >
                      <Icon className="w-4 h-4 stroke-[2.4]" />
                    </span>
                    {active && (
                      <span
                        className="w-4.5 h-4.5 rounded-full flex items-center justify-center"
                        style={{ background: accent, color: '#ffffff' }}
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <div className="text-[12.5px] font-bold leading-tight">{title}</div>
                  <div className="text-[10.5px] leading-snug mt-0.5" style={{ color: 'var(--fg-muted)' }}>
                    {desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
          {mode === 'login' ? (
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                Username or Email
              </label>
              <div className="relative">
                <User
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--fg-muted)' }}
                />
                <input
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => {
                    setError(null);
                    setIdentifier(e.target.value);
                  }}
                  placeholder="dracoaladdin or you@email.com"
                  className="glass-inset w-full rounded-[12px] pl-10 pr-3.5 py-2.5 text-[13.5px]"
                  style={{ color: 'var(--fg)' }}
                />
              </div>
            </div>
          ) : (
            <>
              <VoiceAuroraBar
                buttonLabel="Speak to auto-fill account"
                hint='Try: "My name is Alex, username dracoaladdin, email alex at gmail dot com"'
                onTranscript={(text) => {
                  const parsed = parseAuthSpeech(text);
                  if (parsed.displayName) setDisplayName(parsed.displayName);
                  if (parsed.username) setUsername(parsed.username);
                  if (parsed.email) setEmail(parsed.email);
                  if (parsed.displayName || parsed.username || parsed.email) {
                    setError(null);
                  }
                }}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                    Username
                  </label>
                  <div className="relative">
                    <User
                      className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: 'var(--fg-muted)' }}
                    />
                    <input
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => {
                        setError(null);
                        setUsername(e.target.value);
                      }}
                      placeholder="dracoaladdin"
                      className="glass-inset w-full rounded-[12px] pl-9 pr-3 py-2.5 text-[13px]"
                      style={{ color: 'var(--fg)' }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your name"
                    className="glass-inset w-full rounded-[12px] px-3 py-2.5 text-[13px]"
                    style={{ color: 'var(--fg)' }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                  Email
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: 'var(--fg-muted)' }}
                  />
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setError(null);
                      setEmail(e.target.value);
                    }}
                    placeholder="you@example.com"
                    className="glass-inset w-full rounded-[12px] pl-10 pr-3.5 py-2.5 text-[13.5px]"
                    style={{ color: 'var(--fg)' }}
                  />
                </div>
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
              Password
            </label>
            <div className="relative">
              <Lock
                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--fg-muted)' }}
              />
              <input
                type={showPw ? 'text' : 'password'}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => {
                  setError(null);
                  setPassword(e.target.value);
                }}
                placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                className="glass-inset w-full rounded-[12px] pl-10 pr-10 py-2.5 text-[13.5px]"
                style={{ color: 'var(--fg)' }}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                style={{ color: 'var(--fg-muted)' }}
                aria-label={showPw ? 'Hide password' : 'Show password'}
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Save Info (Remember Me) — off by default so exiting requires re-sign in */}
          <button
            type="button"
            onClick={() => {
              play('tap');
              setRememberMe((v) => !v);
            }}
            className="glass-inset t-press w-full rounded-[12px] px-3 py-2 flex items-center justify-between gap-2.5 cursor-pointer text-left"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-4.5 h-4.5 rounded-[6px] flex items-center justify-center shrink-0 transition-colors"
                style={{
                  background: rememberMe ? 'var(--accent)' : 'transparent',
                  border: rememberMe ? '1.5px solid var(--accent)' : '1.5px solid var(--border-strong)',
                  color: '#ffffff',
                }}
              >
                {rememberMe && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <div className="min-w-0">
                <div className="text-[12px] font-semibold leading-tight">Save info</div>
                <div className="text-[10.5px] truncate" style={{ color: 'var(--fg-muted)' }}>
                  {rememberMe
                    ? 'Stay signed in when you leave & return'
                    : 'Off — you will re-sign in every time you exit'}
                </div>
              </div>
            </div>
          </button>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="rounded-[11px] px-3 py-2 text-[12px] font-medium"
                style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="submit"
            disabled={busy}
            className="metal-btn t-press w-full rounded-full py-3 px-5 text-[13.5px] font-semibold cursor-pointer inline-flex items-center justify-center gap-2 mt-1"
            style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            {mode === 'signup'
              ? hasExistingUsers
                ? 'Create Account'
                : 'Create Owner Account'
              : 'Sign In'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="text-[11px] text-center leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
          Passwords are salted & SHA-256 hashed locally. Static GitHub Pages storage keeps accounts on this browser — connect a backend like Supabase anytime for multi-device sync.
        </p>
      </motion.div>
    </div>
  );
}
