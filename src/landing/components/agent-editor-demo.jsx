import React, { useEffect, useRef, useState } from "react";
import { Check, Download, Send, Sparkles } from "lucide-react";
import { useI18n } from "../../i18n/i18n-context";

// Animated mock of the editor's AI agent: one prompt → the AI generates the scenes → a swarm of
// agents edits them at once → export → playback. Everything derives from `t` (seconds into the loop).
const LOOP = 19;
const FINAL_T = 11; // frame shown when the user prefers reduced motion

// Scene generation
const GEN_START = 2.1;
const GEN_STAGGER = 0.55;
const GEN_TIME = 1.3;
const GEN_CLIPS = [[0, 33], [34, 66], [67, 100]];
const genProgress = (t, i) => Math.min(1, Math.max(0, (t - GEN_START - i * GEN_STAGGER) / GEN_TIME));
const GEN_DONE = GEN_START + 2 * GEN_STAGGER + GEN_TIME;

// When each edit lands
const AT = {
  cut1: 5.0, cut2: 5.6, cut3: 6.2, split: 6.35,
  title: 5.3, textClip: 6.0,
  captions: 5.3, captionPreview: 5.9,
  music: 5.4, beats: 6.1,
  voice: 5.9,
  color: 6.4,
  zoom: 6.8,
  sticker: 7.2,
  transitions: [6.85, 7.25, 7.65, 8.05],
  logo: 7.3, endCard: 7.9, cta: 8.4,
  vertical: 8.2,
  export: 9.0, exportEnd: 10.4,
};
const DONE = AT.exportEnd + 0.1;

// Each cursor spawns from its own edge (`root` = the whole demo), clicks several targets, then leaves.
// Leg: [start moving at, target, fx, fy]. The click lands CLICK_DELAY after the move starts.
const CLICK_DELAY = 0.4;
const CURSORS = [
  { key: "cuts", color: "#DC569D", path: [[4.4, "root", -0.03, 0.8], [4.6, "video", 0.28, 0.5], [5.2, "video", 0.55, 0.5], [5.8, "video", 0.8, 0.5], [6.5, "root", -0.03, 1.02]] },
  { key: "text", color: "#9E53E6", path: [[4.5, "root", -0.03, 0], [4.9, "frame", 0.5, 0.2], [5.6, "text", 0.15, 0.5], [6.4, "root", 0.2, -0.04]] },
  { key: "captions", color: "#3B82F6", path: [[4.6, "root", 1.03, 1.02], [4.9, "captions", 0.1, 0.5], [5.5, "frame", 0.5, 0.85], [6.3, "root", 1.03, 0.9]] },
  { key: "music", color: "#E49723", path: [[4.7, "root", -0.03, 1.02], [5.0, "music", 0.05, 0.5], [5.7, "music", 0.5, 0.5], [6.4, "root", 0.3, 1.04]] },
  { key: "voice", color: "#14B8A6", path: [[5.0, "root", -0.03, 0.45], [5.5, "voice", 0.12, 0.5], [6.3, "root", -0.03, 0.6]] },
  { key: "color", color: "#F2D543", path: [[5.4, "root", 0.5, -0.04], [5.6, "frame", 0.3, 0.5], [6.0, "frame", 0.7, 0.45], [6.7, "root", 0.6, -0.04]] },
  { key: "zoom", color: "#A3E635", path: [[5.9, "root", 1.03, 0.5], [6.1, "frame", 0.5, 0.5], [6.6, "video", 0.15, 0.5], [7.3, "root", 1.03, 0.65]] },
  { key: "transitions", color: "#22D3EE", path: [[6.1, "root", 1.03, 0.05], [6.45, "video", 0.195, 0.5], [6.85, "video", 0.395, 0.5], [7.25, "video", 0.595, 0.5], [7.65, "video", 0.795, 0.5], [8.3, "root", 1.03, 1.02]] },
  { key: "sticker", color: "#EF4444", path: [[6.4, "root", 0.65, 1.04], [6.8, "frame", 0.25, 0.4], [7.5, "root", 0.75, 1.04]] },
  { key: "brand", color: "#10B981", path: [[6.6, "root", 1.03, 0.25], [6.9, "frame", 0.82, 0.1], [7.5, "fx", 0.88, 0.5], [8.0, "frame", 0.5, 0.68], [8.7, "root", 1.03, 0.3]] },
  { key: "format", color: "#D946EF", path: [[7.4, "root", 0.85, -0.04], [7.8, "format", 0.5, 0.5], [8.6, "export", 0.5, 0.5], [9.5, "root", 1.03, -0.04]] },
];

// The agent's live log, in the chat
const LOG = [
  ["gen", GEN_DONE], ["title", AT.title], ["music", AT.beats], ["captions", AT.captionPreview], ["voice", AT.voice],
  ["cuts", AT.split], ["color", AT.color], ["zoom", AT.zoom], ["sticker", AT.sticker], ["transitions", AT.transitions[3]],
  ["brand", AT.cta], ["format", AT.vertical],
];

const TRACKS = ["video", "text", "captions", "voice", "music", "fx"];
const CUT_CLIPS = [[0, 19], [20, 39], [40, 59], [60, 79], [80, 100]];
const CAPTION_BLOCKS = [[0, 15], [17, 32], [34, 49], [51, 66], [68, 83], [85, 100]];
const BEATS = [6, 18, 31, 43, 56, 68, 81, 93];
const KEYFRAMES = [8, 48, 88];
const POP = "cubic-bezier(.34,1.56,.64,1)";

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const on = (t, at) => t >= at;

function useLoopClock(ref) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setT(FINAL_T);
      return undefined;
    }
    let timer = null;
    let start = performance.now();
    let pausedAt = 0;
    const io = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (!entry.isIntersecting) {
        pausedAt = ((performance.now() - start) / 1000) % LOOP;
        return;
      }
      start = performance.now() - pausedAt * 1000;
      timer = setInterval(() => setT(((performance.now() - start) / 1000) % LOOP), 40);
    }, { threshold: 0.2 });
    io.observe(ref.current);
    return () => {
      io.disconnect();
      clearInterval(timer);
    };
  }, [ref]);
  return t;
}

// Position of a [data-t] target (or the root itself), relative to the demo root
function pointOf(root, target, fx, fy) {
  const el = target === "root" ? root : root?.querySelector(`[data-t="${target}"]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  const c = root.getBoundingClientRect();
  return { x: r.left - c.left + r.width * fx, y: r.top - c.top + r.height * fy };
}

const Cursor = ({ root, cursor, t, label }) => {
  const { path } = cursor;
  const last = path[path.length - 1];
  if (!root || t < path[0][0] || t > last[0] + 0.7) return null;
  const legs = path.filter(([at]) => at <= t);
  const [at, target, fx, fy] = legs[legs.length - 1];
  const p = pointOf(root, target, fx, fy);
  if (!p) return null;
  const sinceClick = t - at - CLICK_DELAY;
  const clicking = target !== "root" && sinceClick >= 0 && sinceClick < 0.3;
  const visible = t > path[0][0] + 0.05 && t < last[0] + 0.3;
  return (
    <div
      className="absolute left-0 top-0 z-30 pointer-events-none"
      style={{
        transform: `translate(${p.x}px, ${p.y}px)`,
        opacity: visible ? 1 : 0,
        transition: "transform 0.4s cubic-bezier(.2,.9,.25,1), opacity .25s",
      }}
    >
      {clicking && (
        <>
          <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full animate-ping" style={{ background: `${cursor.color}55` }} />
          <span className="absolute -left-1.5 -top-1.5 h-3 w-3 rounded-full" style={{ border: `2px solid ${cursor.color}` }} />
        </>
      )}
      <svg width="16" height="16" viewBox="0 0 16 16" style={{ transform: clicking ? "scale(0.8)" : "none", transition: "transform .1s" }}>
        <path d="M1 1l5.5 13 2-5.5L14 6.5z" fill={cursor.color} stroke="white" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
      <span
        className="absolute left-3.5 top-3.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[9px] md:text-[10px] font-semibold text-white shadow-lg"
        style={{ background: cursor.color, color: cursor.color === "#F2D543" || cursor.color === "#A3E635" ? "#000" : "#fff" }}
      >
        {label}
      </span>
    </div>
  );
};

// A timeline clip that pops in from the left once `t` passes `at`
const Clip = ({ t, at, from, to, className = "", style, children }) => (
  <div
    className={`absolute inset-y-0.5 rounded-[5px] overflow-hidden origin-left flex items-center px-1 md:px-1.5 text-[7px] md:text-[10px] font-medium whitespace-nowrap ${className}`}
    style={{
      left: `${from}%`,
      width: `${to - from}%`,
      transform: `scaleX(${on(t, at) ? 1 : 0})`,
      opacity: on(t, at) ? 1 : 0,
      transition: `transform 0.4s ${POP}, opacity 0.15s, left .4s, width .4s`,
      ...style,
    }}
  >
    {children}
  </div>
);

const Mark = ({ show, x, className, style }) => (
  <span
    className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 ${className}`}
    style={{ left: `${x}%`, opacity: show ? 1 : 0, transform: `translate(-50%,-50%) scale(${show ? 1 : 0})`, transition: `all .3s ${POP}`, ...style }}
  />
);

const VideoLane = ({ t, tr }) => {
  if (!on(t, AT.split)) {
    return (
      <>
        {GEN_CLIPS.map(([a, b], i) => {
          const p = genProgress(t, i);
          const ready = p >= 1;
          return (
            <Clip key={i} t={t} at={GEN_START + i * GEN_STAGGER} from={a} to={b} className={ready ? "bg-white text-black" : "bg-white/10 text-white"}>
              {!ready && (
                <span
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#DC569D] to-[#9E53E6]"
                  style={{ width: `${p * 100}%`, transition: "width .1s linear" }}
                />
              )}
              <span className="relative">{ready ? `✦ ${tr("how.demo.scene")} ${i + 1}` : `${Math.round(p * 100)}%`}</span>
            </Clip>
          );
        })}
        {[[AT.cut1, 28], [AT.cut2, 55], [AT.cut3, 80]].map(([at, x]) => (
          <Mark key={x} show={on(t, at)} x={x} className="h-[140%] w-0.5 bg-[#DC569D] shadow-[0_0_6px_#DC569D]" />
        ))}
      </>
    );
  }
  return (
    <>
      {CUT_CLIPS.map(([a, b], i) => (
        <Clip key={i} t={t} at={0} from={a} to={b} className="bg-white text-black">
          ✦ {i + 1}
        </Clip>
      ))}
      {[19.5, 39.5, 59.5, 79.5].map((x, i) => (
        <Mark key={x} show={on(t, AT.transitions[i])} x={x} className="h-2.5 w-2.5 md:h-3 md:w-3 rotate-45 rounded-[2px] bg-[#22D3EE] ring-2 ring-[#0A0A0B]" />
      ))}
      {KEYFRAMES.map((x) => (
        <Mark key={x} show={on(t, AT.zoom)} x={x + 4} className="h-1.5 w-1.5 rotate-45 bg-[#A3E635]" />
      ))}
    </>
  );
};

const Lane = ({ track, t, tr }) => {
  switch (track) {
    case "video":
      return <VideoLane t={t} tr={tr} />;
    case "text":
      return (
        <>
          <Clip t={t} at={AT.textClip} from={0} to={30} className="bg-[#9E53E6] text-white">T {tr("how.demo.headline")}</Clip>
          <Clip t={t} at={AT.cta} from={76} to={100} className="bg-[#9E53E6] text-white">T {tr("how.demo.cta")}</Clip>
        </>
      );
    case "captions":
      return CAPTION_BLOCKS.map(([a, b], i) => (
        <Clip key={i} t={t} at={AT.captions + i * 0.08} from={a} to={b} className="bg-blue-500/25 border border-blue-500 text-blue-200">
          Aa
        </Clip>
      ));
    case "voice":
      return (
        <Clip
          t={t}
          at={AT.voice}
          from={4}
          to={70}
          className="text-white"
          style={{ background: "repeating-linear-gradient(90deg, #14B8A6 0 1px, #0f766e 1px 2px, #2dd4bf 2px 4px, #0f766e 4px 5px)" }}
        >
          🎙 {tr("how.demo.track.voice")}
        </Clip>
      );
    case "music":
      return (
        <>
          <Clip
            t={t}
            at={AT.music}
            from={0}
            to={100}
            className="text-black"
            style={{ background: "repeating-linear-gradient(90deg, #E49723 0 2px, #f0b553 2px 3px, #E49723 3px 5px)" }}
          >
            ♪ {tr("how.demo.track.music")}
          </Clip>
          {BEATS.map((x, i) => (
            <Mark key={x} show={on(t, AT.beats + i * 0.05)} x={x} className="h-full w-px bg-white/80" />
          ))}
        </>
      );
    default:
      return (
        <>
          <Clip t={t} at={AT.sticker} from={20} to={38} className="bg-red-500 text-white">🔥 Sticker</Clip>
          <Clip t={t} at={AT.endCard} from={76} to={100} className="bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white">✦ Logo</Clip>
        </>
      );
  }
};

// Which generated scene is being generated (before playback)
function generatingScene(t) {
  const i = GEN_CLIPS.findIndex((_, k) => genProgress(t, k) < 1 && genProgress(t, k) > 0);
  return i === -1 ? 2 : i;
}

// Playback: which cut is on screen and how far into it we are
function playbackSegment(playhead) {
  const seg = Math.max(0, CUT_CLIPS.findIndex(([, b]) => playhead <= b + 1));
  const [a, b] = CUT_CLIPS[seg];
  return { seg, segP: clamp01((playhead - a) / (b - a)) };
}

const SCENE_SRC = ["/landing/sd-ramen.mp4", "/landing/sd-ramen-eat.mp4"];
const WARM = "saturate(1.45) contrast(1.12) sepia(0.15)";
const STROKE = "0 0 1px #000, 0 2px 0 #000, 0 3px 10px rgba(0,0,0,.6)";

// Pop-in helper for overlays
const pop = (show, extra = "") => ({
  opacity: show ? 1 : 0,
  transform: `${extra} scale(${show ? 1 : 0.4})`,
  transition: `opacity .25s, transform .45s ${POP}`,
});

// TikTok-style captions: 2 words at a time, active word in yellow
const Captions = ({ words, active, show }) => {
  const start = Math.floor(active / 2) * 2;
  return (
    <p
      className="absolute inset-x-1 bottom-[11%] flex justify-center gap-1 md:gap-1.5 text-center text-[11px] md:text-xl font-black uppercase leading-none text-white"
      style={{ opacity: show ? 1 : 0, transition: "opacity .2s", textShadow: STROKE }}
    >
      {words.slice(start, start + 2).map((w, i) => {
        const on2 = start + i === active;
        return (
          <span
            key={start + i}
            className="mx-0.5 inline-block"
            style={{ color: on2 ? "#F2D543" : "#fff", transform: on2 ? "scale(1.15) rotate(-2deg)" : "none", transition: `transform .2s ${POP}` }}
          >
            {w}
          </span>
        );
      })}
    </p>
  );
};

const Preview = ({ t, tr, playhead }) => {
  const vertical = on(t, AT.vertical);
  const generating = t >= GEN_START && t < GEN_DONE;
  const playing = on(t, DONE);
  const { seg, segP } = playbackSegment(playhead);
  const scene = generating ? generatingScene(t) : playing ? seg : 0;
  const p = generating ? genProgress(t, scene) : 1;

  // Punch-in on every cut during playback, slow push while editing
  const zoom = playing ? 1.16 - 0.1 * Math.min(1, segP * 3) + 0.04 * segP : on(t, AT.zoom) ? 1.06 + 0.08 * (((t - AT.zoom) % 2.5) / 2.5) : 1;
  const filter = generating ? `blur(${(1 - p) * 14}px) grayscale(${1 - p}) brightness(${0.6 + p * 0.4})` : on(t, AT.color) ? WARM : "none";
  const flash = playing && seg > 0 && segP < 0.14 ? (1 - segP / 0.14) * 0.75 : 0;

  // What is on screen: while editing everything appears as it is applied; in playback it follows the cut
  const show = {
    title: playing ? seg === 0 : on(t, AT.title),
    logo: playing ? seg < 4 : on(t, AT.logo),
    sticker: playing ? seg === 1 : on(t, AT.sticker),
    captions: playing ? seg >= 1 && seg <= 3 : on(t, AT.captionPreview),
    cta: playing ? seg === 4 : on(t, AT.cta),
    endCard: playing && seg === 4,
  };
  const words = tr("how.demo.caption").split(" ");
  const active = playing
    ? Math.min(words.length - 1, Math.floor(clamp01((playhead - CUT_CLIPS[1][0]) / (CUT_CLIPS[3][1] - CUT_CLIPS[1][0])) * words.length))
    : Math.floor((t * 3) % words.length);
  const headline = tr("how.demo.headline").split(" ");

  return (
    <div
      data-t="frame"
      className="relative h-full overflow-hidden rounded-lg bg-black shadow-2xl ring-1 ring-white/10"
      style={{ maxWidth: "100%", width: vertical ? "calc(var(--ph) * 9 / 16)" : "calc(var(--ph) * 16 / 9)", transition: `width 0.6s ${POP}` }}
    >
      {t < GEN_START ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-white/30">
          <Sparkles size={18} className="animate-pulse text-[#DC569D]/60" />
          <span className="text-[9px] md:text-xs">{tr("how.demo.empty")}</span>
        </div>
      ) : (
        <>
          {SCENE_SRC.map((src, i) => (
            <video
              key={src}
              src={src}
              autoPlay
              muted
              loop
              playsInline
              className="absolute inset-0 h-full w-full object-cover"
              style={{ opacity: scene % 2 === i ? 1 : 0, transform: `scale(${zoom})`, filter, transition: playing ? "opacity .08s" : "filter .5s, opacity .25s" }}
            />
          ))}
          {generating && (
            <>
              <span className="absolute inset-x-0 h-8 bg-gradient-to-b from-transparent via-[#DC569D]/40 to-transparent" style={{ top: `${((t * 1.4) % 1) * 100}%` }} />
              <span className="absolute inset-x-2 bottom-2 rounded-md bg-black/70 px-2 py-1 text-center text-[8px] md:text-[11px] font-mono text-white">
                ✦ {tr("how.demo.generatingScene")} {scene + 1}/3 · {Math.round(p * 100)}%
              </span>
            </>
          )}
        </>
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/55" />
      {/* Vignette */}
      <div className="pointer-events-none absolute inset-0" style={{ boxShadow: "inset 0 0 40px rgba(0,0,0,.55)" }} />

      {/* Stories-style progress bars during playback */}
      {playing && (
        <div className="absolute inset-x-1.5 top-1 flex gap-0.5">
          {CUT_CLIPS.map((_, i) => (
            <span key={i} className="h-[2px] flex-1 overflow-hidden rounded-full bg-white/30">
              <span className="block h-full bg-white" style={{ width: `${i < seg ? 100 : i === seg ? segP * 100 : 0}%` }} />
            </span>
          ))}
        </div>
      )}

      {/* Title: words rise in one after another */}
      <p className="absolute inset-x-1 top-[14%] text-center font-black uppercase leading-[0.95] text-white text-[14px] md:text-[26px]" style={{ textShadow: STROKE }}>
        {headline.map((w, i) => (
          <span
            key={i}
            className="mx-0.5 inline-block"
            style={{
              opacity: show.title ? 1 : 0,
              transform: show.title ? "none" : "translateY(14px) scale(.8)",
              transition: `opacity .25s ${i * 0.09}s, transform .45s ${POP} ${i * 0.09}s`,
              color: i === headline.length - 1 ? "#F2D543" : "#fff",
            }}
          >
            {w}
          </span>
        ))}
      </p>

      <span
        className="absolute right-1.5 top-2.5 rounded-full bg-white/95 px-1.5 py-0.5 text-[7px] md:text-[10px] font-black tracking-wider text-black"
        style={pop(show.logo)}
      >
        RAMEN·YA
      </span>
      <span className="absolute right-[10%] top-[40%] text-xl md:text-4xl drop-shadow-lg" style={pop(show.sticker, `rotate(${show.sticker ? 12 : -30}deg)`)}>
        🔥
      </span>

      <Captions words={words} active={active} show={show.captions} />

      {/* End card */}
      <div
        className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 backdrop-blur-[2px]"
        style={{ opacity: show.endCard ? 1 : 0, transition: "opacity .3s" }}
      >
        <span className="rounded-full bg-white px-2.5 py-1 text-[10px] md:text-base font-black tracking-widest text-black" style={pop(show.endCard)}>
          RAMEN·YA
        </span>
      </div>
      <div className="absolute inset-x-0 flex justify-center" style={{ top: show.endCard ? "60%" : "64%", transition: "top .4s" }}>
        <span
          className={`whitespace-nowrap rounded-full bg-[#F2D543] px-2.5 py-1 text-[8px] md:text-sm font-black text-black shadow-[0_4px_20px_rgba(242,213,67,.45)]`}
          style={pop(show.cta)}
        >
          {tr("how.demo.cta")} →
        </span>
      </div>

      {on(t, AT.color) && !generating && !playing && (
        <span className="absolute left-1.5 top-1.5 hidden sm:inline rounded bg-black/60 px-1 text-[7px] md:text-[9px] font-mono text-[#F2D543]">LUT · Warm</span>
      )}
      {/* Cut flash */}
      <div className="pointer-events-none absolute inset-0 bg-white" style={{ opacity: flash }} />
    </div>
  );
};

const ChatPanel = ({ t, tr }) => {
  const prompt = tr("how.demo.prompt");
  const typed = t < 1.75 ? prompt.slice(0, Math.floor(prompt.length * clamp01((t - 0.2) / 1.4))) : "";
  const status = on(t, DONE) ? tr("how.demo.done") : on(t, GEN_DONE) ? tr("how.demo.working") : tr("how.demo.generating");
  return (
    <aside data-t="chat" className="flex min-h-0 flex-col overflow-hidden border-b border-white/[0.06] md:w-[290px] md:shrink-0 md:border-b-0 md:border-r">
      <div className="flex items-center gap-1.5 px-3 py-2 text-[11px] text-white/50 border-b border-white/[0.06]">
        <Sparkles size={12} className="text-[#DC569D]" /> {tr("how.demo.agent")}
        {on(t, 1.8) && !on(t, DONE) && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />}
      </div>
      <div className="flex h-[150px] md:h-0 md:flex-1 md:min-h-0 flex-col justify-end gap-1.5 overflow-hidden p-3">
        {on(t, 1.75) && (
          <p className="self-end max-w-[92%] rounded-2xl rounded-br-md bg-[#DC569D] px-3 py-2 text-[11px] md:text-xs leading-snug text-white">
            {prompt}
          </p>
        )}
        {on(t, 2.0) && (
          <p className="self-start max-w-[95%] rounded-2xl rounded-bl-md bg-white/[0.06] px-3 py-1.5 text-[11px] md:text-xs leading-snug text-white/85">
            {status}
          </p>
        )}
        {LOG.filter(([, at]) => on(t, at))
          .sort((a, b) => a[1] - b[1])
          .map(([k]) => (
            <p key={k} className="flex items-center gap-1.5 text-[10px] md:text-[11px] text-emerald-300/90 ui-fade">
              <Check size={10} className="shrink-0" /> {tr(`how.demo.log.${k}`)}
            </p>
          ))}
      </div>
      <div className="m-2 mt-0 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
        <span className="flex-1 truncate text-[11px] md:text-xs text-white/80">
          {typed || <span className="text-white/35">{tr("how.demo.placeholder")}</span>}
          {t > 0.2 && t < 1.75 && <span className="ml-0.5 inline-block h-3 w-px animate-pulse bg-white align-middle" />}
        </span>
        <Send size={13} className={t > 1.5 && t < 1.9 ? "text-[#DC569D] scale-125 transition-transform" : "text-white/30"} />
      </div>
    </aside>
  );
};

const ExportButton = ({ t, tr }) => {
  const exporting = t >= AT.export && t < AT.exportEnd;
  const pct = Math.round(clamp01((t - AT.export) / (AT.exportEnd - AT.export)) * 100);
  return (
    <span
      data-t="export"
      className={`relative inline-flex items-center gap-1 overflow-hidden rounded-lg px-2.5 py-1 text-[10px] font-semibold transition-all ${
        on(t, AT.export) ? "bg-[#DC569D]/30 text-white shadow-[0_0_18px_rgba(220,86,157,0.5)]" : "bg-white/[0.06] text-white/60"
      }`}
    >
      {exporting && <span className="absolute inset-y-0 left-0 bg-[#DC569D]" style={{ width: `${pct}%` }} />}
      {on(t, AT.exportEnd) && <span className="absolute inset-0 bg-[#DC569D]" />}
      <span className="relative inline-flex items-center gap-1">
        {on(t, AT.exportEnd) ? <Check size={11} /> : <Download size={11} />}
        {exporting ? `${pct}%` : on(t, AT.exportEnd) ? "1080p" : tr("how.demo.export")}
      </span>
    </span>
  );
};

const AgentEditorDemo = () => {
  const { t: tr } = useI18n();
  const rootRef = useRef(null);
  const t = useLoopClock(rootRef);
  const playhead = on(t, DONE) ? clamp01((t - DONE) / (LOOP - DONE - 0.8)) * 100 : 0;
  const total = on(t, AT.split) ? 15 : on(t, GEN_START) ? 24 : 0;
  const seconds = Math.floor((playhead / 100) * total);

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label={tr("how.demo.aria")}
      className="relative select-none overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0A0A0B] text-white [--ph:190px] sm:[--ph:220px] md:[--ph:290px]"
      style={{ boxShadow: "0 0 60px rgba(220,86,157,0.08), 0 30px 80px rgba(0,0,0,0.5)" }}
    >
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-[300px] w-[700px] -translate-x-1/2 rounded-full bg-[#DC569D]/[0.08] blur-[100px]" />

      {/* Top bar */}
      <div className="relative flex items-center gap-2 border-b border-white/[0.06] px-3 py-2">
        <span className="flex gap-1">
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => <span key={c} className="h-2 w-2 rounded-full" style={{ background: c }} />)}
        </span>
        <span className="ml-1 truncate text-[11px] text-white/50">ramen-ad · Reelmotion Editor</span>
        <span className="flex-1" />
        <span
          data-t="format"
          className={`rounded-lg border px-2 py-1 text-[10px] font-mono transition-colors ${
            on(t, AT.vertical) ? "border-[#DC569D]/60 bg-[#DC569D]/10 text-white" : "border-white/10 text-white/50"
          }`}
        >
          {on(t, AT.vertical) ? "9:16" : "16:9"}
        </span>
        <ExportButton t={t} tr={tr} />
      </div>

      {/* Chat + preview */}
      <div className="relative flex flex-col md:h-[calc(var(--ph)+2.5rem)] md:flex-row">
        <ChatPanel t={t} tr={tr} />
        <div className="flex shrink-0 md:flex-1 items-center justify-center bg-black/30 p-3 md:p-5" style={{ height: "calc(var(--ph) + 2.5rem)" }}>
          <Preview t={t} tr={tr} playhead={playhead} />
        </div>
      </div>

      {/* Timeline */}
      <div className="relative border-t border-white/[0.06] px-2 pb-6 pt-1.5 md:px-3 md:pb-7">
        <div className="mb-1 flex items-center justify-between font-mono text-[9px] md:text-[10px] text-white/40">
          <span>00:00:{String(seconds).padStart(2, "0")}</span>
          <span>0:{String(total).padStart(2, "0")}</span>
        </div>
        <div className="relative space-y-1 [--lw:3.5rem] md:[--lw:4.5rem]">
          {TRACKS.map((track) => (
            <div key={track} className="flex items-center gap-2">
              <span className="w-12 md:w-16 shrink-0 truncate text-[8px] md:text-[10px] text-white/40">{tr(`how.demo.track.${track}`)}</span>
              <div data-t={track} className="relative h-4 md:h-6 flex-1 rounded-md bg-white/[0.03]">
                <Lane track={track} t={t} tr={tr} />
              </div>
            </div>
          ))}
          {on(t, DONE) && (
            <span
              className="absolute -top-1 bottom-0 w-px bg-[#DC569D] shadow-[0_0_6px_#DC569D]"
              style={{ left: `calc(var(--lw) + (100% - var(--lw)) * ${playhead / 100})` }}
            />
          )}
        </div>
      </div>

      {CURSORS.map((c) => (
        <Cursor key={c.key} root={rootRef.current} cursor={c} t={t} label={tr(`how.demo.cursor.${c.key}`)} />
      ))}
    </div>
  );
};

export default AgentEditorDemo;
