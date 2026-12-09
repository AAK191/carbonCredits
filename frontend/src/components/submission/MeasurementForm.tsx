import { useEffect } from 'react';
import { useForm, useWatch, type UseFormRegister } from 'react-hook-form';
import { Button } from '../common/Button';
import type { MeasurementEntry, MeasurementPhase } from '../../types/submission';

export type { MeasurementPhase, MeasurementEntry };

export interface MeasurementField {
  key: string;
  label?: string;
  unit?: string;
  phase: MeasurementPhase;
  required?: boolean;
}

type FormValues = Record<string, string | number | undefined>;

interface MeasurementFormProps {
  definitions: MeasurementField[];
  defaults?: MeasurementEntry[];
  entries?: MeasurementEntry[];
  disabled?: boolean;
  saving?: boolean;
  onSave: (entries: MeasurementEntry[]) => Promise<void> | void;
  renderExtraFields?: (props: {
    register: UseFormRegister<FormValues>;
    values: FormValues;
  }) => React.ReactNode;
}

const fieldKey = (key: string, phase: MeasurementPhase, suffix = 'value') =>
  `${phase}__${key}__${suffix}`;

function buildDefaultValues(
  definitions: MeasurementField[],
  initialEntries?: MeasurementEntry[]
): FormValues {
  const initial: FormValues = {};

  for (const def of definitions) {
    initial[fieldKey(def.key, def.phase, 'value')] = '';
    if (def.key === 'reportingPeriod') {
      initial[fieldKey(def.key, def.phase, 'periodStart')] = '';
      initial[fieldKey(def.key, def.phase, 'periodEnd')] = '';
    }
  }

  for (const entry of initialEntries ?? []) {
    if (entry.value !== undefined) {
      initial[fieldKey(entry.key, entry.phase, 'value')] = entry.value;
    }
    if (entry.periodStart !== undefined) {
      initial[fieldKey(entry.key, entry.phase, 'periodStart')] = entry.periodStart;
    }
    if (entry.periodEnd !== undefined) {
      initial[fieldKey(entry.key, entry.phase, 'periodEnd')] = entry.periodEnd;
    }
  }

  return initial;
}

export function MeasurementForm({
  definitions,
  defaults,
  entries,
  disabled = false,
  saving = false,
  onSave,
  renderExtraFields,
}: MeasurementFormProps) {
  const sourceEntries = entries ?? defaults;

  const { control, register, handleSubmit, reset } = useForm<FormValues>({
    defaultValues: buildDefaultValues(definitions, sourceEntries),
  });

  useEffect(() => {
    reset(buildDefaultValues(definitions, sourceEntries));
  }, [definitions, sourceEntries, reset]);

  const values = (useWatch({ control }) ?? {}) as FormValues;
  const keys = [...new Set(definitions.map((d) => d.key))];
  const find = (key: string, phase: MeasurementPhase) =>
    definitions.find((d) => d.key === key && d.phase === phase);

  const handleFormSubmit = async (formValues: FormValues) => {
    const nextEntries: MeasurementEntry[] = [];

    for (const def of definitions) {
      const rawVal = formValues[fieldKey(def.key, def.phase, 'value')];
      const periodStart = String(formValues[fieldKey(def.key, def.phase, 'periodStart')] ?? '').trim();
      const periodEnd = String(formValues[fieldKey(def.key, def.phase, 'periodEnd')] ?? '').trim();

      const hasNumericVal =
        rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== '';
      const numericVal = hasNumericVal ? Number(rawVal) : undefined;

      nextEntries.push({
        key: def.key,
        phase: def.phase,
        value:
          numericVal !== undefined && !Number.isNaN(numericVal)
            ? numericVal
            : rawVal !== undefined && rawVal !== ''
              ? String(rawVal)
              : undefined,
        ...(def.key === 'reportingPeriod'
          ? {
              periodStart: periodStart || undefined,
              periodEnd: periodEnd || undefined,
            }
          : {}),
      });
    }

    await onSave(nextEntries);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      <div className="space-y-4">
        {keys.map((key) => {
          const baselineDef = find(key, 'BASELINE');
          const currentDef = find(key, 'CURRENT');
          const label = baselineDef?.label ?? currentDef?.label ?? key;
          const unit = baselineDef?.unit ?? currentDef?.unit;
          const isPeriod = key === 'reportingPeriod';

          return (
            <div
              key={key}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">{label}</h3>
                {unit && <span className="text-xs font-medium text-slate-500">{unit}</span>}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {(['BASELINE', 'CURRENT'] as const).map((phase) => {
                  const def = phase === 'BASELINE' ? baselineDef : currentDef;
                  if (!def) return <div key={phase} />;

                  return (
                    <div key={phase} className="space-y-2 rounded-xl bg-slate-50 p-3.5">
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {phase.toLowerCase()}
                      </div>

                      {isPeriod ? (
                        <div className="grid gap-2 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs text-slate-600">Start date</label>
                            <input
                              type="date"
                              disabled={disabled || saving}
                              {...register(fieldKey(key, phase, 'periodStart'))}
                              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100 disabled:text-slate-400"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs text-slate-600">End date</label>
                            <input
                              type="date"
                              disabled={disabled || saving}
                              {...register(fieldKey(key, phase, 'periodEnd'))}
                              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100 disabled:text-slate-400"
                            />
                          </div>
                        </div>
                      ) : (
                        <div>
                          <input
                            type="number"
                            step="any"
                            disabled={disabled || saving}
                            {...register(fieldKey(key, phase, 'value'))}
                            placeholder={def.required ? 'Required' : 'Optional'}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {renderExtraFields?.({ register, values })}

      <div className="flex justify-end">
        <Button type="submit" loading={saving} disabled={disabled || saving}>
          Save measurements
        </Button>
      </div>
    </form>
  );
}