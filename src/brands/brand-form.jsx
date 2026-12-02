import { useEffect, useRef, useState } from "react";
import {
  AtSign, Building2, ChevronDown, Clapperboard, Facebook, FileText, Globe, ImagePlus, Instagram, Linkedin, Loader2,
  MessageSquareQuote, Music2, Palette, Plus, Save, Sparkles, Trash2, Twitter, Type, Users, X, Youtube,
} from "lucide-react";
import { useI18n } from "../i18n/i18n-context";
import { Modal, Mono } from "../studio/components/ui";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT } from "../studio/components/tokens";
import { COLOR_KEYS, LOGO_KINDS, autofillBrand, createBrand, updateBrand, uploadImage } from "./functions";
import { COLOR_LABELS, LOGO_LABELS, OPTION_LABELS, SECTIONS, SOCIALS, UI } from "./brand-fields";

const HEX = /^#[0-9a-fA-F]{6}$/;
const toList = (raw) => raw.split(",").map((s) => s.trim()).filter(Boolean);
const CHECKER = "repeating-conic-gradient(#3a3a3a 0% 25%, #2a2a2a 0% 50%) 50% / 12px 12px";
const SECTION_ICONS = { identity: Building2, typography: Type, voice: MessageSquareQuote, audience: Users, visual: Clapperboard };
const SOCIAL_ICONS = { instagram: Instagram, tiktok: Music2, youtube: Youtube, x: Twitter, linkedin: Linkedin, facebook: Facebook };
const CHIP = (on) => `px-3 py-1.5 rounded-full text-xs transition-colors ${on ? "bg-[#DC569D] text-white shadow-[0_0_12px_rgba(220,86,157,0.35)]" : "bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white"}`;

/** Lista separada por comas: se edita como texto y se convierte a array al salir del campo. */
function ListField({ value = [], onChange, placeholder }) {
  const [raw, setRaw] = useState(value.join(", "));
  return (
    <input
      value={raw}
      placeholder={placeholder}
      onChange={(e) => setRaw(e.target.value)}
      onBlur={() => onChange(toList(raw))}
      className={`${INPUT} mt-1`}
    />
  );
}

/** Encabezado de bloque: ícono en pastilla + título + texto opcional a la derecha. */
function BlockTitle({ icon, title, aside }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#DC569D]/15 text-[#DC569D]">{icon}</span>
      <h4 className="text-sm font-semibold text-white">{title}</h4>
      {aside && <span className="ml-auto hidden text-xs text-gray-500 sm:inline">{aside}</span>}
    </div>
  );
}

/** Muestra grande (abre el selector nativo) + hex editable a mano; así no hace falta pelear con el diálogo del sistema. */
function ColorField({ label, value, onChange }) {
  const [raw, setRaw] = useState(value || "");
  useEffect(() => setRaw(value || ""), [value]);
  const commit = () => {
    const v = raw.trim().startsWith("#") ? raw.trim() : `#${raw.trim()}`;
    if (!raw.trim()) onChange("");
    else if (HEX.test(v)) onChange(v.toUpperCase());
    else setRaw(value || "");
  };
  return (
    <div className="group overflow-hidden rounded-xl border border-white/5 bg-[#202020] transition-colors focus-within:border-[#DC569D]/60 hover:border-white/15">
      <label className="relative block h-14 cursor-pointer" style={{ background: value || CHECKER }}>
        <input type="color" value={value || "#000000"} onChange={(e) => onChange(e.target.value.toUpperCase())} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        {!value && <Plus size={16} className="absolute inset-0 m-auto text-gray-500" />}
        {value && (
          <button type="button" onClick={(e) => { e.preventDefault(); onChange(""); }} className="absolute right-1.5 top-1.5 rounded-full bg-black/50 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100">
            <X size={10} />
          </button>
        )}
      </label>
      <div className="px-2.5 py-2">
        <Mono className="block truncate">{label}</Mono>
        <input
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), commit())}
          placeholder="#RRGGBB"
          maxLength={7}
          className="block w-full bg-transparent font-mono text-xs text-gray-200 placeholder-gray-600 outline-none"
        />
      </div>
    </div>
  );
}

const isEmpty = (v) => (Array.isArray(v) ? !v.length : !String(v ?? "").trim());
/** Mezcla lo que devolvió la IA sin pisar lo que el usuario ya escribió. */
function mergeAi(form, ai) {
  const fill = (cur = {}, add = {}) => ({ ...add, ...Object.fromEntries(Object.entries(cur).filter(([, v]) => !isEmpty(v))) });
  const social = fill(form.profile.social_handles, ai.profile?.social_handles);
  const profile = fill(form.profile, ai.profile);
  if (Object.keys(social).length) profile.social_handles = social;
  const logos = form.logos.length ? form.logos : (ai.logos || []).slice(0, 10);
  return { ...form, name: form.name.trim() ? form.name : ai.name || "", logos, colors: fill(form.colors, ai.colors), profile };
}

function AiFill({ ui, onResult }) {
  const fileRef = useRef(null);
  const [url, setUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [images, setImages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const run = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const site = /^https?:\/\//i.test(url.trim()) || !url.trim() ? url.trim() : `https://${url.trim()}`;
      const r = await autofillBrand({ url: site, notes: notes.trim(), images });
      if (!r?.data) throw new Error(r?.message || `Unexpected response: ${JSON.stringify(r).slice(0, 200)}`);
      onResult(r.data, site);
      setMsg({ ok: true, text: `${ui.aiDone(r.tokens_charged)} ${ui.aiOnlyEmpty}` });
    } catch (err) {
      setMsg({ ok: false, text: /402/.test(err.message) ? ui.aiNoTokens : err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section data-tour="brand.ai_fill" className="relative overflow-hidden rounded-2xl border border-[#DC569D]/25 bg-gradient-to-br from-[#DC569D]/15 via-[#1f1a1e] to-[#1a1a1a] p-5">
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#DC569D]/20 blur-3xl" />
      <div className="relative space-y-4">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#DC569D] text-white shadow-[0_0_20px_rgba(220,86,157,0.45)]"><Sparkles size={18} /></span>
          <div>
            <h4 className="text-sm font-semibold text-white">{ui.aiTitle}</h4>
            <p className="mt-0.5 text-[11px] leading-relaxed text-gray-400">{ui.aiHint}</p>
          </div>
        </div>
        <label className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/30 px-3 transition-colors focus-within:border-[#DC569D]">
          <Globe size={16} className="shrink-0 text-gray-500" />
          <span className="sr-only">{ui.aiUrl}</span>
          <input type="text" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder={`${ui.aiUrl} — https://`} className="w-full bg-transparent py-2.5 text-sm text-white placeholder-gray-500 outline-none" />
        </label>
        <textarea rows={2} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={ui.aiNotes} aria-label={ui.aiNotes} className="w-full resize-none rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder-gray-500 outline-none transition-colors focus:border-[#DC569D]" />
        <div className="flex flex-wrap items-center gap-3">
          {images.map((f, idx) => (
            <div key={f.name + idx} className="relative">
              {f.type === "application/pdf"
                ? <div title={f.name} className="flex h-12 w-12 flex-col items-center justify-center rounded-lg text-white/70 ring-1 ring-white/15"><FileText size={16} /><span className="text-[9px]">PDF</span></div>
                : <img src={URL.createObjectURL(f)} alt="" className="h-12 w-12 rounded-lg object-cover ring-1 ring-white/15" />}
              <button type="button" onClick={() => setImages((a) => a.filter((_, j) => j !== idx))} className="absolute -right-2 -top-2 rounded-full bg-[#DC569D] p-1"><X size={10} className="text-white" /></button>
            </div>
          ))}
          <input ref={fileRef} type="file" multiple accept="image/png,image/jpeg,image/webp,application/pdf" hidden onChange={(e) => { setImages((a) => [...a, ...Array.from(e.target.files || [])].slice(0, 4)); e.target.value = ""; }} />
          <button type="button" disabled={busy || images.length >= 4} onClick={() => fileRef.current?.click()} title={ui.aiMax} className="flex h-12 items-center gap-2 rounded-lg border border-dashed border-white/20 px-4 text-sm text-gray-300 transition-colors hover:border-[#DC569D] hover:text-white disabled:opacity-50">
            <ImagePlus className="h-4 w-4" /> {ui.aiImages}
          </button>
          <button type="button" disabled={busy || (!url.trim() && !notes.trim() && !images.length)} onClick={run} className={`${BTN_PRIMARY} ml-auto h-10 shadow-[0_0_20px_rgba(220,86,157,0.3)]`}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {busy ? ui.aiRunning : ui.aiRun}
          </button>
        </div>
        {msg && <p className={`text-xs ${msg.ok ? "text-emerald-400" : "text-red-400"}`}>{msg.text}</p>}
      </div>
    </section>
  );
}

function Field({ field, lang, value, onChange }) {
  const wide = field.type === "area" || field.type === "list";
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <Mono>{field[lang]}</Mono>
      {field.type === "list" && <ListField value={value} onChange={onChange} placeholder={field.hint} />}
      {field.type === "area" && <textarea rows={2} value={value || ""} onChange={(e) => onChange(e.target.value)} className={`${INPUT} mt-1 resize-y`} />}
      {field.type === "text" && <input value={value || ""} onChange={(e) => onChange(e.target.value)} className={`${INPUT} mt-1`} />}
      {field.type === "select" && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {["", ...field.options].map((o) => (
            <button type="button" key={o || "none"} onClick={() => onChange(o)} className={CHIP((value || "") === o)}>
              {o ? (OPTION_LABELS[o]?.[lang === "es" ? 1 : 0] ?? o) : "—"}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Sección plegable del perfil: muestra cuántos campos lleva llenos para que se vea el avance sin abrirla. */
function ProfileSection({ section, lang, profile, setProfile, open }) {
  const filled = section.fields.filter((f) => !isEmpty(profile[f.key])).length;
  const Icon = SECTION_ICONS[section.id] || Building2;
  return (
    <details open={open} className="group rounded-xl border border-white/5 bg-[#202020] open:bg-[#1e1e1e]">
      <summary className="flex cursor-pointer list-none items-center gap-2.5 p-3.5 [&::-webkit-details-marker]:hidden">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#DC569D]/15 text-[#DC569D]"><Icon size={15} /></span>
        <span className="text-sm font-semibold text-white">{section[lang]}</span>
        <span className={`ml-auto font-mono text-[11px] ${filled ? "text-emerald-400" : "text-gray-600"}`}>{filled}/{section.fields.length}</span>
        <ChevronDown size={16} className="text-gray-500 transition-transform group-open:rotate-180" />
      </summary>
      <div className="grid grid-cols-1 gap-4 border-t border-white/5 p-4 sm:grid-cols-2">
        {section.fields.map((field) => (
          <Field key={field.key} field={field} lang={lang} value={profile[field.key]} onChange={setProfile(field.key)} />
        ))}
      </div>
    </details>
  );
}

/** Quita vacíos para no mandar ruido (y no gastar tokens del agente con campos en blanco). */
function cleanPayload(form) {
  const profile = {};
  Object.entries(form.profile).forEach(([k, v]) => {
    if (k === "social_handles") {
      const s = Object.fromEntries(Object.entries(v || {}).filter(([, h]) => h?.trim()));
      if (Object.keys(s).length) profile[k] = s;
    } else if (Array.isArray(v) ? v.length : v?.trim()) profile[k] = v;
  });
  const { extra = [], ...main } = form.colors;
  const colors = Object.fromEntries(Object.entries(main).filter(([, v]) => HEX.test(v)));
  const validExtra = extra.filter((c) => HEX.test(c));
  if (validExtra.length) colors.extra = validExtra;
  return { name: form.name.trim(), logos: form.logos, colors, profile };
}

export default function BrandForm({ brand, onClose, onSaved }) {
  const { locale } = useI18n();
  const lang = locale === "es" ? "es" : "en";
  const i = lang === "es" ? 1 : 0;
  const ui = UI[lang];
  const fileRef = useRef(null);
  const logoKind = useRef("primary"); // ref: el change del input llega después del click que eligió el tipo
  const [form, setForm] = useState({
    name: brand?.name || "",
    logos: brand?.logos || [],
    colors: brand?.colors || {},
    profile: brand?.profile || {},
  });
  const [fillKey, setFillKey] = useState(0); // remonta campos con estado interno (listas) tras rellenar con IA
  const applyAi = (ai, url) => {
    setForm((f) => mergeAi(f, { ...ai, profile: { website: url || undefined, ...ai.profile } }));
    setFillKey((k) => k + 1);
  };
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  const setColor = (k) => (v) => setForm((f) => ({ ...f, colors: { ...f.colors, [k]: v } }));
  const setProfile = (k) => (v) => setForm((f) => ({ ...f, profile: { ...f.profile, [k]: v } }));
  const setSocial = (k) => (e) => setProfile("social_handles")({ ...form.profile.social_handles, [k]: e.target.value });

  const pickLogo = (kind) => { logoKind.current = kind; fileRef.current?.click(); };
  const addLogo = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const url = await uploadImage(file);
      setForm((f) => ({ ...f, logos: [...f.logos, { kind: logoKind.current, url }] }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const payload = cleanPayload(form);
      onSaved(brand ? await updateBrand(brand.id, payload) : await createBrand(payload));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const mainLogo = (form.logos.find((l) => l.kind === "primary") || form.logos[0])?.url;
  const palette = [...COLOR_KEYS.map((k) => form.colors[k]), ...(form.colors.extra || [])].filter((c) => HEX.test(c || ""));
  const canAddLogo = !uploading && form.logos.length < 10;
  const socialCount = SOCIALS.filter((s) => form.profile.social_handles?.[s]?.trim()).length;

  return (
    <Modal onClose={() => !busy && onClose()} wide dismissable={false}>
      <form onSubmit={submit} className="space-y-7">
        {/* Encabezado con vista previa viva: logo + nombre + paleta */}
        <header className="flex items-center gap-4">
          <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl ring-1 ring-white/10" style={{ background: mainLogo ? CHECKER : palette[0] || "#2a2a2a" }}>
            {mainLogo
              ? <img src={mainLogo} alt="" className="h-full w-full object-contain p-1.5" />
              : <span className="text-2xl font-bold text-white/90">{form.name.trim()[0]?.toUpperCase() || "?"}</span>}
          </div>
          <div data-tour="brand.name" className="min-w-0 flex-1">
            <Mono className="!text-[#DC569D]">{brand ? ui.edit : ui.new}</Mono>
            <input
              autoFocus required maxLength={120} value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder={ui.name} aria-label={ui.name}
              className="block w-full border-b border-transparent bg-transparent py-0.5 text-2xl font-semibold text-white placeholder-gray-600 outline-none transition-colors hover:border-white/10 focus:border-[#DC569D]"
            />
            <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-white/5">
              {palette.map((c, idx) => <span key={c + idx} className="flex-1" style={{ background: c }} />)}
            </div>
          </div>
        </header>

        <AiFill ui={ui} onResult={applyAi} />

        <div key={fillKey} className="space-y-7">
          <section data-tour="brand.logos" className="space-y-3">
            <BlockTitle icon={<ImagePlus size={15} />} title={ui.logos} aside={ui.logoHint} />
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={addLogo} />
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {form.logos.map((l, idx) => (
                <div key={l.url + idx} className="group relative">
                  <div className="h-20 rounded-xl ring-1 ring-white/10" style={{ background: CHECKER }}>
                    <img src={l.url} alt={l.kind} className="h-full w-full object-contain p-2" />
                  </div>
                  <Mono className="mt-1.5 block text-center">{LOGO_LABELS[l.kind]?.[i] ?? l.kind}</Mono>
                  <button type="button" onClick={() => setForm((f) => ({ ...f, logos: f.logos.filter((_, j) => j !== idx) }))} className="absolute -right-2 -top-2 rounded-full bg-[#DC569D] p-1 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100">
                    <Trash2 size={10} className="text-white" />
                  </button>
                </div>
              ))}
              {LOGO_KINDS.filter((k) => !form.logos.some((l) => l.kind === k)).map((k) => (
                <button type="button" key={k} disabled={!canAddLogo} onClick={() => pickLogo(k)} className="group text-center disabled:opacity-40">
                  <span className="grid h-20 place-items-center rounded-xl border border-dashed border-white/15 text-gray-500 transition-colors group-hover:border-[#DC569D] group-hover:bg-[#DC569D]/5 group-hover:text-[#DC569D]">
                    {uploading && logoKind.current === k ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
                  </span>
                  <Mono className="mt-1.5 block">{LOGO_LABELS[k][i]}</Mono>
                </button>
              ))}
            </div>
          </section>

          <section data-tour="brand.colors" className="space-y-3">
            <BlockTitle icon={<Palette size={15} />} title={ui.colors} />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {COLOR_KEYS.map((k) => (
                <ColorField key={k} label={COLOR_LABELS[k][i]} value={form.colors[k]} onChange={setColor(k)} />
              ))}
            </div>
            <div>
              <Mono>{ui.extraColors}</Mono>
              <ListField value={form.colors.extra} onChange={setColor("extra")} placeholder="#FFAA00, #00AAFF" />
            </div>
          </section>

          <section data-tour="brand.social" className="space-y-3">
            <BlockTitle icon={<AtSign size={15} />} title={ui.social} aside={`${socialCount}/${SOCIALS.length}`} />
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SOCIALS.map((s) => {
                const Icon = SOCIAL_ICONS[s] || AtSign;
                return (
                  <label key={s} className="flex items-center gap-2.5 rounded-lg border border-gray-700 bg-[#2f2f2f] px-3 transition-colors focus-within:border-[#DC569D] focus-within:ring-1 focus-within:ring-[#DC569D]">
                    <Icon size={15} className="shrink-0 text-gray-400" />
                    <span className="sr-only">{s}</span>
                    <input value={form.profile.social_handles?.[s] || ""} onChange={setSocial(s)} placeholder={`@${s}`} className="w-full bg-transparent py-2 text-sm text-white placeholder-gray-500 outline-none" />
                  </label>
                );
              })}
            </div>
          </section>

          <div data-tour="brand.profile" className="space-y-2.5">
            {SECTIONS.map((s, idx) => (
              <ProfileSection key={s.id} section={s} lang={lang} profile={form.profile} setProfile={setProfile} open={idx === 0} />
            ))}
          </div>
        </div>

        <div className="sticky bottom-0 -mx-6 -mb-6 flex items-center justify-end gap-3 border-t border-white/5 bg-[#1a1a1a]/95 px-6 py-4 backdrop-blur">
          {error && <p className="mr-auto text-sm text-red-400">{error}</p>}
          <button type="button" onClick={onClose} disabled={busy} className={BTN_SECONDARY}>{ui.cancel}</button>
          <button data-tour="brand.save" type="submit" disabled={busy || uploading || !form.name.trim()} className={BTN_PRIMARY}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {ui.save}
          </button>
        </div>
      </form>
    </Modal>
  );
}
