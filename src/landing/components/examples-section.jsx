import React, { useRef, useEffect, useState } from "react";
import { ArrowRight, Maximize2, X } from "lucide-react";
import AnimatedSection from "./animated-section";
import { useI18n } from "../../i18n/i18n-context";

// Token rates from the backend (1 token = $0.01):
// Kling V3 720p 10/s, 1080p 14/s · Seedance 2.5 720p 27/s · Seedance 2.0 Mini 480p 4/s, 720p 9/s
// (EvolinkVideoGenerationService::TOKEN_RATES) · Veo 3.1 Flash 10/s no audio, 8 s only
// (GenerationVideoController::VEO_TOKEN_RATES) · motion graphics: editor assistant is free, 1080p export = 25.
const EXAMPLES = [
  { key: "software", src: "/landing/mg-software-promo.mp4", tokens: 25, specKey: "examples.spec-motion" },
  { key: "tech", src: "/landing/showcase-abstract.mp4", tokens: 8 * 10, spec: "8 s · Veo 3.1 Flash" },
  { key: "product", src: "/landing/sd-headphones.mp4", tokens: 6 * 9, spec: "6 s · Seedance 2.0 Mini · 720p" },
  { key: "local", src: "/landing/sd-barbershop.mp4", tokens: 6 * 10, spec: "6 s · Kling V3 · 720p" },
  { key: "sports", src: "/landing/sd-locker-room.mp4", tokens: 6 * 27, spec: "6 s · Seedance 2.5 · 720p" },
  { key: "travel", src: "/landing/sd-rain-paris.mp4", tokens: 6 * 4, spec: "6 s · Seedance 2.0 Mini · 480p" },
  { key: "event", src: "/landing/sd-stadium.mp4", tokens: 6 * 14, spec: "6 s · Kling V3 · 1080p" },
  { key: "show", src: "/landing/sd-opera.mp4", tokens: 6 * 10, spec: "6 s · Kling V3 · 720p" },
];
const usd = (tokens) => "$" + (tokens / 100).toFixed(2);

const LazyVideo = ({ src }) => {
  const videoRef = useRef(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          videoRef.current?.play().catch(() => {});
        } else {
          videoRef.current?.pause();
        }
      },
      { threshold: 0.1, rootMargin: "200px" }
    );
    if (videoRef.current) observer.observe(videoRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <video
      ref={videoRef}
      src={shouldLoad ? src : undefined}
      muted
      loop
      playsInline
      autoPlay
      preload="none"
      aria-hidden="true"
      className="w-full aspect-video object-cover transition-transform duration-500 group-hover:scale-105"
    />
  );
};

const PricePill = ({ tokens, className = "" }) => (
  <span
    className={`rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white text-[11px] sm:text-xs font-semibold px-2 py-0.5 ${className}`}
  >
    {usd(tokens)}
  </span>
);

const ExamplesSection = ({ onOpenAuth }) => {
  const { t } = useI18n();
  const dialogRef = useRef(null);
  const [active, setActive] = useState(null);
  const specOf = (ex) => (ex.specKey ? t(ex.specKey) : ex.spec);

  useEffect(() => {
    if (active) dialogRef.current?.showModal();
  }, [active]);

  return (
    <section id="examples" className="examples py-20 md:py-28 bg-[#0C0C0D] relative">
      <div className="max-w-6xl mx-auto px-6">
        <AnimatedSection className="text-center max-w-3xl mx-auto mb-12">
          <span className="inline-block text-[10px] font-mono uppercase tracking-[4px] px-4 py-1.5 rounded-full mb-4 bg-[#DC569D]/[0.08] border border-[#DC569D]/20 text-[#DC569D]/80">
            {t("examples.badge")}
          </span>
          <h2 className="text-3xl md:text-5xl font-bold text-white leading-tight">{t("examples.title")}</h2>
          <p className="text-gray-400 mt-4 text-lg leading-relaxed">{t("examples.subtitle")}</p>
        </AnimatedSection>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {EXAMPLES.map((ex, i) => (
            <AnimatedSection key={ex.key} delay={i * 0.04}>
              <button
                type="button"
                onClick={() => setActive(ex)}
                aria-label={`${t(`examples.${ex.key}`)} · ${usd(ex.tokens)}`}
                className="group relative block w-full text-left overflow-hidden rounded-2xl border border-white/10 bg-black cursor-zoom-in focus-visible:outline-2 focus-visible:outline-[#DC569D]"
              >
                <LazyVideo src={ex.src} />
                <PricePill tokens={ex.tokens} className="absolute top-2 right-2" />
                <Maximize2
                  size={14}
                  className="absolute top-2.5 left-2.5 text-white/0 group-hover:text-white/80 transition-colors"
                />
                <div className="absolute inset-x-0 bottom-0 p-2 md:p-3 bg-gradient-to-t from-black/85 to-transparent">
                  <p className="text-white text-xs md:text-sm font-semibold leading-tight">{t(`examples.${ex.key}`)}</p>
                  <p className="hidden sm:block text-white/50 text-xs font-mono mt-0.5">{specOf(ex)}</p>
                </div>
              </button>
            </AnimatedSection>
          ))}
        </div>

        <AnimatedSection className="mt-10 flex flex-col items-center gap-3 text-center">
          <button
            type="button"
            onClick={() => onOpenAuth?.()}
            className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl font-bold text-white bg-[#DC569D] hover:bg-[#c44a87] transition-all"
          >
            {t("examples.cta")}
            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </button>
          <p className="text-xs text-white/40">{t("examples.note")}</p>
        </AnimatedSection>
      </div>

      {/* Lightbox: native dialog gives Esc-to-close and focus trapping */}
      <dialog
        ref={dialogRef}
        onClose={() => setActive(null)}
        onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
        className="m-auto w-[min(92vw,1100px)] max-h-[92vh] bg-transparent p-0 backdrop:bg-black/85 backdrop:backdrop-blur-sm"
      >
        {active && (
          <div className="rounded-2xl overflow-hidden bg-[#111113] border border-white/10">
            <video src={active.src} controls autoPlay loop playsInline className="w-full max-h-[75vh] bg-black" />
            <div className="flex items-center gap-3 px-4 py-3">
              <div className="flex-1 min-w-0">
                <p className="text-white font-semibold">{t(`examples.${active.key}`)}</p>
                <p className="text-white/50 text-xs font-mono mt-0.5">{specOf(active)}</p>
              </div>
              <PricePill tokens={active.tokens} className="!text-sm !px-3 !py-1" />
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close"
                className="w-9 h-9 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
};

export default ExamplesSection;
