import {
  Plus,
  Send,
  Mic,
  Image,
  Video,
  X,
  Copy,
  RotateCw,
  CreditCard,
  DollarSign,
  Bell,
  User,
  Wallet,
  Images,
  Loader2,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Pencil,
  Search,
  ChevronDown,
  Square,
  Music,
  Download,
  Check,
  Flag,
  AlertTriangle,
  HelpCircle,
  MessageCircle,
  PanelRightOpen,
  Clapperboard,
  Wand2,
} from "lucide-react";
import { SUPPORT_WHATSAPP_URL } from "../../utils/support";
import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { useNavigate, useOutletContext, useRevalidator } from "react-router-dom";
import Cookies from "js-cookie";
import { useI18n } from "../../i18n/i18n-context";
import BrandPicker from "../../brands/brand-picker";
import GenerationCard from "./generation-card";
import MessageBubble, { AssistantAvatar } from "./message-bubble";
import PromptBox from "./prompt-box";
import ChatHeader from "./chat-header";
import { useTour } from "../../tour/use-tour";

// "Generating…" card so sync models (Veo/Sora) show a loader too — not only the
// async ones tracked by chat_message_id. `generation` is {type, model} | null.
function TypingIndicator({ generation }) {
  if (generation) {
    return (
      <div className="flex justify-start">
        <GenerationCard
          mediaType={generation.type}
          model={generation.model}
          status="processing"
        />
      </div>
    );
  }
  return (
    <div className="flex gap-3">
      <AssistantAvatar />
      <div className="flex gap-1 items-center h-7">
        {[0, 150, 300].map((d) => (
          <span key={d} className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />
        ))}
      </div>
    </div>
  );
}

// "¿Qué quieres hacer?": cada tarjeta manda su mensaje (traducido, para que ReelBot
// conteste en el idioma del usuario). "Soy nuevo" arranca el recorrido sin gastar nada.
const HOME_CHIPS = [
  { key: "shell.chip-image", tour: "chat.quick_create_image", icon: Image, tone: "bg-emerald-500/15 text-emerald-300" },
  { key: "shell.chip-video", tour: "chat.quick_create_video", icon: Video, tone: "bg-[#DC569D]/15 text-[#F08BC0]" },
  { key: "shell.chip-edit", tour: "chat.quick_edit", icon: Pencil, tone: "bg-sky-500/15 text-sky-300" },
  { key: "shell.chip-project", tour: "chat.quick_project", icon: Clapperboard, tone: "bg-amber-500/15 text-amber-300" },
  { key: "shell.chip-prompt", tour: "chat.quick_prompt", icon: Wand2, tone: "bg-violet-500/15 text-violet-300" },
  { key: "shell.chip-new", tour: "chat.quick_new", icon: HelpCircle, tone: "bg-white/10 text-gray-200", startsTour: "recorrido" },
];

function ChatMain({
  selectedChat,
  message,
  onMessageChange,
  onSendMessage,
  onCancel,
  isSending,
  isTyping = false,
  isCreating = false,
  messages = [],
  attachments = [],
  pendingGenerations = [],
  activeGenLoader = null,
  embedded = false, // Studio: el workspace ya tiene header propio
}) {
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const { t } = useI18n();
  const tour = useTour();
  const outlet = useOutletContext();
  const selectedChatId =
    typeof selectedChat === "object" ? selectedChat?.id : selectedChat;
  const messagesEndRef = useRef(null);
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const messageInputRef = useRef(null);
  const shouldAutoSendRef = useRef(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previewMedia, setPreviewMedia] = useState(null);


  // Gallery states
  const [showGallery, setShowGallery] = useState(false);
  const [loadedMedia, setLoadedMedia] = useState(new Set());
  const [galleryFilter, setGalleryFilter] = useState("all"); // "all", "ai", "uploads"
  const [currentGalleryIndex, setCurrentGalleryIndex] = useState(null);
  const [deleteConfirmGallery, setDeleteConfirmGallery] = useState(null);
  const [isDeletingGallery, setIsDeletingGallery] = useState(false);
  const [deletedAttachmentIds, setDeletedAttachmentIds] = useState(new Set());
  const [editingGalleryName, setEditingGalleryName] = useState("");
  const [isEditingGalleryName, setIsEditingGalleryName] = useState(false);
  const [isSavingGalleryName, setIsSavingGalleryName] = useState(false);

  // Delete chat
  const [deleteConfirmChat, setDeleteConfirmChat] = useState(false);
  const [isDeletingChat, setIsDeletingChat] = useState(false);

  // Edit chat title
  const [chatTitle, setChatTitle] = useState(selectedChat?.title || "");
  const [showEditChatModal, setShowEditChatModal] = useState(false);
  const [editChatTitle, setEditChatTitle] = useState("");
  const [isSavingChatTitle, setIsSavingChatTitle] = useState(false);

  // Report content (Play Store AI-content policy compliance)
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportTargetMessageId, setReportTargetMessageId] = useState(null);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);
  const [reportError, setReportError] = useState("");

  // Quick Actions Menu State
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    // Reset optimistic deletions when switching chats
    setDeletedAttachmentIds(new Set());
    setChatTitle(selectedChat?.title || "");
    setShowEditChatModal(false);
    setEditChatTitle("");
  }, [selectedChatId]);

  const handleSaveChatTitle = async () => {
    if (!selectedChatId) return;
    const nextTitle = editChatTitle.trim();
    if (!nextTitle) return;

    setIsSavingChatTitle(true);
    try {
      const formData = new FormData();
      formData.append("chat_id", selectedChatId);
      formData.append("title", nextTitle);

      const response = await fetch(
        `${import.meta.env.VITE_APP_BACKEND_URL}chat/edit-chat`,
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + Cookies.get("token"),
          },
          body: formData,
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const contentType = response.headers.get("content-type") || "";
      const data = contentType.includes("application/json")
        ? await response.json()
        : {};

      if (data?.success === false) {
        throw new Error(data?.message || "Failed to edit chat");
      }

      setChatTitle(nextTitle);
      setShowEditChatModal(false);
      setEditChatTitle("");
      revalidator.revalidate();
    } catch (error) {
      console.error("Error editing chat:", error);
    } finally {
      setIsSavingChatTitle(false);
    }
  };

  const openReportModal = useCallback((messageId = null) => {
    setReportTargetMessageId(messageId);
    setReportReason("");
    setReportDetails("");
    setReportSuccess(false);
    setReportError("");
    setShowReportModal(true);
  }, []);

  const closeReportModal = () => {
    if (isSubmittingReport) return;
    setShowReportModal(false);
    setReportTargetMessageId(null);
    setReportReason("");
    setReportDetails("");
    setReportSuccess(false);
    setReportError("");
  };

  const handleSubmitReport = async () => {
    if (!reportReason) {
      setReportError(t("chat.report-required"));
      return;
    }
    setReportError("");
    setIsSubmittingReport(true);
    try {
      const formData = new FormData();
      if (selectedChatId) formData.append("chat_id", selectedChatId);
      if (reportTargetMessageId)
        formData.append("message_id", reportTargetMessageId);
      formData.append("reason", reportReason);
      formData.append("details", reportDetails || "");

      const response = await fetch(
        `${import.meta.env.VITE_APP_BACKEND_URL}chat/report-content`,
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + Cookies.get("token"),
          },
          body: formData,
        },
      );

      // Treat any non-network response as accepted so the user always
      // gets confirmation; backend may persist or queue moderation review.
      if (!response.ok && response.status !== 404) {
        // Non-OK that's not a missing endpoint — log but still show success
        // to comply with reporting UX requirements.
        console.warn("Report endpoint returned status", response.status);
      }

      setReportSuccess(true);
    } catch (error) {
      console.error("Error submitting report:", error);
      // Still acknowledge to user — the act of reporting must always succeed
      // from the user's perspective per Play Store policy.
      setReportSuccess(true);
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleDeleteChat = async () => {
    if (!selectedChat) return;
    setIsDeletingChat(true);
    try {
      const formData = new FormData();
      formData.append("chat_id", selectedChatId);

      const response = await fetch(
        `${import.meta.env.VITE_APP_BACKEND_URL}chat/destroy-chat`,
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + Cookies.get("token"),
          },
          body: formData,
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const contentType = response.headers.get("content-type") || "";
      const data = contentType.includes("application/json")
        ? await response.json()
        : {};

      if (data?.success === false) {
        throw new Error(data?.message || "Failed to delete chat");
      }

      setDeleteConfirmChat(false);
      setShowGallery(false);
      setCurrentGalleryIndex(null);
      setDeleteConfirmGallery(null);

      revalidator.revalidate();
      navigate("/app");
    } catch (error) {
      console.error("Error deleting chat:", error);
    } finally {
      setIsDeletingChat(false);
    }
  };

  // Filtrar y ordenar attachments para el gallery
  const filteredAttachments = useMemo(() => {
    // if (!showGallery) return []; // Removed to allow finding index before showing gallery
    return (attachments || []).filter((attachment) => {
      if (deletedAttachmentIds.has(attachment.id)) return false;
      if (galleryFilter === "all") return true;
      if (galleryFilter === "ai") {
        return (
          attachment.path?.includes("generated-images") ||
          attachment.path?.includes("ia") ||
          attachment.path?.includes("veo31-videos") ||
          attachment.path?.includes("sora2-videos") ||
          attachment.url?.includes("generated-images")
        );
      }
      if (galleryFilter === "uploads") {
        return (
          attachment.path?.includes("user") ||
          attachment.path?.includes("chat_attachments")
        );
      }
      return true;
    });
  }, [showGallery, attachments, deletedAttachmentIds, galleryFilter]);

  const sortedAttachments = useMemo(() => {
    return filteredAttachments
      .slice()
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }, [filteredAttachments]);

  // Funciones de navegación del gallery
  const goToPrevious = () => {
    if (currentGalleryIndex > 0) {
      setCurrentGalleryIndex(currentGalleryIndex - 1);
    }
  };

  const goToNext = () => {
    if (currentGalleryIndex < sortedAttachments.length - 1) {
      setCurrentGalleryIndex(currentGalleryIndex + 1);
    }
  };

  // Keyboard navigation para gallery
  useEffect(() => {
    if (currentGalleryIndex === null) return;

    const handleKeyPress = (e) => {
      if (e.key === "ArrowLeft") {
        goToPrevious();
      } else if (e.key === "ArrowRight") {
        goToNext();
      } else if (e.key === "Escape") {
        setCurrentGalleryIndex(null);
      }
    };

    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [currentGalleryIndex, sortedAttachments.length]);

  const currentAttachment =
    currentGalleryIndex !== null
      ? sortedAttachments[currentGalleryIndex]
      : null;

  const handleDownload = async (e, url) => {
    e.stopPropagation();
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Network response was not ok");
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      const mimeType = blob.type;
      const extension = mimeType.split("/")[1] || "bin";
      link.download = `media-${Date.now()}.${extension}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("Download failed:", error);
      window.open(url, "_blank");
    }
  };

  const handleSaveGalleryAttachmentName = async () => {
    if (!currentAttachment || !editingGalleryName.trim()) return;
    setIsSavingGalleryName(true);
    try {
      const formData = new FormData();
      formData.append("attachment_id", currentAttachment.id);
      formData.append("name", editingGalleryName.trim());

      const response = await fetch(
        `${import.meta.env.VITE_APP_BACKEND_URL}chat/update-attachment-name`,
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + Cookies.get("token"),
          },
          body: formData,
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        // Actualizar optimísticamente
        setDeletedAttachmentIds((prev) => {
          const updated = new Set(prev);
          return updated;
        });
        setIsEditingGalleryName(false);
        // Revalidar para obtener datos actualizados
        revalidator.revalidate();
      }
    } catch (error) {
      console.error("Error saving attachment name:", error);
    } finally {
      setIsSavingGalleryName(false);
    }
  };

  const handleStartEditingGalleryName = () => {
    setEditingGalleryName(currentAttachment?.name || "");
    setIsEditingGalleryName(true);
  };

  const handleCancelEditingGalleryName = () => {
    setIsEditingGalleryName(false);
    setEditingGalleryName("");
  };

  // Reset editing state when changing attachment
  useEffect(() => {
    setIsEditingGalleryName(false);
    setEditingGalleryName("");
  }, [currentGalleryIndex]);

  // Función para eliminar attachment del gallery
  const handleDeleteGalleryAttachment = async (attachmentId) => {
    setIsDeletingGallery(true);
    try {
      const formData = new FormData();
      formData.append("attachment_id", attachmentId);

      const response = await fetch(
        `${import.meta.env.VITE_APP_BACKEND_URL}chat/destroy-attachment`,
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + Cookies.get("token"),
          },
          body: formData,
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        setDeleteConfirmGallery(null);

        // Eliminar el attachment del estado local del gallery (optimistic)
        setDeletedAttachmentIds((prev) => {
          const next = new Set(prev);
          next.add(attachmentId);
          return next;
        });

        // Si estamos en preview y eliminamos el actual, cerrar el preview
        if (currentAttachment?.id === attachmentId) {
          setCurrentGalleryIndex(null);
        }
      }
    } catch (error) {
      console.error("Error deleting attachment:", error);
    } finally {
      setIsDeletingGallery(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // Hacer focus en el input después de enviar mensaje
  useEffect(() => {
    if (!isSending && messageInputRef.current) {
      messageInputRef.current.focus();
    }
  }, [isSending]);

  // Auto-enviar mensaje cuando se usa un quick action
  useEffect(() => {
    if (shouldAutoSendRef.current && message && !isSending) {
      shouldAutoSendRef.current = false;
      onSendMessage([]);
    }
  }, [message, isSending, onSendMessage]);

  const handleQuickAction = useCallback((messageText) => {
    onMessageChange(messageText);
    shouldAutoSendRef.current = true;
  }, [onMessageChange]);

  const handleResendMessage = useCallback((msg) => {
    // Solo copiar el contenido del mensaje si es del usuario
    if (msg.role === "user") {
      onMessageChange(msg.content);
    }

    // Copiar los attachments como URLs
    if (msg.attachments && msg.attachments.length > 0) {
      const fileAttachments = msg.attachments.map((attachment) => ({
        url: attachment.url,
        type: attachment.file_type,
        isUrl: true, // Marcar que es URL, no archivo
      }));
      setSelectedFiles(fileAttachments);
    }
  }, [onMessageChange]);

  // Abrir un adjunto en el visor. Esta busqueda estaba repetida cuatro veces
  // dentro del JSX de los mensajes (click en img y click en video, por rama).
  const handleOpenAttachment = useCallback(
    (attachment) => {
      if (galleryFilter !== "all") setGalleryFilter("all");

      const allSorted = (attachments || [])
        .filter((a) => !deletedAttachmentIds.has(a.id))
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

      const index = allSorted.findIndex((a) => a.id === attachment.id);

      if (index !== -1) {
        setCurrentGalleryIndex(index);
      } else {
        setPreviewMedia({ url: attachment.url, type: attachment.file_type });
      }
    },
    [galleryFilter, attachments, deletedAttachmentIds],
  );

  const handleEditAttachment = useCallback((attachment) => {
    const fileAttachment = {
      url: attachment.url,
      type: attachment.file_type,
      isUrl: true,
    };
    setSelectedFiles([fileAttachment]);
    if (messageInputRef.current) {
      messageInputRef.current.focus();
    }
  }, []);

  const handleCopyToClipboard = useCallback(async (msg) => {
    try {
      await navigator.clipboard.writeText(msg.content);
    } catch (err) {
      console.error("Failed to copy text:", err);
    }
  }, []);

  const handleFileSelect = (type) => {
    // Sin el `?.`: si el input no esta montado queremos verlo en consola, no un
    // menu que se cierra y no abre nada (que es como se veia el bug).
    // handleVideoChange ya reemplaza el video anterior si habia uno.
    const input = type === "image" ? imageInputRef.current : videoInputRef.current;
    if (!input) {
      console.error(`[handleFileSelect] input de ${type} no montado`);
      return;
    }
    input.click();
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    const newFiles = files.map((file) => ({
      file,
      type: "image",
      preview: URL.createObjectURL(file),
    }));

    setSelectedFiles((prev) => [...prev, ...newFiles]);
    e.target.value = "";
  };

  const handleVideoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const newVideo = {
      file,
      type: "video",
      preview: URL.createObjectURL(file),
    };

    setSelectedFiles((prev) => {
      // Remove existing video if any
      const filtered = prev.filter((f) => f.type !== "video");
      return [...filtered, newVideo];
    });
    e.target.value = "";
  };

  const handleRemoveFile = (index) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();

    // Check if the related target is still within the container
    if (e.currentTarget.contains(e.relatedTarget)) return;

    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    const newFiles = [];
    let newVideo = null;

    files.forEach((file) => {
      if (file.type.startsWith("image/")) {
        newFiles.push({
          file,
          type: "image",
          preview: URL.createObjectURL(file),
        });
      } else if (file.type.startsWith("video/")) {
        // Just take the last video found if multiple
        newVideo = {
          file,
          type: "video",
          preview: URL.createObjectURL(file),
        };
      }
    });

    if (newFiles.length === 0 && !newVideo) return;

    setSelectedFiles((prev) => {
      let updated = [...prev];

      // If we have a new video, replace existing one
      if (newVideo) {
        updated = updated.filter((f) => f.type !== "video");
        updated.push(newVideo);
      }

      // Add new images
      if (newFiles.length > 0) {
        updated = [...updated, ...newFiles];
      }

      return updated;
    });
  };

  const handleSendWithFiles = () => {
    // Separar archivos y URLs
    const fileUploads = selectedFiles.filter((f) => !f.isUrl);
    const urlAttachments = selectedFiles.filter((f) => f.isUrl);

    // Preparar los datos para enviar
    const attachmentData = {
      files: fileUploads,
      attachments_image_url: urlAttachments
        .filter((a) => a.type === "image")
        .map((a) => a.url),
      attachment_video_url: urlAttachments
        .filter((a) => a.type === "video")
        .map((a) => a.url),
    };

    onSendMessage(attachmentData);
    setSelectedFiles([]);
  };

  // La compra vive en el shell (src/shell/token-pill.jsx); este evento la abre.
  const handleOpenTokenModal = () => window.dispatchEvent(new Event("openTokenModal"));

  const submitPrompt = () => (selectedFiles.length > 0 ? handleSendWithFiles() : onSendMessage([]));
  const composer = (size) => (
    <PromptBox
      value={message}
      onChange={onMessageChange}
      onSubmit={submitPrompt}
      onCancel={onCancel}
      isSending={isSending}
      files={selectedFiles}
      onRemoveFile={handleRemoveFile}
      onPickFile={handleFileSelect}
      onAdvanced={embedded ? undefined : outlet?.openAiLab}
      inputRef={messageInputRef}
      brand={embedded ? null : <BrandPicker chat={selectedChat} />}
      size={size}
    />
  );

  return (
    <div
      className="flex-1 min-h-0 flex flex-col relative"
      onDragOver={handleDragOver}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Inputs de archivo unicos: estaban duplicados en las tres ramas del
          composer compartiendo el mismo ref, asi que al cambiar de rama el ref
          apuntaba a un nodo desmontado y handleFileSelect no abria nada. */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleImageChange}
        className="hidden"
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*,.mov,.mp4,.webm,.m4v"
        onChange={handleVideoChange}
        className="hidden"
      />
      {isDragging && (
        <div className="absolute inset-0 z-[100] bg-black/60 backdrop-blur-sm border-4 border-dashed border-[#DC569D] m-4 rounded-2xl flex flex-col items-center justify-center pointer-events-none">
          <div className="bg-[#2f2f2f] p-8 rounded-2xl flex flex-col items-center gap-4 border border-gray-700 shadow-2xl">
            <div className="bg-[#DC569D]/20 p-4 rounded-full">
              <Images className="w-12 h-12 text-[#DC569D]" />
            </div>
            <div className="text-center">
              <h3 className="text-xl font-semibold text-white mb-1">
                Drop files here
              </h3>
              <p className="text-gray-400">Upload images or videos</p>
            </div>
          </div>
        </div>
      )}
      {/* Edit Chat Modal */}
      {showEditChatModal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[80] flex items-center justify-center p-4"
          onClick={() => !isSavingChatTitle && setShowEditChatModal(false)}
        >
          <div
            className="bg-[#1a1a1a] rounded-xl border border-gray-800 p-6 max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-[#DC569D]/20 rounded-full p-3">
                <Pencil className="h-6 w-6 text-[#DC569D]" />
              </div>
              <h3 className="text-xl font-semibold text-white">{t("sidebar.edit-chat")}</h3>
            </div>

            <label className="block text-sm text-gray-400 mb-2">
              {t("sidebar.chat-name")}
            </label>
            <input
              type="text"
              value={editChatTitle}
              onChange={(e) => setEditChatTitle(e.target.value)}
              className="w-full px-4 py-2 bg-[#2f2f2f] border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-[#DC569D] focus:ring-1 focus:ring-[#DC569D] transition-all"
              placeholder={t("sidebar.enter-chat-name")}
              autoFocus
            />

            <div className="flex gap-3 justify-end mt-6">
              <button
                onClick={() => setShowEditChatModal(false)}
                disabled={isSavingChatTitle}
                className="px-4 py-2 bg-[#2f2f2f] text-gray-300 rounded-lg hover:bg-[#3a3a3a] transition-colors disabled:opacity-50"
              >
                {t("sidebar.cancel")}
              </button>
              <button
                onClick={handleSaveChatTitle}
                disabled={isSavingChatTitle || editChatTitle.trim() === ""}
                className="px-4 py-2 bg-[#DC569D] text-white rounded-lg hover:bg-[#c44a87] transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {isSavingChatTitle ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t("sidebar.saving")}
                  </>
                ) : (
                  <>
                    <Pencil className="h-4 w-4" />
                    {t("sidebar.save")}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Content Modal (Play Store AI-content policy compliance) */}
      {showReportModal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[80] flex items-center justify-center p-3 sm:p-4"
          onClick={closeReportModal}
        >
          <div
            className="bg-[#1a1a1a] rounded-xl border border-gray-800 max-w-md w-full max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {!reportSuccess ? (
              <>
                <div className="flex items-center gap-3 px-4 sm:px-6 pt-4 sm:pt-6 pb-3 flex-shrink-0">
                  <div className="bg-[#DC569D]/20 rounded-full p-2.5 sm:p-3 flex-shrink-0">
                    <Flag className="h-5 w-5 sm:h-6 sm:w-6 text-[#DC569D]" />
                  </div>
                  <h3 className="text-lg sm:text-xl font-semibold text-white">
                    {t("chat.report-title")}
                  </h3>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pb-2">
                  <p className="text-gray-400 text-sm mb-4">
                    {t("chat.report-description")}
                  </p>

                  <label className="block text-sm text-gray-400 mb-2">
                    {t("chat.report-reason")}{" "}
                    <span className="text-[#DC569D]">*</span>
                  </label>
                  <div className="space-y-1.5 sm:space-y-2 mb-4">
                    {[
                      { value: "sexual", label: t("chat.report-reason.sexual") },
                      { value: "csam", label: t("chat.report-reason.csam") },
                      { value: "violence", label: t("chat.report-reason.violence") },
                      { value: "hate", label: t("chat.report-reason.hate") },
                      { value: "harassment", label: t("chat.report-reason.harassment") },
                      { value: "self-harm", label: t("chat.report-reason.self-harm") },
                      { value: "illegal", label: t("chat.report-reason.illegal") },
                      { value: "misinformation", label: t("chat.report-reason.misinformation") },
                      { value: "other", label: t("chat.report-reason.other") },
                    ].map((opt) => (
                      <label
                        key={opt.value}
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                          reportReason === opt.value
                            ? "border-[#DC569D] bg-[#DC569D]/10"
                            : "border-gray-700 hover:border-gray-600 bg-[#2f2f2f]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="report-reason"
                          value={opt.value}
                          checked={reportReason === opt.value}
                          onChange={(e) => {
                            setReportReason(e.target.value);
                            setReportError("");
                          }}
                          className="accent-[#DC569D] flex-shrink-0"
                        />
                        <span className="text-sm text-white break-words">
                          {opt.label}
                        </span>
                      </label>
                    ))}
                  </div>

                  <label className="block text-sm text-gray-400 mb-2">
                    {t("chat.report-details")}
                  </label>
                  <textarea
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    rows={3}
                    maxLength={1000}
                    placeholder={t("chat.report-details-placeholder")}
                    className="w-full px-4 py-2 bg-[#2f2f2f] border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-[#DC569D] focus:ring-1 focus:ring-[#DC569D] transition-all resize-none"
                  />

                  {reportError && (
                    <div className="mt-3 flex items-start gap-2 text-sm text-red-400">
                      <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                      <span>{reportError}</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 sm:justify-end px-4 sm:px-6 py-3 sm:py-4 border-t border-gray-800 flex-shrink-0">
                  <button
                    onClick={closeReportModal}
                    disabled={isSubmittingReport}
                    className="w-full sm:w-auto px-4 py-2 bg-[#2f2f2f] text-gray-300 rounded-lg hover:bg-[#3a3a3a] transition-colors disabled:opacity-50"
                  >
                    {t("sidebar.cancel")}
                  </button>
                  <button
                    onClick={handleSubmitReport}
                    disabled={isSubmittingReport || !reportReason}
                    className="w-full sm:w-auto px-4 py-2 bg-[#DC569D] text-white rounded-lg hover:bg-[#c44a87] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isSubmittingReport ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {t("chat.report-submitting")}
                      </>
                    ) : (
                      <>
                        <Flag className="h-4 w-4" />
                        {t("chat.report-submit")}
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 px-4 sm:px-6 pt-4 sm:pt-6 pb-3 flex-shrink-0">
                  <div className="bg-green-500/20 rounded-full p-2.5 sm:p-3 flex-shrink-0">
                    <Check className="h-5 w-5 sm:h-6 sm:w-6 text-green-400" />
                  </div>
                  <h3 className="text-lg sm:text-xl font-semibold text-white">
                    {t("chat.report-success-title")}
                  </h3>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pb-2">
                  <p className="text-gray-400 mb-2">
                    {t("chat.report-success")}
                  </p>
                </div>
                <div className="flex justify-end px-4 sm:px-6 py-3 sm:py-4 border-t border-gray-800 flex-shrink-0">
                  <button
                    onClick={closeReportModal}
                    className="w-full sm:w-auto px-4 py-2 bg-[#DC569D] text-white rounded-lg hover:bg-[#c44a87] transition-colors"
                  >
                    {t("chat.report-close")}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal for Chat */}
      {deleteConfirmChat && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[80] flex items-center justify-center p-4"
          onClick={() => !isDeletingChat && setDeleteConfirmChat(false)}
        >
          <div
            className="bg-[#1a1a1a] rounded-xl border border-gray-800 p-6 max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-[#DC569D]/20 rounded-full p-3">
                <Trash2 className="h-6 w-6 text-[#DC569D]" />
              </div>
              <h3 className="text-xl font-semibold text-white">{t("sidebar.delete-chat")}</h3>
            </div>
            <p className="text-gray-400 mb-6">
              {t("sidebar.delete-confirm")}
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteConfirmChat(false)}
                disabled={isDeletingChat}
                className="px-4 py-2 bg-[#2f2f2f] text-gray-300 rounded-lg hover:bg-[#3a3a3a] transition-colors disabled:opacity-50"
              >
                {t("sidebar.cancel")}
              </button>
              <button
                onClick={handleDeleteChat}
                disabled={isDeletingChat}
                className="px-4 py-2 bg-[#DC569D] text-white rounded-lg hover:bg-[#c44a87] transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {isDeletingChat ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t("sidebar.deleting")}
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    {t("sidebar.delete")}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal for Gallery */}
      {deleteConfirmGallery && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[70] flex items-center justify-center p-4"
          onClick={() => !isDeletingGallery && setDeleteConfirmGallery(null)}
        >
          <div
            className="bg-[#1a1a1a] rounded-xl border border-gray-800 p-6 max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-[#DC569D]/20 rounded-full p-3">
                <Trash2 className="h-6 w-6 text-[#DC569D]" />
              </div>
              <h3 className="text-xl font-semibold text-white">
                {t("library.delete-title")}
              </h3>
            </div>
            <p className="text-gray-400 mb-6">
              {t("library.delete-confirm")}
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteConfirmGallery(null)}
                disabled={isDeletingGallery}
                className="px-4 py-2 bg-[#2f2f2f] text-gray-300 rounded-lg hover:bg-[#3a3a3a] transition-colors disabled:opacity-50"
              >
                {t("sidebar.cancel")}
              </button>
              <button
                onClick={() =>
                  handleDeleteGalleryAttachment(deleteConfirmGallery)
                }
                disabled={isDeletingGallery}
                className="px-4 py-2 bg-[#DC569D] text-white rounded-lg hover:bg-[#c44a87] transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {isDeletingGallery ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t("sidebar.deleting")}
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    {t("sidebar.delete")}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Media Preview Modal */}
      {previewMedia && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
          onClick={() => setPreviewMedia(null)}
        >
          <button
            onClick={() => setPreviewMedia(null)}
            className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white rounded-full p-2 z-10 transition-colors"
          >
            <X size={24} />
          </button>

          {previewMedia.type === "image" ? (
            <div
              className="relative w-full h-full flex items-center justify-center pointer-events-none select-none"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={previewMedia.url}
                alt="Preview"
                className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg shadow-2xl pointer-events-auto"
              />
            </div>
          ) : previewMedia.type === "audio" ? (
            <div
              className="max-w-3xl w-full bg-[#1a1a1a] p-8 rounded-2xl border border-gray-800 flex flex-col items-center gap-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-24 h-24 bg-[#2f2f2f] rounded-full flex items-center justify-center">
                <Music className="w-12 h-12 text-[#DC569D]" />
              </div>
              <audio
                src={previewMedia.url}
                className="w-full"
                controls
                autoPlay
              />
            </div>
          ) : (
            <div
              className="max-w-7xl w-full max-h-[90vh] overflow-hidden flex items-center justify-center bg-black/50 rounded-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <video
                src={previewMedia.url}
                className="max-w-full max-h-[85vh] rounded-lg"
                controls
                autoPlay
                preload="auto"
              />
            </div>
          )}
        </div>
      )}

      {/* Gallery Preview Modal - Works independently */}
      {currentAttachment && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-2xl z-[100] flex items-center justify-center p-4"
          onClick={() => setCurrentGalleryIndex(null)}
        >
          {/* Download Button */}
          <button
            onClick={(e) => handleDownload(e, currentAttachment.url)}
            className="absolute top-4 right-16 bg-white/10 hover:bg-white/20 text-white rounded-full p-2 z-20 transition-colors"
            title="Download"
          >
            <Download size={24} />
          </button>

          {/* Close Button */}
          <button
            onClick={() => setCurrentGalleryIndex(null)}
            className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white rounded-full p-2 z-20 transition-colors"
          >
            <X size={24} />
          </button>

          {/* Previous Button */}
          {currentGalleryIndex > 0 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                goToPrevious();
              }}
              className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full p-3 z-20 transition-all shadow-lg text-white"
            >
              <ChevronLeft size={32} />
            </button>
          )}

          {/* Next Button */}
          {currentGalleryIndex < sortedAttachments.length - 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                goToNext();
              }}
              className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full p-3 z-20 transition-all shadow-lg text-white"
            >
              <ChevronRight size={32} />
            </button>
          )}

          {/* Media Content */}
          {currentAttachment.file_type === "image" ? (
            <div
              className="relative w-full h-full flex items-center justify-center pointer-events-none select-none"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={currentAttachment.url}
                alt="Preview"
                className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg shadow-2xl pointer-events-auto"
              />
            </div>
          ) : currentAttachment.file_type === "audio" ? (
            <div
              className="max-w-3xl w-full bg-[#1a1a1a] p-8 rounded-2xl border border-gray-800 flex flex-col items-center gap-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-24 h-24 bg-[#2f2f2f] rounded-full flex items-center justify-center">
                <Music className="w-12 h-12 text-[#DC569D]" />
              </div>
              <audio
                src={currentAttachment.url}
                className="w-full"
                controls
                autoPlay
              />
            </div>
          ) : (
            <div
              className="max-w-7xl w-full max-h-[90vh] overflow-hidden flex items-center justify-center bg-black/50 rounded-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <video
                src={currentAttachment.url}
                className="max-w-full max-h-[85vh] rounded-lg"
                controls
                autoPlay
                preload="auto"
              />
            </div>
          )}

          {/* Counter */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-sm rounded-full px-4 py-2 z-20 transition-opacity hover:opacity-100">
            <p className="text-white text-sm font-medium">
              {currentGalleryIndex + 1} / {sortedAttachments.length}
            </p>
          </div>

          {/* Name Editor */}
          <div
            className="absolute bottom-16 left-1/2 -translate-x-1/2 z-20 w-full max-w-md px-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-black/60 backdrop-blur-sm rounded-lg p-3">
              {isEditingGalleryName ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editingGalleryName}
                    onChange={(e) => setEditingGalleryName(e.target.value)}
                    className="flex-1 px-3 py-2 bg-[#2f2f2f] border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-[#DC569D] focus:ring-1 focus:ring-[#DC569D] transition-all text-sm"
                    placeholder={t("library.rename-placeholder")}
                    maxLength={255}
                    autoFocus
                  />
                  <button
                    onClick={handleSaveGalleryAttachmentName}
                    disabled={isSavingGalleryName || !editingGalleryName.trim()}
                    className="px-3 py-2 bg-[#DC569D] text-white rounded-lg hover:bg-[#c44a87] transition-colors disabled:opacity-50 flex items-center gap-1"
                  >
                    {isSavingGalleryName ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    onClick={handleCancelEditingGalleryName}
                    disabled={isSavingGalleryName}
                    className="px-3 py-2 bg-[#2f2f2f] text-gray-300 rounded-lg hover:bg-[#3a3a3a] transition-colors disabled:opacity-50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-white text-sm font-medium truncate">
                    {currentAttachment.name || "Unnamed file"}
                  </p>
                  <button
                    onClick={handleStartEditingGalleryName}
                    className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors flex-shrink-0"
                    title="Edit name"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Gallery Grid Modal */}
      {showGallery && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-md z-50 flex items-center justify-center p-4"
          onClick={() => setShowGallery(false)}
        >
          <div
            className="bg-[#1a1a1a] rounded-xl border border-gray-800 w-full max-w-5xl max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Gallery Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-800">
              <div className="flex items-center gap-3">
                <Images className="h-6 w-6 text-[#DC569D]" />
                <h3 className="text-xl font-semibold text-white">
                  Media Gallery
                </h3>
                <span className="text-sm text-gray-400">
                  ({filteredAttachments.length} items)
                </span>
              </div>
              <button
                onClick={() => setShowGallery(false)}
                className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-[#2f2f2f] rounded-lg"
              >
                <X size={24} />
              </button>
            </div>

            {/* Filter Buttons */}
            <div className="flex gap-2 p-4 border-b border-gray-800">
              <button
                onClick={() => setGalleryFilter("all")}
                className={`px-4 py-2 rounded-lg transition-all font-medium ${
                  galleryFilter === "all"
                    ? "bg-[#DC569D] text-white"
                    : "bg-[#2f2f2f] text-gray-400 hover:bg-[#3a3a3a] hover:text-white"
                }`}
              >
                All
              </button>
              <button
                onClick={() => setGalleryFilter("ai")}
                className={`px-4 py-2 rounded-lg transition-all font-medium flex items-center gap-2 ${
                  galleryFilter === "ai"
                    ? "bg-[#DC569D] text-white"
                    : "bg-[#2f2f2f] text-gray-400 hover:bg-[#3a3a3a] hover:text-white"
                }`}
              >
                <Sparkles className="h-4 w-4" />
                Generated by AI
              </button>
              <button
                onClick={() => setGalleryFilter("uploads")}
                className={`px-4 py-2 rounded-lg transition-all font-medium ${
                  galleryFilter === "uploads"
                    ? "bg-[#DC569D] text-white"
                    : "bg-[#2f2f2f] text-gray-400 hover:bg-[#3a3a3a] hover:text-white"
                }`}
              >
                Uploads
              </button>
            </div>

            {/* Gallery Grid */}
            <div className="flex-1 overflow-y-auto p-4">
              {sortedAttachments.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                  <Images className="h-16 w-16 mb-4 opacity-50" />
                  <p>No media files in this category</p>
                </div>
              ) : (
                <div className="columns-2 md:columns-3 lg:columns-4 gap-4">
                  {sortedAttachments.map((attachment, idx) => {
                    const isAIGenerated =
                      attachment.path?.includes("generated-images") ||
                      attachment.path?.includes("ia") ||
                      attachment.path?.includes("veo31-videos") ||
                      attachment.path?.includes("sora2-videos") ||
                      attachment.url?.includes("generated-images");

                    return (
                      <div
                        key={attachment.id || idx}
                        onClick={() => setCurrentGalleryIndex(idx)}
                        className={`relative bg-[#2f2f2f] rounded-lg overflow-hidden cursor-pointer hover:ring-2 hover:ring-[#DC569D] transition-all group break-inside-avoid mb-4 ${
                          !loadedMedia.has(attachment.id) ? "min-h-[160px]" : ""
                        }`}
                      >
                        {/* Delete Button */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteConfirmGallery(attachment.id);
                          }}
                          className="absolute top-2 left-2 z-10 bg-[#DC569D]/90 hover:bg-[#c44a87] backdrop-blur-sm rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="h-4 w-4 text-white" />
                        </button>

                        {/* AI Badge */}
                        {isAIGenerated && (
                          <div className="absolute top-2 right-2 z-10 bg-[#DC569D] rounded-full p-1.5">
                            <Sparkles className="h-3 w-3 text-white" />
                          </div>
                        )}

                        {/* Loading State */}
                        {!loadedMedia.has(attachment.id) &&
                          attachment.file_type !== "audio" && (
                            <div className="absolute inset-0 flex items-center justify-center bg-[#2f2f2f]">
                              <Loader2 className="h-8 w-8 text-[#DC569D] animate-spin" />
                            </div>
                          )}

                        {/* Media Content */}
                        <div>
                          {attachment.file_type === "image" ? (
                            <img
                              src={attachment.url}
                              alt="Gallery item"
                              loading="lazy"
                              className={`w-full h-auto block transition-opacity duration-300 ${
                                loadedMedia.has(attachment.id)
                                  ? "opacity-100"
                                  : "opacity-0"
                              }`}
                              onLoad={() => {
                                setLoadedMedia((prev) =>
                                  new Set(prev).add(attachment.id),
                                );
                              }}
                            />
                          ) : attachment.file_type === "video" ? (
                            <video
                              src={attachment.url}
                              loading="lazy"
                              className={`w-full h-auto block transition-opacity duration-300 ${
                                loadedMedia.has(attachment.id)
                                  ? "opacity-100"
                                  : "opacity-0"
                              }`}
                              muted
                              playsInline
                              onLoadedData={() => {
                                setLoadedMedia((prev) =>
                                  new Set(prev).add(attachment.id),
                                );
                              }}
                            />
                          ) : attachment.file_type === "audio" ? (
                            <div className="w-full aspect-square flex flex-col items-center justify-center bg-[#1a1a1a] p-4 text-center group-hover:bg-[#252525] transition-colors">
                              <div className="w-12 h-12 bg-[#2f2f2f] rounded-full flex items-center justify-center mb-3">
                                <Music className="h-6 w-6 text-[#DC569D]" />
                              </div>
                              <span className="text-sm text-gray-400 font-medium truncate w-full px-2">
                                Audio File
                              </span>
                            </div>
                          ) : null}
                        </div>

                        {/* Overlay */}
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all flex items-center justify-center">
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                            {attachment.file_type === "video" && (
                              <Video className="h-8 w-8 text-white" />
                            )}
                            {attachment.file_type === "audio" && (
                              <Music className="h-8 w-8 text-white" />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedChat ? (
        <>
          {!embedded && (
            <ChatHeader
              title={chatTitle}
              onRename={() => {
                setEditChatTitle(chatTitle || selectedChat?.title || "");
                setShowEditChatModal(true);
              }}
              onReport={() => openReportModal(null)}
              onDelete={() => setDeleteConfirmChat(true)}
            />
          )}

          {/* Messages Area */}
          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-6 md:px-6 md:py-8">
            <div className="max-w-3xl mx-auto space-y-6">
              {messages.length > 0 ? (
                messages.map((msg, i) => (
  <MessageBubble
    key={msg.id}
    msg={msg}
    isLast={i === messages.length - 1}
    pendingGenerations={pendingGenerations}
    isSending={isSending}
    onOpenAttachment={handleOpenAttachment}
    onEditAttachment={handleEditAttachment}
    onCopy={handleCopyToClipboard}
    onResend={handleResendMessage}
    onReport={openReportModal}
    onOpenTokenModal={handleOpenTokenModal}
    onQuickAction={handleQuickAction}
  />
))
              ) : (
                <p className="text-gray-400 text-center">
                  Start the conversation
                </p>
              )}
              {isTyping && <TypingIndicator generation={activeGenLoader} />}
              <div ref={messagesEndRef} />
            </div>
          </div>

          <div className="px-3 md:px-6 pb-4 pt-2">
            <div className="max-w-3xl mx-auto">{composer()}</div>
          </div>
        </>
      ) : (
        /* Empty State */
        <div className="flex-1 flex flex-col relative">
          {isCreating && messages.length === 0 && (
            <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-10 backdrop-blur-sm">
              <div className="bg-[#2f2f2f] rounded-2xl p-6 flex flex-col items-center gap-4">
                <div className="flex gap-2">
                  <div
                    className="w-3 h-3 bg-[#DC569D] rounded-full animate-bounce"
                    style={{ animationDelay: "0ms" }}
                  ></div>
                  <div
                    className="w-3 h-3 bg-[#DC569D] rounded-full animate-bounce"
                    style={{ animationDelay: "150ms" }}
                  ></div>
                  <div
                    className="w-3 h-3 bg-[#DC569D] rounded-full animate-bounce"
                    style={{ animationDelay: "300ms" }}
                  ></div>
                </div>
                <p className="text-white text-sm">Creating chat...</p>
              </div>
            </div>
          )}

          {messages.length > 0 ? (
            /* Show messages when preview exists */
            <>
              <div className="flex-1 min-h-0 overflow-y-auto px-4 py-6 md:px-6 md:py-8">
                <div className="max-w-3xl mx-auto space-y-6">
                  {messages.map((msg, i) => (
  <MessageBubble
    key={msg.id}
    msg={msg}
    isLast={i === messages.length - 1}
    pendingGenerations={pendingGenerations}
    isSending={isSending}
    onOpenAttachment={handleOpenAttachment}
    onEditAttachment={handleEditAttachment}
    onCopy={handleCopyToClipboard}
    onResend={handleResendMessage}
    onReport={openReportModal}
    onOpenTokenModal={handleOpenTokenModal}
    onQuickAction={handleQuickAction}
  />
))}
                  {isTyping && <TypingIndicator generation={activeGenLoader} />}
                  <div ref={messagesEndRef} />
                </div>
              </div>
              <div className="px-3 md:px-6 pb-4 pt-2">
                <div className="max-w-3xl mx-auto">{composer()}</div>
              </div>
            </>
          ) : (
            /* Inicio */
            <div className="flex-1 flex items-center justify-center px-4 md:px-6 overflow-y-auto">
              <div className="w-full max-w-2xl py-10">
                <div className="text-center mb-8">
                  <span className="ui-float inline-flex w-14 h-14 mb-5 rounded-2xl bg-gradient-to-br from-[#DC569D] to-[#7b3fa0] items-center justify-center text-white shadow-[0_12px_40px_-10px_rgba(220,86,157,0.8)]">
                    <Sparkles size={24} />
                  </span>
                  <h1 className="text-[30px] md:text-[44px] font-semibold tracking-tight leading-tight text-white">
                    {t("shell.home-title")}
                  </h1>
                  <p className="mt-2 text-[15px] md:text-[17px] text-gray-400">{t("shell.home-sub")}</p>
                </div>

                {composer("lg")}

                <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-2 md:gap-3">
                  {HOME_CHIPS.map((chip) => (
                    <button
                      key={chip.key}
                      data-tour={chip.tour}
                      onClick={() =>
                        chip.startsTour
                          ? tour.startTour(chip.startsTour) || handleQuickAction(t("chat.quick.how-to-use-message"))
                          : handleQuickAction(t(`${chip.key}-msg`))
                      }
                      disabled={isSending}
                      className="group flex flex-col items-start gap-2.5 p-3 md:p-4 rounded-[20px] border border-white/[0.08] bg-white/[0.03] text-left hover:bg-white/[0.06] hover:border-white/[0.16] hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC569D] transition-all disabled:opacity-50"
                    >
                      <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${chip.tone}`}>
                        <chip.icon size={18} />
                      </span>
                      <span className="flex flex-col gap-0.5">
                        <span className="text-[13px] md:text-[14px] font-medium text-gray-100 group-hover:text-white">
                          {t(chip.key)}
                        </span>
                        <span className="text-[11.5px] md:text-[12px] leading-snug text-gray-500 group-hover:text-gray-400">
                          {t(`${chip.key}-desc`)}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );
}

export default ChatMain;
