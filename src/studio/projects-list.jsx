import { useState } from "react";
import { Link, useLoaderData, useNavigate } from "react-router-dom";
import { Film, Plus, Search, Trash2, Loader2 } from "lucide-react";
import { useI18n } from "../i18n/i18n-context";
import BrandSelect from "../brands/brand-select";
import { createProject, deleteProject, listProjects } from "./functions";
import { ConfirmDelete, Modal, Mono } from "./components/ui";
import { SPOTLIGHT, trackSpotlight } from "../ui/tokens";
import { BTN_PRIMARY, BTN_SECONDARY, CARD, INPUT } from "./components/tokens";

const ASPECTS = ["16:9", "9:16", "1:1", "4:3", "21:9"];

function ProjectCard({ project, onDelete }) {
  const { t } = useI18n();
  const has = project.shots_count > 0;
  return (
    <Link
      to={`/app/projects/${project.id}`}
      onMouseMove={trackSpotlight}
      className={`${CARD} group/card group relative block p-1.5`}
    >
      <div aria-hidden className={SPOTLIGHT} />
      <div className="aspect-video rounded-[15px] overflow-hidden bg-black/40 relative">
        {project.cover_url ? (
          <video src={project.cover_url} preload="metadata" muted className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[radial-gradient(circle_at_30%_20%,rgba(220,86,157,0.12),transparent_60%)]">
            <span className="w-12 h-12 rounded-2xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center">
              <Film className="h-5 w-5 text-gray-500" />
            </span>
          </div>
        )}
        <span className="absolute top-2.5 left-2.5 h-6 px-2.5 rounded-full bg-black/55 backdrop-blur-md text-[11px] font-medium text-gray-200 flex items-center">
          {project.aspect_ratio}
        </span>
        <button
          onClick={(e) => { e.preventDefault(); onDelete(project); }}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/55 backdrop-blur-md border border-white/10 text-gray-200 hover:bg-red-500 hover:text-white flex items-center justify-center md:opacity-0 group-hover:opacity-100 transition-all"
          title={t("studio.delete")}
          aria-label={t("studio.delete")}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="relative px-2.5 pt-3 pb-2">
        <h3 className="text-white text-[15px] font-semibold truncate">{project.name}</h3>
        <div className="mt-1 flex items-center gap-1.5 text-[12px] text-gray-500">
          <span className={`h-1.5 w-1.5 rounded-full ${has ? "bg-emerald-400" : "bg-gray-600"}`} />
          <span>{project.shots_count} {t("studio.shots")}</span>
          <span className="text-gray-700">·</span>
          <span>{new Date(project.updated_at).toLocaleDateString()}</span>
        </div>
      </div>
    </Link>
  );
}

function NewProjectCard({ onClick }) {
  const { t } = useI18n();
  return (
    <button
      data-tour="projects.new"
      onClick={onClick}
      className="group min-h-[220px] rounded-[20px] border border-dashed border-white/15 bg-white/[0.015] hover:border-[#DC569D]/60 hover:bg-[#DC569D]/[0.04] flex flex-col items-center justify-center gap-3 text-gray-400 hover:text-white transition-all"
    >
      <span className="w-12 h-12 rounded-full bg-[#DC569D]/15 text-[#F08BC0] flex items-center justify-center group-hover:scale-110 group-hover:bg-[#DC569D] group-hover:text-white transition-all">
        <Plus className="h-5 w-5" />
      </span>
      <span className="text-[15px] font-medium">{t("studio.new")}</span>
    </button>
  );
}

function CreateProjectModal({ onClose, onCreated }) {
  const { t } = useI18n();
  const [form, setForm] = useState({ name: "", brief: "", style: "", aspect_ratio: "16:9" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onCreated(await createProject(form));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal onClose={() => !busy && onClose()} wide>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <span className="mb-4 w-12 h-12 rounded-2xl bg-gradient-to-br from-[#DC569D] to-[#7b3fa0] flex items-center justify-center text-white shadow-[0_10px_30px_-10px_rgba(220,86,157,0.8)]">
            <Film size={20} />
          </span>
          <h3 className="text-[22px] font-semibold text-white">{t("studio.new")}</h3>
          <p className="mt-1 text-[14px] text-gray-400">{t("studio.subtitle")}</p>
        </div>
        <div>
          <Mono>{t("studio.name")}</Mono>
          <input data-tour="projects.form_name" autoFocus required value={form.name} onChange={set("name")} className={`${INPUT} mt-1`} />
        </div>
        <div>
          <Mono>{t("studio.brief")}</Mono>
          <textarea data-tour="projects.form_brief" rows={3} value={form.brief} onChange={set("brief")} placeholder={t("studio.brief-hint")} className={`${INPUT} mt-1 resize-none`} />
        </div>
        <div>
          <Mono>{t("studio.style")}</Mono>
          <textarea rows={2} value={form.style} onChange={set("style")} placeholder={t("studio.style-hint")} className={`${INPUT} mt-1 resize-none`} />
        </div>
        <div>
          <Mono>{t("brands.picker.label")}</Mono>
          <BrandSelect value={form.brand_id} onChange={(brand_id) => setForm((f) => ({ ...f, brand_id }))} />
        </div>
        <div>
          <Mono>{t("studio.aspect")}</Mono>
          <div data-tour="projects.form_aspect" className="mt-1.5 inline-flex flex-wrap gap-1 p-1 rounded-full bg-black/30 border border-white/[0.08]">
            {ASPECTS.map((a) => (
              <button
                type="button"
                key={a}
                onClick={() => setForm((f) => ({ ...f, aspect_ratio: a }))}
                className={`h-8 px-3.5 rounded-full text-[13px] font-medium transition-all ${form.aspect_ratio === a ? "bg-[#DC569D] text-white shadow-[0_4px_14px_-4px_rgba(220,86,157,0.8)]" : "text-gray-400 hover:text-white hover:bg-white/[0.06]"}`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <div className="flex gap-2 justify-end pt-3">
          <button type="button" onClick={onClose} disabled={busy} className={BTN_SECONDARY}>{t("studio.cancel")}</button>
          <button data-tour="projects.form_create" type="submit" disabled={busy || !form.name.trim()} className={BTN_PRIMARY}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {t("studio.create")}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function ProjectsList() {
  const { t } = useI18n();
  const initial = useLoaderData();
  const navigate = useNavigate();
  const [projects, setProjects] = useState(initial || []);
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const search = async (value) => {
    setQ(value);
    setProjects(await listProjects(value));
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteProject(toDelete.id);
      setProjects((p) => p.filter((x) => x.id !== toDelete.id));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="relative flex-1 flex flex-col min-h-0 overflow-hidden bg-[#0A0A0B]">
      <div aria-hidden className="pointer-events-none absolute -top-48 right-0 w-[520px] h-[520px] rounded-full bg-[#DC569D]/[0.07] blur-[120px]" />
      <div className="relative flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto px-5 md:px-8 pt-8 md:pt-12 pb-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h1 className="text-[28px] md:text-[34px] font-semibold tracking-tight text-white">{t("studio.title")}</h1>
              <p className="mt-1 text-[15px] text-gray-400">{t("studio.subtitle")}</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:flex-none">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                <input
                  value={q}
                  onChange={(e) => search(e.target.value)}
                  placeholder={t("studio.search")}
                  className={`${INPUT} !rounded-full !py-2.5 pl-10 sm:w-60`}
                />
              </div>
              <button onClick={() => setCreating(true)} className={`${BTN_PRIMARY} shrink-0`}>
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">{t("studio.new")}</span>
              </button>
            </div>
          </div>

          {projects.length === 0 && !q ? (
            <div className="ui-pop max-w-md mx-auto mt-10 text-center">
              <span className="ui-float mx-auto mb-6 w-16 h-16 rounded-3xl bg-gradient-to-br from-[#DC569D] to-[#7b3fa0] flex items-center justify-center text-white shadow-[0_16px_40px_-12px_rgba(220,86,157,0.8)]">
                <Film size={26} />
              </span>
              <p className="text-[15px] text-gray-400 leading-relaxed">{t("studio.empty")}</p>
              <button data-tour="projects.new" onClick={() => setCreating(true)} className={`${BTN_PRIMARY} mx-auto mt-6 !h-12 !px-6`}>
                <Plus className="h-4 w-4" />{t("studio.new")}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {!q && <NewProjectCard onClick={() => setCreating(true)} />}
              {projects.map((p) => <ProjectCard key={p.id} project={p} onDelete={setToDelete} />)}
            </div>
          )}
        </div>
      </div>

      {creating && (
        <CreateProjectModal
          onClose={() => setCreating(false)}
          onCreated={(p) => navigate(`/app/projects/${p.id}`)}
        />
      )}
      {toDelete && (
        <ConfirmDelete
          title={t("studio.delete-title")}
          body={t("studio.delete-confirm")}
          busy={deleting}
          onCancel={() => setToDelete(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}
