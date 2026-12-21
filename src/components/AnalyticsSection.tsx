import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'motion/react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Box, Circle, Activity, BarChart3, TrendingUp } from 'lucide-react';
import { CurrencyType, Payment, SavedPerson } from '../types';
import { formatRobux, formatUSD, getPersonColor } from '../lib/storage';
import { OdometerNumber } from './OdometerNumber';
import { TiltGlassCard } from './TiltGlassCard';
import { springs } from '../lib/motion';
import { useSound } from '../lib/sounds';

interface AnalyticsSectionProps {
  payments: Payment[];
  savedPeople: SavedPerson[];
  selectedPerson: string | null;
  onSelectPerson: (name: string | null) => void;
}

export function AnalyticsSection({
  payments,
  savedPeople,
  selectedPerson,
  onSelectPerson,
}: AnalyticsSectionProps) {
  const { play } = useSound();
  const [chartCurrency, setChartCurrency] = useState<CurrencyType>('usd');
  const [chartKind, setChartKind] = useState<'area' | 'bar'>('area');
  const [hoveredPoint, setHoveredPoint] = useState<{ label: string; value: number } | null>(null);
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);
  const [donutHovered, setDonutHovered] = useState<boolean>(false);
  const [donut3D, setDonut3D] = useState<boolean>(true);
  const [hoveredDay, setHoveredDay] = useState<{ date: string; count: number; usd: number; robux: number } | null>(null);
  const prefersReduced = useReducedMotion();

  // Idle hypnotic donut rotation with subtle mechanical spring recoil on hover stop!
  const rawAngle = useMotionValue(0);
  const ringAngle = useSpring(rawAngle, {
    stiffness: 145,
    damping: 13.5,
    mass: 0.85,
  });
  const isPausedRef = useRef(false);

  useEffect(() => {
    const paused = donutHovered || Boolean(hoveredSlice);
    const wasPaused = isPausedRef.current;
    isPausedRef.current = paused;

    if (paused && !wasPaused && !prefersReduced) {
      const current = rawAngle.get();
      rawAngle.set(current + 6);
      const t = window.setTimeout(() => {
        if (isPausedRef.current) {
          rawAngle.set(current + 2.4);
        }
      }, 75);
      return () => window.clearTimeout(t);
    }
  }, [donutHovered, hoveredSlice, prefersReduced, rawAngle]);

  useEffect(() => {
    if (prefersReduced) return;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!isPausedRef.current) {
        rawAngle.set(rawAngle.get() + dt * 16);
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [prefersReduced, rawAngle]);

  // Chronological chart data
  const series = useMemo(() => {
    const filtered = payments
      .filter((p) => p.currency === chartCurrency)
      .sort((a, b) => a.date.localeCompare(b.date));

    const byDate = new Map<string, number>();
    for (const p of filtered) {
      const label = p.date.slice(5);
      byDate.set(label, (byDate.get(label) || 0) + p.amount);
    }

    return Array.from(byDate.entries()).map(([label, amount]) => ({
      label,
      amount,
    }));
  }, [payments, chartCurrency]);

  const totalForChart = useMemo(
    () => payments.filter((p) => p.currency === chartCurrency).reduce((s, p) => s + p.amount, 0),
    [payments, chartCurrency]
  );

  // Per-person shares breakdown
  const personShares = useMemo(() => {
    const map = new Map<string, { name: string; amount: number; count: number; color: string }>();
    for (const p of payments) {
      if (p.currency !== chartCurrency) continue;
      for (const s of p.shares) {
        const key = s.name.trim() || 'Unassigned';
        const cut = (p.amount * s.percentage) / 100;
        const prev = map.get(key);
        if (prev) {
          prev.amount += cut;
          prev.count += 1;
        } else {
          map.set(key, {
            name: key,
            amount: cut,
            count: 1,
            color: getPersonColor(key, savedPeople),
          });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
  }, [payments, chartCurrency, savedPeople]);

  // Compact 28-day EvilCharts/BoardUI Spending Heatmap strip
  const heatmapDays = useMemo(() => {
    const byDate = new Map<string, { count: number; usd: number; robux: number }>();
    for (const p of payments) {
      const cur = byDate.get(p.date) || { count: 0, usd: 0, robux: 0 };
      cur.count += 1;
      if (p.currency === 'robux') cur.robux += p.amount;
      else cur.usd += p.amount;
      byDate.set(p.date, cur);
    }

    const latestDate = payments.length
      ? new Date([...payments].sort((a, b) => b.date.localeCompare(a.date))[0].date + 'T12:00:00')
      : new Date();

    const days: { date: string; count: number; usd: number; robux: number; intensity: number }[] = [];
    for (let i = 27; i >= 0; i--) {
      const d = new Date(latestDate);
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const entry = byDate.get(iso) || { count: 0, usd: 0, robux: 0 };
      const score = entry.usd + entry.robux * 0.015;
      const intensity = score === 0 ? 0 : score < 80 ? 1 : score < 180 ? 2 : 3;
      days.push({ date: iso, ...entry, intensity });
    }
    return days;
  }, [payments]);

  const personTotal = personShares.reduce((s, p) => s + p.amount, 0);
  const activePerson = hoveredSlice || selectedPerson;
  const activePersonData = personShares.find((p) => p.name === activePerson);

  const fmt = (n: number) => (chartCurrency === 'robux' ? formatRobux(n) : formatUSD(n));
  const strokeColor = chartCurrency === 'robux' ? '#6366f1' : '#00b85c';

  // Donut geometry
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  const renderDonutSlices = (isWallLayer: boolean) => {
    let runningOffset = 0;
    return personShares.map((item) => {
      const fraction = personTotal > 0 ? item.amount / personTotal : 0;
      const dash = Math.max(0, fraction * circumference - 4);
      const offset = -runningOffset;
      runningOffset += fraction * circumference;
      const isFocused = !activePerson || activePerson === item.name;
      const isActive = activePerson === item.name;

      return (
        <circle
          key={`${isWallLayer ? 'w' : 'f'}-${item.name}`}
          cx="76"
          cy="76"
          r={radius}
          fill="none"
          stroke={item.color}
          strokeWidth={isActive ? 19 : 15}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          strokeDashoffset={offset}
          opacity={isWallLayer ? (isFocused ? 0.32 : 0.08) : isFocused ? 1 : 0.22}
          className={isWallLayer ? 'pointer-events-none' : 'cursor-pointer transition-all duration-200'}
          onMouseEnter={
            isWallLayer
              ? undefined
              : () => {
                  if (hoveredSlice !== item.name) play('tick');
                  setHoveredSlice(item.name);
                }
          }
          onMouseLeave={isWallLayer ? undefined : () => setHoveredSlice(null)}
          onClick={
            isWallLayer
              ? undefined
              : () => {
                  play('select');
                  onSelectPerson(selectedPerson === item.name ? null : item.name);
                }
          }
        />
      );
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: EvilCharts Glowing Timeline Card + Embedded 28-Day Heatmap Rim */}
      <TiltGlassCard tilt={false} className="lg:col-span-7 rounded-[26px] p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div>
              <div className="text-[12px] font-medium" style={{ color: 'var(--fg-muted)' }}>
                {hoveredPoint
                  ? `Spent on ${hoveredPoint.label}`
                  : `${chartCurrency === 'robux' ? 'Robux' : 'USD'} Spending Timeline`}
              </div>
              <div className="font-display text-[30px] font-semibold tracking-tight mt-1">
                <OdometerNumber text={fmt(hoveredPoint ? hoveredPoint.value : totalForChart)} />
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Area / Bar Mini Switch */}
              <div className="glass-inset inline-flex rounded-[11px] p-1">
                {(
                  [
                    { id: 'area', Icon: TrendingUp, title: 'Area chart' },
                    { id: 'bar', Icon: BarChart3, title: 'Bar chart' },
                  ] as const
                ).map(({ id, Icon, title }) => {
                  const active = chartKind === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      title={title}
                      onClick={() => {
                        play('tap');
                        setChartKind(id);
                      }}
                      className="relative p-1.5 rounded-[8px] cursor-pointer"
                      style={{ color: active ? 'var(--fg)' : 'var(--fg-muted)' }}
                    >
                      {active && (
                        <motion.span
                          layoutId="chart-kind-pill"
                          transition={springs.morph}
                          className="liquid-pill absolute inset-0 rounded-[8px]"
                        />
                      )}
                      <Icon className="w-3.5 h-3.5 relative z-10" />
                    </button>
                  );
                })}
              </div>

              {/* USD / Robux Liquid Droplet Segmented Switch */}
              <div className="glass-inset inline-flex rounded-[11px] p-1">
                {(['usd', 'robux'] as const).map((curr) => {
                  const active = chartCurrency === curr;
                  return (
                    <button
                      key={curr}
                      type="button"
                      onClick={() => {
                        play('select');
                        setChartCurrency(curr);
                        setHoveredPoint(null);
                      }}
                      className="relative px-3.5 py-1.5 text-[12px] font-medium rounded-[8px] cursor-pointer transition-colors"
                      style={{ color: active ? 'var(--fg)' : 'var(--fg-muted)' }}
                    >
                      {active && (
                        <motion.span
                          layoutId="chart-currency-pill"
                          transition={springs.morph}
                          className="liquid-pill absolute inset-0 rounded-[8px]"
                        />
                      )}
                      <span className="relative z-10">
                        {curr === 'usd' ? 'USD ($)' : 'Robux (R$)'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Chart Stage with subtle EvilCharts SVG dot pattern */}
          <div className="relative h-[225px] w-full rounded-[16px] overflow-hidden">
            <svg
              className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
              aria-hidden="true"
            >
              <defs>
                <pattern id="evil-dot-bg" width="16" height="16" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1" fill="var(--fg-muted)" opacity="0.35" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#evil-dot-bg)" />
            </svg>

            {series.length === 0 ? (
              <div
                className="relative z-10 h-full flex items-center justify-center text-[13px]"
                style={{ color: 'var(--fg-muted)' }}
              >
                No {chartCurrency === 'robux' ? 'Robux' : 'USD'} payments logged yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                {chartKind === 'area' ? (
                  <AreaChart
                    data={series}
                    margin={{ top: 14, right: 12, left: -14, bottom: 2 }}
                    onMouseMove={(state) => {
                      const payload = state?.activePayload?.[0]?.payload;
                      if (payload) {
                        setHoveredPoint({ label: payload.label, value: payload.amount });
                      }
                    }}
                    onMouseLeave={() => setHoveredPoint(null)}
                  >
                    <defs>
                      <filter id="octo-chart-glow" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur in="SourceGraphic" stdDeviation="5.5" result="blur" />
                        <feColorMatrix
                          in="blur"
                          type="matrix"
                          values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.52 0"
                          result="glow"
                        />
                        <feMerge>
                          <feMergeNode in="glow" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                      <linearGradient id="octo-area-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={strokeColor} stopOpacity={0.34} />
                        <stop offset="100%" stopColor={strokeColor} stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--hairline)" />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'var(--fg-muted)', fontSize: 11.5 }}
                      dy={6}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'var(--fg-muted)', fontSize: 11.5 }}
                      tickFormatter={(v) => (chartCurrency === 'robux' ? `${v}` : `$${v}`)}
                    />
                    <Tooltip
                      cursor={{ stroke: 'var(--accent)', strokeWidth: 1, strokeDasharray: '4 4' }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div
                            className="glass-panel rounded-[12px] px-3.5 py-2 text-[12px]"
                            style={{ boxShadow: 'var(--shadow-float)' }}
                          >
                            <div style={{ color: 'var(--fg-muted)' }}>{d.label}</div>
                            <div className="font-semibold tabular-nums mt-0.5">{fmt(d.amount)}</div>
                          </div>
                        );
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="amount"
                      stroke={strokeColor}
                      strokeWidth={2.75}
                      fill="url(#octo-area-fill)"
                      filter="url(#octo-chart-glow)"
                      activeDot={{
                        r: 6,
                        fill: strokeColor,
                        stroke: '#ffffff',
                        strokeWidth: 2.5,
                      }}
                    />
                  </AreaChart>
                ) : (
                  <BarChart
                    data={series}
                    margin={{ top: 14, right: 12, left: -14, bottom: 2 }}
                    onMouseMove={(state) => {
                      const payload = state?.activePayload?.[0]?.payload;
                      if (payload) {
                        setHoveredPoint({ label: payload.label, value: payload.amount });
                      }
                    }}
                    onMouseLeave={() => setHoveredPoint(null)}
                  >
                    <defs>
                      <linearGradient id="octo-bar-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={strokeColor} stopOpacity={0.95} />
                        <stop offset="100%" stopColor={strokeColor} stopOpacity={0.35} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--hairline)" />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'var(--fg-muted)', fontSize: 11.5 }}
                      dy={6}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'var(--fg-muted)', fontSize: 11.5 }}
                      tickFormatter={(v) => (chartCurrency === 'robux' ? `${v}` : `$${v}`)}
                    />
                    <Tooltip
                      cursor={{ fill: 'var(--glass-inset)', radius: 8 }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div
                            className="glass-panel rounded-[12px] px-3.5 py-2 text-[12px]"
                            style={{ boxShadow: 'var(--shadow-float)' }}
                          >
                            <div style={{ color: 'var(--fg-muted)' }}>{d.label}</div>
                            <div className="font-semibold tabular-nums mt-0.5">{fmt(d.amount)}</div>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      dataKey="amount"
                      fill="url(#octo-bar-fill)"
                      radius={[10, 10, 4, 4]}
                      maxBarSize={42}
                    />
                  </BarChart>
                )}
              </ResponsiveContainer>
            )}
          </div>
          {/* Embedded Slim 28-Day Activity Heatmap inside Timeline Card (zero extra box clutter!) */}
          <div
            className="pt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            style={{ borderTop: '1px solid var(--hairline)' }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Activity className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
              <span className="text-[11.5px] font-semibold shrink-0">28d</span>
              <span className="text-[11.5px] truncate" style={{ color: 'var(--fg-muted)' }}>
                {hoveredDay
                  ? hoveredDay.count === 0
                    ? `${hoveredDay.date} · No spend`
                    : `${hoveredDay.date} · ${hoveredDay.count} log${hoveredDay.count === 1 ? '' : 's'}${hoveredDay.usd ? ` · ${formatUSD(hoveredDay.usd)}` : ''}${hoveredDay.robux ? ` · ${formatRobux(hoveredDay.robux)}` : ''}`
                  : 'Daily commission cadence'}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0 overflow-x-auto">
              {heatmapDays.map((d) => {
                const bg =
                  d.intensity === 0
                    ? 'var(--glass-inset)'
                    : d.intensity === 1
                      ? 'rgba(56, 189, 248, 0.45)'
                      : d.intensity === 2
                        ? 'rgba(11, 92, 224, 0.72)'
                        : 'rgba(79, 70, 229, 0.94)';
                return (
                  <motion.div
                    key={d.date}
                    whileHover={{ scale: 1.35 }}
                    transition={springs.snappy}
                    onMouseEnter={() => {
                      if (d.count > 0) play('tick');
                      setHoveredDay(d);
                    }}
                    onMouseLeave={() => setHoveredDay(null)}
                    className="w-3 h-3 rounded-[3.5px] cursor-pointer"
                    style={{
                      background: bg,
                      border: '1px solid var(--border)',
                    }}
                  />
                );
              })}
            </div>
          </div>
        </TiltGlassCard>

        {/* Right: Bencho 3D/Flat Idle-Rotating Donut with Recoil Hover Stop */}
        <TiltGlassCard tilt={false} className="lg:col-span-5 rounded-[26px] p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <div className="font-display text-[15px] font-semibold">Shares by Person</div>
              <div className="text-[12px] mt-0.5" style={{ color: 'var(--fg-muted)' }}>
                Hover to pause · Click to filter
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {selectedPerson && (
                <button
                  type="button"
                  onClick={() => {
                    play('tap');
                    onSelectPerson(null);
                  }}
                  className="glass-inset text-[11.5px] font-medium px-2.5 py-1 rounded-[9px] cursor-pointer"
                  style={{ color: 'var(--fg-secondary)' }}
                >
                  Clear
                </button>
              )}
              <motion.button
                type="button"
                whileTap={{ scale: 0.93 }}
                onClick={() => {
                  play('strum');
                  setDonut3D((v) => !v);
                }}
                className="glass-inset inline-flex items-center gap-1 rounded-[9px] px-2.5 py-1 text-[11.5px] font-medium cursor-pointer"
                style={{ color: 'var(--fg-secondary)' }}
                title="Switch 3D extruded vs Flat view"
              >
                {donut3D ? <Box className="w-3 h-3" /> : <Circle className="w-3 h-3" />}
                {donut3D ? '3D' : 'Flat'}
              </motion.button>
            </div>
          </div>

          {personShares.length === 0 ? (
            <div
              className="glass-inset flex-1 flex items-center justify-center text-[13px] rounded-[14px] min-h-[190px]"
              style={{ color: 'var(--fg-muted)' }}
            >
              Add share splits to see breakdown.
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {/* True Extruded 3D / Flat Rotating Donut */}
              <div
                className="relative w-[184px] h-[160px] mx-auto flex items-center justify-center"
                style={{ perspective: 540 }}
                onMouseEnter={() => setDonutHovered(true)}
                onMouseLeave={() => {
                  setDonutHovered(false);
                  setHoveredSlice(null);
                }}
              >
                {/* Grounded colored bloom in 3D mode */}
                <motion.div
                  animate={{
                    opacity: donut3D ? 0.28 : 0,
                    scaleX: donut3D ? 1.08 : 0.78,
                    scaleY: donut3D ? 0.38 : 0.2,
                    y: donut3D ? 48 : 10,
                  }}
                  transition={springs.smooth}
                  className="pointer-events-none absolute w-[136px] h-[136px] rounded-full blur-lg"
                  style={{ background: activePersonData?.color || '#38bdf8' }}
                />

                <motion.div
                  animate={{
                    rotateX: donut3D ? 50 : 0,
                    rotateZ: donut3D ? -10 : 0,
                    scale: donut3D ? 1.07 : 1,
                  }}
                  transition={springs.playful}
                  className="relative w-[152px] h-[152px]"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* Extruded colored wall layers underneath in 3D mode */}
                  {donut3D &&
                    [9, 6, 3].map((depth) => (
                      <motion.svg
                        key={depth}
                        viewBox="0 0 152 152"
                        className="absolute inset-0 w-full h-full pointer-events-none"
                        style={{
                          rotate: ringAngle,
                          transform: `translateY(${depth}px)`,
                        }}
                      >
                        <g transform="rotate(-90 76 76)">{renderDonutSlices(true)}</g>
                      </motion.svg>
                    ))}

                  {/* Interactive Top Ring */}
                  <motion.svg
                    viewBox="0 0 152 152"
                    className="relative w-full h-full"
                    style={{ rotate: ringAngle }}
                  >
                    <g transform="rotate(-90 76 76)">
                      <circle
                        cx="76"
                        cy="76"
                        r={radius}
                        fill="none"
                        stroke="var(--glass-inset)"
                        strokeWidth="15"
                      />
                      {renderDonutSlices(false)}
                    </g>
                  </motion.svg>
                </motion.div>

                {/* Upright Odometer Center Readout */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-3">
                  <span
                    className="text-[11px] font-medium truncate max-w-[96px]"
                    style={{ color: 'var(--fg-muted)' }}
                  >
                    {activePersonData ? activePersonData.name : 'Total split'}
                  </span>
                  <div className="font-display text-[16px] font-semibold mt-0.5">
                    <OdometerNumber
                      text={fmt(activePersonData ? activePersonData.amount : personTotal)}
                    />
                  </div>
                </div>
              </div>

              {/* Ranked BoardUI Share Bars */}
              <div className="space-y-2 max-h-[168px] overflow-y-auto pr-1">
                {personShares.map((item) => {
                  const pct = personTotal > 0 ? Math.round((item.amount / personTotal) * 100) : 0;
                  const isSelected = selectedPerson === item.name;
                  const dimmed = activePerson && activePerson !== item.name;

                  return (
                    <motion.button
                      key={item.name}
                      type="button"
                      whileTap={{ scale: 0.985 }}
                      onMouseEnter={() => {
                        if (hoveredSlice !== item.name) play('tick');
                        setHoveredSlice(item.name);
                      }}
                      onMouseLeave={() => setHoveredSlice(null)}
                      onClick={() => {
                        play('select');
                        onSelectPerson(isSelected ? null : item.name);
                      }}
                      className="glass-inset relative w-full overflow-hidden rounded-[11px] px-3 py-2 text-left flex items-center justify-between gap-2 cursor-pointer transition-opacity"
                      style={{
                        opacity: dimmed ? 0.42 : 1,
                        borderColor: isSelected ? item.color : undefined,
                      }}
                    >
                      <div
                        className="absolute inset-y-0 left-0 opacity-20 transition-all duration-300"
                        style={{ width: `${pct}%`, background: item.color }}
                      />
                      <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ background: item.color }}
                        />
                        <span className="text-[13px] font-medium truncate">{item.name}</span>
                      </div>
                      <div className="relative z-10 flex items-center gap-2.5 shrink-0 tabular-nums text-[12.5px]">
                        <span style={{ color: 'var(--fg-muted)' }}>{pct}%</span>
                        <span className="font-semibold">{fmt(item.amount)}</span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}
        </TiltGlassCard>
      </div>
  );
}
