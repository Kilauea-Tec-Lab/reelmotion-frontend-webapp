import { useCallback, useMemo, useState } from "react";
import { Link, useLoaderData } from "react-router-dom";
import { ArrowLeft, ChevronDown, Clock, Film, MessageSquare, PanelRightClose, Users } from "lucide-react";
import { useI18n } from "../i18n/i18n-context";
import ChatView from "../chat/chat-view";
import ModalPreview from "../components/modal-preview";
import { useGenerationTracker } from "../chat/use-generation-tracker";
import { deleteShot, generateShot, getProject, importShot, reorderShots, updateProject } from "./functions";
import BrandSelect from "../brands/brand-select";
import AssetPanel from "./components/asset-panel";
import ShotTimeline from "./components/shot-timeline";
import ShotEditorModal from "./components/shot-editor-modal";
import { ConfirmDelete, Mono } from "./components/ui";
import { BUSY, INPUT } from "./components/tokens";

const ROUND = "w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/[0.08] transition-colors";
const CHIP = "inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12px] font-medium bg-white/[0.05] border border-white/[0.08] text-gray-300 transition-colors whitespace-nowrap";

export default function ProjectWorkspace() {
  const { t } = useI18n();
  const { project: initial, chatData } = useLoaderData();
  const [project, setProject] = useState(initial);
  const [chatOpen, setChatOpen] = useState(false);
  const [briefOpen, setBriefOpen] = useState(false);
  const [editor, setEditor] = useState(null); // { shot, after?, initial? } (after = "continuar" desde esa toma)
  const [assetsOpen, setAssetsOpen] = useState(false); // drawer de assets en pantallas < lg
  const [preview, setPreview] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [generatingIds, setGeneratingIds] = useState(new Set());
  const [toast, setToast] = useState(null);

  const shots = useMemo(() => project.shots || [], [project.shots]);

  const reload = useCallback(async () => {
    setProject(await getProject(project.id));
  }, [project.id]);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 5000);
  };

  // Tomas y assets en vuelo → mismo tracker Pusher/polling que usa el chat.
  const pending = useMemo(
    () => [
      ...shots.filter((s) => BUSY.includes(s.status) && s.generation_id).map((s) => ({ generation_id: s.generation_id, media_type: "video" })),
      ...(project.assets || []).filter((a) => a.status === "generating" && a.generation_id).map((a) => ({ generation_id: a.generation_id, media_type: "image" })),
    ],
    [shots, project.assets],
  );
  useGenerationTracker({ userId: chatData?.user_id, pending, onFinal: reload });

  const handleGenerate = async (shot) => {
    setGeneratingIds((s) => new Set(s).add(shot.id));
    try {
      await generateShot(project.id, shot.id);
      await reload();
    } catch (err) {
      notify(err.message);
    } finally {
      setGeneratingIds((s) => { const n = new Set(s); n.delete(shot.id); return n; });
    }
  };

  const [moving, setMoving] = useState(false);
  const handleMove = async (shot, dir) => {
    if (moving) return;
    const ids = shots.map((s) => s.id);
    const i = ids.indexOf(shot.id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    setMoving(true);
    try {
      const reordered = await reorderShots(project.id, ids);
      setProject((p) => ({ ...p, shots: reordered }));
    } catch (err) {
      notify(err.message);
    } finally {
      setMoving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteShot(project.id, toDelete.id);
      setToDelete(null);
      await reload();
    } catch (err) {
      notify(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const saveMeta = async (patch) => {
    try {
      const updated = await updateProject(project.id, patch);
      setProject((p) => ({ ...p, ...updated }));
    } catch (err) {
      notify(err.message);
    }
  };

  const handleImportVideo = async (asset) => {
    await importShot(project.id, asset.id);
    await reload();
  };
  const openEditVideo = (src) => {
    setAssetsOpen(false);
    setEditor({ shot: null, initial: { kind: "edit", source: { url: src.video_url, duration: src.duration } } });
  };
  // Toma de la que parte el editor: la ultima lista antes de la posicion (como hace el backend),
  // o la inmediata anterior si ninguna esta lista (para avisar que falta generarla).
  const prevShotFor = (shot, after) => {
    const end = after ? shots.findIndex((s) => s.id === after.id) + 1 : shot ? shots.findIndex((s) => s.id === shot.id) : shots.length;
    const before = shots.slice(0, end);
    return [...before].reverse().find((s) => s.status === "completed" && s.video_url) || before.at(-1) || null;
  };

  // "Continuar" crea al final y, si la toma origen no era la ultima, la reinserta justo despues.
  const handleSaved = async (saved) => {
    const after = editor?.after;
    setEditor(null);
    if (after && shots.at(-1)?.id !== after.id && saved?.id) {
      const ids = shots.map((s) => s.id).filter((id) => id !== saved.id);
      ids.splice(ids.indexOf(after.id) + 1, 0, saved.id);
      await reorderShots(project.id, ids).catch((err) => notify(err.message));
    }
    reload();
  };

  const completed = shots.filter((s) => s.status === "completed").length;
  const totalSeconds = shots.reduce((acc, s) => acc + (s.status === "completed" ? Number(s.duration || 0) : 0), 0);

  return (
    <div className="flex-1 flex min-h-0 overflow-hidden bg-[#0A0A0B]">
      <div className="hidden lg:flex"><AssetPanel project={project} onChange={reload} onImportVideo={handleImportVideo} onEditVideo={openEditVideo} /></div>
      {assetsOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <AssetPanel project={project} onChange={reload} onImportVideo={handleImportVideo} onEditVideo={openEditVideo} onClose={() => setAssetsOpen(false)} />
          <div className="flex-1 bg-black/60" onClick={() => setAssetsOpen(false)} />
        </div>
      )}

      <div className="relative flex-1 flex flex-col min-w-0 min-h-0">
        {/* Header */}
        <div className="h-14 border-b border-white/[0.06] bg-[#0A0A0B]/60 backdrop-blur-xl flex items-center gap-2 px-3 md:px-5 shrink-0">
          <Link to="/app/projects" className={ROUND} title={t("studio.title")} aria-label={t("studio.title")}>
            <ArrowLeft className="h-[18px] w-[18px]" />
          </Link>
          <button onClick={() => setAssetsOpen(true)} className={`${ROUND} lg:hidden`} title={t("studio.characters")} aria-label={t("studio.characters")}>
            <Users className="h-[18px] w-[18px]" />
          </button>
          <input
            defaultValue={project.name}
            onBlur={(e) => e.target.value.trim() && e.target.value !== project.name && saveMeta({ name: e.target.value.trim() })}
            className="min-w-0 flex-1 bg-transparent text-white font-semibold text-[16px] px-2 py-1 rounded-xl outline-none hover:bg-white/[0.04] focus:bg-white/[0.06] focus:ring-2 focus:ring-[#DC569D]/40 transition-colors"
          />
          <div className="hidden md:flex items-center gap-1.5">
            <span className={CHIP}>
              <Film className="h-3.5 w-3.5 text-gray-500" />
              {completed}/{shots.length} {t("studio.shots")}
            </span>
            <span className={CHIP}>
              <Clock className="h-3.5 w-3.5 text-gray-500" />
              {totalSeconds}s · {project.aspect_ratio}
            </span>
          </div>
          <button
            data-tour="studio.brief"
            onClick={() => setBriefOpen((o) => !o)}
            aria-expanded={briefOpen}
            className={`${CHIP} cursor-pointer hover:bg-white/[0.1] hover:text-white ${briefOpen ? "!bg-white/[0.1] !text-white" : ""}`}
          >
            {t("studio.brief")}
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${briefOpen ? "rotate-180" : ""}`} />
          </button>
          {chatData && !chatOpen && (
            <button
              data-tour="studio.chat"
              onClick={() => setChatOpen(true)}
              className={`${CHIP} hidden md:inline-flex cursor-pointer !bg-[#DC569D]/15 !border-[#DC569D]/30 !text-[#F08BC0] hover:!bg-[#DC569D]/25`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              {t("studio.chat")}
            </button>
          )}
        </div>

        {briefOpen && (
          <div className="ui-fade border-b border-white/[0.06] bg-white/[0.02] p-4 md:p-5 grid grid-cols-1 md:grid-cols-3 gap-4 shrink-0">
            <div>
              <Mono>{t("studio.brief")}</Mono>
              <textarea rows={3} defaultValue={project.brief || ""} placeholder={t("studio.brief-hint")} onBlur={(e) => e.target.value !== (project.brief || "") && saveMeta({ brief: e.target.value })} className={`${INPUT} mt-1.5 resize-none`} />
            </div>
            <div>
              <Mono>{t("studio.style")}</Mono>
              <textarea rows={3} defaultValue={project.style || ""} placeholder={t("studio.style-hint")} onBlur={(e) => e.target.value !== (project.style || "") && saveMeta({ style: e.target.value })} className={`${INPUT} mt-1.5 resize-none`} />
            </div>
            <div>
              <Mono>{t("brands.picker.label")}</Mono>
              <div className="mt-1.5"><BrandSelect value={project.brand_id} onChange={(brand_id) => saveMeta({ brand_id })} /></div>
            </div>
          </div>
        )}

        <ShotTimeline
          shots={shots}
          generatingIds={generatingIds}
          onAdd={() => setEditor({ shot: null })}
          onGenerate={handleGenerate}
          onContinue={(shot) => setEditor({ shot: null, after: shot })}
          onExtend={(shot) => setEditor({ shot: null, after: shot, initial: { chain_mode: "extend", model: "seedance-2.5" } })}
          onEditVideo={openEditVideo}
          onEdit={(shot) => setEditor({ shot })}
          onPreview={setPreview}
          onDelete={setToDelete}
          onMove={handleMove}
        />

        {toast && (
          <div className="ui-pop absolute bottom-5 left-1/2 -translate-x-1/2 max-w-[90%] bg-[#1c1214]/90 backdrop-blur-xl border border-red-500/30 text-red-200 text-[14px] px-5 py-3 rounded-2xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.8)] z-50">
            {toast}
          </div>
        )}
      </div>

      {/* ponytail: oculto con CSS en vez de desmontar, para no perder el estado del chat */}
      {chatData && (
        <div className={`${chatOpen ? "hidden md:flex" : "hidden"} w-[420px] shrink-0 border-l border-white/[0.06] bg-[#0E0E10]/80 flex-col min-h-0`}>
          <div className="h-14 border-b border-white/[0.06] flex items-center gap-3 px-4 shrink-0">
            <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#DC569D] to-[#7b3fa0] flex items-center justify-center text-white shrink-0">
              <MessageSquare className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold text-white leading-tight">{t("studio.chat")}</p>
              <p className="text-[12px] text-gray-500 truncate">{t("studio.chat-hint")}</p>
            </div>
            <button onClick={() => setChatOpen(false)} className={ROUND} title={t("studio.chat")} aria-label={t("studio.chat")}>
              <PanelRightClose className="h-[18px] w-[18px]" />
            </button>
          </div>
          <div className="flex-1 flex flex-col min-h-0">
            <ChatView chatData={chatData} onGenerationFinal={reload} embedded />
          </div>
        </div>
      )}

      {editor && (
        <ShotEditorModal
          project={project}
          shot={editor.shot}
          prevShot={prevShotFor(editor.shot, editor.after)}
          seed={editor.after}
          initial={editor.initial}
          onClose={() => setEditor(null)}
          onSaved={handleSaved}
          onAssetsChanged={reload}
        />
      )}
      {preview && (
        <ModalPreview isOpen type="video" data={{ video_url: preview.video_url, name: preview.prompt }} onClose={() => setPreview(null)} />
      )}
      {toDelete && (
        <ConfirmDelete title={t("studio.delete-shot-title")} body={t("studio.delete-shot-confirm")} busy={deleting} onCancel={() => setToDelete(null)} onConfirm={confirmDelete} />
      )}
    </div>
  );
}
