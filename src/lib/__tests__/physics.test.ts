import { describe, expect, it } from 'vitest';
import Decimal from 'decimal.js';
import {
  formatPhysicsValue,
  freqToLogSlider,
  fromFrequencyHz,
  isFrequencyWithinSupportedBounds,
  logSliderToFreq,
  parseUserInput,
  toFrequencyHz,
} from '../physics';
import { classifyBand, getVisibleColor } from '../spectrum';
import { evaluateMaterials } from '../materials';

describe('Physics Engine & Spectrum Classifier (TC-01 to TC-10)', () => {
  it('TC-01: computes exact values and band at 1 Hz lower boundary', () => {
    const freqHz = new Decimal('1');
    const lambdaM = fromFrequencyHz(freqHz, 'wavelength', 'm');
    const energyEv = fromFrequencyHz(freqHz, 'energy', 'eV');
    const energyJ = fromFrequencyHz(freqHz, 'energy', 'J');
    const wavenumberCm = fromFrequencyHz(freqHz, 'wavenumber', 'cm-1');
    const band = classifyBand(freqHz);
    const slider = freqToLogSlider(freqHz);

    expect(formatPhysicsValue(lambdaM, 5)).toBe('2.9979 × 10^8');
    expect(formatPhysicsValue(energyEv, 5)).toBe('4.1357 × 10^-15');
    expect(formatPhysicsValue(energyJ, 5)).toBe('6.6261 × 10^-34');
    expect(formatPhysicsValue(wavenumberCm, 5)).toBe('3.3356 × 10^-11');
    expect(band.name).toBe('ELF / Radio');
    expect(slider.sliderValue).toBe(0);
    expect(slider.isOutOfRange).toBe(false);
  });

  it('TC-02: computes exact values and band at 10^30 Hz upper boundary', () => {
    const freqHz = new Decimal('1e30');
    const lambdaPm = fromFrequencyHz(freqHz, 'wavelength', 'pm');
    const energyEv = fromFrequencyHz(freqHz, 'energy', 'eV');
    const energyGev = fromFrequencyHz(freqHz, 'energy', 'GeV');
    const wavenumberCm = fromFrequencyHz(freqHz, 'wavenumber', 'cm-1');
    const band = classifyBand(freqHz);
    const slider = freqToLogSlider(freqHz);

    expect(formatPhysicsValue(lambdaPm, 5)).toBe('2.9979 × 10^-10');
    expect(formatPhysicsValue(energyEv, 5)).toBe('4.1357 × 10^15');
    expect(formatPhysicsValue(energyGev, 5)).toBe('4.1357 × 10^6');
    expect(formatPhysicsValue(wavenumberCm, 5)).toBe('3.3356 × 10^19');
    expect(band.name).toBe('UHE Gamma');
    expect(slider.sliderValue).toBe(30);
    expect(slider.isOutOfRange).toBe(false);
  });

  it('TC-03: handles visible red boundary at 750 nm', () => {
    const freqHz = toFrequencyHz('wavelength', new Decimal('750'), 'nm');
    const band = classifyBand(freqHz);
    const color = getVisibleColor(freqHz);
    const mats = Object.fromEntries(evaluateMaterials(freqHz).map((m) => [m.id, m.status]));

    expect(band.name).toBe('Visible');
    expect(color.isVisible).toBe(true);
    expect(color.r).toBeGreaterThan(0);
    expect(color.g).toBe(0);
    expect(color.b).toBe(0);
    expect(mats['glass']).toBe('transparent');
    expect(mats['water']).toBe('transparent');
    expect(mats['metal']).toBe('reflected');
  });

  it('TC-04: handles visible violet boundary at 380 nm and UV transition at 379.9 nm', () => {
    const freq380 = toFrequencyHz('wavelength', new Decimal('380'), 'nm');
    const band380 = classifyBand(freq380);
    const color380 = getVisibleColor(freq380);

    expect(band380.name).toBe('Visible');
    expect(color380.isVisible).toBe(true);
    expect(color380.r).toBeGreaterThan(0);
    expect(color380.g).toBe(0);
    expect(color380.b).toBeGreaterThan(0);

    const freq3799 = toFrequencyHz('wavelength', new Decimal('379.9'), 'nm');
    const band3799 = classifyBand(freq3799);
    const color3799 = getVisibleColor(freq3799);

    expect(band3799.name).toBe('Ultraviolet (UV)');
    expect(color3799.isVisible).toBe(false);
  });

  it('TC-05: handles IR transition just outside 750 nm at 750.1 nm', () => {
    const freq = toFrequencyHz('wavelength', new Decimal('750.1'), 'nm');
    const band = classifyBand(freq);
    const color = getVisibleColor(freq);

    expect(band.name).toBe('Infrared (IR)');
    expect(color.isVisible).toBe(false);
  });

  it('TC-06: converts 511 keV annihilation energy to frequency, wavelength, and material states', () => {
    const freqHz = toFrequencyHz('energy', new Decimal('511'), 'keV');
    const lambdaPm = fromFrequencyHz(freqHz, 'wavelength', 'pm');
    const band = classifyBand(freqHz);
    const mats = Object.fromEntries(evaluateMaterials(freqHz).map((m) => [m.id, m.status]));

    expect(formatPhysicsValue(freqHz, 5)).toBe('1.2356 × 10^20');
    expect(formatPhysicsValue(lambdaPm, 5)).toBe('2.4263');
    expect(band.name).toBe('Gamma-ray');
    expect(mats['concrete']).toBe('blocked');
    expect(mats['stone-brick']).toBe('blocked');
    expect(mats['wood']).toBe('partial');
    expect(mats['glass']).toBe('transparent');
    expect(mats['metal']).toBe('transparent');
  });

  it('TC-07: converts 10000 cm^-1 wavenumber to wavelength, frequency, energy, and IR band', () => {
    const freqHz = toFrequencyHz('wavenumber', new Decimal('10000'), 'cm-1');
    const lambdaUm = fromFrequencyHz(freqHz, 'wavelength', 'um');
    const energyEv = fromFrequencyHz(freqHz, 'energy', 'eV');
    const band = classifyBand(freqHz);

    expect(formatPhysicsValue(lambdaUm, 5)).toBe('1');
    expect(formatPhysicsValue(freqHz, 5)).toBe('2.9979 × 10^14');
    expect(formatPhysicsValue(energyEv, 5)).toBe('1.2398');
    expect(band.name).toBe('Infrared (IR)');
  });

  it('TC-08: preserves physical value when re-expressing wavelength from nm to um', () => {
    const freqHz = toFrequencyHz('wavelength', new Decimal('1064'), 'nm');
    const lambdaUm = fromFrequencyHz(freqHz, 'wavelength', 'um');
    const energyEvBefore = formatPhysicsValue(fromFrequencyHz(freqHz, 'energy', 'eV'), 5);

    expect(formatPhysicsValue(lambdaUm, 5)).toBe('1.064');
    // Verify round-trip back to freqHz from um is identical
    const freqFromUm = toFrequencyHz('wavelength', lambdaUm, 'um');
    expect(formatPhysicsValue(fromFrequencyHz(freqFromUm, 'energy', 'eV'), 5)).toBe(energyEvBefore);
  });

  it('TC-09: parses scientific notation variants (× 10^n, superscripts, e-notation) and incomplete typing states', () => {
    const p1 = parseUserInput('1.24 × 10^3');
    expect(p1.kind).toBe('valid');
    if (p1.kind === 'valid') expect(p1.value.toString()).toBe('1240');

    const p2 = parseUserInput('1.24 × 10³');
    expect(p2.kind).toBe('valid');
    if (p2.kind === 'valid') expect(p2.value.toString()).toBe('1240');

    const p3 = parseUserInput('4.1357 × 10⁻¹⁵');
    expect(p3.kind).toBe('valid');
    if (p3.kind === 'valid') expect(p3.value.toExponential()).toBe('4.1357e-15');

    const p4 = parseUserInput('10^30');
    expect(p4.kind).toBe('valid');
    if (p4.kind === 'valid') expect(p4.value.toExponential()).toBe('1e+30');

    const p5 = parseUserInput('1.24e+3');
    expect(p5.kind).toBe('valid');
    if (p5.kind === 'valid') expect(p5.value.toString()).toBe('1240');

    const p6 = parseUserInput('1,064.5');
    expect(p6.kind).toBe('valid');
    if (p6.kind === 'valid') expect(p6.value.toString()).toBe('1064.5');

    expect(parseUserInput('1.24 ×').kind).toBe('incomplete');
    expect(parseUserInput('1.24 × 10').kind).toBe('incomplete');
    expect(parseUserInput('1.24 × 10^').kind).toBe('incomplete');
    expect(parseUserInput('1.24 × 10^-').kind).toBe('incomplete');
    expect(parseUserInput('10^').kind).toBe('incomplete');
    expect(parseUserInput('1.2e').kind).toBe('incomplete');
    expect(parseUserInput('1.2e+').kind).toBe('incomplete');
    expect(parseUserInput('1.').kind).toBe('incomplete');
    expect(parseUserInput('').kind).toBe('empty');
  });

  it('TC-10: guards invalid, zero, negative, extreme exponent inputs and clamps slider softly', () => {
    expect(parseUserInput('0').kind).toBe('error');
    expect(parseUserInput('-10').kind).toBe('error');
    expect(parseUserInput('abc').kind).toBe('error');
    expect(parseUserInput('1.2.3').kind).toBe('error');
    expect(parseUserInput('1e500').kind).toBe('error');
    expect(parseUserInput('1 × 10^500').kind).toBe('error');
    expect(parseUserInput('1e-500').kind).toBe('error');

    const lowFreq = new Decimal('0.5');
    expect(isFrequencyWithinSupportedBounds(lowFreq)).toBe(true);
    const lowSlider = freqToLogSlider(lowFreq);
    expect(lowSlider.sliderValue).toBe(0);
    expect(lowSlider.isOutOfRange).toBe(true);
    expect(lowSlider.outOfRangeDirection).toBe('low');

    const highFreq = new Decimal('1e32');
    expect(isFrequencyWithinSupportedBounds(highFreq)).toBe(true);
    const highSlider = freqToLogSlider(highFreq);
    expect(highSlider.sliderValue).toBe(30);
    expect(highSlider.isOutOfRange).toBe(true);
    expect(highSlider.outOfRangeDirection).toBe('high');

    // Slider forward/inverse roundtrip
    const midFreq = logSliderToFreq(14.5);
    expect(freqToLogSlider(midFreq).sliderValue).toBeCloseTo(14.5, 10);
  });
});
