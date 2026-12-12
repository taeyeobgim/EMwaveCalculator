import React, { useEffect, useMemo, useState } from 'react';
import Decimal from 'decimal.js';
import {
  ENERGY_UNITS,
  FREQUENCY_UNITS,
  HC_EV_NM,
  SIG_FIG_OPTIONS,
  SLIDER_MAX_EXP,
  SLIDER_MIN_EXP,
  WAVELENGTH_UNITS,
  WAVENUMBER_UNITS,
  formatPhysicsValue,
  freqToLogSlider,
  fromFrequencyHz,
  isFrequencyWithinSupportedBounds,
  logSliderToFreq,
  parseUserInput,
  toFrequencyHz,
  type AnyUnit,
  type QuantityKey,
  type SigFigOption,
  type UnitOption,
} from '../lib/physics';
import {
  EM_BANDS,
  QUICK_PRESETS,
  classifyBand,
  getVisibleColor,
  type QuickPreset,
} from '../lib/spectrum';
import { evaluateMaterials, type PenetrationStatus } from '../lib/materials';

type UnitsMap = Record<QuantityKey, AnyUnit>;
type RawInputsMap = Record<QuantityKey, string>;

const DEFAULT_UNITS: UnitsMap = {
  wavelength: 'nm',
  frequency: 'Hz',
  energy: 'eV',
  wavenumber: 'cm-1',
};

// Default state: Green Laser 532 nm
const INITIAL_PRESET = QUICK_PRESETS.find((p) => p.id === 'green-laser-532nm')!;
const INITIAL_FREQ_HZ = toFrequencyHz(
  INITIAL_PRESET.quantity,
  new Decimal(INITIAL_PRESET.value),
  INITIAL_PRESET.unit
);

function buildRawInputs(
  freqHz: Decimal,
  units: UnitsMap,
  sigFigs: SigFigOption
): RawInputsMap {
  return {
    wavelength: formatPhysicsValue(fromFrequencyHz(freqHz, 'wavelength', units.wavelength), sigFigs),
    frequency: formatPhysicsValue(fromFrequencyHz(freqHz, 'frequency', units.frequency), sigFigs),
    energy: formatPhysicsValue(fromFrequencyHz(freqHz, 'energy', units.energy), sigFigs),
    wavenumber: formatPhysicsValue(fromFrequencyHz(freqHz, 'wavenumber', units.wavenumber), sigFigs),
  };
}

const STATUS_STYLES: Record<
  PenetrationStatus,
  { badge: string; dot: string; border: string }
> = {
  transparent: {
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
    border: 'border-emerald-500/20',
  },
  partial: {
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-400',
    border: 'border-amber-500/20',
  },
  blocked: {
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    dot: 'bg-rose-400',
    border: 'border-rose-500/20',
  },
  reflected: {
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    dot: 'bg-sky-400',
    border: 'border-sky-500/20',
  },
};

interface FieldConfig {
  key: QuantityKey;
  label: string;
  symbol: string;
  units: UnitOption[];
}

const FIELD_CONFIGS: FieldConfig[] = [
  { key: 'wavelength', label: 'Wavelength', symbol: 'λ', units: WAVELENGTH_UNITS },
  { key: 'frequency', label: 'Frequency', symbol: 'f', units: FREQUENCY_UNITS },
  { key: 'energy', label: 'Photon Energy', symbol: 'E', units: ENERGY_UNITS },
  { key: 'wavenumber', label: 'Wavenumber', symbol: 'ν̃', units: WAVENUMBER_UNITS },
];

const SLIDER_TICKS = [
  { exp: 0, label: '1 Hz' },
  { exp: 6, label: '1 MHz' },
  { exp: 9, label: '1 GHz' },
  { exp: 12, label: '1 THz' },
  { exp: 14.75, label: 'VIS' },
  { exp: 18, label: '1 EHz' },
  { exp: 24, label: '10²⁴' },
  { exp: 30, label: '10³⁰ Hz' },
];

export default function CalculatorApp() {
  const [freqHz, setFreqHz] = useState<Decimal>(INITIAL_FREQ_HZ);
  const [sigFigs, setSigFigs] = useState<SigFigOption>(5);
  const [units, setUnits] = useState<UnitsMap>(DEFAULT_UNITS);
  const [rawInputs, setRawInputs] = useState<RawInputsMap>(() =>
    buildRawInputs(INITIAL_FREQ_HZ, DEFAULT_UNITS, 5)
  );
  const [activeField, setActiveField] = useState<QuantityKey | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<QuantityKey, string>>>({});
  const [activePresetId, setActivePresetId] = useState<string | null>(INITIAL_PRESET.id);
  const [copiedShare, setCopiedShare] = useState(false);

  // Restore state from URL query params (?preset=... or ?f=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const presetParam = params.get('preset');
    const freqParam = params.get('f');

    if (presetParam) {
      const found = QUICK_PRESETS.find((p) => p.id === presetParam);
      if (found) {
        const nextUnits: UnitsMap = { ...DEFAULT_UNITS, [found.quantity]: found.unit };
        const nextFreq = toFrequencyHz(found.quantity, new Decimal(found.value), found.unit);
        setUnits(nextUnits);
        setFreqHz(nextFreq);
        setRawInputs(buildRawInputs(nextFreq, nextUnits, 5));
        setActivePresetId(found.id);
        return;
      }
    }

    if (freqParam) {
      const parsed = parseUserInput(freqParam);
      if (parsed.kind === 'valid' && isFrequencyWithinSupportedBounds(parsed.value)) {
        setFreqHz(parsed.value);
        setRawInputs(buildRawInputs(parsed.value, DEFAULT_UNITS, 5));
        setActivePresetId(null);
      }
    }
  }, []);

  const band = useMemo(() => classifyBand(freqHz), [freqHz]);
  const visibleColor = useMemo(() => getVisibleColor(freqHz), [freqHz]);
  const sliderState = useMemo(() => freqToLogSlider(freqHz), [freqHz]);
  const materials = useMemo(() => evaluateMaterials(freqHz), [freqHz]);

  const summaryWavelengthNm = useMemo(
    () => formatPhysicsValue(fromFrequencyHz(freqHz, 'wavelength', 'nm'), 4),
    [freqHz]
  );
  const summaryEnergyEv = useMemo(
    () => formatPhysicsValue(fromFrequencyHz(freqHz, 'energy', 'eV'), 4),
    [freqHz]
  );

  function handleValueChange(qty: QuantityKey, nextRaw: string) {
    setActiveField(qty);
    setActivePresetId(null);
    setRawInputs((prev) => ({ ...prev, [qty]: nextRaw }));

    const parsed = parseUserInput(nextRaw);
    if (parsed.kind === 'empty' || parsed.kind === 'incomplete') {
      setFieldErrors((prev) => ({ ...prev, [qty]: undefined }));
      return;
    }

    if (parsed.kind === 'error') {
      setFieldErrors((prev) => ({ ...prev, [qty]: parsed.message }));
      return;
    }

    const nextFreq = toFrequencyHz(qty, parsed.value, units[qty]);
    if (!isFrequencyWithinSupportedBounds(nextFreq)) {
      setFieldErrors((prev) => ({
        ...prev,
        [qty]: 'Input exceeds supported calculation bounds (10^-30 to 10^50 Hz equivalent).',
      }));
      return;
    }

    setFieldErrors({});
    setFreqHz(nextFreq);

    setRawInputs((prev) => {
      const updated = buildRawInputs(nextFreq, units, sigFigs);
      // Active Input Lock: preserve the user's raw string in the active field
      return { ...updated, [qty]: nextRaw };
    });
  }

  function handleBlur(qty: QuantityKey) {
    setActiveField((curr) => (curr === qty ? null : curr));
    const currentRaw = rawInputs[qty];
    const parsed = parseUserInput(currentRaw);

    if (parsed.kind === 'empty' || parsed.kind === 'incomplete') {
      setFieldErrors((prev) => ({ ...prev, [qty]: undefined }));
      setRawInputs((prev) => ({
        ...prev,
        [qty]: formatPhysicsValue(fromFrequencyHz(freqHz, qty, units[qty]), sigFigs),
      }));
    }
  }

  function handleUnitChange(qty: QuantityKey, newUnit: AnyUnit) {
    const nextUnits: UnitsMap = { ...units, [qty]: newUnit };
    setUnits(nextUnits);
    setActiveField(null);
    setFieldErrors((prev) => ({ ...prev, [qty]: undefined }));
    // Preserve physical value (freqHz) and re-express in new unit
    setRawInputs((prev) => ({
      ...prev,
      [qty]: formatPhysicsValue(fromFrequencyHz(freqHz, qty, newUnit), sigFigs),
    }));
  }

  function handleSigFigsChange(nextSigFigs: SigFigOption) {
    setSigFigs(nextSigFigs);
    setRawInputs((prev) => {
      const next = buildRawInputs(freqHz, units, nextSigFigs);
      if (activeField) {
        const parsed = parseUserInput(prev[activeField]);
        if (parsed.kind !== 'valid') {
          next[activeField] = prev[activeField];
        }
      }
      return next;
    });
  }

  function handleSliderChange(nextExp: number) {
    setActiveField(null);
    setActivePresetId(null);
    setFieldErrors({});
    const nextFreq = logSliderToFreq(nextExp);
    setFreqHz(nextFreq);
    setRawInputs(buildRawInputs(nextFreq, units, sigFigs));
  }

  function handlePresetClick(preset: QuickPreset) {
    setActiveField(null);
    setFieldErrors({});
    setActivePresetId(preset.id);

    const nextUnits: UnitsMap = { ...units, [preset.quantity]: preset.unit };
    const nextFreq = toFrequencyHz(preset.quantity, new Decimal(preset.value), preset.unit);
    setUnits(nextUnits);
    setFreqHz(nextFreq);
    const computed = buildRawInputs(nextFreq, nextUnits, sigFigs);
    computed[preset.quantity] = preset.value;
    setRawInputs(computed);
  }

  async function handleCopyShare() {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.search = '';
    if (activePresetId) {
      url.searchParams.set('preset', activePresetId);
    }
    url.searchParams.set('f', freqHz.toSignificantDigits(10).toString());
    window.history.replaceState({}, '', url.toString());

    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      setCopiedShare(false);
    }
  }

  const sliderPercent =
    ((sliderState.sliderValue - SLIDER_MIN_EXP) / (SLIDER_MAX_EXP - SLIDER_MIN_EXP)) * 100;

  return (
    <div className="w-full">
      {/* Compact Header Bar (56px, Ad-free) */}
      <header className="border-b border-slate-800/80 bg-[#0d1320]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400"
              aria-hidden="true"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M2 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0 2 3 2 0" strokeLinecap="round" />
              </svg>
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold tracking-tight text-white sm:text-base">
                Electromagnetic Wave &amp; Photon Energy Calculator
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-slate-400">
              <span className="hidden sm:inline">Sig. Figs:</span>
              <select
                aria-label="Significant Figures"
                value={sigFigs}
                onChange={(e) => handleSigFigsChange(Number(e.target.value) as SigFigOption)}
                className="min-h-[36px] rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs font-medium text-slate-100 focus:border-sky-500 focus:outline-none"
              >
                {SIG_FIG_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={handleCopyShare}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-sky-500/50 hover:bg-slate-800"
            >
              {copiedShare ? (
                <span className="text-emerald-400">Copied!</span>
              ) : (
                <span>Copy Share</span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-5">
        {/* Primary Interactive Workspace */}
        <section
          aria-label="Interactive Electromagnetic Wave Converter"
          className="rounded-2xl border border-slate-800 bg-[#0f1626] p-3.5 shadow-xl sm:p-5"
        >
          {/* Status Ribbon: Current Band + Visible Swatch + CODATA Quick Ref */}
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800/80 pb-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900/90 px-3 py-1">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: band.accentColor }}
                />
                <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Band:
                </span>
                <span className="text-xs font-semibold text-white">{band.name}</span>
              </div>

              {/* Visible RGB Color Swatch */}
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900/90 px-3 py-1">
                <span
                  className="h-3.5 w-3.5 rounded-full border border-white/20 transition-colors"
                  style={{
                    backgroundColor: visibleColor.isVisible ? visibleColor.hex : '#1e293b',
                    boxShadow: visibleColor.isVisible
                      ? `0 0 10px ${visibleColor.hex}`
                      : 'none',
                  }}
                />
                {visibleColor.isVisible ? (
                  <span className="font-mono-tabular text-xs text-slate-200">
                    {visibleColor.colorName} ({visibleColor.hex.toUpperCase()})
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">
                    Non-visible <span className="hidden sm:inline">(Invisible to human eye)</span>
                  </span>
                )}
              </div>
            </div>

            <div className="font-mono-tabular text-xs text-slate-400">
              hc/e ≈ {HC_EV_NM.toFixed(2)} eV·nm
            </div>
          </div>

          {/* 4-Field Bidirectional Converter Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {FIELD_CONFIGS.map((field) => {
              const err = fieldErrors[field.key];
              const isActive = activeField === field.key;
              return (
                <div
                  key={field.key}
                  className={`rounded-xl border p-3 transition-colors ${
                    err
                      ? 'border-rose-500/70 bg-rose-950/15'
                      : isActive
                        ? 'border-sky-500/70 bg-slate-900/95'
                        : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor={`input-${field.key}`}
                      className="text-xs font-medium text-slate-300"
                    >
                      {field.label}{' '}
                      <span className="font-mono-tabular text-slate-400">({field.symbol})</span>
                    </label>
                  </div>

                  <div className="flex items-stretch gap-2">
                    <input
                      id={`input-${field.key}`}
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      spellCheck={false}
                      value={rawInputs[field.key]}
                      onFocus={() => setActiveField(field.key)}
                      onBlur={() => handleBlur(field.key)}
                      onChange={(e) => handleValueChange(field.key, e.target.value)}
                      placeholder="e.g. 532 or 1.24 × 10^3"
                      className="font-mono-tabular min-h-[44px] w-full min-w-0 rounded-lg border border-slate-700/80 bg-[#0a0f1c] px-3 py-2 text-base font-medium text-white placeholder-slate-600 focus:border-sky-500 focus:outline-none sm:text-lg"
                    />

                    <select
                      aria-label={`${field.label} unit`}
                      value={units[field.key]}
                      onChange={(e) => handleUnitChange(field.key, e.target.value as AnyUnit)}
                      className="font-mono-tabular min-h-[44px] shrink-0 rounded-lg border border-slate-700/80 bg-slate-800/90 px-2.5 py-2 text-sm font-medium text-slate-100 focus:border-sky-500 focus:outline-none"
                    >
                      {field.units.map((u) => (
                        <option key={u.value} value={u.value}>
                          {u.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {err && (
                    <p role="alert" className="mt-1.5 text-xs text-rose-400">
                      {err}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Log-Scale Frequency Slider & Spectrum Bar */}
          <div className="mt-4 rounded-xl border border-slate-800/90 bg-slate-900/50 p-3.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Log-Scale Spectrum Slider
                </span>
                <span className="font-mono-tabular text-xs text-slate-400">
                  (10⁰ – 10³⁰ Hz · log₁₀f = {sliderState.sliderValue.toFixed(2)})
                </span>
              </div>

              {sliderState.isOutOfRange && (
                <span className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-300">
                  Outside 1 Hz – 10³⁰ Hz slider range (
                  {sliderState.outOfRangeDirection === 'low' ? '< 1 Hz' : '> 10³⁰ Hz'})
                </span>
              )}
            </div>

            {/* 9-Band Proportional Spectrum Bar */}
            <div className="relative mb-2 h-5 w-full overflow-hidden rounded-md border border-slate-700/70 bg-slate-950">
              <div className="flex h-full w-full">
                {EM_BANDS.map((b) => {
                  const widthPct = ((b.logEnd - b.logStart) / 30) * 100;
                  const isCurrent = b.id === band.id;
                  const isVis = b.id === 'visible';
                  return (
                    <div
                      key={b.id}
                      title={`${b.name}: ${b.freqRangeLabel}`}
                      style={{
                        width: `${widthPct}%`,
                        background: isVis
                          ? 'linear-gradient(90deg, #ef4444, #eab308, #22c55e, #3b82f6, #8b5cf6)'
                          : b.accentColor,
                        opacity: isCurrent ? 1 : 0.38,
                      }}
                      className="relative flex h-full items-center justify-center border-r border-slate-950/60 transition-opacity last:border-r-0"
                    >
                      {widthPct >= 6 && (
                        <span className="truncate px-0.5 text-[10px] font-semibold text-white/95 drop-shadow">
                          {b.shortName}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Vertical Marker Needle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_6px_#fff]"
                style={{ left: `calc(${sliderPercent}% - 1px)` }}
              />
            </div>

            {/* Range Slider Control */}
            <div className="relative flex items-center py-1">
              <input
                type="range"
                aria-label="Logarithmic frequency slider from 1 Hz to 10^30 Hz"
                min={SLIDER_MIN_EXP}
                max={SLIDER_MAX_EXP}
                step={0.001}
                value={sliderState.sliderValue}
                onChange={(e) => handleSliderChange(parseFloat(e.target.value))}
                className="em-slider w-full"
                style={{
                  background: `linear-gradient(90deg, ${
                    visibleColor.isVisible ? visibleColor.hex : '#38bdf8'
                  } ${sliderPercent}%, #1e293b ${sliderPercent}%)`,
                  borderRadius: '9999px',
                  height: '12px',
                }}
              />
            </div>

            {/* Tick Labels */}
            <div className="relative mt-1 hidden h-4 text-[10px] text-slate-400 sm:block">
              {SLIDER_TICKS.map((tick) => {
                const leftPct = (tick.exp / 30) * 100;
                const translate =
                  tick.exp === 0 ? '0%' : tick.exp === 30 ? '-100%' : '-50%';
                return (
                  <span
                    key={tick.label}
                    style={{ left: `${leftPct}%`, transform: `translateX(${translate})` }}
                    className="font-mono-tabular absolute top-0 whitespace-nowrap"
                  >
                    {tick.label}
                  </span>
                );
              })}
            </div>

            {/* 7 Quick Presets (Horizontal Snap Row on Mobile) */}
            <div className="mt-3 flex items-center gap-2">
              <span className="hidden shrink-0 text-xs font-medium text-slate-400 sm:inline">
                Presets:
              </span>
              <div className="flex flex-1 snap-x snap-mandatory gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                {QUICK_PRESETS.map((preset) => {
                  const isSelected = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handlePresetClick(preset)}
                      className={`min-h-[36px] shrink-0 snap-start rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        isSelected
                          ? 'border-sky-400 bg-sky-500/20 text-sky-200 shadow-sm'
                          : 'border-slate-700/80 bg-slate-800/70 text-slate-300 hover:border-slate-600 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Material Penetration Guide (6 Everyday Building Materials) */}
        <section
          aria-label="Material Penetration Guide"
          className="mt-4 rounded-2xl border border-slate-800 bg-[#0f1626] p-3.5 shadow-xl sm:p-5"
        >
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-white sm:text-base">
              Material Penetration Guide
            </h2>
            <p className="font-mono-tabular text-xs text-slate-400">
              At {summaryWavelengthNm} nm · {summaryEnergyEv} eV ({band.name})
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {materials.map((mat) => {
              const style = STATUS_STYLES[mat.status];
              return (
                <article
                  key={mat.id}
                  className={`flex flex-col justify-between rounded-xl border bg-slate-900/70 p-3.5 ${style.border}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-white">{mat.name}</h3>
                        <p className="text-[11px] text-slate-400">{mat.subtitle}</p>
                      </div>
                      <span className="font-mono-tabular shrink-0 rounded-md border border-slate-700 bg-slate-800/90 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                        Ref: {mat.referenceThickness}
                      </span>
                    </div>

                    <div className="mt-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.badge}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                        {mat.label}
                      </span>
                    </div>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                    {mat.rationale}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
