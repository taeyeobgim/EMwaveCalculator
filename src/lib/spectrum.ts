import Decimal from 'decimal.js';
import { SPEED_OF_LIGHT, type AnyUnit, type QuantityKey } from './physics';

export type BandId =
  | 'elf-radio'
  | 'microwave'
  | 'terahertz'
  | 'infrared'
  | 'visible'
  | 'uv'
  | 'xray'
  | 'gamma'
  | 'uhe-gamma';

export interface EmBandInfo {
  id: BandId;
  name: string;
  shortName: string;
  freqRangeLabel: string;
  wavelengthRangeLabel: string;
  description: string;
  accentColor: string;
  logStart: number;
  logEnd: number;
}

// Exact Visible boundaries defined at 750 nm and 380 nm
export const VISIBLE_MIN_WAVELENGTH_NM = new Decimal('380');
export const VISIBLE_MAX_WAVELENGTH_NM = new Decimal('750');
export const VISIBLE_MIN_FREQ_HZ = SPEED_OF_LIGHT.div('750e-9'); // ~399.723 THz
export const VISIBLE_MAX_FREQ_HZ = SPEED_OF_LIGHT.div('380e-9'); // ~788.928 THz

const LOG_VIS_START = VISIBLE_MIN_FREQ_HZ.log(10).toNumber(); // ~14.60176
const LOG_VIS_END = VISIBLE_MAX_FREQ_HZ.log(10).toNumber(); // ~14.89704

export const EM_BANDS: EmBandInfo[] = [
  {
    id: 'elf-radio',
    name: 'ELF / Radio',
    shortName: 'Radio',
    freqRangeLabel: '1 Hz – 300 MHz',
    wavelengthRangeLabel: '300,000 km – 1 m',
    description: 'Power lines, AM/FM broadcasting, VHF/UHF communications',
    accentColor: '#64748b',
    logStart: 0,
    logEnd: Math.log10(3e8),
  },
  {
    id: 'microwave',
    name: 'Microwave',
    shortName: 'MW',
    freqRangeLabel: '300 MHz – 300 GHz',
    wavelengthRangeLabel: '1 m – 1 mm',
    description: 'Wi-Fi, 5G NR, radar, satellite links, dielectric heating',
    accentColor: '#0ea5e9',
    logStart: Math.log10(3e8),
    logEnd: Math.log10(3e11),
  },
  {
    id: 'terahertz',
    name: 'Terahertz (THz)',
    shortName: 'THz',
    freqRangeLabel: '300 GHz – 10 THz',
    wavelengthRangeLabel: '1 mm – 30 µm',
    description: 'Rotational spectroscopy, security screening, 6G research',
    accentColor: '#14b8a6',
    logStart: Math.log10(3e11),
    logEnd: 13,
  },
  {
    id: 'infrared',
    name: 'Infrared (IR)',
    shortName: 'IR',
    freqRangeLabel: '10 THz – 399.72 THz',
    wavelengthRangeLabel: '30 µm – 750 nm',
    description: 'Thermal imaging, telecom fiber (1550 nm), Nd:YAG lasers',
    accentColor: '#f97316',
    logStart: 13,
    logEnd: LOG_VIS_START,
  },
  {
    id: 'visible',
    name: 'Visible',
    shortName: 'VIS',
    freqRangeLabel: '399.72 THz – 788.93 THz',
    wavelengthRangeLabel: '750 nm – 380 nm',
    description: 'Human vision, optical microscopy, DPSS & diode lasers',
    accentColor: '#22c55e',
    logStart: LOG_VIS_START,
    logEnd: LOG_VIS_END,
  },
  {
    id: 'uv',
    name: 'Ultraviolet (UV)',
    shortName: 'UV',
    freqRangeLabel: '788.93 THz – 30 PHz',
    wavelengthRangeLabel: '380 nm – 10 nm',
    description: 'Germicidal UVC, DUV/EUV semiconductor lithography',
    accentColor: '#a855f7',
    logStart: LOG_VIS_END,
    logEnd: Math.log10(3e16),
  },
  {
    id: 'xray',
    name: 'X-ray',
    shortName: 'X-ray',
    freqRangeLabel: '30 PHz – 30 EHz',
    wavelengthRangeLabel: '10 nm – 10 pm',
    description: 'Medical radiography, XRD crystallography, airport CT',
    accentColor: '#3b82f6',
    logStart: Math.log10(3e16),
    logEnd: Math.log10(3e19),
  },
  {
    id: 'gamma',
    name: 'Gamma-ray',
    shortName: 'Gamma',
    freqRangeLabel: '30 EHz – 10²³ Hz',
    wavelengthRangeLabel: '10 pm – 3 fm',
    description: 'Nuclear decay, PET 511 keV annihilation, radiotherapy',
    accentColor: '#ec4899',
    logStart: Math.log10(3e19),
    logEnd: 23,
  },
  {
    id: 'uhe-gamma',
    name: 'UHE Gamma',
    shortName: 'UHE γ',
    freqRangeLabel: '10²³ Hz – 10³⁰ Hz',
    wavelengthRangeLabel: '< 3 fm',
    description: 'Extreme cosmic rays, PeV astrophysics & pair cascades',
    accentColor: '#f43f5e',
    logStart: 23,
    logEnd: 30,
  },
];

export function classifyBand(freqHz: Decimal): EmBandInfo {
  if (freqHz.lt('3e8')) return EM_BANDS[0];
  if (freqHz.lt('3e11')) return EM_BANDS[1];
  if (freqHz.lt('1e13')) return EM_BANDS[2];
  if (freqHz.lt(VISIBLE_MIN_FREQ_HZ)) return EM_BANDS[3];
  if (freqHz.lte(VISIBLE_MAX_FREQ_HZ)) return EM_BANDS[4];
  if (freqHz.lt('3e16')) return EM_BANDS[5];
  if (freqHz.lt('3e19')) return EM_BANDS[6];
  if (freqHz.lt('1e23')) return EM_BANDS[7];
  return EM_BANDS[8];
}

export interface VisibleColorResult {
  isVisible: boolean;
  wavelengthNm: number;
  r: number;
  g: number;
  b: number;
  hex: string;
  rgbCss: string;
  colorName: string;
}

function getVisibleColorName(nm: number): string {
  if (nm < 440) return 'Violet';
  if (nm < 485) return 'Blue';
  if (nm < 505) return 'Cyan';
  if (nm < 565) return 'Green';
  if (nm < 590) return 'Yellow';
  if (nm < 625) return 'Orange';
  return 'Red';
}

/**
 * Dan Bruton's approximate wavelength-to-RGB algorithm (380 nm - 750 nm)
 * with edge intensity attenuation S and gamma = 0.80.
 */
export function getVisibleColor(freqHz: Decimal): VisibleColorResult {
  const wavelengthNmDec = SPEED_OF_LIGHT.div(freqHz).mul('1e9');
  const rawNm = wavelengthNmDec.toNumber();

  // Use the exact same frequency boundaries as classifyBand() to eliminate
  // 30th-digit round-trip discrepancy at 380 nm and 750 nm.
  if (freqHz.lt(VISIBLE_MIN_FREQ_HZ) || freqHz.gt(VISIBLE_MAX_FREQ_HZ)) {
    return {
      isVisible: false,
      wavelengthNm: rawNm,
      r: 0,
      g: 0,
      b: 0,
      hex: '#334155',
      rgbCss: 'rgb(51, 65, 85)',
      colorName: 'Non-visible',
    };
  }

  const nm = Math.min(750, Math.max(380, rawNm));

  let r = 0;
  let g = 0;
  let b = 0;

  if (nm >= 380 && nm < 440) {
    r = -(nm - 440) / (440 - 380);
    g = 0;
    b = 1;
  } else if (nm >= 440 && nm < 490) {
    r = 0;
    g = (nm - 440) / (490 - 440);
    b = 1;
  } else if (nm >= 490 && nm < 510) {
    r = 0;
    g = 1;
    b = -(nm - 510) / (510 - 490);
  } else if (nm >= 510 && nm < 580) {
    r = (nm - 510) / (580 - 510);
    g = 1;
    b = 0;
  } else if (nm >= 580 && nm < 645) {
    r = 1;
    g = -(nm - 645) / (645 - 580);
    b = 0;
  } else if (nm >= 645 && nm <= 750) {
    r = 1;
    g = 0;
    b = 0;
  }

  let factor = 1.0;
  if (nm >= 380 && nm < 420) {
    factor = 0.3 + (0.7 * (nm - 380)) / (420 - 380);
  } else if (nm > 700 && nm <= 750) {
    factor = 0.3 + (0.7 * (750 - nm)) / (750 - 700);
  }

  const gamma = 0.8;
  const adjust = (c: number) =>
    c <= 0 ? 0 : Math.min(255, Math.max(0, Math.round(255 * Math.pow(c * factor, gamma))));

  const R = adjust(r);
  const G = adjust(g);
  const B = adjust(b);
  const toHex = (n: number) => n.toString(16).padStart(2, '0');

  return {
    isVisible: true,
    wavelengthNm: nm,
    r: R,
    g: G,
    b: B,
    hex: `#${toHex(R)}${toHex(G)}${toHex(B)}`,
    rgbCss: `rgb(${R}, ${G}, ${B})`,
    colorName: getVisibleColorName(nm),
  };
}

export interface QuickPreset {
  id: string;
  label: string;
  quantity: QuantityKey;
  unit: AnyUnit;
  value: string;
}

export const QUICK_PRESETS: QuickPreset[] = [
  {
    id: 'wifi-2.4ghz',
    label: 'Wi-Fi 2.4GHz',
    quantity: 'frequency',
    unit: 'GHz',
    value: '2.4',
  },
  {
    id: '5g-3.5ghz',
    label: '5G 3.5GHz',
    quantity: 'frequency',
    unit: 'GHz',
    value: '3.5',
  },
  {
    id: 'nd-yag-1064nm',
    label: 'Nd:YAG 1064nm',
    quantity: 'wavelength',
    unit: 'nm',
    value: '1064',
  },
  {
    id: 'green-laser-532nm',
    label: 'Green Laser 532nm',
    quantity: 'wavelength',
    unit: 'nm',
    value: '532',
  },
  {
    id: 'euv-13.5nm',
    label: 'EUV 13.5nm',
    quantity: 'wavelength',
    unit: 'nm',
    value: '13.5',
  },
  {
    id: 'medical-xray',
    label: 'Medical X-ray (70keV)',
    quantity: 'energy',
    unit: 'keV',
    value: '70',
  },
  {
    id: 'annihilation-511kev',
    label: '511keV Annihilation',
    quantity: 'energy',
    unit: 'keV',
    value: '511',
  },
];
