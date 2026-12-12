import React, { useEffect, useMemo, useState } from "react";
import Decimal from "decimal.js";
import { Check, Copy } from "lucide-react";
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
} from "@/lib/physics";
import {
  EM_BANDS,
  QUICK_PRESETS,
  classifyBand,
  getVisibleColor,
  type QuickPreset,
} from "@/lib/spectrum";
import { evaluateMaterials, type PenetrationStatus } from "@/lib/materials";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";

type UnitsMap = Record<QuantityKey, AnyUnit>;
type RawInputsMap = Record<QuantityKey, string>;

const DEFAULT_UNITS: UnitsMap = {
  wavelength: "nm",
  frequency: "Hz",
  energy: "eV",
  wavenumber: "cm-1",
};

const INITIAL_PRESET = QUICK_PRESETS.find((p) => p.id === "green-laser-532nm")!;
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
    wavelength: formatPhysicsValue(
      fromFrequencyHz(freqHz, "wavelength", units.wavelength),
      sigFigs
    ),
    frequency: formatPhysicsValue(
      fromFrequencyHz(freqHz, "frequency", units.frequency),
      sigFigs
    ),
    energy: formatPhysicsValue(
      fromFrequencyHz(freqHz, "energy", units.energy),
      sigFigs
    ),
    wavenumber: formatPhysicsValue(
      fromFrequencyHz(freqHz, "wavenumber", units.wavenumber),
      sigFigs
    ),
  };
}

const STATUS_DOT: Record<PenetrationStatus, string> = {
  transparent: "bg-emerald-500",
  partial: "bg-amber-500",
  blocked: "bg-rose-500",
  reflected: "bg-sky-500",
};

interface FieldConfig {
  key: QuantityKey;
  label: string;
  symbol: string;
  units: UnitOption[];
}

const FIELD_CONFIGS: FieldConfig[] = [
  { key: "wavelength", label: "Wavelength", symbol: "λ", units: WAVELENGTH_UNITS },
  { key: "frequency", label: "Frequency", symbol: "f", units: FREQUENCY_UNITS },
  { key: "energy", label: "Photon Energy", symbol: "E", units: ENERGY_UNITS },
  { key: "wavenumber", label: "Wavenumber", symbol: "ν̃", units: WAVENUMBER_UNITS },
];

function getUnitLabel(qty: QuantityKey, unitValue: AnyUnit): string {
  const cfg = FIELD_CONFIGS.find((f) => f.key === qty);
  return cfg?.units.find((u) => u.value === unitValue)?.label ?? unitValue;
}

const SLIDER_TICKS = [
  { exp: 0, label: "1 Hz" },
  { exp: 6, label: "1 MHz" },
  { exp: 9, label: "1 GHz" },
  { exp: 12, label: "1 THz" },
  { exp: 14.75, label: "VIS" },
  { exp: 18, label: "1 EHz" },
  { exp: 24, label: "10²⁴" },
  { exp: 30, label: "10³⁰ Hz" },
];

function WaveMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 16c2.5-8 5-8 7.5 0s5 8 7.5 0 5-8 7.5 0 2.5 4 3.5 0" />
      <circle cx="16" cy="6" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function CalculatorApp() {
  const [freqHz, setFreqHz] = useState<Decimal>(INITIAL_FREQ_HZ);
  const [sigFigs, setSigFigs] = useState<SigFigOption>(5);
  const [units, setUnits] = useState<UnitsMap>(DEFAULT_UNITS);
  const [rawInputs, setRawInputs] = useState<RawInputsMap>(() =>
    buildRawInputs(INITIAL_FREQ_HZ, DEFAULT_UNITS, 5)
  );
  const [activeField, setActiveField] = useState<QuantityKey | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<QuantityKey, string>>
  >({});
  const [activePresetId, setActivePresetId] = useState<string | null>(
    INITIAL_PRESET.id
  );
  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  // Restore state from URL query params (?preset=... or ?f=...)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const presetParam = params.get("preset");
    const freqParam = params.get("f");

    if (presetParam) {
      const found = QUICK_PRESETS.find((p) => p.id === presetParam);
      if (found) {
        const nextUnits: UnitsMap = { ...DEFAULT_UNITS, [found.quantity]: found.unit };
        const nextFreq = toFrequencyHz(
          found.quantity,
          new Decimal(found.value),
          found.unit
        );
        setUnits(nextUnits);
        setFreqHz(nextFreq);
        setRawInputs(buildRawInputs(nextFreq, nextUnits, 5));
        setActivePresetId(found.id);
        return;
      }
    }

    if (freqParam) {
      const parsed = parseUserInput(freqParam);
      if (parsed.kind === "valid" && isFrequencyWithinSupportedBounds(parsed.value)) {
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
    () => formatPhysicsValue(fromFrequencyHz(freqHz, "wavelength", "nm"), 4),
    [freqHz]
  );
  const summaryEnergyEv = useMemo(
    () => formatPhysicsValue(fromFrequencyHz(freqHz, "energy", "eV"), 4),
    [freqHz]
  );
  const summaryFreqHz = useMemo(
    () => formatPhysicsValue(freqHz, sigFigs),
    [freqHz, sigFigs]
  );

  function handleValueChange(qty: QuantityKey, nextRaw: string) {
    setActiveField(qty);
    setActivePresetId(null);
    setRawInputs((prev) => ({ ...prev, [qty]: nextRaw }));

    const parsed = parseUserInput(nextRaw);
    if (parsed.kind === "empty" || parsed.kind === "incomplete") {
      setFieldErrors((prev) => ({ ...prev, [qty]: undefined }));
      return;
    }

    if (parsed.kind === "error") {
      setFieldErrors((prev) => ({ ...prev, [qty]: parsed.message }));
      return;
    }

    const nextFreq = toFrequencyHz(qty, parsed.value, units[qty]);
    if (!isFrequencyWithinSupportedBounds(nextFreq)) {
      setFieldErrors((prev) => ({
        ...prev,
        [qty]:
          "Input exceeds supported calculation bounds (10^-30 to 10^50 Hz equivalent).",
      }));
      return;
    }

    setFieldErrors({});
    setFreqHz(nextFreq);

    setRawInputs(() => {
      const updated = buildRawInputs(nextFreq, units, sigFigs);
      return { ...updated, [qty]: nextRaw };
    });
  }

  function handleBlur(qty: QuantityKey) {
    setActiveField((curr) => (curr === qty ? null : curr));
    const currentRaw = rawInputs[qty];
    const parsed = parseUserInput(currentRaw);

    if (parsed.kind === "empty" || parsed.kind === "incomplete") {
      setFieldErrors((prev) => ({ ...prev, [qty]: undefined }));
      setRawInputs((prev) => ({
        ...prev,
        [qty]: formatPhysicsValue(
          fromFrequencyHz(freqHz, qty, units[qty]),
          sigFigs
        ),
      }));
    }
  }

  function handleUnitChange(qty: QuantityKey, newUnit: AnyUnit) {
    const nextUnits: UnitsMap = { ...units, [qty]: newUnit };
    setUnits(nextUnits);
    setActiveField(null);
    setFieldErrors((prev) => ({ ...prev, [qty]: undefined }));
    setRawInputs((prev) => ({
      ...prev,
      [qty]: formatPhysicsValue(
        fromFrequencyHz(freqHz, qty, newUnit),
        sigFigs
      ),
    }));
  }

  function handleSigFigsChange(nextSigFigs: SigFigOption) {
    setSigFigs(nextSigFigs);
    setRawInputs((prev) => {
      const next = buildRawInputs(freqHz, units, nextSigFigs);
      if (activeField) {
        const parsed = parseUserInput(prev[activeField]);
        if (parsed.kind !== "valid") {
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
    const nextFreq = toFrequencyHz(
      preset.quantity,
      new Decimal(preset.value),
      preset.unit
    );
    setUnits(nextUnits);
    setFreqHz(nextFreq);
    const computed = buildRawInputs(nextFreq, nextUnits, sigFigs);
    computed[preset.quantity] = preset.value;
    setRawInputs(computed);
  }

  async function handleCopyShare() {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.search = "";
    if (activePresetId) {
      url.searchParams.set("preset", activePresetId);
    }
    url.searchParams.set("f", freqHz.toSignificantDigits(10).toString());
    window.history.replaceState({}, "", url.toString());

    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      setCopiedShare(false);
    }
  }

  const installSnippetText = `E = hc/λ · ${summaryWavelengthNm} nm → ${summaryEnergyEv} eV (${band.shortName})`;

  async function handleCopySnippet() {
    if (typeof window === "undefined") return;
    const copyPayload = `Wavelength: ${rawInputs.wavelength} ${getUnitLabel("wavelength", units.wavelength)} | Frequency: ${rawInputs.frequency} ${getUnitLabel("frequency", units.frequency)} | Energy: ${rawInputs.energy} ${getUnitLabel("energy", units.energy)} | Wavenumber: ${rawInputs.wavenumber} ${getUnitLabel("wavenumber", units.wavenumber)} (${band.name})`;
    try {
      await navigator.clipboard.writeText(copyPayload);
      setCopiedSnippet(true);
      window.setTimeout(() => setCopiedSnippet(false), 2000);
    } catch {
      setCopiedSnippet(false);
    }
  }

  const sliderPercent =
    ((sliderState.sliderValue - SLIDER_MIN_EXP) /
      (SLIDER_MAX_EXP - SLIDER_MIN_EXP)) *
    100;

  return (
    <div className="w-full bg-canvas text-ink">
      <main className="mx-auto max-w-[960px] px-4 sm:px-6">
        {/* Hero Block (Center-aligned Markdown README aesthetic, no top menu bar) */}
        <section className="flex flex-col items-center pt-8 pb-6 text-center sm:pt-14 sm:pb-10">
          <WaveMark className="mb-3 h-10 w-10 text-ink sm:mb-4 sm:h-12 sm:w-12" />
          <h1 className="font-display max-w-[680px] text-[24px] font-medium leading-[1.2] text-ink sm:text-[36px] sm:leading-[1.11]">
            Electromagnetic Wave &amp; Photon Energy Calculator
          </h1>
          <p className="mt-2.5 max-w-[540px] text-sm leading-[1.5] text-body sm:mt-3 sm:text-base">
            Convert wavelength, frequency, photon energy, and wavenumber across 1 Hz
            to 10³⁰ Hz with exact CODATA 2022 constants.
          </p>

          {/* Signature install-snippet pill */}
          <div className="mt-5 flex min-h-[44px] w-full max-w-[640px] items-center justify-between gap-2 rounded-[20px] border border-hairline bg-surface-soft px-4 py-2 sm:mt-6 sm:min-h-[48px] sm:gap-3 sm:rounded-full sm:px-5 sm:py-2.5">
            <code className="font-mono-tabular min-w-0 flex-1 break-keep text-left text-xs text-ink sm:text-base">
              {installSnippetText}
            </code>
            <button
              type="button"
              onClick={handleCopySnippet}
              aria-label="Copy current calculation summary"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-body transition-colors active:text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(59,130,246,0.5)]"
            >
              {copiedSnippet ? (
                <Check className="h-4 w-4 text-ink" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>
          </div>
        </section>

        {/* Primary Interactive Workspace */}
        <section
          id="converter"
          aria-label="Interactive Electromagnetic Wave Converter"
          className="scroll-mt-8"
        >
          <Card className="p-3.5 sm:p-8">
            {/* Workspace Toolbar: Status Badges + Settings + Copy Share */}
            <div className="mb-5 flex flex-col items-stretch justify-between gap-3 border-b border-hairline pb-4 sm:mb-6 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="soft">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: band.accentColor }}
                  />
                  <span className="text-body">Band:</span>
                  <span className="font-medium text-ink">{band.name}</span>
                </Badge>

                <Badge variant="outline">
                  <span
                    className={`h-3 w-3 rounded-full border border-hairline-strong ${
                      !visibleColor.isVisible ? "bg-surface-soft" : ""
                    }`}
                    style={
                      visibleColor.isVisible
                        ? { backgroundColor: visibleColor.hex }
                        : undefined
                    }
                  />
                  {visibleColor.isVisible ? (
                    <span className="font-mono-tabular text-ink">
                      {visibleColor.colorName} ({visibleColor.hex.toUpperCase()})
                    </span>
                  ) : (
                    <span className="text-body">
                      Non-visible{" "}
                      <span className="hidden sm:inline">
                        (Invisible to human eye)
                      </span>
                    </span>
                  )}
                </Badge>

                <span className="font-mono-tabular hidden text-xs text-mute lg:inline">
                  hc/e ≈ {HC_EV_NM.toFixed(2)} eV·nm
                </span>
              </div>

              {/* Toolbar Actions: Sig. Figs + Copy Share */}
              <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium text-body">
                    Sig. Figs
                  </span>
                  <Select
                    value={String(sigFigs)}
                    onValueChange={(v) =>
                      handleSigFigsChange(Number(v) as SigFigOption)
                    }
                  >
                    <SelectTrigger
                      aria-label="Significant Figures"
                      className="h-9 w-[66px] px-3 text-xs"
                    >
                      <SelectValue placeholder={String(sigFigs)} />
                    </SelectTrigger>
                    <SelectContent>
                      {SIG_FIG_OPTIONS.map((opt) => (
                        <SelectItem key={opt} value={String(opt)}>
                          {opt}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  type="button"
                  variant="default"
                  size="default"
                  onClick={handleCopyShare}
                  aria-label="Copy shareable link"
                >
                  {copiedShare ? "Copied" : "Copy Share"}
                </Button>
              </div>
            </div>

            {/* 4-Field Bidirectional Converter Grid (1-column vertical stack on mobile) */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
              {FIELD_CONFIGS.map((field) => {
                const err = fieldErrors[field.key];
                const isActive = activeField === field.key;
                return (
                  <div
                    key={field.key}
                    className={`min-w-0 rounded-[12px] border p-3 transition-colors sm:p-4 ${
                      err
                        ? "border-rose-500 bg-rose-50/40 dark:bg-rose-950/20"
                        : isActive
                          ? "border-ink bg-canvas"
                          : "border-hairline bg-canvas"
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <label
                        htmlFor={`input-${field.key}`}
                        className="text-sm font-medium text-ink"
                      >
                        {field.label}{" "}
                        <span className="font-mono-tabular font-normal text-body">
                          ({field.symbol})
                        </span>
                      </label>
                    </div>

                    <div className="flex flex-col gap-2 min-[360px]:flex-row min-[360px]:items-center">
                      <Input
                        id={`input-${field.key}`}
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        spellCheck={false}
                        value={rawInputs[field.key]}
                        onFocus={() => setActiveField(field.key)}
                        onBlur={() => handleBlur(field.key)}
                        onChange={(e) =>
                          handleValueChange(field.key, e.target.value)
                        }
                        placeholder="e.g. 532 or 1.24 × 10^3"
                        className="font-mono-tabular min-w-0 flex-1 text-sm font-normal sm:text-base"
                      />

                      <Select
                        value={units[field.key]}
                        onValueChange={(val) =>
                          handleUnitChange(field.key, val as AnyUnit)
                        }
                      >
                        <SelectTrigger
                          aria-label={`${field.label} unit`}
                          className="font-mono-tabular w-full shrink-0 px-3 text-sm min-[360px]:w-[84px] sm:w-[96px] sm:px-3.5"
                        >
                          <SelectValue
                            placeholder={getUnitLabel(
                              field.key,
                              units[field.key]
                            )}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {field.units.map((u) => (
                            <SelectItem key={u.value} value={u.value}>
                              {u.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {err && (
                      <p
                        role="alert"
                        className="mt-2 text-xs text-rose-600 dark:text-rose-400"
                      >
                        {err}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Log-Scale Spectrum Slider */}
            <div className="mt-6 border-t border-hairline pt-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-ink">
                    Log-Scale Spectrum Slider
                  </span>
                  <span className="font-mono-tabular text-xs text-body">
                    (10⁰ – 10³⁰ Hz · log₁₀f = {sliderState.sliderValue.toFixed(2)})
                  </span>
                </div>

                {sliderState.isOutOfRange && (
                  <Badge variant="partial">
                    Outside 1 Hz – 10³⁰ Hz slider range (
                    {sliderState.outOfRangeDirection === "low"
                      ? "< 1 Hz"
                      : "> 10³⁰ Hz"}
                    )
                  </Badge>
                )}
              </div>

              {/* 9-Band Proportional Spectrum Bar */}
              <div className="relative mb-3 h-6 w-full overflow-hidden rounded-[8px] border border-hairline bg-surface-soft">
                <div className="flex h-full w-full">
                  {EM_BANDS.map((b) => {
                    const widthPct = ((b.logEnd - b.logStart) / 30) * 100;
                    const isCurrent = b.id === band.id;
                    const isVis = b.id === "visible";
                    return (
                      <div
                        key={b.id}
                        title={`${b.name}: ${b.freqRangeLabel}`}
                        style={{
                          width: `${widthPct}%`,
                          background: isVis
                            ? "linear-gradient(90deg, #ef4444, #eab308, #22c55e, #3b82f6, #8b5cf6)"
                            : b.accentColor,
                          opacity: isCurrent ? 0.92 : 0.25,
                        }}
                        className="relative flex h-full items-center justify-center border-r border-canvas/80 transition-opacity last:border-r-0"
                      >
                        {widthPct >= 6 && (
                          <span className="truncate px-1 text-[10px] font-medium text-white">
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
                  className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-ink"
                  style={{ left: `calc(${sliderPercent}% - 1px)` }}
                />
              </div>

              {/* shadcn/ui Radix Slider */}
              <Slider
                aria-label="Logarithmic frequency slider from 1 Hz to 10^30 Hz"
                min={SLIDER_MIN_EXP}
                max={SLIDER_MAX_EXP}
                step={0.001}
                value={[sliderState.sliderValue]}
                onValueChange={([val]) => handleSliderChange(val)}
                rangeColor={visibleColor.isVisible ? visibleColor.hex : undefined}
              />

              {/* Tick Labels */}
              <div className="relative mt-1 h-4 text-[10px] text-mute sm:text-[11px]">
                {SLIDER_TICKS.map((tick) => {
                  const leftPct = (tick.exp / 30) * 100;
                  const translate =
                    tick.exp === 0 ? "0%" : tick.exp === 30 ? "-100%" : "-50%";
                  const showOnMobile =
                    tick.exp === 0 ||
                    tick.exp === 9 ||
                    tick.exp === 14.75 ||
                    tick.exp === 30;
                  return (
                    <span
                      key={tick.label}
                      style={{
                        left: `${leftPct}%`,
                        transform: `translateX(${translate})`,
                      }}
                      className={`font-mono-tabular absolute top-0 whitespace-nowrap ${
                        showOnMobile ? "block" : "hidden sm:block"
                      }`}
                    >
                      {tick.label}
                    </span>
                  );
                })}
              </div>

              {/* 7 Quick Presets (Responsive wrap, space-preserving labels) */}
              <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-start">
                <span className="shrink-0 pt-1 text-xs font-medium text-body">
                  Presets:
                </span>
                <div className="flex flex-1 flex-wrap gap-2">
                  {QUICK_PRESETS.map((preset) => {
                    const isSelected = activePresetId === preset.id;
                    return (
                      <Button
                        key={preset.id}
                        type="button"
                        size="sm"
                        variant={isSelected ? "secondary" : "soft"}
                        onClick={() => handlePresetClick(preset)}
                        className={`${
                          isSelected
                            ? "border-ink bg-canvas text-ink"
                            : "text-charcoal"
                        }`}
                      >
                        {isSelected && (
                          <span className="h-1.5 w-1.5 rounded-full bg-ink" />
                        )}
                        {preset.label}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Card>
        </section>

        {/* Material Penetration Guide (6 Everyday Building Materials) */}
        <section
          id="materials"
          aria-label="Material Penetration Guide"
          className="mt-14 scroll-mt-8 sm:mt-[88px]"
        >
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 sm:mb-6">
            <div className="min-w-0">
              <h2 className="font-display text-[22px] font-semibold leading-[1.33] text-ink sm:text-[24px]">
                Material Penetration Guide
              </h2>
              <p className="mt-1 text-sm text-body sm:text-base">
                Four-tier attenuation across six reference building materials.
              </p>
            </div>
            <p className="font-mono-tabular text-xs text-body sm:text-sm">
              At {summaryWavelengthNm} nm · {summaryEnergyEv} eV ({band.name})
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {materials.map((mat) => (
              <Card key={mat.id} className="flex min-w-0 flex-col justify-between p-4 sm:p-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-[18px] font-medium leading-[1.4] text-ink sm:text-[20px]">
                        {mat.name}
                      </h3>
                      <p className="text-xs text-body">{mat.subtitle}</p>
                    </div>
                    <Badge variant="soft" className="font-mono-tabular shrink-0">
                      Ref: {mat.referenceThickness}
                    </Badge>
                  </div>

                  <div className="mt-3.5 sm:mt-4">
                    <Badge variant={mat.status}>
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT[mat.status]}`}
                      />
                      {mat.label}
                    </Badge>
                  </div>
                </div>

                <Separator className="my-3.5 sm:my-4" />

                <p className="break-keep text-sm leading-[1.45] text-charcoal">
                  {mat.rationale}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* Automate Your Work / Terminal Mockup Split */}
        <section
          aria-label="Reproducible CODATA 2022 CLI Preview"
          className="mt-14 grid grid-cols-1 items-center gap-6 sm:mt-[88px] md:grid-cols-2 md:gap-8"
        >
          <div className="min-w-0">
            <h2 className="font-display text-[22px] font-semibold leading-[1.33] text-ink sm:text-[24px]">
              Automate your spectrum work
            </h2>
            <p className="mt-3 text-sm leading-[1.5] text-body sm:text-base">
              Every calculation runs client-side with 30-digit decimal arithmetic
              anchored to exact 2019 SI constants. Replicate the active state in
              batch scripts or Jupyter notebooks without floating-point drift.
            </p>
            <div className="mt-5">
              <code className="font-mono-tabular inline-flex max-w-full flex-wrap items-center rounded-full border border-hairline bg-surface-soft px-4 py-1.5 text-xs text-ink sm:text-sm">
                emwave --freq {summaryFreqHz} Hz
              </code>
            </div>
          </div>

          <Card className="min-w-0 p-4">
            {/* macOS terminal traffic-light dots */}
            <div className="mb-4 flex items-center gap-1" aria-hidden="true">
              <span className="h-3 w-3 rounded-full bg-[#ff5f56]" />
              <span className="h-3 w-3 rounded-full bg-[#ffbd2e]" />
              <span className="h-3 w-3 rounded-full bg-[#27c93f]" />
            </div>

            <pre className="font-mono-tabular overflow-x-auto text-sm leading-[1.6]">
              <code>
                <span className="text-mute">
                  # Exact CODATA 2022 state snapshot
                </span>
                {"\n"}
                <span className="text-ink">
                  $ emwave convert --wavelength {rawInputs.wavelength}{" "}
                  {getUnitLabel("wavelength", units.wavelength)}
                </span>
                {"\n"}
                <span className="text-body">
                  band        {band.name}
                </span>
                {"\n"}
                <span className="text-body">
                  frequency   {rawInputs.frequency}{" "}
                  {getUnitLabel("frequency", units.frequency)}
                </span>
                {"\n"}
                <span className="text-body">
                  energy      {rawInputs.energy}{" "}
                  {getUnitLabel("energy", units.energy)}
                </span>
                {"\n"}
                <span className="text-body">
                  wavenumber  {rawInputs.wavenumber}{" "}
                  {getUnitLabel("wavenumber", units.wavenumber)}
                </span>
              </code>
            </pre>
          </Card>
        </section>
      </main>
    </div>
  );
}
