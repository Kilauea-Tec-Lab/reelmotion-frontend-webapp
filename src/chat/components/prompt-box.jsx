import { useEffect, useRef, useState } from "react";
import { ArrowUp, Image as ImageIcon, Plus, Sparkles, Square, Video, X } from "lucide-react";
import { useI18n } from "../../i18n/i18n-context";

const menuItem =
  "w-full flex items-center gap-3 px-2 h-12 rounded-2xl text-left text-[14px] text-gray-100 hover:bg-white/[0.06] transition-colors";
const iconTile = "w-8 h-8 shrink-0 rounded-xl flex items-center justify-center";

/**
 * Caja de texto única del chat (inicio y conversación).
 * El padre es dueño del texto, los archivos y el envío; aquí solo vive el menú +.
 */
export default function PromptBox({
  value,
  onChange,
  onSubmit,
  onCancel,
  isSending,
  files = [],
  onRemoveFile,
  onPickFile,
  onAdvanced,
  inputRef,
  brand = null,
  size = "md",
}) {
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const canSend = (value.trim() || files.length > 0) && !isSending;
  const big = size === "lg";

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenuOpen(false);
    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const submit = () => {
    if (!canSend) return;
    onSubmit();
    if (inputRef?.current) inputRef.current.style.height = "auto";
  };

  const pick = (fn) => {
    setMenuOpen(false);
    fn();
  };

  return (
    <div
      className={`relative w-full rounded-[26px] border border-white/10 bg-white/[0.04] backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_20px_60px_-20px_rgba(0,0,0,0.8)] transition-all focus-within:border-[#DC569D]/50 focus-within:ring-4 focus-within:ring-[#DC569D]/10 ${
        big ? "p-3" : "p-2.5"
      }`}
    >
      {files.length > 0 && (
        <div className="flex gap-2 overflow-x-auto px-1 pt-1 pb-2">
          {files.map((f, i) => (
            <div key={i} className="relative shrink-0">
              {f.type === "image" ? (
                <img src={f.isUrl ? f.url : f.preview} alt="" className="h-16 w-16 object-cover rounded-xl border border-white/10" />
              ) : (
                <video src={f.isUrl ? f.url : f.preview} className="h-16 w-16 object-cover rounded-xl border border-white/10" muted />
              )}
              <button
                type="button"
                onClick={() => onRemoveFile(i)}
                aria-label={t("shell.dismiss")}
                className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#1c1c1f] border border-white/15 text-gray-300 hover:text-white flex items-center justify-center"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      <textarea
        data-tour="chat.composer"
        ref={inputRef}
        placeholder={t("chat.placeholder")}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          e.target.style.height = "auto";
          e.target.style.height = `${e.target.scrollHeight}px`;
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
        disabled={isSending}
        rows={big ? 2 : 1}
        className={`block w-full bg-transparent px-2 pt-1.5 text-white placeholder-gray-500 outline-none resize-none max-h-[200px] disabled:opacity-50 ${
          big ? "text-[17px]" : "text-[15px]"
        }`}
      />

      <div className="flex items-center gap-2 mt-2">
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            data-tour="chat.attach"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={t("shell.attach")}
            aria-expanded={menuOpen}
            className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all ${
              menuOpen
                ? "bg-white/[0.12] border-white/20 text-white rotate-45"
                : "border-white/10 text-gray-300 hover:bg-white/[0.08] hover:text-white"
            }`}
          >
            <Plus size={18} />
          </button>
          {menuOpen && (
            <div className="ui-fade absolute bottom-full left-0 mb-2 z-30 w-64 p-1.5 rounded-3xl border border-white/10 bg-[#141416]/95 backdrop-blur-2xl shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)]">
              <button type="button" onClick={() => pick(() => onPickFile("image"))} className={menuItem}>
                <span className={`${iconTile} bg-emerald-500/15 text-emerald-300`}>
                  <ImageIcon size={16} />
                </span>
                {t("shell.attach-image")}
              </button>
              <button type="button" onClick={() => pick(() => onPickFile("video"))} className={menuItem}>
                <span className={`${iconTile} bg-[#DC569D]/15 text-[#F08BC0]`}>
                  <Video size={16} />
                </span>
                {t("shell.attach-video")}
              </button>
              {onAdvanced && (
                <>
                  <div className="my-1 h-px bg-white/[0.06]" />
                  <button type="button" onClick={() => pick(onAdvanced)} className={`${menuItem} h-auto py-2`}>
                    <span className={`${iconTile} bg-[#F2D543]/15 text-[#F2D543]`}>
                      <Sparkles size={16} />
                    </span>
                    <span className="min-w-0">
                      <span className="block">{t("shell.advanced")}</span>
                      <span className="block text-[12px] text-gray-500">{t("shell.advanced-sub")}</span>
                    </span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {brand}
        <div className="flex-1" />

        {isSending ? (
          <button
            type="button"
            onClick={onCancel}
            title={t("chat.stop")}
            aria-label={t("chat.stop")}
            className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center hover:bg-gray-200 transition-colors"
          >
            <Square size={13} fill="currentColor" />
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={!canSend}
            aria-label={t("shell.send")}
            className="w-9 h-9 rounded-full bg-[#DC569D] text-white flex items-center justify-center shadow-[0_6px_20px_-6px_rgba(220,86,157,0.8)] hover:bg-[#e2659f] hover:scale-105 active:scale-95 transition-all disabled:bg-white/[0.08] disabled:text-gray-500 disabled:shadow-none disabled:scale-100"
          >
            <ArrowUp size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
