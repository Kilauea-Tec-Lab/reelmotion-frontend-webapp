// Estilo "Apple" del modal de auth: vidrio, radios amplios, foco suave en el acento.
export const fieldClass = (err, pad = "px-4 py-4") =>
  `w-full bg-white/[0.04] border rounded-2xl ${pad} text-[15px] text-white placeholder-gray-500 outline-none transition-all duration-200 hover:bg-white/[0.06] focus:bg-white/[0.07] focus:ring-4 ${
    err ? "border-red-500/60 focus:ring-red-500/15" : "border-white/[0.08] focus:border-[#DC569D]/80 focus:ring-[#DC569D]/15"
  }`;

// Botón con destello que cruza al hacer hover (pseudo-elemento ::before).
export const BTN_GLOW =
  "relative overflow-hidden bg-[#DC569D] text-white h-[52px] rounded-2xl text-[15px] font-semibold transition-all duration-200 hover:bg-[#e2659f] hover:shadow-[0_8px_30px_-6px_rgba(220,86,157,0.6)] active:scale-[0.98] before:absolute before:inset-0 before:-translate-x-full before:bg-gradient-to-r before:from-transparent before:via-white/25 before:to-transparent before:transition-transform before:duration-700 hover:before:translate-x-full";

export const CARD_GLASS =
  "ui-pop relative w-full rounded-[28px] border border-white/10 bg-[#141416]/75 backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_40px_120px_-20px_rgba(0,0,0,0.9)]";

export const BTN_GHOST =
  "inline-flex items-center justify-center gap-2 h-11 px-4 rounded-2xl text-[14px] font-medium bg-white/[0.06] text-gray-200 hover:bg-white/[0.1] hover:text-white active:scale-[0.98] transition-all disabled:opacity-50";

// Superficie de vidrio para tarjetas dentro de páginas (más ligera que CARD_GLASS).
export const SURFACE =
  "relative rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl transition-all duration-300 hover:border-white/[0.14] hover:bg-white/[0.05]";

export const PILL =
  "inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[13px] font-medium bg-white/[0.06] border border-white/[0.08] text-gray-200 hover:bg-white/[0.1] transition-colors";

// Overlay del brillo que sigue al cursor; el padre necesita `group/card` + onMouseMove={trackSpotlight}.
export const SPOTLIGHT =
  "pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 group-hover/card:opacity-100 transition-opacity duration-500 bg-[radial-gradient(420px_circle_at_var(--mx)_var(--my),rgba(220,86,157,0.12),transparent_45%)]";

// Brillo que sigue al cursor: setea --mx/--my en el elemento sin re-render.
export function trackSpotlight(e) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
}
