"use client";
import { useState, type InputHTMLAttributes } from "react";
import { useFormStatus } from "react-dom";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "defaultValue" | "value" | "onChange"> & {
  action: (fd: FormData) => void | Promise<void>;
  name: string;
  label: string;
  initial: string;
  saveLabel: string;
  savingLabel: string;
  className?: string;
};

/** One field that shows its Save button only after it is changed. Enter saves, Esc undoes. Remount it with key={initial} so a saved value becomes the new start. */
export default function SaveField({ action, name, label, initial, saveLabel, savingLabel, className = "", ...input }: Props) {
  const [value, setValue] = useState(initial);
  const dirty = value.trim() !== initial.trim();
  return (
    <form action={action} className={`flex gap-2 ${className}`}>
      <label className="min-w-0 flex-1"><span className="lbl">{label}</span>
        <input {...input} name={name} value={value} className="field"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Escape") setValue(initial); }} /></label>
      {dirty && <SaveButton label={saveLabel} saving={savingLabel} />}
    </form>
  );
}

function SaveButton({ label, saving }: { label: string; saving: string }) {
  const { pending } = useFormStatus();
  return <button className="btn btn-ink self-end" disabled={pending}>{pending ? saving : label}</button>;
}
