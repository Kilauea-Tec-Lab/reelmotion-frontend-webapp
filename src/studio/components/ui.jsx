import GlassModal from "../../ui/modal";
import { Loader2, Trash2 } from "lucide-react";
import { useI18n } from "../../i18n/i18n-context";
import { BTN_PRIMARY, BTN_SECONDARY, STATUS_DOT } from "./tokens";

export function Mono({ children, className = "" }) {
  return (
    <span className={`text-[12px] font-medium text-gray-500 ${className}`}>
      {children}
    </span>
  );
}

export function StatusDot({ status, label }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status] || "bg-gray-500"}`} />
      {label !== undefined && <Mono>{label}</Mono>}
    </span>
  );
}

/** Adaptador al modal de vidrio compartido. `dismissable=false`: el overlay no cierra (formularios largos). */
export function Modal({ onClose, children, wide = false, dismissable = true }) {
  return (
    <GlassModal onClose={onClose} size={wide ? "lg" : "sm"} dismissable={dismissable} showClose={false}>
      {children}
    </GlassModal>
  );
}

export function ConfirmDelete({ title, body, busy, onCancel, onConfirm }) {
  const { t } = useI18n();
  return (
    <Modal onClose={() => !busy && onCancel()}>
      <span className="mb-5 w-12 h-12 rounded-2xl bg-red-500/15 text-red-300 flex items-center justify-center">
        <Trash2 size={20} />
      </span>
      <h3 className="text-[20px] font-semibold text-white">{title}</h3>
      <p className="mt-2 text-[15px] text-gray-400 leading-relaxed mb-7">{body}</p>
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} disabled={busy} className={BTN_SECONDARY}>
          {t("studio.cancel")}
        </button>
        <button onClick={onConfirm} disabled={busy} className={`${BTN_PRIMARY} !bg-red-500 hover:!bg-red-400 !shadow-none`}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
          {t("studio.delete")}
        </button>
      </div>
    </Modal>
  );
}
