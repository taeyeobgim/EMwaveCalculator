import Decimal from 'decimal.js';
import materialsData from '../data/materials.json';

export type PenetrationStatus = 'transparent' | 'partial' | 'blocked' | 'reflected';

export interface MaterialRule {
  minHz: number;
  maxHz: number;
  status: PenetrationStatus;
  label: string;
  rationale: string;
}

export interface MaterialDefinition {
  id: string;
  name: string;
  subtitle: string;
  referenceThickness: string;
  materialNote: string;
  rules: MaterialRule[];
}

export interface MaterialEvaluation {
  id: string;
  name: string;
  subtitle: string;
  referenceThickness: string;
  materialNote: string;
  status: PenetrationStatus;
  label: string;
  rationale: string;
}

export const MATERIALS: MaterialDefinition[] =
  materialsData.materials as MaterialDefinition[];

const MIN_RULE_HZ = 1;
const MAX_RULE_HZ = 1e31;

export function evaluateMaterials(freqHz: Decimal): MaterialEvaluation[] {
  const rawHz = freqHz.toNumber();
  // Safe fallback for out-of-range inputs (< 1 Hz or >= 1e31 Hz)
  const clampedHz = !Number.isFinite(rawHz)
    ? MAX_RULE_HZ * 0.99
    : Math.min(MAX_RULE_HZ * 0.999999999, Math.max(MIN_RULE_HZ, rawHz));

  return MATERIALS.map((mat) => {
    const matched =
      mat.rules.find((r) => clampedHz >= r.minHz && clampedHz < r.maxHz) ??
      (clampedHz < mat.rules[0].minHz
        ? mat.rules[0]
        : mat.rules[mat.rules.length - 1]);

    return {
      id: mat.id,
      name: mat.name,
      subtitle: mat.subtitle,
      referenceThickness: mat.referenceThickness,
      materialNote: mat.materialNote,
      status: matched.status,
      label: matched.label,
      rationale: matched.rationale,
    };
  });
}

export function validateMaterialRulesIntegrity(): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  for (const mat of MATERIALS) {
    if (mat.rules.length === 0) {
      errors.push(`${mat.id}: rules array is empty`);
      continue;
    }
    if (mat.rules[0].minHz !== MIN_RULE_HZ) {
      errors.push(`${mat.id}: first rule minHz must be ${MIN_RULE_HZ}, got ${mat.rules[0].minHz}`);
    }
    for (let i = 0; i < mat.rules.length; i++) {
      const rule = mat.rules[i];
      if (!(rule.minHz < rule.maxHz)) {
        errors.push(`${mat.id}: rule[${i}] minHz (${rule.minHz}) >= maxHz (${rule.maxHz})`);
      }
      if (!rule.label || !rule.rationale) {
        errors.push(`${mat.id}: rule[${i}] missing label or rationale`);
      }
      if (i > 0) {
        const prev = mat.rules[i - 1];
        if (prev.maxHz !== rule.minHz) {
          errors.push(
            `${mat.id}: gap or overlap between rule[${i - 1}].maxHz (${prev.maxHz}) and rule[${i}].minHz (${rule.minHz})`
          );
        }
      }
    }
    const last = mat.rules[mat.rules.length - 1];
    if (last.maxHz !== MAX_RULE_HZ) {
      errors.push(`${mat.id}: last rule maxHz must be ${MAX_RULE_HZ}, got ${last.maxHz}`);
    }
  }

  return { valid: errors.length === 0, errors };
}
