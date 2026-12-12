import { describe, expect, it } from 'vitest';
import Decimal from 'decimal.js';
import {
  MATERIALS,
  evaluateMaterials,
  validateMaterialRulesIntegrity,
} from '../materials';

describe('Material Penetration Data Model (TC-11)', () => {
  it('has all 6 required materials with PRD-mandated reference thicknesses', () => {
    const thicknesses = Object.fromEntries(
      MATERIALS.map((m) => [m.id, m.referenceThickness])
    );
    expect(Object.keys(thicknesses)).toHaveLength(6);
    expect(thicknesses['water']).toBe('10 cm');
    expect(thicknesses['wood']).toBe('20 cm');
    expect(thicknesses['concrete']).toBe('20 cm');
    expect(thicknesses['stone-brick']).toBe('20 cm');
    expect(thicknesses['glass']).toBe('5 mm');
    expect(thicknesses['metal']).toBe('5 mm');
  });

  it('TC-11a: has zero gaps and zero overlaps across [1, 1e31) in materials.json', () => {
    const integrity = validateMaterialRulesIntegrity();
    expect(integrity.errors).toEqual([]);
    expect(integrity.valid).toBe(true);
  });

  it('TC-11b: matches exactly 1 rule per material across 1,000 log-spaced samples in [1 Hz, 10^30 Hz]', () => {
    const samples = 1000;
    for (let i = 0; i < samples; i++) {
      const exp = (i / (samples - 1)) * 30;
      const freqHz = Decimal.pow(10, exp);
      const numHz = freqHz.toNumber();

      // Verify exact 1-rule match directly on each material's rules array
      for (const mat of MATERIALS) {
        const matches = mat.rules.filter((r) => numHz >= r.minHz && numHz < r.maxHz);
        expect(
          matches,
          `Material ${mat.id} at 10^${exp.toFixed(3)} Hz (${numHz}) matched ${matches.length} rules`
        ).toHaveLength(1);
      }

      // Verify evaluateMaterials output completeness
      const evals = evaluateMaterials(freqHz);
      expect(evals).toHaveLength(6);
      for (const ev of evals) {
        expect(['transparent', 'partial', 'blocked', 'reflected']).toContain(ev.status);
        expect(ev.label.length).toBeGreaterThan(0);
        expect(ev.rationale.length).toBeGreaterThan(10);
        expect(ev.referenceThickness.length).toBeGreaterThan(0);
      }
    }
  });

  it('safely falls back for frequencies outside [1 Hz, 10^30 Hz]', () => {
    const lowEvals = evaluateMaterials(new Decimal('0.01'));
    expect(lowEvals).toHaveLength(6);
    const highEvals = evaluateMaterials(new Decimal('1e35'));
    expect(highEvals).toHaveLength(6);
  });
});
