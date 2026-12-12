import React, { useEffect, useMemo, useState } from "react";
import Decimal from "decimal.js";
import { Check, Copy, Menu, Search, X } from "lucide-react";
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
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return QUICK_PRESETS.filter((p) => p.label.toLowerCase().includes(q));
  }, [searchQuery]);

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

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    if (searchMatches.length > 0) {
      handlePresetClick(searchMatches[0]);
      setSearchQuery("");
      setMobileMenuOpen(false);
      return;
    }

    const match = q.match(
      /^([0-9.+\-eE×*^ ]+?)\s*(pm|nm|µm|um|mm|cm|m|km|hz|khz|mhz|ghz|thz|phz|ehz|ev|kev|mev|gev|j)$/i
    );
    if (match) {
      const numPart = match[1].trim();
      const unitRaw = match[2];
      const parsed = parseUserInput(numPart);
      if (parsed.kind === "valid") {
        let qty: QuantityKey = "wavelength";
        let unit: AnyUnit = "nm";
        const uLower = unitRaw.toLowerCase();
        if (["pm", "nm", "µm", "um", "mm", "cm", "m", "km"].includes(uLower)) {
          qty = "wavelength";
          unit = (uLower === "µm" ? "um" : uLower) as AnyUnit;
        } else if (
          ["hz", "khz", "mhz", "ghz", "thz", "phz", "ehz"].includes(uLower)
        ) {
          qty = "frequency";
          const map: Record<string, AnyUnit> = {
            hz: "Hz",
            khz: "kHz",
            mhz: "MHz",
            ghz: "GHz",
            thz: "THz",
            phz: "PHz",
            ehz: "EHz",
          };
          unit = map[uLower];
        } else if (["ev", "kev", "mev", "gev", "j"].includes(uLower)) {
          qty = "energy";
          const map: Record<string, AnyUnit> = {
            ev: "eV",
            kev: "keV",
            mev: "MeV",
            gev: "GeV",
            j: "J",
          };
          unit = map[uLower];
        }
        const nextFreq = toFrequencyHz(qty, parsed.value, unit);
        if (isFrequencyWithinSupportedBounds(nextFreq)) {
          const nextUnits: UnitsMap = { ...units, [qty]: unit };
          setUnits(nextUnits);
          setFreqHz(nextFreq);
          setRawInputs(buildRawInputs(nextFreq, nextUnits, sigFigs));
          setActivePresetId(null);
          setFieldErrors({});
          setSearchQuery("");
          setMobileMenuOpen(false);
        }
      }
    }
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
    <div className="w-full bg-white text-black">
      {/* Primary Navigation (Ollama primary-nav: 56px height, flat white) */}
      <header className="sticky top-0 z-40 border-b border-[#e5e5e5] bg-white">
        <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left: Wave mark + concise nav links */}
          <div className="flex items-center gap-6">
            <a
              href="#converter"
              className="flex items-center gap-2 text-black focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(59,130,246,0.5)] rounded-full"
              aria-label="EM Wave Calculator Home"
            >
              <WaveMark className="h-7 w-7 text-black" />
              <span className="font-display text-base font-semibold tracking-tight text-black">
                emwave
              </span>
            </a>

            <nav
              aria-label="Primary Navigation"
              className="hidden items-center gap-5 text-sm font-medium text-black md:flex"
            >
              <a href="#converter" className="text-black">
                Converter
              </a>
              <a href="#materials" className="text-[#737373]">
                Materials
              </a>
              <a href="#equations" className="text-[#737373]">
                Equations
              </a>
              <a href="#faq" className="text-[#737373]">
                FAQ
              </a>
            </nav>
          </div>

          {/* Center: search-pill */}
          <div className="relative hidden max-w-[340px] flex-1 md:block">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a3a3a3]"
                aria-hidden="true"
              />
              <Input
                type="search"
                variant="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to 532 nm, 2.4 GHz, or preset"
                aria-label="Search presets or jump to value"
                className="pl-9 pr-4"
              />
            </form>
            {searchMatches.length > 0 && (
              <div className="absolute left-0 right-0 top-11 z-50 rounded-[8px] border border-[#e5e5e5] bg-white p-1">
                {searchMatches.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      handlePresetClick(preset);
                      setSearchQuery("");
                    }}
                    className="flex w-full items-center justify-between rounded-[6px] px-3 py-1.5 text-left text-sm text-black focus:bg-[#fafafa] focus:outline-none"
                  >
                    <span>{preset.label}</span>
                    <span className="font-mono-tabular text-xs text-[#737373]">
                      {preset.value} {preset.unit}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Sig Figs + single black primary CTA + mobile drawer toggle */}
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-1.5 sm:flex">
              <span className="text-xs font-medium text-[#737373]">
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
                  className="h-9 w-[68px] px-3 text-xs"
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

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5 text-black" />
              ) : (
                <Menu className="h-5 w-5 text-black" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#e5e5e5] bg-white px-4 py-4 md:hidden">
            <form onSubmit={handleSearchSubmit} className="relative mb-4">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a3a3a3]"
                aria-hidden="true"
              />
              <Input
                type="search"
                variant="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to 532 nm, 2.4 GHz, or preset"
                className="pl-9 pr-4"
              />
            </form>
            <nav className="flex flex-col gap-3 text-sm font-medium text-black">
              <a
                href="#converter"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1"
              >
                Converter
              </a>
              <a
                href="#materials"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 text-[#737373]"
              >
                Materials
              </a>
              <a
                href="#equations"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 text-[#737373]"
              >
                Equations
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 text-[#737373]"
              >
                FAQ
              </a>
            </nav>
            <div className="mt-4 flex items-center justify-between border-t border-[#e5e5e5] pt-3">
              <span className="text-xs font-medium text-[#737373]">
                Significant Figures
              </span>
              <Select
                value={String(sigFigs)}
                onValueChange={(v) =>
                  handleSigFigsChange(Number(v) as SigFigOption)
                }
              >
                <SelectTrigger className="h-9 w-[72px] px-3 text-xs">
                  <SelectValue />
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
          </div>
        )}
      </header>

      <main className="mx-auto max-w-[960px] px-4 sm:px-6">
        {/* Hero Block (Center-aligned Markdown README aesthetic) */}
        <section className="flex flex-col items-center pt-10 pb-8 text-center sm:pt-14 sm:pb-10">
          <WaveMark className="mb-4 h-12 w-12 text-black" />
          <h1 className="font-display max-w-[680px] text-[28px] font-medium leading-[1.15] text-black sm:text-[36px] sm:leading-[1.11]">
            Electromagnetic Wave &amp; Photon Energy Calculator
          </h1>
          <p className="mt-3 max-w-[540px] text-base leading-[1.5] text-[#737373]">
            Convert wavelength, frequency, photon energy, and wavenumber across 1 Hz
            to 10³⁰ Hz with exact CODATA 2022 constants.
          </p>

          {/* Signature install-snippet pill */}
          <div className="mt-6 flex w-full max-w-[640px] items-center justify-between gap-3 rounded-full border border-[#e5e5e5] bg-[#fafafa] px-5 py-2.5 min-h-[48px]">
            <code className="font-mono-tabular text-left text-sm text-black sm:text-base">
              {installSnippetText}
            </code>
            <button
              type="button"
              onClick={handleCopySnippet}
              aria-label="Copy current calculation summary"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#737373] transition-colors active:text-black focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(59,130,246,0.5)]"
            >
              {copiedSnippet ? (
                <Check className="h-4 w-4 text-black" />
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
          className="scroll-mt-20"
        >
          <Card className="p-5 sm:p-8">
            {/* Status Ribbon */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e5e5] pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="soft">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: band.accentColor }}
                  />
                  <span className="text-[#737373]">Band:</span>
                  <span className="font-medium text-black">{band.name}</span>
                </Badge>

                <Badge variant="outline">
                  <span
                    className="h-3 w-3 rounded-full border border-[#d4d4d4]"
                    style={{
                      backgroundColor: visibleColor.isVisible
                        ? visibleColor.hex
                        : "#fafafa",
                    }}
                  />
                  {visibleColor.isVisible ? (
                    <span className="font-mono-tabular text-black">
                      {visibleColor.colorName} ({visibleColor.hex.toUpperCase()})
                    </span>
                  ) : (
                    <span className="text-[#737373]">
                      Non-visible{" "}
                      <span className="hidden sm:inline">
                        (Invisible to human eye)
                      </span>
                    </span>
                  )}
                </Badge>
              </div>

              <span className="font-mono-tabular text-xs text-[#a3a3a3]">
                hc/e ≈ {HC_EV_NM.toFixed(2)} eV·nm
              </span>
            </div>

            {/* 4-Field Bidirectional Converter Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {FIELD_CONFIGS.map((field) => {
                const err = fieldErrors[field.key];
                const isActive = activeField === field.key;
                return (
                  <div
                    key={field.key}
                    className={`rounded-[12px] border p-4 transition-colors ${
                      err
                        ? "border-rose-500 bg-rose-50/40"
                        : isActive
                          ? "border-black bg-white"
                          : "border-[#e5e5e5] bg-white"
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <label
                        htmlFor={`input-${field.key}`}
                        className="text-sm font-medium text-black"
                      >
                        {field.label}{" "}
                        <span className="font-mono-tabular font-normal text-[#737373]">
                          ({field.symbol})
                        </span>
                      </label>
                    </div>

                    <div className="flex items-center gap-2">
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
                        className="font-mono-tabular min-w-0 flex-1 text-base font-normal"
                      />

                      <Select
                        value={units[field.key]}
                        onValueChange={(val) =>
                          handleUnitChange(field.key, val as AnyUnit)
                        }
                      >
                        <SelectTrigger
                          aria-label={`${field.label} unit`}
                          className="font-mono-tabular w-[96px] shrink-0 px-3.5 text-sm"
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
                      <p role="alert" className="mt-2 text-xs text-rose-600">
                        {err}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Log-Scale Spectrum Slider */}
            <div className="mt-6 border-t border-[#e5e5e5] pt-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-black">
                    Log-Scale Spectrum Slider
                  </span>
                  <span className="font-mono-tabular text-xs text-[#737373]">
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
              <div className="relative mb-3 h-6 w-full overflow-hidden rounded-[8px] border border-[#e5e5e5] bg-[#fafafa]">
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
                        className="relative flex h-full items-center justify-center border-r border-white/80 transition-opacity last:border-r-0"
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
                  className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-black"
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
                rangeColor={visibleColor.isVisible ? visibleColor.hex : "#000000"}
              />

              {/* Tick Labels */}
              <div className="relative mt-1 hidden h-4 text-[11px] text-[#a3a3a3] sm:block">
                {SLIDER_TICKS.map((tick) => {
                  const leftPct = (tick.exp / 30) * 100;
                  const translate =
                    tick.exp === 0 ? "0%" : tick.exp === 30 ? "-100%" : "-50%";
                  return (
                    <span
                      key={tick.label}
                      style={{
                        left: `${leftPct}%`,
                        transform: `translateX(${translate})`,
                      }}
                      className="font-mono-tabular absolute top-0 whitespace-nowrap"
                    >
                      {tick.label}
                    </span>
                  );
                })}
              </div>

              {/* 7 Quick Presets (Pill geometry, single-color black outline when active) */}
              <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
                <span className="shrink-0 text-xs font-medium text-[#737373]">
                  Presets:
                </span>
                <div className="flex flex-1 snap-x snap-mandatory gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                  {QUICK_PRESETS.map((preset) => {
                    const isSelected = activePresetId === preset.id;
                    return (
                      <Button
                        key={preset.id}
                        type="button"
                        size="sm"
                        variant={isSelected ? "secondary" : "soft"}
                        onClick={() => handlePresetClick(preset)}
                        className={`shrink-0 snap-start ${
                          isSelected
                            ? "border-black bg-white text-black"
                            : "text-[#525252]"
                        }`}
                      >
                        {isSelected && (
                          <span className="h-1.5 w-1.5 rounded-full bg-black" />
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
          className="mt-[88px] scroll-mt-20"
        >
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-[24px] font-semibold leading-[1.33] text-black">
                Material Penetration Guide
              </h2>
              <p className="mt-1 text-base text-[#737373]">
                Four-tier attenuation across six reference building materials.
              </p>
            </div>
            <p className="font-mono-tabular text-sm text-[#737373]">
              At {summaryWavelengthNm} nm · {summaryEnergyEv} eV ({band.name})
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {materials.map((mat) => (
              <Card key={mat.id} className="flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-[20px] font-medium leading-[1.4] text-black">
                        {mat.name}
                      </h3>
                      <p className="text-xs text-[#737373]">{mat.subtitle}</p>
                    </div>
                    <Badge variant="soft" className="font-mono-tabular shrink-0">
                      Ref: {mat.referenceThickness}
                    </Badge>
                  </div>

                  <div className="mt-4">
                    <Badge variant={mat.status}>
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[mat.status]}`}
                      />
                      {mat.label}
                    </Badge>
                  </div>
                </div>

                <Separator className="my-4" />

                <p className="text-sm leading-[1.43] text-[#525252]">
                  {mat.rationale}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* Automate Your Work / Terminal Mockup Split (Ollama terminal-card) */}
        <section
          aria-label="Reproducible CODATA 2022 CLI Preview"
          className="mt-[88px] grid grid-cols-1 items-center gap-8 md:grid-cols-2"
        >
          <div>
            <h2 className="font-display text-[24px] font-semibold leading-[1.33] text-black">
              Automate your spectrum work
            </h2>
            <p className="mt-3 text-base leading-[1.5] text-[#737373]">
              Every calculation runs client-side with 30-digit decimal arithmetic
              anchored to exact 2019 SI constants. Replicate the active state in
              batch scripts or Jupyter notebooks without floating-point drift.
            </p>
            <div className="mt-5">
              <code className="font-mono-tabular inline-flex items-center rounded-full bg-[#fafafa] px-4 py-1.5 text-sm text-black border border-[#e5e5e5]">
                emwave --freq {summaryFreqHz} Hz
              </code>
            </div>
          </div>

          <Card className="p-4">
            {/* macOS terminal traffic-light dots */}
            <div className="mb-4 flex items-center gap-1" aria-hidden="true">
              <span className="h-3 w-3 rounded-full bg-[#ff5f56]" />
              <span className="h-3 w-3 rounded-full bg-[#ffbd2e]" />
              <span className="h-3 w-3 rounded-full bg-[#27c93f]" />
            </div>

            <pre className="font-mono-tabular overflow-x-auto text-sm leading-[1.6]">
              <code>
                <span className="text-[#a3a3a3]">
                  # Exact CODATA 2022 state snapshot
                </span>
                {"\n"}
                <span className="text-black">
                  $ emwave convert --wavelength {rawInputs.wavelength}{" "}
                  {getUnitLabel("wavelength", units.wavelength)}
                </span>
                {"\n"}
                <span className="text-[#737373]">
                  band        {band.name}
                </span>
                {"\n"}
                <span className="text-[#737373]">
                  frequency   {rawInputs.frequency}{" "}
                  {getUnitLabel("frequency", units.frequency)}
                </span>
                {"\n"}
                <span className="text-[#737373]">
                  energy      {rawInputs.energy}{" "}
                  {getUnitLabel("energy", units.energy)}
                </span>
                {"\n"}
                <span className="text-[#737373]">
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
