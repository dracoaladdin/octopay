import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useIsPresent } from 'motion/react';
import { X, DollarSign, CreditCard, ExternalLink, Check, Loader2 } from 'lucide-react';
import { RobuxIcon } from './Icons';
import { CurrencyType, Payment, PaymentMethod, Project, SavedPerson, ShareEntry, WorkspaceMode } from '../types';
import { ShareEditor } from './ShareEditor';
import { HoldBilliardsButton } from './TransitionsPrimitives';
import { VoiceAuroraBar } from './VoiceAuroraBar';
import { parsePaymentSpeech } from '../lib/voiceParser';
import { useSound } from '../lib/sounds';

interface PaymentDrawerProps {
  open: boolean;
  workspaceMode: WorkspaceMode;
  editingPayment: Payment | null;
  defaultProjectId?: string;
  projects: Project[];
  savedPeople: SavedPerson[];
  onClose: () => void;
  onSave: (payment: Payment) => void;
  onDelete?: (id: string) => void;
}

function DrawerContent({
  workspaceMode,
  editingPayment,
  defaultProjectId,
  projects,
  savedPeople,
  onClose,
  onSave,
  onDelete,
}: Omit<PaymentDrawerProps, 'open'>) {
  const isPresent = useIsPresent();
  const { play } = useSound();
  const isIncoming = (editingPayment?.direction || workspaceMode) === 'incoming';

  const [title, setTitle] = useState(editingPayment?.title || '');
  const [projectId, setProjectId] = useState<string>(
    editingPayment?.projectId || defaultProjectId || ''
  );
  const [method, setMethod] = useState<PaymentMethod>(editingPayment?.method || 'cashapp');
  const [currency, setCurrency] = useState<CurrencyType>(editingPayment?.currency || 'usd');
  const [amount, setAmount] = useState<string>(
    editingPayment ? String(editingPayment.amount) : ''
  );
  const [date, setDate] = useState(
    editingPayment?.date || new Date().toISOString().slice(0, 10)
  );
  const [recipientHandle, setRecipientHandle] = useState(
    editingPayment?.recipientHandle || ''
  );
  const [gamepassUrl, setGamepassUrl] = useState(editingPayment?.gamepassUrl || '');
  const [notes, setNotes] = useState(editingPayment?.notes || '');
  const [shares, setShares] = useState<ShareEntry[]>(
    editingPayment?.shares?.length
      ? editingPayment.shares
      : [{ id: 'sh-init', name: '', percentage: 100 }]
  );
  const [shakeField, setShakeField] = useState<'title' | 'amount' | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'loading' | 'done'>('idle');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleMethodChange = (next: PaymentMethod) => {
    play('select');
    setMethod(next);
    if (next === 'roblox') setCurrency('robux');
    else setCurrency('usd');
  };

  const triggerShake = (field: 'title' | 'amount') => {
    setShakeField(null);
    requestAnimationFrame(() => setShakeField(field));
    window.setTimeout(() => setShakeField(null), 320);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      play('delete');
      triggerShake('title');
      return;
    }
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      play('delete');
      triggerShake('amount');
      return;
    }

    const cleanShares = shares
      .filter((s) => s.name.trim() !== '' && s.percentage > 0)
      .map((s) => ({ ...s, name: s.name.trim() }));

    play('coin');
    setSaveState('done');
    onSave({
      id: editingPayment?.id || `pay-${Date.now()}`,
      title: title.trim(),
      projectId: projectId || undefined,
      method,
      currency,
      direction: editingPayment?.direction || workspaceMode,
      amount: numAmount,
      date,
      recipientHandle: recipientHandle.trim() || undefined,
      gamepassUrl: method === 'roblox' && gamepassUrl.trim() ? gamepassUrl.trim() : undefined,
      notes: notes.trim() || undefined,
      shares: cleanShares,
      status: 'paid',
      createdAt: editingPayment?.createdAt || Date.now(),
    });
    window.setTimeout(() => onClose(), 340);
  };

  const numAmount = parseFloat(amount) || 0;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      style={{ pointerEvents: isPresent ? 'auto' : 'none' }}
    >
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.14 } }}
        onClick={() => {
          play('close');
          onClose();
        }}
        className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
      />

      {/* Drawer Panel (Jakub transitions-ds sheet timing: 400ms in, 250ms out on --motion-ease-drawer) */}
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%', transition: { duration: 0.25, ease: [0.32, 0.72, 0, 1] } }}
        transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
        className="glass-panel relative z-10 w-full max-w-[490px] h-full flex flex-col overflow-hidden"
        style={{
          borderLeft: '1px solid var(--border-strong)',
          boxShadow: 'var(--shadow-float)',
        }}
      >
        {/* Header */}
        <div
          className="px-5 py-4 flex items-center justify-between"
          style={{ borderBottom: '1px solid var(--border)' }}
        >
          <div>
            <h3 className="text-[15px] font-semibold">
              {editingPayment
                ? isIncoming
                  ? 'Edit Income & Shares'
                  : 'Edit Payment & Shares'
                : isIncoming
                  ? 'Log Income Received'
                  : 'Log New Payment'}
            </h3>
            <p className="text-[12px]" style={{ color: 'var(--fg-muted)' }}>
              Saved automatically to your local ledger
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              play('close');
              onClose();
            }}
            className="p-1.5 rounded-[8px] cursor-pointer"
            style={{ background: 'var(--surface-subtle)', color: 'var(--fg-secondary)' }}
            aria-label="Close drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form id="payment-form" noValidate onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          <VoiceAuroraBar
            buttonLabel="Voice Auto-Fill Payment"
            hint='Try: "Paid $240 on Cash App to $kai for Map Build, 60% Kai 40% Maya"'
            onTranscript={(text) => {
              const parsed = parsePaymentSpeech(text);
              if (parsed.method) setMethod(parsed.method);
              if (parsed.currency) setCurrency(parsed.currency);
              if (parsed.amount !== undefined) setAmount(String(parsed.amount));
              if (parsed.recipientHandle) setRecipientHandle(parsed.recipientHandle);
              if (parsed.title) setTitle(parsed.title);
              if (parsed.shares && parsed.shares.length > 0) setShares(parsed.shares);
            }}
          />

          {/* Payment method selector */}
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
              Payment Method
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'cashapp', label: 'Cash App', Icon: DollarSign, color: 'var(--cashapp)' },
                  { id: 'roblox', label: 'Roblox Pass', Icon: RobuxIcon, color: 'var(--roblox)' },
                  { id: 'other', label: 'Other USD', Icon: CreditCard, color: 'var(--other)' },
                ] as const
              ).map(({ id, label, Icon, color }) => {
                const active = method === id;
                return (
                  <motion.button
                    key={id}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleMethodChange(id)}
                    className="flex items-center justify-center gap-1.5 rounded-[10px] py-2 px-2.5 text-[12.5px] font-medium cursor-pointer transition-colors"
                    style={{
                      background: active ? 'var(--surface-subtle)' : 'transparent',
                      border: active ? `1.5px solid ${color}` : '1px solid var(--border)',
                      color: active ? 'var(--fg)' : 'var(--fg-secondary)',
                    }}
                  >
                    <Icon className="w-3.5 h-3.5" style={{ color }} />
                    {label}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Title + Project */}
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
              What is this payment for?
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                method === 'roblox'
                  ? 'e.g. Custom UI Gamepass Commission'
                  : 'e.g. Character Art Milestone #1'
              }
              className={`w-full rounded-[10px] px-3 py-2 text-[13.5px] ${shakeField === 'title' ? 't-shake' : ''}`}
              style={{
                background: 'var(--surface-subtle)',
                border:
                  shakeField === 'title'
                    ? '1.5px solid var(--danger)'
                    : '1px solid var(--border)',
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
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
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

          {/* Amount + Date */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                {currency === 'robux'
                  ? isIncoming
                    ? 'Robux Earned (R$)'
                    : 'Robux Spent (R$)'
                  : isIncoming
                    ? 'Amount Earned (USD $)'
                    : 'Amount Spent (USD $)'}
              </label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-medium"
                  style={{ color: 'var(--fg-muted)' }}
                >
                  {currency === 'robux' ? 'R$' : '$'}
                </span>
                <input
                  type="number"
                  min={0.01}
                  step={currency === 'robux' ? 1 : 0.01}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={currency === 'robux' ? '2500' : '120.00'}
                  className={`w-full tabular-nums rounded-[10px] pl-9 pr-3 py-2 text-[13.5px] ${shakeField === 'amount' ? 't-shake' : ''}`}
                  style={{
                    background: 'var(--surface-subtle)',
                    border:
                      shakeField === 'amount'
                        ? '1.5px solid var(--danger)'
                        : '1px solid var(--border)',
                    color: 'var(--fg)',
                  }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full tabular-nums rounded-[10px] px-3 py-2 text-[13.5px]"
                style={{
                  background: 'var(--surface-subtle)',
                  border: '1px solid var(--border)',
                  color: 'var(--fg)',
                }}
              />
            </div>
          </div>

          {/* Recipient handle / Roblox Gamepass URL */}
          <div className="grid grid-cols-1 gap-3">
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                {isIncoming
                  ? method === 'cashapp'
                    ? 'Client $cashtag (optional)'
                    : method === 'roblox'
                      ? 'Buyer Roblox Username (optional)'
                      : 'Client / Payer (optional)'
                  : method === 'cashapp'
                    ? 'Recipient $cashtag (optional)'
                    : method === 'roblox'
                      ? 'Roblox Creator Username (optional)'
                      : 'Recipient (optional)'}
              </label>
              <input
                type="text"
                value={recipientHandle}
                onChange={(e) => setRecipientHandle(e.target.value)}
                placeholder={
                  method === 'cashapp' ? '$username' : method === 'roblox' ? 'RobloxUsername' : '@handle'
                }
                className="w-full rounded-[10px] px-3 py-2 text-[13px]"
                style={{
                  background: 'var(--surface-subtle)',
                  border: '1px solid var(--border)',
                  color: 'var(--fg)',
                }}
              />
            </div>

            {method === 'roblox' && (
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
                  Roblox Gamepass Link
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={gamepassUrl}
                    onChange={(e) => setGamepassUrl(e.target.value)}
                    placeholder="https://www.roblox.com/game-pass/12345678/..."
                    className="flex-1 rounded-[10px] px-3 py-2 text-[13px]"
                    style={{
                      background: 'var(--surface-subtle)',
                      border: '1px solid var(--border)',
                      color: 'var(--fg)',
                    }}
                  />
                  {gamepassUrl && (
                    <a
                      href={gamepassUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center px-3 rounded-[10px]"
                      style={{
                        background: 'var(--roblox-bg)',
                        color: 'var(--roblox)',
                      }}
                      title="Open Gamepass"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Interactive People & Share % Editor */}
          <ShareEditor
            shares={shares}
            onChange={setShares}
            totalAmount={numAmount}
            currency={currency}
            savedPeople={savedPeople}
          />

          {/* Notes */}
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium" style={{ color: 'var(--fg-secondary)' }}>
              Notes (optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Milestone details, receipt reference, etc."
              className="w-full rounded-[10px] px-3 py-2 text-[13px] resize-none"
              style={{
                background: 'var(--surface-subtle)',
                border: '1px solid var(--border)',
                color: 'var(--fg)',
              }}
            />
          </div>
        </form>

        {/* Footer */}
        <div
          className="px-5 py-3.5 flex items-center justify-between gap-2"
          style={{ borderTop: '1px solid var(--border)' }}
        >
          {editingPayment && onDelete ? (
            <HoldBilliardsButton
              label="Hold to delete"
              doneLabel="Deleted"
              tone="danger"
              onConfirm={() => {
                onDelete(editingPayment.id);
                onClose();
              }}
            />
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                play('close');
                onClose();
              }}
              className="t-press rounded-full px-3.5 py-2 text-[12.5px] font-medium cursor-pointer"
              style={{
                background: 'var(--surface-subtle)',
                color: 'var(--fg-secondary)',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="payment-form"
              data-state={saveState}
              className="metal-btn t-press t-load-btn inline-flex items-center justify-center rounded-full px-5 py-2 text-[12.5px] font-semibold cursor-pointer"
              style={{
                background: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              <span className="t-load-label inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                {editingPayment ? 'Save changes' : 'Save payment'}
              </span>
              <span className="t-load-icon t-load-spin" aria-hidden="true">
                <Loader2 className="w-4 h-4 animate-spin" />
              </span>
              <span className="t-load-icon t-load-done" aria-hidden="true">
                <Check className="w-4 h-4 stroke-[2.8]" />
              </span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function PaymentDrawer(props: PaymentDrawerProps) {
  return (
    <AnimatePresence>
      {props.open && <DrawerContent key={props.editingPayment?.id || 'new'} {...props} />}
    </AnimatePresence>
  );
}
