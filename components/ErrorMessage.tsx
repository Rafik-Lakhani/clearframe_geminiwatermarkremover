import { AlertTriangle, X } from "lucide-react";

export function ErrorMessage({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border border-err/30 bg-err/5 px-4 py-3 text-[15px] text-err">
      <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden />
      <p className="flex-1 text-ink">{message}</p>
      {onDismiss && (
        <button onClick={onDismiss} aria-label="Dismiss message" className="-m-2 grid size-11 place-items-center rounded-lg text-muted hover:text-ink">
          <X size={16} />
        </button>
      )}
    </div>
  );
}
