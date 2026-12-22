import { IFormField } from '../models';
import { IFormResponseItem } from '../models/Registration';
import { BadRequestError } from './errors';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d][\d\s\-()]{6,18}$/;

export function validateAndNormalizeFormResponses(
  fields: IFormField[],
  rawResponses: Record<string, unknown> | undefined
): IFormResponseItem[] {
  if (!fields || fields.length === 0) return [];
  const input = rawResponses && typeof rawResponses === 'object' ? rawResponses : {};
  const normalized: IFormResponseItem[] = [];

  for (const field of [...fields].sort((a, b) => a.displayOrder - b.displayOrder)) {
    const raw = input[field.id];
    const isEmpty =
      raw === undefined ||
      raw === null ||
      (typeof raw === 'string' && raw.trim() === '') ||
      (Array.isArray(raw) && raw.length === 0) ||
      (field.type === 'boolean' && field.required && raw !== true);

    if (isEmpty) {
      if (field.required) {
        throw new BadRequestError(
          `Required field "${field.label}" is missing.`,
          'FORM_VALIDATION_ERROR',
          { fieldId: field.id, label: field.label }
        );
      }
      continue;
    }

    let value: string | number | boolean | string[];

    switch (field.type) {
      case 'boolean':
        value = Boolean(raw);
        break;
      case 'number': {
        const num = Number(raw);
        if (!Number.isFinite(num)) {
          throw new BadRequestError(`Field "${field.label}" must be a valid number.`);
        }
        value = num;
        break;
      }
      case 'email': {
        const s = String(raw).trim();
        if (!EMAIL_RE.test(s)) {
          throw new BadRequestError(`Field "${field.label}" must be a valid email address.`);
        }
        value = s;
        break;
      }
      case 'phone': {
        const s = String(raw).trim();
        if (!PHONE_RE.test(s)) {
          throw new BadRequestError(`Field "${field.label}" must be a valid phone number.`);
        }
        value = s;
        break;
      }
      case 'select':
      case 'radio': {
        const s = String(raw).trim();
        if (field.options.length > 0 && !field.options.includes(s)) {
          throw new BadRequestError(`Invalid selection for "${field.label}".`);
        }
        value = s;
        break;
      }
      case 'checkbox': {
        const arr = Array.isArray(raw) ? raw.map((x) => String(x).trim()).filter(Boolean) : [String(raw).trim()];
        if (field.options.length > 0) {
          for (const item of arr) {
            if (!field.options.includes(item)) {
              throw new BadRequestError(`Invalid option "${item}" for "${field.label}".`);
            }
          }
        }
        value = arr;
        break;
      }
      default:
        value = String(raw).trim().slice(0, 2000);
        break;
    }

    normalized.push({
      fieldId: field.id,
      label: field.label,
      type: field.type,
      value,
    });
  }

  return normalized;
}
