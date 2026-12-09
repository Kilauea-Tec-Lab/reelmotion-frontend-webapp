import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { CARD_GLASS, SPOTLIGHT, trackSpotlight } from "./tokens";

const WIDTH = { sm: "max-w-[420px]", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };

/** Modal de vidrio único de la app. `dismissable=false`: overlay y Esc no cierran (formularios largos). */
export default function Modal({ onClose, children, size = "sm", dismissable = true, showClose = true, className = "" }) {
  useEffect(() => {
    if (!dismissable || !onClose) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dismissable, onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xl overflow-hidden"
      onClick={dismissable ? onClose : undefined}
    >
      <div aria-hidden className="ui-float pointer-events-none absolute top-1/4 left-1/3 w-[420px] h-[420px] rounded-full bg-[#DC569D]/15 blur-[120px]" />
      <div
        role="dialog"
        aria-modal="true"
        onMouseMove={trackSpotlight}
        onClick={(e) => e.stopPropagation()}
        className={`group/card ${CARD_GLASS} ${WIDTH[size] || WIDTH.sm} p-7 sm:p-8 max-h-[90vh] overflow-y-auto custom-scrollbar ${className}`}
      >
        <div aria-hidden className={SPOTLIGHT} />
        {showClose && onClose && (
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full flex items-center justify-center bg-white/[0.06] text-gray-400 hover:bg-white/[0.12] hover:text-white hover:rotate-90 transition-all duration-300"
          >
            <X size={16} />
          </button>
        )}
        <div className="relative">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
