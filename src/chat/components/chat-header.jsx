import { useEffect, useRef, useState } from "react";
import { Flag, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useI18n } from "../../i18n/i18n-context";

const item =
  "w-full flex items-center gap-3 px-3 h-11 rounded-2xl text-left text-[14px] transition-colors";

/** Encabezado mínimo del chat: título + menú ⋯ (renombrar, reportar, eliminar). */
export default function ChatHeader({ title, onRename, onReport, onDelete }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const run = (fn) => {
    setOpen(false);
    fn();
  };

  return (
    <div className="h-14 shrink-0 flex items-center gap-2 px-4 md:px-6 border-b border-white/[0.06] bg-[#0A0A0B]/60 backdrop-blur-xl">
      <h2 className="flex-1 min-w-0 truncate text-[15px] font-semibold text-white">{title}</h2>
      <div className="relative" ref={ref}>
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label={t("shell.more")}
          aria-expanded={open}
          className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
            open ? "bg-white/[0.1] text-white" : "text-gray-400 hover:text-white hover:bg-white/[0.08]"
          }`}
        >
          <MoreHorizontal size={18} />
        </button>
        {open && (
          <div className="ui-fade absolute right-0 top-11 z-40 w-56 p-1.5 rounded-3xl border border-white/10 bg-[#141416]/95 backdrop-blur-2xl shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)]">
            <button onClick={() => run(onRename)} className={`${item} text-gray-100 hover:bg-white/[0.06]`}>
              <Pencil size={16} className="text-gray-400" />
              {t("shell.rename")}
            </button>
            <button onClick={() => run(onReport)} className={`${item} text-gray-100 hover:bg-white/[0.06]`}>
              <Flag size={16} className="text-gray-400" />
              {t("chat.report-tooltip")}
            </button>
            <div className="my-1 h-px bg-white/[0.06]" />
            <button onClick={() => run(onDelete)} className={`${item} text-red-400 hover:bg-red-500/10`}>
              <Trash2 size={16} />
              {t("shell.delete-chat")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
