import { ArrowLeft, ArrowRight, Film, FastForward, Loader2, Pencil, Play, RefreshCw, Sparkles, StepForward, Trash2 } from "lucide-react";
import { useI18n } from "../../i18n/i18n-context";
import { Mono, StatusDot } from "./ui";
import { BUSY, CARD } from "./tokens";

const SMALL = "flex-1 h-8 flex items-center justify-center gap-1.5 px-2 rounded-full bg-white/[0.06] border border-white/[0.08] text-gray-200 text-[12px] font-medium hover:bg-white/[0.1] hover:text-white disabled:opacity-40 transition-colors";
const MAIN = "flex-1 h-9 flex items-center justify-center gap-1.5 px-3 rounded-full bg-[#DC569D] text-white text-[13px] font-medium shadow-[0_6px_18px_-8px_rgba(220,86,157,0.9)] hover:bg-[#e2659f] active:scale-[0.97] disabled:opacity-50 transition-all";
const ICON = "w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/[0.08] disabled:opacity-30 transition-colors";

export default function ShotCard({ shot, isFirst, isLast, onGenerate, onContinue, onExtend, onEditVideo, onEdit, onPreview, onDelete, onMove, generating }) {
  const { t } = useI18n();
  const busy = BUSY.includes(shot.status) || generating;
  const done = shot.status === "completed" && !!shot.video_url;
  const imported = shot.kind === "import";

  return (
    <div className={`${CARD} w-64 shrink-0 flex flex-col overflow-hidden ${shot.status === "failed" ? "!border-red-500/40" : ""}`}>
      <div
        className="m-1.5 mb-0 aspect-video rounded-[15px] overflow-hidden bg-black/30 relative cursor-pointer group"
        onClick={() => shot.video_url && onPreview(shot)}
      >
        {shot.video_url ? (
          <>
            <video src={shot.video_url} preload="metadata" muted className="w-full h-full object-cover" />
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30">
              <span className="w-11 h-11 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center"><Play className="h-4 w-4 text-white ml-0.5" fill="currentColor" /></span>
            </div>
          </>
        ) : shot.start_frame_url ? (
          <img src={shot.start_frame_url} alt="" className="w-full h-full object-cover opacity-60" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            {busy ? <Loader2 className="h-6 w-6 text-[#F2D543] animate-spin" /> : <Sparkles className="h-6 w-6 text-gray-700" />}
          </div>
        )}
        <div className="absolute top-2 left-2 flex gap-1">
          <span className="h-6 px-2 rounded-full bg-black/60 backdrop-blur-md flex items-center"><Mono className="text-white">{t("studio.shot-n", { n: shot.position })}</Mono></span>
          {shot.kind && shot.kind !== "generate" && (
            <span className="h-6 px-2 rounded-full bg-[#DC569D]/85 backdrop-blur-md flex items-center"><Mono className="text-white">{t(`studio.kind-${shot.kind}`)}</Mono></span>
          )}
        </div>
        {!shot.video_url && shot.end_frame_url && (
          <img src={shot.end_frame_url} alt="" title={t("studio.end-frame")} className="absolute bottom-2 left-2 h-8 w-14 object-cover rounded-lg border border-white/20" />
        )}
        {shot.duration && (
          <div className="absolute bottom-2 right-2 h-6 px-2 rounded-full bg-black/60 backdrop-blur-md flex items-center">
            <Mono className="text-gray-300">{shot.duration}s</Mono>
          </div>
        )}
      </div>

      <div className="p-3.5 flex flex-col gap-2.5 flex-1">
        <p className="text-[13px] leading-snug text-gray-200 line-clamp-2 min-h-[2.25rem]" title={shot.prompt}>
          {shot.prompt || <span className="text-gray-600 italic">{t("studio.no-prompt")}</span>}
        </p>
        <div className="flex items-center justify-between">
          <StatusDot status={shot.status} label={t(`studio.status-${shot.status}`)} />
          <Mono className="truncate max-w-[6rem]">{imported ? t("studio.kind-import") : shot.model || "—"}</Mono>
        </div>
        {shot.status === "failed" && shot.error && (
          <p className="text-[12px] text-red-300 line-clamp-2" title={shot.error}>{shot.error}</p>
        )}
        {done && (
          <div className="mt-auto flex gap-1">
            <button onClick={() => onExtend(shot)} disabled={busy} className={SMALL} title={t("studio.extend-hint")}>
              <FastForward className="h-3.5 w-3.5" />{t("studio.chain-extend")}
            </button>
            <button onClick={() => onEditVideo(shot)} disabled={busy} className={SMALL} title={t("studio.edit-video-hint")}>
              <Film className="h-3.5 w-3.5" />{t("studio.edit-video")}
            </button>
          </div>
        )}
        <div className={`${done ? "" : "mt-auto "}flex items-center gap-0.5 pt-2.5 border-t border-white/[0.06]`}>
          {/* Toma lista: la accion principal es continuarla; regenerar pasa a icono. */}
          {done ? (
            <>
              <button
                onClick={() => onContinue(shot)}
                disabled={busy}
                className={MAIN}
                title={t("studio.continue-hint")}
              >
                <StepForward className="h-3.5 w-3.5" />
                {t("studio.continue")}
              </button>
              {!imported && (
                <button onClick={() => onGenerate(shot)} disabled={busy} className={ICON} title={t("studio.regenerate")}>
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                </button>
              )}
            </>
          ) : (
            <button
              data-tour="shot.generate"
              onClick={() => onGenerate(shot)}
              disabled={busy}
              className={MAIN}
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              {t("studio.generate")}
            </button>
          )}
          {!imported && (
            <button onClick={() => onEdit(shot)} disabled={busy} className={ICON} title={t("studio.edit")}>
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          <button onClick={() => onMove(shot, -1)} disabled={isFirst || busy} className={ICON}>
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => onMove(shot, 1)} disabled={isLast || busy} className={ICON}>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => onDelete(shot)} disabled={busy} className={`${ICON} hover:!text-red-400`} title={t("studio.delete")}>
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
