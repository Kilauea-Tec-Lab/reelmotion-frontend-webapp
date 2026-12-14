import { memo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Copy,
  DollarSign,
  Flag,
  FolderInput,
  HelpCircle,
  MessageCircle,
  MousePointerClick,
  Pencil,
  RotateCw,
  Route,
  Sparkles,
} from "lucide-react";
import { useI18n } from "../../i18n/i18n-context";
import { SUPPORT_WHATSAPP_URL } from "../../utils/support";
import GenerationCard from "./generation-card";
import { useTour } from "../../tour/use-tour";

const BTN_PINK = "h-9 px-4 bg-[#DC569D] hover:bg-[#e2659f] text-white text-[13px] font-medium rounded-full shadow-[0_6px_20px_-8px_rgba(220,86,157,0.8)] transition-all active:scale-[0.97] flex items-center gap-2";
const BTN_GRAY = "h-9 px-4 bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-gray-100 text-[13px] font-medium rounded-full transition-all active:scale-[0.97] flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const ICON_BTN = "w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:text-white hover:bg-white/[0.08] transition-colors";

// Avatar del asistente: ancla visual para los mensajes sin caja.
export function AssistantAvatar() {
  return (
    <span className="mt-0.5 w-7 h-7 shrink-0 rounded-full bg-gradient-to-br from-[#DC569D] to-[#7b3fa0] flex items-center justify-center text-white shadow-[0_4px_14px_-4px_rgba(220,86,157,0.7)]">
      <Sparkles size={13} />
    </span>
  );
}
const MAX_EDITOR_MEDIA = 5;

// El bot a veces manda **negritas** de markdown: se pintan como negrita en vez de asteriscos.
// Odd indexes of the split are the captured bold parts.
const withBold = (text) =>
  typeof text === "string"
    ? text.split(/\*\*([^*\n]+)\*\*/g).map((part, i) => (i % 2 ? <strong key={i} className="font-semibold text-white">{part}</strong> : part))
    : text;

// "tour:crear_marca" -> "crear_marca" (solo si el frontend conoce ese id).
function guideId(actions, kind, tour) {
  const hit = actions.find((a) => typeof a === "string" && a.startsWith(kind + ":"));
  const id = hit?.slice(kind.length + 1);
  return id && tour.has(kind, id) ? id : null;
}

/**
 * "Ir al editor": si el mensaje trae imagenes/videos pregunta si abrirlo con esos
 * archivos ya cargados o vacio.
 */
function EditorButton({ attachments }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const media = (attachments || [])
    .filter((a) => (a.file_type === "image" || a.file_type === "video") && /^https:\/\//.test(a.url || ""))
    .slice(0, MAX_EDITOR_MEDIA);

  if (media.length === 0 || !asking) {
    return (
      <button onClick={() => (media.length ? setAsking(true) : navigate("/editor"))} className={BTN_PINK}>
        <Pencil size={14} />
        <span>{t("chat.actions.go-to-editor")}</span>
      </button>
    );
  }

  const withFiles = () => {
    const qs = new URLSearchParams();
    media.forEach((a) => qs.append("media", `${a.file_type}:${a.url}`));
    navigate(`/editor?${qs}`);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-[22px] border border-[#DC569D]/30 bg-[#DC569D]/10 p-1.5">
      <span className="px-2 text-[13px] text-gray-200">{t("chat.actions.editor-ask")}</span>
      <button onClick={withFiles} className={BTN_PINK}>
        <FolderInput size={14} />
        <span>{t("chat.actions.editor-with-files", { n: media.length })}</span>
      </button>
      <button onClick={() => navigate("/editor")} className={BTN_GRAY}>
        <span>{t("chat.actions.editor-empty")}</span>
      </button>
    </div>
  );
}

/**
 * Botones de accion que el agente adjunta al mensaje (msg.actions).
 */
const MessageActions = memo(function MessageActions({
  msg,
  isLast,
  isSending,
  onOpenTokenModal,
  onQuickAction,
}) {
  const { t } = useI18n();
  const tour = useTour();

  if (msg.role !== "assistant") return null;
  if (!Array.isArray(msg.actions) || msg.actions.length === 0) return null;

  const hasEditor = msg.actions.includes("editor");
  const hasTokensSale = msg.actions.includes("tokens_sale");
  const hasHowToUse = msg.actions.includes("how_to_use");
  const hasSupport = msg.actions.includes("support");
  const tourId = guideId(msg.actions, "tour", tour);
  const highlightId = guideId(msg.actions, "highlight", tour);
  // Respuestas rapidas ("reply:Video"): solo en el ultimo mensaje, las viejas ya no aplican.
  const replies = isLast
    ? msg.actions.filter((a) => typeof a === "string" && a.startsWith("reply:")).map((a) => a.slice(6))
    : [];

  if (!hasEditor && !hasTokensSale && !hasHowToUse && !hasSupport && !tourId && !highlightId && !replies.length) return null;

  return (
    <div className="mt-3 flex flex-col gap-2">
    {replies.length > 0 && (
      <div role="group" aria-label={t("chat.quick-replies")} className="flex flex-wrap gap-2">
        {replies.map((label) => (
          <button
            key={label}
            onClick={() => onQuickAction(label)}
            disabled={isSending}
            className="h-9 px-4 rounded-full border border-[#DC569D]/40 bg-[#DC569D]/10 text-[13px] font-medium text-[#F6B8D8] transition-all hover:bg-[#DC569D]/25 hover:text-white active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {label}
          </button>
        ))}
      </div>
    )}
    <div className="flex flex-wrap gap-2 empty:hidden">
      {tourId && (
        <button onClick={() => tour.startTour(tourId)} className={BTN_PINK}>
          <Route size={14} />
          <span>{t("chat.actions.guide-me")}</span>
        </button>
      )}
      {highlightId && (
        <button onClick={() => tour.highlight(highlightId)} className={BTN_GRAY}>
          <MousePointerClick size={14} />
          <span>{t("chat.actions.show-me")}</span>
        </button>
      )}
      {hasEditor && <EditorButton attachments={msg.attachments} />}
      {hasTokensSale && (
        <button
          onClick={onOpenTokenModal}
          className={BTN_PINK}
        >
          <DollarSign size={14} />
          <span>{t("chat.actions.buy-tokens")}</span>
        </button>
      )}
      {hasHowToUse && (
        <button
          onClick={() => tour.startTour("recorrido") || onQuickAction(t("chat.quick.how-to-use-message"))}
          disabled={isSending}
          className={BTN_GRAY}
        >
          <HelpCircle size={14} />
          <span>{t("chat.quick.how-to-use")}</span>
        </button>
      )}
      {hasSupport && (
        <a
          href={SUPPORT_WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="h-9 px-4 bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/30 text-[#5BE38F] text-[13px] font-medium rounded-full transition-all flex items-center gap-2"
        >
          <MessageCircle size={14} />
          <span>{t("chat.actions.whatsapp-support")}</span>
        </a>
      )}
    </div>
    </div>
  );
});

/**
 * Un mensaje del chat con sus adjuntos y generaciones en curso.
 *
 * Estaba escrito dos veces dentro de chat-main (rama "chat existente" y rama
 * "preview"), y las copias ya habian divergido: la segunda habia perdido el
 * boton de reportar y el de editar adjunto.
 *
 * Va en memo y con el hover en estado local a proposito: antes cada tecla en el
 * input y cada paso del mouse por encima de un mensaje re-renderizaban el
 * historial completo, con sus <img> y <video> dentro.
 */
const MessageBubble = memo(function MessageBubble({
  msg,
  isLast = false,
  pendingGenerations,
  isSending,
  onOpenAttachment,
  onEditAttachment,
  onCopy,
  onResend,
  onReport,
  onOpenTokenModal,
  onQuickAction,
}) {
  const { t } = useI18n();
  const [isHovered, setIsHovered] = useState(false);

  const isUser = msg.role === "user";
  const generations = pendingGenerations.filter(
    (g) => g.chat_message_id === msg.id,
  );

  const media = (msg.attachments || []).filter((a) => ["image", "video", "audio"].includes(a.file_type));
  const thumb = "h-36 w-auto rounded-2xl border border-white/10 object-cover";

  return (
    <div
      className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {!isUser && <AssistantAvatar />}
      <div className={`flex flex-col gap-2 min-w-0 ${isUser ? "items-end max-w-[85%] md:max-w-[75%]" : "items-start flex-1"}`}>
        {media.length > 0 && (
          <div className={`flex flex-wrap gap-2 ${isUser ? "justify-end" : ""}`}>
            {media.map((attachment) => (
              <div
                key={attachment.id ?? attachment.url}
                className="group/att relative cursor-pointer"
                onClick={() => onOpenAttachment(attachment)}
              >
                {attachment.file_type !== "audio" && (
                  <button
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onEditAttachment(attachment);
                    }}
                    className="absolute top-2 right-2 z-10 h-7 px-2.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white text-[12px] font-medium flex items-center gap-1 md:opacity-0 md:group-hover/att:opacity-100 hover:bg-[#DC569D] transition-all"
                  >
                    <Pencil size={11} />
                    {t("shell.edit")}
                  </button>
                )}
                {attachment.file_type === "image" ? (
                  <img
                    src={attachment.thumbnail_url || attachment.url}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className={thumb}
                  />
                ) : attachment.file_type === "video" ? (
                  // Con thumbnail se pinta una imagen: antes cada video del
                  // historial se descargaba y decodificaba con autoPlay loop.
                  attachment.thumbnail_url ? (
                    <img src={attachment.thumbnail_url} alt="" loading="lazy" decoding="async" className={thumb} />
                  ) : (
                    // #t=0.1 pinta ese frame en vez de un cuadro negro (fallback sin thumbnail).
                    <video src={`${attachment.url}#t=0.1`} className={thumb} preload="metadata" muted playsInline />
                  )
                ) : (
                  <div
                    className="flex items-center rounded-2xl border border-white/10 bg-white/[0.04] p-2 min-w-[260px] cursor-default"
                    onClick={(ev) => ev.stopPropagation()}
                  >
                    <audio src={attachment.url} controls className="w-full h-10" />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {(msg.content || !isUser) && (
          <div
            className={
              isUser
                ? "rounded-[22px] rounded-br-md px-4 py-2.5 bg-[#DC569D]/20 border border-[#DC569D]/30 text-white text-[15px] leading-relaxed"
                : "pt-0.5 text-gray-100 text-[15px] leading-relaxed"
            }
          >
            <p className="whitespace-pre-wrap break-words">{isUser ? msg.content : withBold(msg.content)}</p>
            <MessageActions
              msg={msg}
              isLast={isLast}
              isSending={isSending}
              onOpenTokenModal={onOpenTokenModal}
              onQuickAction={onQuickAction}
            />
          </div>
        )}

        {/* Acciones: siempre visibles en móvil, al pasar el mouse en escritorio */}
        <div className={`flex gap-0.5 -my-1 transition-opacity ${isHovered ? "md:opacity-100" : "md:opacity-0"}`}>
          <button onClick={() => onCopy(msg)} className={ICON_BTN} title={t("chat.copy-clipboard")} aria-label={t("chat.copy-clipboard")}>
            <Copy size={14} />
          </button>
          <button onClick={() => onResend(msg)} className={ICON_BTN} title={t("shell.resend")} aria-label={t("shell.resend")}>
            <RotateCw size={14} />
          </button>
          {!isUser && (
            <button onClick={() => onReport(msg.id)} className={ICON_BTN} title={t("chat.report-tooltip")} aria-label={t("chat.report-tooltip")}>
              <Flag size={14} />
            </button>
          )}
        </div>

        {generations.map((g) => (
          <GenerationCard
            key={g.generation_id}
            mediaType={g.media_type}
            provider={g.provider}
            model={g.model}
            status={g.status}
            progress={g.progress}
            error={g.error}
          />
        ))}
      </div>
    </div>
  );
});

export default MessageBubble;
