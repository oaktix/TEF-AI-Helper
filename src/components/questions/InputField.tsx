"use client";

import type { QuestionInput } from "@/config/types";

/** One answer box. Handles text, long text, numbers, tap choices and "Not yet". */
export function InputField({
  input,
  id,
  value,
  onChange,
  error,
}: {
  input: QuestionInput;
  id: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  const describedBy = [error ? `${id}-error` : null, input.hint ? `${id}-hint` : null]
    .filter(Boolean)
    .join(" ") || undefined;

  const labelEl = (
    <label htmlFor={id} className="flex items-baseline justify-between gap-3">
      <span className="font-bold">{input.label}</span>
      {input.optional && <span className="text-sm text-ink-3">Optional</span>}
    </label>
  );

  if (input.kind === "choice" && input.options) {
    return (
      <fieldset className="flex flex-col gap-3">
        <legend className="font-bold">{input.label}</legend>
        <div role="radiogroup" aria-label={input.label} className="grid gap-2 sm:grid-cols-2">
          {input.options.map((opt) => {
            const selected = value === opt;
            return (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange(opt)}
                className={`min-h-14 rounded-2xl border px-4 py-3 text-left font-semibold transition-colors duration-200 ${
                  selected
                    ? "border-tef bg-tef-soft text-ink shadow-[inset_0_0_0_1px_var(--color-tef)]"
                    : "border-line bg-canvas hover:border-ink-3"
                }`}
              >
                <span className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className={`grid size-5 shrink-0 place-items-center rounded-full border-2 ${
                      selected ? "border-tef" : "border-line"
                    }`}
                  >
                    {selected && <span className="size-2.5 rounded-full bg-tef" />}
                  </span>
                  {opt}
                </span>
              </button>
            );
          })}
        </div>
        {error && <p id={`${id}-error`} role="alert" className="text-sm font-semibold text-err">{error}</p>}
      </fieldset>
    );
  }

  const common = {
    id,
    value,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
  };

  return (
    <div className="flex flex-col gap-2">
      {labelEl}
      {input.kind === "long" ? (
        <textarea
          {...common}
          rows={5}
          placeholder={input.placeholder ?? "Write it the way you would say it."}
          className="tef-input min-h-40 resize-y leading-relaxed"
        />
      ) : (
        <input
          {...common}
          type="text"
          inputMode={input.kind === "number" ? "decimal" : "text"}
          autoComplete="off"
          placeholder={input.placeholder}
          className="tef-input"
        />
      )}
      {input.allowNotYet && (
        <div>
          <button
            type="button"
            onClick={() => onChange("Not yet")}
            className="min-h-11 rounded-full border border-line px-4 text-sm font-bold text-ink-2 hover:border-ink-3"
          >
            Not yet
          </button>
        </div>
      )}
      {input.hint && (
        <p id={`${id}-hint`} className="text-sm text-ink-3">
          {input.hint}
        </p>
      )}
      {error && <p id={`${id}-error`} role="alert" className="text-sm font-semibold text-err">{error}</p>}
    </div>
  );
}
