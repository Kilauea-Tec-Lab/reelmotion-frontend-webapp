import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { useI18n } from "../i18n/i18n-context";
import { TourContext } from "./use-tour";
import { TOURS, highlightSteps } from "./tours";
import { noteStuck } from "./screen-context";

/**
 * Guia en pantalla: oscurece todo menos el elemento [data-tour=...] del paso y
 * muestra un globo con el texto. El agente la dispara desde un boton del chat
 * (acciones "tour:<id>" / "highlight:<id>").
 */


const POPOVER_W = 300;

// El primero visible, prefiriendo los de fuera del panel de chat (el chat del panel
// tambien tiene composer y no queremos señalarse a si mismo si hay otro).
function findTarget(id) {
  const all = [...document.querySelectorAll(`[data-tour="${id}"]`)].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
  return all.find((el) => !el.closest("[data-chat-dock]")) || all[0] || null;
}

function onRoute(pathname, step) {
  if (!step.route) return true;
  // "/app" = pantalla del chat (nuevo o /app/<chatId>), no cualquier pagina bajo /app.
  if (step.route === "/app" && !step.exact) return /^\/app(\/[0-9a-f-]{36})?$/i.test(pathname);
  return step.exact ? pathname === step.route : pathname.startsWith(step.route);
}

export function TourProvider({ children, onNeedSidebar }) {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [steps, setSteps] = useState(null);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState(null);
  const [missing, setMissing] = useState(false);
  const elRef = useRef(null);
  const popRef = useRef(null);
  const navigatedFor = useRef(null);
  // Tour en curso y donde se quedo el ultimo que se cerro a medias (para retomarlo).
  const tourIdRef = useRef(null);
  const indexRef = useRef(0);
  const resumeRef = useRef(null);
  indexRef.current = index;

  const step = steps?.[index];
  const close = useCallback(() => {
    if (tourIdRef.current && indexRef.current > 0) {
      resumeRef.current = { id: tourIdRef.current, index: indexRef.current };
      noteStuck(`Closed the "${tourIdRef.current}" guide halfway, at step ${indexRef.current + 1}`);
    }
    tourIdRef.current = null;
    setSteps(null);
    setRect(null);
    elRef.current = null;
  }, []);

  const finish = useCallback(() => {
    tourIdRef.current = null;
    resumeRef.current = null;
    close();
  }, [close]);

  const run = useCallback((list, tourId = null) => {
    if (!list?.length) return false;
    const resume = tourId && resumeRef.current?.id === tourId ? resumeRef.current.index : 0;
    resumeRef.current = null;
    tourIdRef.current = tourId;
    navigatedFor.current = null;
    setIndex(Math.min(resume, list.length - 1));
    setMissing(false);
    setSteps(list);
    return true;
  }, []);

  const value = useRef(null);
  value.current = {
    startTour: (id) => run(TOURS[id], id),
    highlight: (id) => run(highlightSteps(id)),
    has: (kind, id) => Boolean(kind === "tour" ? TOURS[id] : highlightSteps(id)),
    target: () => step?.target ?? null,
    // Respuesta nueva del agente: arranca sola la guia que pidio (el tour gana al highlight).
    auto: (actions) => {
      const pick = (kind) => (actions || []).find((a) => typeof a === "string" && a.startsWith(kind + ":"))?.slice(kind.length + 1);
      const t = pick("tour");
      if (t && TOURS[t]) return run(TOURS[t], t);
      const h = pick("highlight");
      if (h) return run(highlightSteps(h));
      return (actions || []).includes("how_to_use") ? run(TOURS.recorrido, "recorrido") : false;
    },
  };
  // Objeto estable: los botones del chat no se re-renderizan por la guia.
  const [api] = useState(() => ({
    startTour: (id) => value.current.startTour(id),
    highlight: (id) => value.current.highlight(id),
    has: (kind, id) => value.current.has(kind, id),
    target: () => value.current.target(),
    auto: (actions) => value.current.auto(actions),
  }));

  const next = useCallback(() => {
    if (!steps) return;
    setMissing(false);
    if (index >= steps.length - 1) finish();
    else setIndex((i) => i + 1);
  }, [steps, index, finish]);

  // Navega si hace falta y espera a que aparezca el elemento.
  useEffect(() => {
    if (!step) return;
    setRect(null);
    setMissing(false);
    elRef.current = null;
    if (!onRoute(pathname, step)) {
      // Navegamos una vez por paso; si despues el usuario se va a otra pagina, la guia se cierra.
      if (navigatedFor.current === step) close();
      else {
        navigatedFor.current = step;
        navigate(step.route);
      }
      return;
    }
    // El saldo (header.tokens) tambien vive en el sidebar.
    if (step.target.startsWith("nav.") || step.target.startsWith("header.")) onNeedSidebar?.();
    const deadline = Date.now() + (step.wait ?? 8000);
    const timer = setInterval(() => {
      const el = findTarget(step.target);
      if (el) {
        clearInterval(timer);
        elRef.current = el;
        el.scrollIntoView({ block: "nearest", inline: "nearest" });
        setRect(el.getBoundingClientRect());
      } else if (Date.now() > deadline) {
        clearInterval(timer);
        // Paso opcional (solo admins, solo desktop...): se salta en vez de atorar la guia.
        if (step.optional) next();
        else {
          setMissing(true);
          noteStuck(`Guide step could not find "${step.target}" on ${pathname}`);
        }
      }
    }, 150);
    return () => clearInterval(timer);
  }, [step, pathname, navigate, onNeedSidebar, close, next]);

  // Sigue al elemento si se mueve (scroll, resize, animaciones).
  useEffect(() => {
    if (!rect) return;
    let raf;
    const tick = () => {
      const el = elRef.current;
      if (el?.isConnected) {
        const r = el.getBoundingClientRect();
        setRect((prev) =>
          prev && prev.top === r.top && prev.left === r.left && prev.width === r.width && prev.height === r.height ? prev : r,
        );
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [rect]);

  // advance:"click": avanza cuando el usuario toca el elemento real (despues de que el clic haga lo suyo).
  useEffect(() => {
    if (!step || step.advance !== "click" || !rect) return;
    const onClick = (e) => {
      if (elRef.current && elRef.current.contains(e.target)) setTimeout(next, 0);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [step, rect, next]);

  useEffect(() => {
    if (!steps) return;
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [steps, close]);

  useEffect(() => {
    if (rect || missing) popRef.current?.focus({ preventScroll: true });
  }, [rect, missing, index]);

  let popStyle = null;
  if (rect) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = Math.min(POPOVER_W, vw - 24);
    // A la derecha si el elemento esta en el sidebar; si no, abajo (o arriba si no cabe).
    if (rect.right + w + 24 < vw && rect.left < 280) {
      popStyle = { left: rect.right + 16, top: Math.max(12, Math.min(rect.top, vh - 220)), width: w };
    } else {
      const below = rect.bottom + 16;
      const top = below + 200 < vh ? below : Math.max(12, rect.top - 16 - 200);
      popStyle = { left: Math.max(12, Math.min(rect.left, vw - w - 12)), top, width: w };
    }
  }

  const text = step?.text?.[locale] || step?.text?.en;
  const last = steps && index === steps.length - 1;
  const PAD = 6;

  return (
    <TourContext.Provider value={api}>
      {children}
      {steps && (
        <>
          {rect && (
            <div
              aria-hidden
              className="fixed z-[9000] pointer-events-none rounded-xl ring-2 ring-[#DC569D]"
              style={{
                top: rect.top - PAD,
                left: rect.left - PAD,
                width: rect.width + PAD * 2,
                height: rect.height + PAD * 2,
                boxShadow: "0 0 0 9999px rgba(0,0,0,0.6), 0 0 24px 4px rgba(220,86,157,0.55)",
              }}
            >
              <span className="absolute -inset-1 rounded-2xl ring-2 ring-[#DC569D]/60 motion-safe:animate-pulse" />
            </div>
          )}

          {(rect || missing) ? (
            <div
              ref={popRef}
              tabIndex={-1}
              role="dialog"
              aria-live="polite"
              aria-label={t("tour.label")}
              className="fixed z-[9001] rounded-2xl border border-[#DC569D]/40 bg-[#1f1f1f] p-4 text-white shadow-2xl shadow-black/60 outline-none"
              style={popStyle || { left: "50%", top: "40%", width: Math.min(POPOVER_W, window.innerWidth - 24), transform: "translate(-50%,-50%)" }}
            >
              <div className="mb-2 flex items-center gap-2">
                {steps.length > 1 && (
                  <span className="rounded-full bg-[#DC569D]/15 px-2 py-0.5 text-[11px] font-semibold text-[#DC569D]">
                    {t("tour.step", { n: index + 1, total: steps.length })}
                  </span>
                )}
                <button onClick={close} className="ml-auto text-gray-400 transition-colors hover:text-white" aria-label={t("tour.exit")}>
                  <X size={16} />
                </button>
              </div>
              <p className="text-sm leading-relaxed">{missing ? t("tour.missing") : text}</p>
              {!missing && step.advance === "click" && (
                <p className="mt-2 text-xs text-[#DC569D]">{t("tour.click-hint")}</p>
              )}
              <div className="mt-4 flex items-center gap-2">
                {index > 0 && !missing && (
                  <button onClick={() => setIndex((i) => i - 1)} className="rounded-lg px-3 py-1.5 text-xs text-gray-300 transition-colors hover:bg-white/10">
                    {t("tour.back")}
                  </button>
                )}
                {missing && (
                  <button onClick={close} className="rounded-lg px-3 py-1.5 text-xs text-gray-300 transition-colors hover:bg-white/10">
                    {t("tour.exit")}
                  </button>
                )}
                <button onClick={next} className="ml-auto rounded-lg bg-[#DC569D] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#c9458b]">
                  {missing ? (last ? t("tour.exit") : t("tour.skip-step")) : last ? t("tour.done") : step.advance === "click" ? t("tour.skip") : t("tour.next")}
                </button>
              </div>
            </div>
          ) : (
            <div className="fixed bottom-6 left-1/2 z-[9001] flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/10 bg-[#1f1f1f] px-4 py-2 text-xs text-gray-300 shadow-xl">
              <span className="h-2 w-2 rounded-full bg-[#DC569D] motion-safe:animate-pulse" />
              {t("tour.waiting")}
              <button onClick={close} className="text-gray-400 hover:text-white">{t("tour.exit")}</button>
            </div>
          )}
        </>
      )}
    </TourContext.Provider>
  );
}
