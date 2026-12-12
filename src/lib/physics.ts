import Decimal from 'decimal.js';

Decimal.set({ precision: 30 });

// CODATA 2022 / 2019 SI exact defined physical constants
export const SPEED_OF_LIGHT = new Decimal('299792458'); // m/s
export const PLANCK_CONSTANT = new Decimal('6.62607015e-34'); // J·s
export const ELEMENTARY_CHARGE = new Decimal('1.602176634e-19'); // C (1 eV in J)
export const HC_EV_NM = PLANCK_CONSTANT.mul(SPEED_OF_LIGHT)
  .div(ELEMENTARY_CHARGE)
  .mul('1e9'); // ~1239.841984332 eV·nm

export type QuantityKey = 'wavelength' | 'frequency' | 'energy' | 'wavenumber';

export type WavelengthUnit = 'pm' | 'nm' | 'um' | 'mm' | 'cm' | 'm' | 'km';
export type FrequencyUnit = 'Hz' | 'kHz' | 'MHz' | 'GHz' | 'THz' | 'PHz' | 'EHz';
export type EnergyUnit = 'eV' | 'keV' | 'MeV' | 'GeV' | 'J';
export type WavenumberUnit = 'cm-1' | 'm-1';

export type AnyUnit = WavelengthUnit | FrequencyUnit | EnergyUnit | WavenumberUnit;

export interface UnitOption<U extends string = string> {
  value: U;
  label: string;
}

export const WAVELENGTH_UNITS: UnitOption<WavelengthUnit>[] = [
  { value: 'pm', label: 'pm' },
  { value: 'nm', label: 'nm' },
  { value: 'um', label: 'µm' },
  { value: 'mm', label: 'mm' },
  { value: 'cm', label: 'cm' },
  { value: 'm', label: 'm' },
  { value: 'km', label: 'km' },
];

export const FREQUENCY_UNITS: UnitOption<FrequencyUnit>[] = [
  { value: 'Hz', label: 'Hz' },
  { value: 'kHz', label: 'kHz' },
  { value: 'MHz', label: 'MHz' },
  { value: 'GHz', label: 'GHz' },
  { value: 'THz', label: 'THz' },
  { value: 'PHz', label: 'PHz' },
  { value: 'EHz', label: 'EHz' },
];

export const ENERGY_UNITS: UnitOption<EnergyUnit>[] = [
  { value: 'eV', label: 'eV' },
  { value: 'keV', label: 'keV' },
  { value: 'MeV', label: 'MeV' },
  { value: 'GeV', label: 'GeV' },
  { value: 'J', label: 'J' },
];

export const WAVENUMBER_UNITS: UnitOption<WavenumberUnit>[] = [
  { value: 'cm-1', label: 'cm⁻¹' },
  { value: 'm-1', label: 'm⁻¹' },
];

const WAVELENGTH_MULTIPLIERS: Record<WavelengthUnit, Decimal> = {
  pm: new Decimal('1e-12'),
  nm: new Decimal('1e-9'),
  um: new Decimal('1e-6'),
  mm: new Decimal('1e-3'),
  cm: new Decimal('1e-2'),
  m: new Decimal('1'),
  km: new Decimal('1e3'),
};

const FREQUENCY_MULTIPLIERS: Record<FrequencyUnit, Decimal> = {
  Hz: new Decimal('1'),
  kHz: new Decimal('1e3'),
  MHz: new Decimal('1e6'),
  GHz: new Decimal('1e9'),
  THz: new Decimal('1e12'),
  PHz: new Decimal('1e15'),
  EHz: new Decimal('1e18'),
};

const ENERGY_MULTIPLIERS: Record<EnergyUnit, Decimal> = {
  eV: ELEMENTARY_CHARGE,
  keV: ELEMENTARY_CHARGE.mul('1e3'),
  MeV: ELEMENTARY_CHARGE.mul('1e6'),
  GeV: ELEMENTARY_CHARGE.mul('1e9'),
  J: new Decimal('1'),
};

const WAVENUMBER_MULTIPLIERS: Record<WavenumberUnit, Decimal> = {
  'cm-1': new Decimal('100'), // 1 cm^-1 = 100 m^-1
  'm-1': new Decimal('1'),
};

export type SigFigOption = 3 | 4 | 5 | 6 | 8;
export const SIG_FIG_OPTIONS: SigFigOption[] = [3, 4, 5, 6, 8];

export const SLIDER_MIN_EXP = 0; // 1 Hz
export const SLIDER_MAX_EXP = 30; // 10^30 Hz

const MIN_SUPPORTED_FREQ_HZ = new Decimal('1e-30');
const MAX_SUPPORTED_FREQ_HZ = new Decimal('1e50');

export type ParseResult =
  | { kind: 'empty' }
  | { kind: 'incomplete' }
  | { kind: 'error'; message: string }
  | { kind: 'valid'; value: Decimal };

const SUPERSCRIPT_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁺': '+',
  '⁻': '-',
};

function replaceUnicodeSuperscripts(s: string): string {
  return s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, (seq) => {
    const mapped = Array.from(seq, (ch) => SUPERSCRIPT_MAP[ch] ?? ch).join('');
    return `^${mapped}`;
  });
}

function normalizeScientificString(raw: string): string {
  // Remove commas and whitespace, normalize unicode minus/superscripts and power notation
  let s = raw
    .trim()
    .replace(/,/g, '')
    .replace(/\u2212/g, '-')
    .replace(/\s+/g, '');

  s = replaceUnicodeSuperscripts(s);
  // Collapse accidental double caret if input had "^¹⁴"
  s = s.replace(/\^\^/g, '^');

  // Convert "1.24×10^3", "1.24x10^3", "1.24*10^3" -> "1.24e3"
  s = s.replace(/([×xX*])10\^([+-]?\d+)$/, 'e$2');
  // Convert standalone "10^30" -> "1e30"
  s = s.replace(/^10\^([+-]?\d+)$/, '1e$1');
  return s;
}

export function parseUserInput(raw: string): ParseResult {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { kind: 'empty' };
  }

  const normalized = normalizeScientificString(trimmed);

  // Explicit negative number check before incomplete check
  if (/^-\d/.test(normalized) || normalized === '-0') {
    return { kind: 'error', message: 'Value must be strictly greater than 0 (> 0).' };
  }

  // Incomplete typing states (allow user to keep typing without clobbering or flashing errors)
  if (
    /^(\d+\.?\d*|\.\d+)[eE][+-]?$/.test(normalized) ||
    /^(\d+\.?\d*|\.\d+)([×xX*](1(0(\^[+-]?)?)?)?)?$/.test(normalized) &&
      /[×xX*^+-]$|([×xX*]10?)$/.test(normalized) ||
    /^10\^[+-]?$/.test(normalized) ||
    /^\d*\.$/.test(normalized) ||
    normalized === '+'
  ) {
    return { kind: 'incomplete' };
  }

  // Strict positive numeric / scientific notation regex
  if (!/^[+]?(\d+(\.\d+)?|\.\d+)([eE][+-]?\d+)?$/.test(normalized)) {
    return {
      kind: 'error',
      message: 'Enter a valid positive number or scientific notation (e.g., 1.24 × 10^3).',
    };
  }

  // Guard extreme raw exponent before Decimal construction
  const expMatch = normalized.match(/[eE]([+-]?\d+)$/);
  if (expMatch) {
    const expNum = Number(expMatch[1]);
    if (!Number.isFinite(expNum) || expNum > 100 || expNum < -100) {
      return {
        kind: 'error',
        message: 'Input exceeds supported calculation bounds (10^-30 to 10^50 Hz equivalent).',
      };
    }
  }

  try {
    const val = new Decimal(normalized);
    if (!val.isFinite()) {
      return {
        kind: 'error',
        message: 'Input exceeds supported calculation bounds (10^-30 to 10^50 Hz equivalent).',
      };
    }
    if (val.lte(0)) {
      return { kind: 'error', message: 'Value must be strictly greater than 0 (> 0).' };
    }
    return { kind: 'valid', value: val };
  } catch {
    return {
      kind: 'error',
      message: 'Enter a valid positive number or scientific notation (e.g., 1.24 × 10^3).',
    };
  }
}

export function isFrequencyWithinSupportedBounds(freqHz: Decimal): boolean {
  return (
    freqHz.isFinite() &&
    freqHz.gt(0) &&
    freqHz.gte(MIN_SUPPORTED_FREQ_HZ) &&
    freqHz.lte(MAX_SUPPORTED_FREQ_HZ)
  );
}

export function toFrequencyHz(
  quantity: QuantityKey,
  value: Decimal,
  unit: AnyUnit
): Decimal {
  switch (quantity) {
    case 'wavelength': {
      const meters = value.mul(WAVELENGTH_MULTIPLIERS[unit as WavelengthUnit]);
      return SPEED_OF_LIGHT.div(meters);
    }
    case 'frequency': {
      return value.mul(FREQUENCY_MULTIPLIERS[unit as FrequencyUnit]);
    }
    case 'energy': {
      const joules = value.mul(ENERGY_MULTIPLIERS[unit as EnergyUnit]);
      return joules.div(PLANCK_CONSTANT);
    }
    case 'wavenumber': {
      const invMeters = value.mul(WAVENUMBER_MULTIPLIERS[unit as WavenumberUnit]);
      return SPEED_OF_LIGHT.mul(invMeters);
    }
  }
}

export function fromFrequencyHz(
  freqHz: Decimal,
  quantity: QuantityKey,
  unit: AnyUnit
): Decimal {
  switch (quantity) {
    case 'wavelength': {
      const meters = SPEED_OF_LIGHT.div(freqHz);
      return meters.div(WAVELENGTH_MULTIPLIERS[unit as WavelengthUnit]);
    }
    case 'frequency': {
      return freqHz.div(FREQUENCY_MULTIPLIERS[unit as FrequencyUnit]);
    }
    case 'energy': {
      const joules = PLANCK_CONSTANT.mul(freqHz);
      return joules.div(ENERGY_MULTIPLIERS[unit as EnergyUnit]);
    }
    case 'wavenumber': {
      const invMeters = freqHz.div(SPEED_OF_LIGHT);
      return invMeters.div(WAVENUMBER_MULTIPLIERS[unit as WavenumberUnit]);
    }
  }
}

export function formatPhysicsValue(value: Decimal, sigFigs: SigFigOption = 5): string {
  if (!value.isFinite() || value.lte(0)) {
    return '—';
  }
  const rounded = value.toSignificantDigits(sigFigs);
  const absVal = rounded.abs();

  if (absVal.gte('0.0001') && absVal.lt('1000000')) {
    return rounded.toFixed();
  }

  const expStr = rounded.toExponential();
  const [mantissa, rawExp] = expStr.split('e');
  const cleanExp = rawExp.replace(/^\+/, '');
  return `${mantissa} × 10^${cleanExp}`;
}

export interface SliderMappingResult {
  sliderValue: number;
  isOutOfRange: boolean;
  outOfRangeDirection: 'low' | 'high' | null;
}

export function freqToLogSlider(freqHz: Decimal): SliderMappingResult {
  const logVal = freqHz.log(10).toNumber();
  if (logVal < SLIDER_MIN_EXP) {
    return {
      sliderValue: SLIDER_MIN_EXP,
      isOutOfRange: true,
      outOfRangeDirection: 'low',
    };
  }
  if (logVal > SLIDER_MAX_EXP) {
    return {
      sliderValue: SLIDER_MAX_EXP,
      isOutOfRange: true,
      outOfRangeDirection: 'high',
    };
  }
  return {
    sliderValue: logVal,
    isOutOfRange: false,
    outOfRangeDirection: null,
  };
}

export function logSliderToFreq(sliderExp: number): Decimal {
  const clamped = Math.min(SLIDER_MAX_EXP, Math.max(SLIDER_MIN_EXP, sliderExp));
  return Decimal.pow(10, clamped);
}
