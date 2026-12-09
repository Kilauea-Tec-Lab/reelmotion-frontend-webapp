// Estética "consola": etiquetas mono, puntos de estado, bordes finos con glow del acento.
export const STATUS_DOT = {
  draft: "bg-gray-500",
  ready: "bg-emerald-400",
  queued: "bg-[#F2D543] animate-pulse",
  processing: "bg-[#F2D543] animate-pulse",
  generating: "bg-[#F2D543] animate-pulse",
  completed: "bg-emerald-400",
  failed: "bg-red-500",
};

export const BUSY = ["queued", "processing", "generating"];

// Estilo vidrio compartido con src/ui/tokens (login, chat).
export const CARD =
  "rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl transition-all duration-300 hover:border-white/[0.16] hover:bg-white/[0.05] hover:-translate-y-0.5 hover:shadow-[0_20px_50px_-20px_rgba(220,86,157,0.35)]";

export const INPUT =
  "w-full bg-white/[0.04] border border-white/[0.08] rounded-2xl px-4 py-3 text-[14px] text-white placeholder-gray-500 outline-none transition-all hover:bg-white/[0.06] focus:bg-white/[0.07] focus:border-[#DC569D]/70 focus:ring-4 focus:ring-[#DC569D]/15";

export const BTN_PRIMARY =
  "h-10 px-5 bg-[#DC569D] text-white text-[14px] font-medium rounded-full shadow-[0_6px_20px_-8px_rgba(220,86,157,0.8)] hover:bg-[#e2659f] active:scale-[0.97] transition-all disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2";
export const BTN_SECONDARY =
  "h-10 px-5 bg-white/[0.06] border border-white/10 text-gray-200 text-[14px] font-medium rounded-full hover:bg-white/[0.1] hover:text-white active:scale-[0.97] transition-all disabled:opacity-50 flex items-center justify-center gap-2";
