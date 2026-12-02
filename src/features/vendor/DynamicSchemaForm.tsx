'use client';

import React, { useId } from 'react';
import type { BlueprintFieldDef, BlueprintFormSchema } from '@/types/api';

interface DynamicSchemaFormProps {
  schema?: BlueprintFormSchema | null;
  values: Record<string, unknown>;
  onChange: (nextValues: Record<string, unknown>) => void;
  title?: string;
  errors?: Record<string, string>;
}

export function validateWebSchemaForm(
  schema: BlueprintFormSchema | null | undefined,
  values: Record<string, unknown>,
): Record<string, string> {
  const errs: Record<string, string> = {};
  for (const field of schema?.fields ?? []) {
    const raw = values[field.key];
    const empty =
      raw === undefined ||
      raw === null ||
      (typeof raw === 'string' && raw.trim() === '');

    if (field.required && empty && field.type !== 'boolean') {
      errs[field.key] = `${field.label} is required`;
      continue;
    }
    if (empty) continue;

    if (field.type === 'number') {
      const n = Number(raw);
      if (Number.isNaN(n)) errs[field.key] = `${field.label} must be a number`;
      else if (field.min !== undefined && n < field.min) errs[field.key] = `Minimum is ${field.min}`;
      else if (field.max !== undefined && n > field.max) errs[field.key] = `Maximum is ${field.max}`;
    } else if (field.type === 'date' && typeof raw === 'string' && !/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
      errs[field.key] = 'Use YYYY-MM-DD date format';
    }
  }
  return errs;
}

export function DynamicSchemaForm({
  schema,
  values,
  onChange,
  title,
  errors,
}: DynamicSchemaFormProps) {
  const baseId = useId();
  const fields = schema?.fields ?? [];
  if (fields.length === 0) return null;

  const setValue = (key: string, nextVal: unknown) => {
    onChange({ ...values, [key]: nextVal });
  };

  const renderControl = (field: BlueprintFieldDef) => {
    const inputId = `${baseId}-${field.key}`;
    const errId = `${inputId}-err`;
    const errMsg = errors?.[field.key];
    const current = values[field.key];

    if (field.type === 'boolean') {
      return (
        <div
          key={field.key}
          className="flex items-center justify-between rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3.5 py-2.5"
        >
          <label htmlFor={inputId} className="text-sm font-medium text-[var(--color-wakeru-text-primary)]">
            {field.label}
            {field.required ? <span aria-hidden="true"> *</span> : null}
          </label>
          <input
            id={inputId}
            name={field.key}
            type="checkbox"
            checked={Boolean(current)}
            onChange={e => setValue(field.key, e.target.checked)}
            className="h-4 w-4 accent-[var(--color-wakeru-primary)]"
          />
        </div>
      );
    }

    if (field.type === 'enum') {
      const options = field.options ?? [];
      return (
        <div key={field.key} className="flex flex-col gap-1.5">
          <label htmlFor={inputId} className="text-xs font-semibold text-[var(--color-wakeru-text-secondary)]">
            {field.label}
            {field.required ? <span aria-hidden="true"> *</span> : null}
          </label>
          <select
            id={inputId}
            name={field.key}
            value={typeof current === 'string' ? current : ''}
            required={field.required}
            aria-invalid={errMsg ? 'true' : undefined}
            aria-describedby={errMsg ? errId : undefined}
            onChange={e => setValue(field.key, e.target.value || undefined)}
            className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm text-[var(--color-wakeru-text-primary)]"
          >
            <option value="">Select {field.label}...</option>
            {options.map(opt => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          {errMsg ? (
            <p id={errId} role="status" className="text-xs text-rose-600">
              {errMsg}
            </p>
          ) : null}
        </div>
      );
    }

    return (
      <div key={field.key} className="flex flex-col gap-1">
        <label htmlFor={inputId} className="text-xs font-semibold text-[var(--color-wakeru-text-secondary)]">
          {field.label}
          {field.unit ? ` (${field.unit})` : ''}
          {field.required ? <span aria-hidden="true"> *</span> : null}
        </label>
        <input
          id={inputId}
          name={field.key}
          type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
          required={field.required}
          min={field.min}
          max={field.max}
          value={current === undefined || current === null ? '' : String(current)}
          aria-invalid={errMsg ? 'true' : undefined}
          aria-describedby={errMsg ? errId : undefined}
          onChange={e => {
            const val = e.target.value;
            if (field.type === 'number') {
              setValue(field.key, val === '' ? undefined : Number(val));
            } else {
              setValue(field.key, val);
            }
          }}
          className="rounded-lg border border-[var(--color-wakeru-border)] bg-[var(--color-wakeru-surface)] px-3 py-2 text-sm text-[var(--color-wakeru-text-primary)]"
        />
        {errMsg ? (
          <p id={errId} role="status" className="text-xs text-rose-600">
            {errMsg}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <fieldset className="rounded-xl border border-[var(--color-wakeru-border)] p-4 space-y-3">
      {title ? (
        <legend className="px-2 text-xs font-bold uppercase tracking-wider text-[var(--color-wakeru-text-secondary)]">
          {title}
        </legend>
      ) : null}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {fields.map(renderControl)}
      </div>
    </fieldset>
  );
}
