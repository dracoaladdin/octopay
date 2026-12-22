import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import {
  DollarSign,
  TrendingUp,
  Calendar,
  Check,
  QrCode,
  Link2,
  CreditCard,
  ArrowDownLeft,
} from 'lucide-react';
import {
  ConnectedAccounts,
  CurrencyType,
  MascotMood,
  Payment,
  PaymentMethod,
  Project,
  SavedPerson,
  ShareEntry,
} from '../types';
import { buildCashAppUrl, formatRobux, formatUSD, parseRobloxGamepassId } from '../lib/storage';
import { RobuxIcon } from './Icons';
import { DistortionWaveCard } from './DistortionWaveCard';
import { ShareEditor } from './ShareEditor';
import { VoiceAuroraBar } from './VoiceAuroraBar';
import { CopyButton } from './TransitionsPrimitives';
import { parsePaymentSpeech } from '../lib/voiceParser';
import { springs } from '../lib/motion';
import { useSound } from '../lib/sounds';

interface ReceiveIncomeSectionProps {
  payments: Payment[]; // incoming payments only
  accounts: ConnectedAccounts;
  projects: Project[];
  savedPeople: SavedPerson[];
  currentUserName: string;
  initialRail?: 'cashapp' | 'roblox';
  onLogIncome: (payment: Payment) => void;
  onMascotReact: (mood: MascotMood, message: string) => void;
}

function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7); // YYYY-MM
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

export function ReceiveIncomeSection({
  payments,
  accounts,
  projects,
  savedPeople,
  currentUserName,
  initialRail = 'cashapp',
  onLogIncome,
  onMascotReact,
}: ReceiveIncomeSectionProps) {
  const { play } = useSound();
  const [method, setMethod] = useState<PaymentMethod>(initialRail);
  const currency: CurrencyType = method === 'roblox' ? 'robux' : 'usd';

  const [clientHandle, setClientHandle] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [projectId, setProjectId] = useState('');
  const [gamepassUrl, setGamepassUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [shares, setShares] = useState<ShareEntry[]>([
    { id: 'inc-me', name: currentUserName || 'Me', percentage: 100 },
  ]);
  const [showQr, setShowQr] = useState(false);

  const [waveKey, setWaveKey] = useState(0);
  const [receipt, setReceipt] = useState<{
    from: string;
    amount: number;
    currency: CurrencyType;
    note: string;
    time: string;
  } | null>(null);

  const nowMonthKey = new Date().toISOString().slice(0, 7);

  // Monthly earnings breakdown across all logged income
  const monthlyStats = useMemo(() => {
    const byMonth = new Map<string, { usd: number; robux: number; count: number }>();
    let thisMonthUsd = 0;
    let thisMonthRobux = 0;
    let thisMonthCount = 0;

    for (const p of payments) {
      const mk = getMonthKey(p.date);
      const cur = byMonth.get(mk) || { usd: 0, robux: 0, count: 0 };
      if (p.currency === 'robux') cur.robux += p.amount;
      else cur.usd += p.amount;
      cur.count += 1;
      byMonth.set(mk, cur);

      if (mk === nowMonthKey) {
        if (p.currency === 'robux') thisMonthRobux += p.amount;
        else thisMonthUsd += p.amount;
        thisMonthCount += 1;
      }
    }

    const months = Array.from(byMonth.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 6);

    return { thisMonthUsd, thisMonthRobux, thisMonthCount, months };
  }, [payments, nowMonthKey]);

  const numAmount = parseFloat(amount) || 0;
  const gpId = parseRobloxGamepassId(gamepassUrl);
  const myRequestLink = accounts.cashappTag
    ? buildCashAppUrl(accounts.cashappTag, numAmount)
    : '';

  const handleConfirmIncome = () => {
    if (numAmount <= 0) return;
    const cleanFrom = clientHandle.trim() || 'Client';
    const cleanShares = shares
      .filter((s) => s.name.trim() && s.percentage > 0)
      .map((s) => ({ ...s, name: s.name.trim() }));

    play('strum');
    setWaveKey((k) => k + 1);

    const timeStr = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const snapshot = {
      from: cleanFrom,
      amount: currency === 'robux' ? Math.round(numAmount) : numAmount,
      currency,
      note: notes.trim() || title.trim() || 'Client payout',
      time: timeStr,
    };

    window.setTimeout(() => {
      play('coin');
      setReceipt(snapshot);
      onLogIncome({
        id: `inc-${Date.now()}`,
        title: title.trim() || `Paid by ${cleanFrom}`,
        projectId: projectId || undefined,
        method,
        currency,
        direction: 'incoming',
        amount: snapshot.amount,
        date,
        recipientHandle: cleanFrom,
        gamepassUrl: method === 'roblox' && gamepassUrl.trim() ? gamepassUrl.trim() : undefined,
        notes: notes.trim() || undefined,
        shares:
          cleanShares.length > 0
            ? cleanShares
            : [{ id: `inc-sh-${Date.now()}`, name: currentUserName || 'Me', percentage: 100 }],
        status: 'paid',
        createdAt: Date.now(),
      });
      setTitle('');
      setAmount('');
      setNotes('');
      setGamepassUrl('');
      const amtStr =
        snapshot.currency === 'robux'
          ? formatRobux(snapshot.amount)
          : formatUSD(snapshot.amount);
      onMascotReact('excited', `Logged +${amtStr} earned from ${cleanFrom}!`);
    }, 340);
  };

  const handleResetReceipt = () => {
    play('tap');
    setWaveKey((k) => k + 1);
    window.setTimeout(() => setReceipt(null), 260);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-[22px] font-semibold tracking-tight text-white sky-text">
            Getting Paid · Earnings Hub
          </h2>
          <p className="text-[13px] text-white/85 sky-text">
            Log every payment you receive, track monthly earnings, and share your link so clients can pay you.
          </p>
        </div>

        <div className="glass-rail inline-flex rounded-full p-1 self-start">
          {(
            [
              { id: 'cashapp', label: 'Cash App ($)', Icon: DollarSign, color: 'var(--cashapp)' },
              { id: 'roblox', label: 'Roblox (R$)', Icon: RobuxIcon, color: 'var(--roblox)' },
              { id: 'other', label: 'Other USD', Icon: CreditCard, color: 'var(--other)' },
            ] as const
          ).map(({ id, label, Icon, color }) => {
            const active = method === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  play('select');
                  setMethod(id);
                  setReceipt(null);
                }}
                className="relative inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium rounded-full cursor-pointer"
                style={{ color: active ? 'var(--fg)' : 'var(--fg-muted)' }}
              >
                {active && (
                  <motion.span
                    layoutId="income-rail-pill"
                    transition={springs.morph}
                    className="liquid-pill absolute inset-0 rounded-full"
                  />
                )}
                <Icon className="w-3.5 h-3.5 relative z-10" style={{ color }} />
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Monthly Earnings Overview Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-panel rounded-[20px] p-4 space-y-1">
          <div className="flex items-center justify-between text-[11.5px] font-medium" style={{ color: 'var(--fg-muted)' }}>
            <span>Made This Month (USD)</span>
            <TrendingUp className="w-3.5 h-3.5" style={{ color: 'var(--cashapp)' }} />
          </div>
          <div className="font-display text-[26px] font-bold tabular-nums" style={{ color: 'var(--cashapp)' }}>
            +{formatUSD(monthlyStats.thisMonthUsd)}
          </div>
          <div className="text-[11px]" style={{ color: 'var(--fg-muted)' }}>
            {formatMonthLabel(nowMonthKey)} · {monthlyStats.thisMonthCount} payout{monthlyStats.thisMonthCount === 1 ? '' : 's'}
          </div>
        </div>

        <div className="glass-panel rounded-[20px] p-4 space-y-1">
          <div className="flex items-center justify-between text-[11.5px] font-medium" style={{ color: 'var(--fg-muted)' }}>
            <span>Made This Month (Robux)</span>
            <RobuxIcon className="w-3.5 h-3.5" style={{ color: 'var(--roblox)' }} />
          </div>
          <div className="font-display text-[26px] font-bold tabular-nums" style={{ color: 'var(--roblox)' }}>
            +{formatRobux(monthlyStats.thisMonthRobux)}
          </div>
          <div className="text-[11px]" style={{ color: 'var(--fg-muted)' }}>
            ~{formatRobux(Math.round(monthlyStats.thisMonthRobux * 0.7))} net after 30% fee
          </div>
        </div>

        <div className="glass-panel rounded-[20px] p-4 space-y-2">
          <div className="flex items-center justify-between text-[11.5px] font-medium" style={{ color: 'var(--fg-muted)' }}>
            <span>Monthly History</span>
            <Calendar className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
          </div>
          {monthlyStats.months.length === 0 ? (
            <div className="text-[12px] pt-1" style={{ color: 'var(--fg-muted)' }}>
              Log your first payout to start your monthly earnings timeline.
            </div>
          ) : (
            <div className="space-y-1 max-h-[68px] overflow-y-auto pr-1">
              {monthlyStats.months.map(([mk, st]) => (
                <div key={mk} className="flex items-center justify-between text-[11.5px]">
                  <span className="font-medium">{formatMonthLabel(mk)}</span>
                  <span className="tabular-nums font-semibold" style={{ color: 'var(--cashapp)' }}>
                    {st.usd > 0 ? formatUSD(st.usd) : ''}
                    {st.usd > 0 && st.robux > 0 ? ' · ' : ''}
                    {st.robux > 0 ? formatRobux(st.robux) : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Voice Auto-Fill for Income */}
      <VoiceAuroraBar
        buttonLabel="Voice Auto-Fill Income"
        hint='Try: "Got paid $250 on Cash App to $alex for Map Build" or "Earned 5000 robux gamepass to Nova for UI Pack"'
        onTranscript={(text) => {
          const parsed = parsePaymentSpeech(text);
          if (parsed.method) setMethod(parsed.method);
          if (parsed.amount !== undefined) {
            setReceipt(null);
            setAmount(String(parsed.amount));
          }
          if (parsed.recipientHandle) {
            setReceipt(null);
            setClientHandle(parsed.recipientHandle);
          }
          if (parsed.title) setTitle(parsed.title);
          if (parsed.shares && parsed.shares.length > 0) setShares(parsed.shares);
        }}
      />

      {/* Main Split: Income Form + Distortion Wave Payout Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 glass-panel rounded-[22px] p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                {method === 'cashapp'
                  ? 'Client $cashtag or Name'
                  : method === 'roblox'
                    ? 'Buyer Roblox Username'
                    : 'Client / Payer Name'}
              </label>
              <input
                type="text"
                value={clientHandle}
                onChange={(e) => {
                  setReceipt(null);
                  setClientHandle(e.target.value);
                }}
                placeholder={method === 'cashapp' ? '$clientTag' : method === 'roblox' ? 'BuyerUsername' : 'Client name'}
                className="glass-inset w-full rounded-[11px] px-3 py-2 text-[13.5px]"
                style={{ color: 'var(--fg)' }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                {currency === 'robux' ? 'Robux Earned (R$)' : 'Amount Earned (USD)'}
              </label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-semibold"
                  style={{ color: currency === 'robux' ? 'var(--roblox)' : 'var(--cashapp)' }}
                >
                  {currency === 'robux' ? 'R$' : '$'}
                </span>
                <input
                  type="number"
                  min={0.01}
                  step={currency === 'robux' ? 1 : 0.01}
                  value={amount}
                  onChange={(e) => {
                    setReceipt(null);
                    setAmount(e.target.value);
                  }}
                  placeholder={currency === 'robux' ? '5000' : '250.00'}
                  className="glass-inset w-full tabular-nums rounded-[11px] pl-9 pr-3 py-2 text-[13.5px]"
                  style={{ color: 'var(--fg)' }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                What did you get paid for?
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Custom Map Commission"
                className="glass-inset w-full rounded-[11px] px-3 py-2 text-[13.5px]"
                style={{ color: 'var(--fg)' }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                Date Received
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="glass-inset w-full tabular-nums rounded-[11px] px-3 py-2 text-[13.5px]"
                style={{ color: 'var(--fg)' }}
              />
            </div>
          </div>

          {projects.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                Project (optional)
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="glass-inset w-full rounded-[11px] px-3 py-2 text-[13px] cursor-pointer"
                style={{ color: 'var(--fg)' }}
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

          {method === 'roblox' && (
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                Gamepass Link (optional)
              </label>
              <div className="relative">
                <Link2
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--fg-muted)' }}
                />
                <input
                  type="url"
                  value={gamepassUrl}
                  onChange={(e) => setGamepassUrl(e.target.value)}
                  placeholder="https://www.roblox.com/game-pass/..."
                  className="glass-inset w-full rounded-[11px] pl-9 pr-3 py-2 text-[13px]"
                  style={{ color: 'var(--fg)' }}
                />
              </div>
              {gpId && (
                <div className="text-[11.5px]" style={{ color: 'var(--roblox)' }}>
                  Detected Gamepass ID: <span className="font-mono font-medium">#{gpId}</span>
                </div>
              )}
            </div>
          )}

          <ShareEditor
            shares={shares}
            onChange={setShares}
            totalAmount={numAmount}
            currency={currency}
            savedPeople={savedPeople}
          />

          <div className="space-y-1.5">
            <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
              Notes (optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Client handle, milestone details, invoice note..."
              className="glass-inset w-full rounded-[11px] px-3 py-2 text-[13px]"
              style={{ color: 'var(--fg)' }}
            />
          </div>
        </div>

        {/* Right: Distortion Wave Incoming Payout Card */}
        <div className="lg:col-span-5 sticky top-20">
          <DistortionWaveCard
            waveTrigger={waveKey}
            variant={method === 'roblox' ? 'roblox' : 'cashapp'}
          >
            <div className="p-6 space-y-5">
              <div className="flex flex-col items-center text-center pt-1">
                <AnimatePresence mode="wait">
                  {receipt ? (
                    <motion.div
                      key="earned-check"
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
                      key="earn-icon"
                      initial={{ scale: 0.85, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.8, opacity: 0 }}
                      className="w-14 h-14 rounded-full flex items-center justify-center mb-3"
                      style={{
                        background: method === 'roblox' ? 'var(--roblox-bg)' : 'var(--cashapp-bg)',
                        color: method === 'roblox' ? 'var(--roblox)' : 'var(--cashapp)',
                        border: `1.5px solid ${method === 'roblox' ? 'var(--roblox)' : 'var(--cashapp)'}`,
                      }}
                    >
                      <ArrowDownLeft className="w-7 h-7 stroke-[2.5]" />
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="text-[13px]" style={{ color: 'var(--fg-muted)' }}>
                  {receipt ? 'Paid by ' : 'Getting paid by '}
                  <span className="font-semibold" style={{ color: 'var(--fg)' }}>
                    {receipt ? receipt.from : clientHandle.trim() || 'Client'}
                  </span>
                </div>
                <div
                  className="text-[32px] font-semibold tabular-nums tracking-tight mt-0.5"
                  style={{ color: method === 'roblox' ? 'var(--roblox)' : 'var(--cashapp)' }}
                >
                  +
                  {receipt
                    ? receipt.currency === 'robux'
                      ? formatRobux(receipt.amount)
                      : formatUSD(receipt.amount)
                    : numAmount > 0
                      ? currency === 'robux'
                        ? formatRobux(Math.round(numAmount))
                        : formatUSD(numAmount)
                      : currency === 'robux'
                        ? 'R$ 0'
                        : '$0.00'}
                </div>
              </div>

              <div className="divide-y text-[13px]" style={{ borderColor: 'var(--border)' }}>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span style={{ color: 'var(--fg-muted)' }}>Method</span>
                  <span className="font-medium capitalize">
                    {method === 'cashapp' ? 'Cash App' : method === 'roblox' ? 'Roblox Gamepass' : 'Other USD'}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span style={{ color: 'var(--fg-muted)' }}>Month</span>
                  <span className="font-medium">{formatMonthLabel(getMonthKey(date))}</span>
                </div>
                {currency === 'robux' && (
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span style={{ color: 'var(--fg-muted)' }}>Net (70%)</span>
                    <span className="font-medium tabular-nums" style={{ color: 'var(--roblox)' }}>
                      {formatRobux(Math.round(numAmount * 0.7))}
                    </span>
                  </div>
                )}
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span style={{ color: 'var(--fg-muted)' }}>For</span>
                  <span className="font-medium truncate max-w-[180px]">
                    {receipt ? receipt.note : title.trim() || 'Commission payout'}
                  </span>
                </div>
              </div>

              <AnimatePresence>
                {showQr && myRequestLink && !receipt && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden flex flex-col items-center gap-1.5"
                  >
                    <div className="bg-white p-3 rounded-[14px] shadow-xs">
                      <QRCodeSVG value={myRequestLink} size={120} fgColor="#0b1e3b" bgColor="#ffffff" />
                    </div>
                    <span className="text-[11px]" style={{ color: 'var(--fg-muted)' }}>
                      Client scans to pay {accounts.cashappTag}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              {receipt ? (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={handleResetReceipt}
                  className="metal-btn w-full rounded-full py-3 px-5 text-[13.5px] font-semibold cursor-pointer"
                  style={{ background: 'var(--fg)', color: 'var(--surface)' }}
                >
                  Log Another Payout
                </motion.button>
              ) : (
                <div className="space-y-2.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    disabled={numAmount <= 0}
                    onClick={handleConfirmIncome}
                    className="metal-btn w-full rounded-full py-3 px-5 text-[13.5px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ background: 'var(--cashapp)', color: '#052e16' }}
                  >
                    Log Payout Received
                  </motion.button>

                  {method === 'cashapp' && myRequestLink && (
                    <div className="flex items-center gap-2">
                      <CopyButton value={myRequestLink} label="Copy my pay link" />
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
                        title="Show QR for clients to pay you"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </DistortionWaveCard>
        </div>
      </div>
    </div>
  );
}
