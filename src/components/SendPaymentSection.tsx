import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import {
  DollarSign,
  ExternalLink,
  CheckCircle2,
  Link2,
  Check,
  QrCode,
} from 'lucide-react';
import { RobuxIcon } from './Icons';
import { CopyButton } from './TransitionsPrimitives';
import { ConnectedAccounts, MascotMood, Payment, Project, SavedPerson, ShareEntry } from '../types';
import {
  buildCashAppUrl,
  formatRobux,
  formatUSD,
  parseRobloxGamepassId,
} from '../lib/storage';
import { ShareEditor } from './ShareEditor';
import { DistortionWaveCard } from './DistortionWaveCard';
import { VoiceAuroraBar } from './VoiceAuroraBar';
import { parsePaymentSpeech } from '../lib/voiceParser';
import { springs } from '../lib/motion';
import { useSound } from '../lib/sounds';

interface SendPaymentSectionProps {
  accounts: ConnectedAccounts;
  onUpdateAccounts: (next: ConnectedAccounts) => void;
  projects: Project[];
  savedPeople: SavedPerson[];
  initialRail?: 'cashapp' | 'roblox';
  prefillRecipient?: SavedPerson | null;
  onLogPayment: (payment: Payment) => void;
  onMascotReact: (mood: MascotMood, message: string) => void;
}

export function SendPaymentSection({
  accounts,
  onUpdateAccounts,
  projects,
  savedPeople,
  initialRail = 'cashapp',
  prefillRecipient,
  onLogPayment,
  onMascotReact,
}: SendPaymentSectionProps) {
  const { play } = useSound();
  const [rail, setRail] = useState<'cashapp' | 'roblox'>(initialRail);

  useEffect(() => {
    setRail(initialRail);
  }, [initialRail]);

  // Connect inputs
  const [myCashtagInput, setMyCashtagInput] = useState(accounts.cashappTag || '');
  const [myRobloxInput, setMyRobloxInput] = useState(accounts.robloxUsername || '');

  // Cash App send state
  const [cashRecipient, setCashRecipient] = useState(prefillRecipient?.cashtag || '');
  const [cashTitle, setCashTitle] = useState('');
  const [cashProjectId, setCashProjectId] = useState('');
  const [cashAmount, setCashAmount] = useState('');
  const [cashNotes, setCashNotes] = useState('');
  const [cashShares, setCashShares] = useState<ShareEntry[]>([
    { id: 'cs-1', name: prefillRecipient?.name || '', percentage: 100 },
  ]);
  const [showQr, setShowQr] = useState(false);

  // Distortion wave receipt states (libraries.dev style!)
  const [cashWaveKey, setCashWaveKey] = useState(0);
  const [cashReceipt, setCashReceipt] = useState<{
    recipient: string;
    amount: number;
    note: string;
    time: string;
  } | null>(null);

  // Roblox Gamepass send state
  const [gpUrl, setGpUrl] = useState('');
  const [gpTitle, setGpTitle] = useState('');
  const [gpProjectId, setGpProjectId] = useState('');
  const [gpRobux, setGpRobux] = useState('');
  const [gpCreator, setGpCreator] = useState(prefillRecipient?.robloxUser || '');
  const [gpNotes, setGpNotes] = useState('');
  const [gpShares, setGpShares] = useState<ShareEntry[]>([
    { id: 'rs-1', name: prefillRecipient?.name || '', percentage: 100 },
  ]);

  const [gpWaveKey, setGpWaveKey] = useState(0);
  const [gpReceipt, setGpReceipt] = useState<{
    creator: string;
    robux: number;
    note: string;
    time: string;
  } | null>(null);

  const cashNum = parseFloat(cashAmount) || 0;
  const cashPayUrl = buildCashAppUrl(cashRecipient, cashNum);
  const robuxNum = parseInt(gpRobux, 10) || 0;
  const gpId = parseRobloxGamepassId(gpUrl);
  const estimatedUsd = robuxNum * 0.0035;

  const connectCashApp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = myCashtagInput.trim();
    if (!cleaned) return;
    const formatted = cleaned.startsWith('$') ? cleaned : `$${cleaned}`;
    play('success');
    onUpdateAccounts({ ...accounts, cashappTag: formatted, cashappConnected: true });
    onMascotReact('happy', `Cash App ${formatted} connected!`);
  };

  const connectRoblox = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = myRobloxInput.trim();
    if (!cleaned) return;
    play('success');
    onUpdateAccounts({ ...accounts, robloxUsername: cleaned, robloxConnected: true });
    onMascotReact('happy', `Roblox @${cleaned} linked!`);
  };

  const handleConfirmCashApp = () => {
    if (!cashRecipient.trim() || cashNum <= 0) return;
    const cleanTag = cashRecipient.trim().startsWith('$')
      ? cashRecipient.trim()
      : `$${cashRecipient.trim()}`;
    const cleanShares = cashShares
      .filter((s) => s.name.trim() && s.percentage > 0)
      .map((s) => ({ ...s, name: s.name.trim() }));

    // Trigger iridescent upward distortion wave!
    play('strum');
    setCashWaveKey((k) => k + 1);

    const timeStr = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const snapshot = {
      recipient: cleanTag,
      amount: cashNum,
      note: cashNotes.trim() || cashTitle.trim() || 'Commission payment',
      time: timeStr,
    };

    // Swap card face right as the wave crests over the middle (~340ms)
    window.setTimeout(() => {
      play('coin');
      setCashReceipt(snapshot);
      onLogPayment({
        id: `pay-${Date.now()}`,
        title: cashTitle.trim() || `Cash App to ${cleanTag}`,
        projectId: cashProjectId || undefined,
        method: 'cashapp',
        currency: 'usd',
        amount: cashNum,
        date: new Date().toISOString().slice(0, 10),
        recipientHandle: cleanTag,
        notes: cashNotes.trim() || undefined,
        shares:
          cleanShares.length > 0
            ? cleanShares
            : [{ id: `sh-${Date.now()}`, name: cleanTag.replace(/^\$/, ''), percentage: 100 }],
        status: 'paid',
        createdAt: Date.now(),
      });
      setCashTitle('');
      setCashAmount('');
      setCashNotes('');
      onMascotReact('excited', `Sent & logged ${formatUSD(snapshot.amount)} to ${cleanTag}!`);
    }, 340);
  };

  const handleResetCashReceipt = () => {
    play('tap');
    setCashWaveKey((k) => k + 1);
    window.setTimeout(() => setCashReceipt(null), 260);
  };

  const handleConfirmRoblox = () => {
    if (!gpUrl.trim() || robuxNum <= 0) return;
    const cleanShares = gpShares
      .filter((s) => s.name.trim() && s.percentage > 0)
      .map((s) => ({ ...s, name: s.name.trim() }));

    play('strum');
    setGpWaveKey((k) => k + 1);

    const timeStr = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const snapshot = {
      creator: gpCreator.trim() ? `@${gpCreator.trim()}` : gpId ? `Gamepass #${gpId}` : 'Roblox Creator',
      robux: robuxNum,
      note: gpNotes.trim() || gpTitle.trim() || 'Roblox Gamepass',
      time: timeStr,
    };

    window.setTimeout(() => {
      play('coin');
      setGpReceipt(snapshot);
      onLogPayment({
        id: `pay-${Date.now()}`,
        title: gpTitle.trim() || `Roblox Gamepass${gpId ? ` #${gpId}` : ''}`,
        projectId: gpProjectId || undefined,
        method: 'roblox',
        currency: 'robux',
        amount: robuxNum,
        date: new Date().toISOString().slice(0, 10),
        recipientHandle: gpCreator.trim() || undefined,
        gamepassUrl: gpUrl.trim(),
        notes: gpNotes.trim() || undefined,
        shares:
          cleanShares.length > 0
            ? cleanShares
            : gpCreator.trim()
              ? [{ id: `sh-${Date.now()}`, name: gpCreator.trim(), percentage: 100 }]
              : [],
        status: 'paid',
        createdAt: Date.now(),
      });
      setGpUrl('');
      setGpTitle('');
      setGpRobux('');
      setGpNotes('');
      onMascotReact('excited', `Logged ${formatRobux(snapshot.robux)} Gamepass!`);
    }, 340);
  };

  const handleResetGpReceipt = () => {
    play('tap');
    setGpWaveKey((k) => k + 1);
    window.setTimeout(() => setGpReceipt(null), 260);
  };

  const formattedCashTag = cashRecipient.trim()
    ? cashRecipient.trim().startsWith('$')
      ? cashRecipient.trim()
      : `$${cashRecipient.trim()}`
    : '$recipient';

  return (
    <div className="space-y-6">
      {/* Top Rail Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-[22px] font-semibold tracking-tight text-white sky-text">
            Send & Log Payment
          </h2>
          <p className="text-[13px] text-white/85 sky-text">
            Pay through Cash App or Roblox Gamepasses and watch the distortion wave lock your receipt in.
          </p>
        </div>

        <div className="glass-rail inline-flex rounded-full p-1 self-start">
          {(
            [
              { id: 'cashapp', label: 'Cash App ($)', Icon: DollarSign, color: 'var(--cashapp)' },
              { id: 'roblox', label: 'Roblox Gamepass (R$)', Icon: RobuxIcon, color: 'var(--roblox)' },
            ] as const
          ).map(({ id, label, Icon, color }) => {
            const active = rail === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  play('select');
                  setRail(id);
                  onMascotReact(
                    'thinking',
                    id === 'cashapp' ? 'Ready to send via Cash App!' : 'Paste a Roblox Gamepass link!'
                  );
                }}
                className="relative inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12.5px] font-medium rounded-[9px] cursor-pointer"
                style={{ color: active ? 'var(--fg)' : 'var(--fg-muted)' }}
              >
                {active && (
                  <motion.span
                    layoutId="send-rail-pill"
                    transition={springs.morph}
                    className="liquid-pill absolute inset-0 rounded-[9px]"
                  />
                )}
                <Icon className="w-3.5 h-3.5 relative z-10" style={{ color }} />
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Voice Auto-Fill Bar (works for both Cash App & Roblox Gamepass) */}
      <VoiceAuroraBar
        buttonLabel="Voice Auto-Fill Transfer"
        hint='Try: "Send $150 on Cash App to $maya for Icon Art, 60% Maya 40% Kai" or "Pay 4500 robux gamepass to Nova for UI Pack"'
        onTranscript={(text) => {
          const parsed = parsePaymentSpeech(text);
          const targetRail =
            parsed.method === 'roblox'
              ? 'roblox'
              : parsed.method === 'cashapp'
                ? 'cashapp'
                : rail;

          if (targetRail !== rail) {
            setRail(targetRail);
          }

          if (targetRail === 'roblox') {
            if (parsed.amount !== undefined) {
              setGpReceipt(null);
              setGpRobux(String(Math.round(parsed.amount)));
            }
            if (parsed.recipientHandle) {
              setGpReceipt(null);
              setGpCreator(parsed.recipientHandle.replace(/^[@$]/, ''));
            }
            if (parsed.title) setGpTitle(parsed.title);
            if (parsed.shares && parsed.shares.length > 0) setGpShares(parsed.shares);
          } else {
            if (parsed.amount !== undefined) {
              setCashReceipt(null);
              setCashAmount(String(parsed.amount));
            }
            if (parsed.recipientHandle) {
              setCashReceipt(null);
              setCashRecipient(parsed.recipientHandle);
            }
            if (parsed.title) setCashTitle(parsed.title);
            if (parsed.shares && parsed.shares.length > 0) setCashShares(parsed.shares);
          }
        }}
      />

      {rail === 'cashapp' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Cash App Connection + Details Form */}
          <div className="lg:col-span-7 space-y-5">
            <form
              onSubmit={connectCashApp}
              className="rounded-[18px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0"
                  style={{ background: 'var(--cashapp-bg)', color: 'var(--cashapp)' }}
                >
                  <DollarSign className="w-4.5 h-4.5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-semibold">Your Cash App</span>
                    {accounts.cashappConnected && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                        style={{ background: 'var(--cashapp-bg)', color: 'var(--cashapp)' }}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {accounts.cashappTag}
                      </span>
                    )}
                  </div>
                  <p className="text-[12px]" style={{ color: 'var(--fg-muted)' }}>
                    Connect your $cashtag to pre-fill transfers cleanly.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={myCashtagInput}
                  onChange={(e) => setMyCashtagInput(e.target.value)}
                  placeholder="$yourtag"
                  className="w-32 rounded-[9px] px-2.5 py-1.5 text-[12.5px]"
                  style={{
                    background: 'var(--surface-subtle)',
                    border: '1px solid var(--border)',
                    color: 'var(--fg)',
                  }}
                />
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.96 }}
                  className="metal-btn rounded-[9px] px-3 py-1.5 text-[12.5px] font-medium cursor-pointer shrink-0"
                  style={{ background: 'var(--cashapp)', color: '#052e16' }}
                >
                  {accounts.cashappConnected ? 'Update' : 'Connect'}
                </motion.button>
              </div>
            </form>

            <div
              className="rounded-[20px] p-5 space-y-4"
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              {savedPeople.some((p) => p.cashtag) && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11.5px] mr-1" style={{ color: 'var(--fg-muted)' }}>
                    Quick pay:
                  </span>
                  {savedPeople
                    .filter((p) => p.cashtag)
                    .map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => {
                          play('tap');
                          setCashReceipt(null);
                          setCashRecipient(p.cashtag || '');
                          setCashShares([{ id: `cs-${Date.now()}`, name: p.name, percentage: 100 }]);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] cursor-pointer"
                        style={{
                          background: 'var(--surface-subtle)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
                        {p.name} <span style={{ color: 'var(--fg-muted)' }}>{p.cashtag}</span>
                      </button>
                    ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                    Recipient $cashtag
                  </label>
                  <input
                    type="text"
                    value={cashRecipient}
                    onChange={(e) => {
                      setCashReceipt(null);
                      setCashRecipient(e.target.value);
                    }}
                    placeholder="$artistTag"
                    className="w-full rounded-[10px] px-3 py-2 text-[13.5px]"
                    style={{
                      background: 'var(--surface-subtle)',
                      border: '1px solid var(--border)',
                      color: 'var(--fg)',
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                    Amount (USD)
                  </label>
                  <div className="relative">
                    <span
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px]"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      $
                    </span>
                    <input
                      type="number"
                      min={0.01}
                      step={0.01}
                      value={cashAmount}
                      onChange={(e) => {
                        setCashReceipt(null);
                        setCashAmount(e.target.value);
                      }}
                      placeholder="150.00"
                      className="w-full tabular-nums rounded-[10px] pl-7 pr-3 py-2 text-[13.5px]"
                      style={{
                        background: 'var(--surface-subtle)',
                        border: '1px solid var(--border)',
                        color: 'var(--fg)',
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                    Payment Title / Commission Name
                  </label>
                  <input
                    type="text"
                    value={cashTitle}
                    onChange={(e) => setCashTitle(e.target.value)}
                    placeholder="e.g. Character Sheet Deposit"
                    className="w-full rounded-[10px] px-3 py-2 text-[13.5px]"
                    style={{
                      background: 'var(--surface-subtle)',
                      border: '1px solid var(--border)',
                      color: 'var(--fg)',
                    }}
                  />
                </div>
                {projects.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                      Project (optional)
                    </label>
                    <select
                      value={cashProjectId}
                      onChange={(e) => setCashProjectId(e.target.value)}
                      className="w-full rounded-[10px] px-3 py-2 text-[13px] cursor-pointer"
                      style={{
                        background: 'var(--surface-subtle)',
                        border: '1px solid var(--border)',
                        color: 'var(--fg)',
                      }}
                    >
                      <option value="">No project</option>
                      {projects.map((pr) => (
                        <option key={pr.id} value={pr.id}>
                          {pr.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <ShareEditor
                shares={cashShares}
                onChange={setCashShares}
                totalAmount={cashNum}
                currency="usd"
                savedPeople={savedPeople}
              />

              <div className="space-y-1.5">
                <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                  Note (optional)
                </label>
                <input
                  type="text"
                  value={cashNotes}
                  onChange={(e) => setCashNotes(e.target.value)}
                  placeholder="Receipt or milestone note..."
                  className="w-full rounded-[10px] px-3 py-2 text-[13px]"
                  style={{
                    background: 'var(--surface-subtle)',
                    border: '1px solid var(--border)',
                    color: 'var(--fg)',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Right: libraries.dev Distortion Wave Send-Money Card */}
          <div className="lg:col-span-5 sticky top-20">
            <DistortionWaveCard waveTrigger={cashWaveKey} variant="cashapp">
              <div className="p-6 space-y-5">
                {/* Centered Avatar / Checkmark + Amount */}
                <div className="flex flex-col items-center text-center pt-1">
                  <AnimatePresence mode="wait">
                    {cashReceipt ? (
                      <motion.div
                        key="sent-check"
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.7, opacity: 0 }}
                        transition={springs.playful}
                        className="w-14 h-14 rounded-full flex items-center justify-center mb-3"
                        style={{
                          background: 'var(--cashapp)',
                          color: '#ffffff',
                          boxShadow: '0 8px 24px rgba(0, 184, 92, 0.45)',
                        }}
                      >
                        <Check className="w-7 h-7 stroke-[2.8]" />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="send-avatar"
                        initial={{ scale: 0.85, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        className="w-14 h-14 rounded-full flex items-center justify-center text-[18px] font-semibold mb-3"
                        style={{
                          background: 'var(--cashapp-bg)',
                          color: 'var(--cashapp)',
                          border: '1.5px solid var(--cashapp)',
                        }}
                      >
                        {cashRecipient.trim()
                          ? cashRecipient.trim().replace(/^\$/, '').slice(0, 2).toUpperCase()
                          : '$'}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="text-[13px]" style={{ color: 'var(--fg-muted)' }}>
                    {cashReceipt ? 'Sent to ' : 'Sending to '}
                    <span className="font-semibold" style={{ color: 'var(--fg)' }}>
                      {cashReceipt ? cashReceipt.recipient : formattedCashTag}
                    </span>
                  </div>
                  <div className="text-[32px] font-semibold tabular-nums tracking-tight mt-0.5">
                    {cashReceipt
                      ? formatUSD(cashReceipt.amount)
                      : cashNum > 0
                        ? formatUSD(cashNum)
                        : '$0.00'}
                  </div>
                </div>

                {/* Crisp 4-Row Receipt Summary Table (exact video layout!) */}
                <div
                  className="divide-y text-[13px]"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span style={{ color: 'var(--fg-muted)' }}>From</span>
                    <span className="font-medium">
                      {accounts.cashappConnected ? `Cash App · ${accounts.cashappTag}` : 'Cash App'}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span style={{ color: 'var(--fg-muted)' }}>
                      {cashReceipt ? 'Arrived' : 'Arrives'}
                    </span>
                    <span className="font-medium tabular-nums">
                      {cashReceipt ? cashReceipt.time : 'In seconds'}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span style={{ color: 'var(--fg-muted)' }}>Fee</span>
                    <span className="font-medium" style={{ color: 'var(--cashapp)' }}>
                      Free
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span style={{ color: 'var(--fg-muted)' }}>Note</span>
                    <span className="font-medium truncate max-w-[180px]">
                      {cashReceipt
                        ? cashReceipt.note
                        : cashNotes.trim() || cashTitle.trim() || 'Commission'}
                    </span>
                  </div>
                </div>

                {/* Optional Collapsible QR Code */}
                <AnimatePresence>
                  {showQr && !cashReceipt && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden flex justify-center"
                    >
                      <div className="bg-white p-3 rounded-[14px] shadow-xs">
                        <QRCodeSVG value={cashPayUrl} size={126} fgColor="#0b1e3b" bgColor="#ffffff" />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Bottom Action Pill Buttons */}
                {cashReceipt ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={handleResetCashReceipt}
                    className="metal-btn w-full rounded-full py-3 px-5 text-[13.5px] font-semibold cursor-pointer"
                    style={{ background: 'var(--fg)', color: 'var(--surface)' }}
                  >
                    Done
                  </motion.button>
                ) : (
                  <div className="space-y-2.5">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      disabled={!cashRecipient.trim() || cashNum <= 0}
                      onClick={handleConfirmCashApp}
                      className="metal-btn w-full rounded-full py-3 px-5 text-[13.5px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
                    >
                      Confirm & Log
                    </motion.button>

                    <div className="flex items-center gap-2">
                      <a
                        href={cashPayUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => play('open')}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2 px-3.5 text-[12px] font-medium transition-opacity ${
                          !cashRecipient.trim() ? 'pointer-events-none opacity-40' : 'hover:opacity-90'
                        }`}
                        style={{ background: 'var(--cashapp-bg)', color: 'var(--cashapp)' }}
                      >
                        Open Cash App
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          play('tap');
                          setShowQr((v) => !v);
                        }}
                        className="inline-flex items-center justify-center p-2 rounded-full cursor-pointer"
                        style={{
                          background: 'var(--surface-subtle)',
                          border: '1px solid var(--border)',
                          color: 'var(--fg-secondary)',
                        }}
                        title="Toggle QR code"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                      </button>
                      <CopyButton value={cashPayUrl} label="Copy link" />
                    </div>
                  </div>
                )}
              </div>
            </DistortionWaveCard>
          </div>
        </div>
      ) : (
        /* Roblox Gamepass Rail */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-5">
            <form
              onSubmit={connectRoblox}
              className="rounded-[18px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0"
                  style={{ background: 'var(--roblox-bg)', color: 'var(--roblox)' }}
                >
                  <RobuxIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-semibold">Your Roblox Account</span>
                    {accounts.robloxConnected && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                        style={{ background: 'var(--roblox-bg)', color: 'var(--roblox)' }}
                      >
                        <CheckCircle2 className="w-3 h-3" />@{accounts.robloxUsername}
                      </span>
                    )}
                  </div>
                  <p className="text-[12px]" style={{ color: 'var(--fg-muted)' }}>
                    Track every Gamepass link and keep Robux spent separate.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={myRobloxInput}
                  onChange={(e) => setMyRobloxInput(e.target.value)}
                  placeholder="RobloxUsername"
                  className="w-36 rounded-[9px] px-2.5 py-1.5 text-[12.5px]"
                  style={{
                    background: 'var(--surface-subtle)',
                    border: '1px solid var(--border)',
                    color: 'var(--fg)',
                  }}
                />
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.96 }}
                  className="metal-btn rounded-[9px] px-3 py-1.5 text-[12.5px] font-medium cursor-pointer shrink-0"
                  style={{ background: 'var(--roblox)', color: '#ffffff' }}
                >
                  {accounts.robloxConnected ? 'Update' : 'Connect'}
                </motion.button>
              </div>
            </form>

            <div
              className="rounded-[20px] p-5 space-y-4"
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                  Roblox Gamepass Link
                </label>
                <div className="relative">
                  <Link2
                    className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: 'var(--fg-muted)' }}
                  />
                  <input
                    type="url"
                    value={gpUrl}
                    onChange={(e) => {
                      setGpReceipt(null);
                      setGpUrl(e.target.value);
                    }}
                    placeholder="https://www.roblox.com/game-pass/12345678/Commission-Pass"
                    className="w-full rounded-[10px] pl-9 pr-3 py-2 text-[13px]"
                    style={{
                      background: 'var(--surface-subtle)',
                      border: '1px solid var(--border)',
                      color: 'var(--fg)',
                    }}
                  />
                </div>
                {gpId && (
                  <div className="text-[11.5px]" style={{ color: 'var(--roblox)' }}>
                    Detected Gamepass ID: <span className="font-mono font-medium">#{gpId}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                    Robux Spent (R$)
                  </label>
                  <div className="relative">
                    <span
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12.5px] font-medium"
                      style={{ color: 'var(--roblox)' }}
                    >
                      R$
                    </span>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={gpRobux}
                      onChange={(e) => {
                        setGpReceipt(null);
                        setGpRobux(e.target.value);
                      }}
                      placeholder="3500"
                      className="w-full tabular-nums rounded-[10px] pl-9 pr-3 py-2 text-[13.5px]"
                      style={{
                        background: 'var(--surface-subtle)',
                        border: '1px solid var(--border)',
                        color: 'var(--fg)',
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                    Creator Username (optional)
                  </label>
                  <input
                    type="text"
                    value={gpCreator}
                    onChange={(e) => setGpCreator(e.target.value)}
                    placeholder="CreatorName"
                    className="w-full rounded-[10px] px-3 py-2 text-[13.5px]"
                    style={{
                      background: 'var(--surface-subtle)',
                      border: '1px solid var(--border)',
                      color: 'var(--fg)',
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                    Commission / Item Title
                  </label>
                  <input
                    type="text"
                    value={gpTitle}
                    onChange={(e) => setGpTitle(e.target.value)}
                    placeholder="e.g. Custom Sword VFX Gamepass"
                    className="w-full rounded-[10px] px-3 py-2 text-[13.5px]"
                    style={{
                      background: 'var(--surface-subtle)',
                      border: '1px solid var(--border)',
                      color: 'var(--fg)',
                    }}
                  />
                </div>
                {projects.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                      Project (optional)
                    </label>
                    <select
                      value={gpProjectId}
                      onChange={(e) => setGpProjectId(e.target.value)}
                      className="w-full rounded-[10px] px-3 py-2 text-[13px] cursor-pointer"
                      style={{
                        background: 'var(--surface-subtle)',
                        border: '1px solid var(--border)',
                        color: 'var(--fg)',
                      }}
                    >
                      <option value="">No project</option>
                      {projects.map((pr) => (
                        <option key={pr.id} value={pr.id}>
                          {pr.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <ShareEditor
                shares={gpShares}
                onChange={setGpShares}
                totalAmount={robuxNum}
                currency="robux"
                savedPeople={savedPeople}
              />

              <div className="space-y-1.5">
                <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                  Notes (optional)
                </label>
                <input
                  type="text"
                  value={gpNotes}
                  onChange={(e) => setGpNotes(e.target.value)}
                  placeholder="Tax covered, asset delivery notes..."
                  className="w-full rounded-[10px] px-3 py-2 text-[13px]"
                  style={{
                    background: 'var(--surface-subtle)',
                    border: '1px solid var(--border)',
                    color: 'var(--fg)',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Right: Distortion Wave Roblox Gamepass Checkout Card */}
          <div className="lg:col-span-5 sticky top-20">
            <DistortionWaveCard waveTrigger={gpWaveKey} variant="roblox">
              <div className="p-6 space-y-5">
                <div className="flex flex-col items-center text-center pt-1">
                  <AnimatePresence mode="wait">
                    {gpReceipt ? (
                      <motion.div
                        key="gp-check"
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.7, opacity: 0 }}
                        transition={springs.playful}
                        className="w-14 h-14 rounded-full flex items-center justify-center mb-3"
                        style={{
                          background: 'var(--roblox)',
                          color: '#ffffff',
                          boxShadow: '0 8px 24px rgba(79, 70, 229, 0.48)',
                        }}
                      >
                        <Check className="w-7 h-7 stroke-[2.8]" />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="gp-icon"
                        initial={{ scale: 0.85, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        className="w-14 h-14 rounded-full flex items-center justify-center mb-3"
                        style={{
                          background: 'var(--roblox-bg)',
                          color: 'var(--roblox)',
                          border: '1.5px solid var(--roblox)',
                        }}
                      >
                        <RobuxIcon className="w-7 h-7" />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="text-[13px]" style={{ color: 'var(--fg-muted)' }}>
                    {gpReceipt ? 'Logged for ' : 'Gamepass for '}
                    <span className="font-semibold" style={{ color: 'var(--fg)' }}>
                      {gpReceipt
                        ? gpReceipt.creator
                        : gpCreator.trim()
                          ? `@${gpCreator.trim()}`
                          : 'Roblox Creator'}
                    </span>
                  </div>
                  <div
                    className="text-[32px] font-semibold tabular-nums tracking-tight mt-0.5"
                    style={{ color: 'var(--roblox)' }}
                  >
                    {gpReceipt
                      ? formatRobux(gpReceipt.robux)
                      : robuxNum > 0
                        ? formatRobux(robuxNum)
                        : 'R$ 0'}
                  </div>
                </div>

                {/* 4-Row Receipt Summary Table */}
                <div className="divide-y text-[13px]" style={{ borderColor: 'var(--border)' }}>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span style={{ color: 'var(--fg-muted)' }}>From</span>
                    <span className="font-medium">
                      {accounts.robloxConnected ? `@${accounts.robloxUsername}` : 'Roblox Account'}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span style={{ color: 'var(--fg-muted)' }}>Creator gets</span>
                    <span className="font-medium tabular-nums">
                      {formatRobux(Math.round((gpReceipt ? gpReceipt.robux : robuxNum) * 0.7))} (70%)
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span style={{ color: 'var(--fg-muted)' }}>DevEx Est.</span>
                    <span className="font-medium tabular-nums">
                      {formatUSD((gpReceipt ? gpReceipt.robux : robuxNum) * 0.0035 || estimatedUsd)}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span style={{ color: 'var(--fg-muted)' }}>
                      {gpReceipt ? 'Logged' : 'Note'}
                    </span>
                    <span className="font-medium truncate max-w-[180px]">
                      {gpReceipt ? gpReceipt.time : gpNotes.trim() || gpTitle.trim() || 'Gamepass'}
                    </span>
                  </div>
                </div>

                {gpReceipt ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={handleResetGpReceipt}
                    className="metal-btn w-full rounded-full py-3 px-5 text-[13.5px] font-semibold cursor-pointer"
                    style={{ background: 'var(--fg)', color: 'var(--surface)' }}
                  >
                    Done
                  </motion.button>
                ) : (
                  <div className="space-y-2.5">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      disabled={!gpUrl.trim() || robuxNum <= 0}
                      onClick={handleConfirmRoblox}
                      className="metal-btn w-full rounded-full py-3 px-5 text-[13.5px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      style={{ background: 'var(--roblox)', color: '#ffffff' }}
                    >
                      Confirm & Log Robux
                    </motion.button>

                    <a
                      href={gpUrl || '#'}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => play('open')}
                      className={`w-full inline-flex items-center justify-center gap-1.5 rounded-full py-2 px-4 text-[12px] font-medium transition-opacity ${
                        !gpUrl.trim() ? 'pointer-events-none opacity-40' : 'hover:opacity-90'
                      }`}
                      style={{ background: 'var(--roblox-bg)', color: 'var(--roblox)' }}
                    >
                      Open Gamepass on Roblox
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            </DistortionWaveCard>
          </div>
        </div>
      )}
    </div>
  );
}
