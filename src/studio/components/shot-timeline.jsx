import { Plus } from "lucide-react";
import { useI18n } from "../../i18n/i18n-context";
import ShotCard from "./shot-card";
import { Mono } from "./ui";

// Conector entre dos tomas: muestra cómo se encadena la de la derecha con la anterior.
const CHAIN_GLYPH = {
  none: "·",
  last_frame: "→",
  extend: "⟶",
  keyframes: "→",
};

function Connector({ mode }) {
  const active = mode && mode !== "none";
  return (
    <div className="flex flex-col items-center justify-center w-12 shrink-0 h-36">
      <div className={`w-full h-px ${active ? "bg-gradient-to-r from-[#DC569D]/20 via-[#DC569D]/80 to-[#DC569D]/20" : "bg-white/[0.08]"}`} />
      <Mono className={`mt-1 text-center leading-tight ${active ? "text-[#DC569D]" : ""}`}>
        <span className="block text-sm">{CHAIN_GLYPH[mode] || "·"}</span>
        {active ? (mode === "keyframes" ? "last frame" : mode.replace("_", " ")) : ""}
      </Mono>
    </div>
  );
}

export default function ShotTimeline({ shots, generatingIds, onAdd, onGenerate, onContinue, onExtend, onEditVideo, onEdit, onPreview, onDelete, onMove }) {
  const { t } = useI18n();

  return (
    <div className="flex-1 min-h-0 overflow-x-auto overflow-y-hidden">
      <div className="flex items-start gap-0 p-5 md:p-8 min-w-max">
        {shots.map((shot, i) => (
          <div key={shot.id} className="flex items-start">
            {i > 0 && <Connector mode={shot.chain_mode} />}
            <ShotCard
              shot={shot}
              isFirst={i === 0}
              isLast={i === shots.length - 1}
              generating={generatingIds.has(shot.id)}
              onGenerate={onGenerate}
              onContinue={onContinue}
              onExtend={onExtend}
              onEditVideo={onEditVideo}
              onEdit={onEdit}
              onPreview={onPreview}
              onDelete={onDelete}
              onMove={onMove}
            />
          </div>
        ))}
        {shots.length > 0 && <Connector mode="none" />}
        <button
          data-tour="studio.add_shot"
          onClick={onAdd}
          className="group w-64 shrink-0 h-[280px] rounded-[20px] border border-dashed border-white/15 bg-white/[0.015] hover:border-[#DC569D]/60 hover:bg-[#DC569D]/[0.04] flex flex-col items-center justify-center gap-3 text-gray-400 hover:text-white transition-all"
        >
          <span className="w-12 h-12 rounded-full bg-[#DC569D]/15 text-[#F08BC0] flex items-center justify-center group-hover:scale-110 group-hover:bg-[#DC569D] group-hover:text-white transition-all">
            <Plus className="h-5 w-5" />
          </span>
          <span className="text-[15px] font-medium">{t("studio.add-shot")}</span>
          {shots.length > 0 && <Mono>{t("studio.add-shot-hint")}</Mono>}
        </button>
      </div>
    </div>
  );
}
