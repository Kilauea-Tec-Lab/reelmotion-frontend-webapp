import { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo, memo } from "react";
import { useLoaderData } from "react-router-dom";
import { getLibrary } from "./functions";
import { useI18n } from "../i18n/i18n-context";
import {
  Images,
  Loader2,
  Sparkles,
  Video,
  X,
  Search,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Clapperboard,
  Music,
  Download,
  Check,
  Pencil,
  Globe,
  Lock,
  Flag,
  Play,
  LayoutGrid,
  Upload,
} from "lucide-react";
import Cookies from "js-cookie";
import ReportContentModal from "../components/report-content-modal";
import { useIntersectionObserver } from "../hooks/useIntersectionObserver";
import { ConfirmDelete } from "../studio/components/ui";

const GalleryItem = memo(
  ({ attachment, idx, onClick, onDelete, isLoaded, onLoad }) => {
    const [retryCount, setRetryCount] = useState(0);
    const [mediaKey, setMediaKey] = useState(0);
    const [hasError, setHasError] = useState(false);
    const videoRef = useRef(null);
    const timeoutRef = useRef(null);
    const retryTimeoutRef = useRef(null);

    // Solo se pide el archivo cuando la celda esta cerca del viewport. Antes se
    // montaban decenas de <video> a la vez, todos tirando de GCS en paralelo.
    const [containerRef, , hasBeenVisible] = useIntersectionObserver({
      rootMargin: "300px",
      triggerOnce: true,
    });

    // El thumbnail es una imagen chica; el original solo se abre en el preview.
    const previewSrc = attachment.thumbnail_url || attachment.url;
    const hasThumbnail = Boolean(attachment.thumbnail_url);

    const isAIGenerated =
      attachment.path?.includes("generated-images") ||
      attachment.path?.includes("ia") ||
      attachment.path?.includes("veo31-videos") ||
      attachment.path?.includes("sora2-videos") ||
      attachment.url?.includes("generated-images");

    const handleMediaError = () => {
      if (retryCount < 3) {
        retryTimeoutRef.current = setTimeout(() => {
          setRetryCount((prev) => prev + 1);
          setMediaKey((prev) => prev + 1);
          setHasError(false);
        }, 2000);
      } else {
        setHasError(true);
        onLoad(attachment.id);
      }
    };

    // Sin esto el retry hace setState sobre un componente ya desmontado
    // (scroll rapido, cambio de filtro).
    useEffect(
      () => () => {
        if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
      },
      [],
    );

    const handleVideoLoad = () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      // Seek to first frame so the video canvas is not black
      if (videoRef.current) {
        videoRef.current.currentTime = 0.1;
      }
      onLoad(attachment.id);
    };

    // Safety timeout for videos that never fire load events
    useEffect(() => {
      if (attachment.file_type === "video" && !hasThumbnail && hasBeenVisible && !isLoaded) {
        timeoutRef.current = setTimeout(() => {
          // Force first-frame seek even on timeout
          if (videoRef.current) {
            videoRef.current.currentTime = 0.1;
          }
          onLoad(attachment.id);
        }, 8000);

        return () => {
          if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
          }
        };
      }
    }, [attachment.file_type, attachment.id, isLoaded, mediaKey, hasThumbnail, hasBeenVisible]);

    // Force reload when mediaKey changes
    useEffect(() => {
      if (videoRef.current && attachment.file_type === "video" && !hasThumbnail) {
        videoRef.current.load();
      }
    }, [mediaKey, attachment.file_type, hasThumbnail]);

    const label =
      attachment.sourceType === "project"
        ? attachment.chatName
        : attachment.name || (attachment.chatName !== "Unassigned" ? attachment.chatName : "");
    const mediaClass = `w-full h-auto block transition-all duration-700 group-hover:scale-[1.06] ${
      isLoaded ? "opacity-100" : "opacity-0"
    }`;

    return (
      // El wrapper anima la entrada; el hijo se levanta en hover sin pelear con la animación.
      <div
        ref={containerRef}
        className="ui-pop break-inside-avoid mb-3 md:mb-4"
        style={{ animationDelay: `${(idx % 20) * 35}ms` }}
      >
        <div
          onClick={() => onClick(idx)}
          className={`group relative rounded-[18px] overflow-hidden cursor-pointer bg-white/[0.03] border border-white/[0.06] hover:border-white/20 hover:-translate-y-1 hover:shadow-[0_24px_48px_-18px_rgba(220,86,157,0.55)] transition-all duration-300 ${
            !isLoaded && attachment.file_type !== "audio" ? "min-h-[180px]" : ""
          }`}
        >
          {/* Loading: shimmer de vidrio */}
          {!isLoaded && attachment.file_type !== "audio" && (
            <div className="absolute inset-0 overflow-hidden bg-white/[0.03]">
              <div className="animate-shimmer absolute inset-0 [transform:translateX(-100%)] bg-gradient-to-r from-transparent via-white/[0.07] to-transparent" />
            </div>
          )}

          {hasError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/[0.03]">
              <Video className="h-7 w-7 text-gray-600" />
              <span className="text-[12px] text-gray-500">Failed to load</span>
            </div>
          )}

          {!hasBeenVisible && attachment.file_type !== "audio" ? (
            // Placeholder hasta que la celda se acerca al viewport: no se pide nada
            <div className="w-full aspect-square" />
          ) : attachment.file_type === "image" ? (
            <img
              key={mediaKey}
              src={previewSrc}
              alt={label || "Gallery item"}
              loading="lazy"
              decoding="async"
              className={mediaClass}
              onLoad={() => onLoad(attachment.id)}
              onError={handleMediaError}
            />
          ) : attachment.file_type === "video" && hasThumbnail ? (
            // Con thumbnail no hace falta descargar el MP4 para pintar la celda
            <img
              key={mediaKey}
              src={attachment.thumbnail_url}
              alt={label || "Video thumbnail"}
              loading="lazy"
              decoding="async"
              className={mediaClass}
              onLoad={() => onLoad(attachment.id)}
              onError={handleMediaError}
            />
          ) : attachment.file_type === "video" ? (
            // Fallback para el historico que todavia no tiene thumbnail generado
            <video
              ref={videoRef}
              key={mediaKey}
              src={attachment.url}
              preload="metadata"
              className={mediaClass}
              muted
              playsInline
              onLoadedMetadata={handleVideoLoad}
              onLoadedData={handleVideoLoad}
              onCanPlay={handleVideoLoad}
              onSeeked={() => onLoad(attachment.id)}
              onError={handleMediaError}
            />
          ) : attachment.file_type === "audio" ? (
            <div className="w-full h-44 flex flex-col items-center justify-center gap-4 px-4 bg-[radial-gradient(circle_at_30%_20%,rgba(220,86,157,0.18),transparent_65%),radial-gradient(circle_at_80%_90%,rgba(123,63,160,0.18),transparent_60%)]">
              <div className="flex items-end gap-1 h-10" aria-hidden>
                {[0.5, 0.9, 0.65, 1, 0.75, 0.45, 0.8].map((h, k) => (
                  <span
                    key={k}
                    className="eq-bar w-1.5 rounded-full bg-gradient-to-t from-[#DC569D] to-[#F08BC0]"
                    style={{ height: `${h * 100}%`, animationDelay: `${k * 0.12}s` }}
                  />
                ))}
              </div>
              <span className="flex items-center gap-1.5 text-[13px] text-gray-300 font-medium truncate max-w-full">
                <Music className="h-3.5 w-3.5 text-[#F08BC0] shrink-0" />
                <span className="truncate">{label || "Audio"}</span>
              </span>
            </div>
          ) : null}

          {/* Play para videos: se ve siempre y crece en hover */}
          {attachment.file_type === "video" && isLoaded && !hasError && (
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="w-11 h-11 rounded-full bg-black/40 backdrop-blur-md border border-white/20 flex items-center justify-center text-white scale-90 opacity-80 group-hover:scale-110 group-hover:opacity-100 group-hover:bg-[#DC569D] group-hover:border-transparent transition-all duration-300">
                <Play className="h-4 w-4 ml-0.5" fill="currentColor" />
              </span>
            </span>
          )}

          {/* Badge de origen */}
          {(isAIGenerated || attachment.sourceType === "project") && (
            <span
              className={`absolute top-2.5 left-2.5 z-10 h-6 px-2 rounded-full backdrop-blur-md flex items-center gap-1 text-[11px] font-medium text-white ${
                attachment.sourceType === "project" ? "bg-[#7b3fa0]/70" : "bg-[#DC569D]/70"
              }`}
            >
              {attachment.sourceType === "project" ? <Clapperboard className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
              <span className="hidden sm:inline">{attachment.sourceType === "project" ? "Project" : "AI"}</span>
            </span>
          )}

          {/* Borrar */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete({
                id: attachment.id,
                sourceType: attachment.sourceType,
                id_project: attachment.id_project,
              });
            }}
            aria-label="Delete"
            className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-black/50 backdrop-blur-md border border-white/10 text-gray-200 hover:bg-red-500 hover:text-white flex items-center justify-center md:opacity-0 md:-translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>

          {/* Nombre: sube desde abajo en hover */}
          {label && attachment.file_type !== "audio" && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 pt-10 bg-gradient-to-t from-black/80 to-transparent opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
              <p className="text-[13px] font-medium text-white truncate">{label}</p>
            </div>
          )}
        </div>
      </div>
    );
  },
);

GalleryItem.displayName = "GalleryItem";

/** Celdas fantasma mientras carga la primera pagina. */
const SKELETON_COUNT = 20;
const SKELETON_H = ["h-56", "h-40", "h-72", "h-48", "h-64"];

const FILTERS = [
  { id: "all", key: "library.all", icon: <LayoutGrid className="h-3.5 w-3.5" /> },
  { id: "ai", key: "library.ai-generated", icon: <Sparkles className="h-3.5 w-3.5" /> },
  { id: "uploads", key: "library.uploads", icon: <Upload className="h-3.5 w-3.5" /> },
  { id: "projects", key: "library.projects", icon: <Clapperboard className="h-3.5 w-3.5" /> },
];

// Mismos cortes que Tailwind: md 768, lg 1024, xl 1280.
const colsFor = (w) => (w >= 1280 ? 5 : w >= 1024 ? 4 : w >= 768 ? 3 : 2);

function useColumnCount() {
  const [n, setN] = useState(() => colsFor(window.innerWidth));
  useEffect(() => {
    const onResize = () => setN(colsFor(window.innerWidth));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return n;
}

const ROUND_BTN =
  "w-10 h-10 rounded-full flex items-center justify-center text-gray-300 hover:text-white hover:bg-white/[0.1] transition-colors";

/** Control segmentado con una píldora que se desliza al filtro activo. */
function FilterTabs({ value, onChange }) {
  const { t } = useI18n();
  const refs = useRef({});
  const [pill, setPill] = useState(null);

  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[value];
      if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [value, t]);

  return (
    <div
      data-tour="library.filters"
      className="relative inline-flex p-1 rounded-full bg-white/[0.04] border border-white/[0.08] max-w-full overflow-x-auto [scrollbar-width:none]"
    >
      {pill && (
        <span
          aria-hidden
          className="absolute top-1 bottom-1 rounded-full bg-[#DC569D] shadow-[0_6px_20px_-6px_rgba(220,86,157,0.9)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ left: pill.left, width: pill.width }}
        />
      )}
      {FILTERS.map(({ id, key, icon }) => (
        <button
          key={id}
          ref={(el) => (refs.current[id] = el)}
          onClick={() => onChange(id)}
          aria-pressed={value === id}
          className={`relative z-10 h-9 px-4 rounded-full flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
            value === id ? "text-white" : "text-gray-400 hover:text-white"
          }`}
        >
          {icon}
          {t(key)}
        </button>
      ))}
    </div>
  );
}

function Library() {
  const { t } = useI18n();
  const libraryData = useLoaderData();
  const [loadedMedia, setLoadedMedia] = useState(new Set());
  const [galleryFilter, setGalleryFilter] = useState("all");
  const [currentIndex, setCurrentIndex] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [items, setItems] = useState(libraryData?.items || []);
  const [nextCursor, setNextCursor] = useState(libraryData?.next_cursor || null);
  const [videoProjects, setVideoProjects] = useState(
    libraryData?.video_projects || [],
  );
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isReloading, setIsReloading] = useState(false);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const loadMoreRef = useRef(null);
  const [editingName, setEditingName] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);
  const [isSavingName, setIsSavingName] = useState(false);
  const [isTogglingVisibility, setIsTogglingVisibility] = useState(false);
  // Report content (Play Store AI-content policy compliance)
  const [reportTarget, setReportTarget] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const colCount = useColumnCount();

  // Stable callback for media load events (avoids re-creating inline functions)
  const handleMediaLoad = useCallback((id) => {
    setLoadedMedia((prev) => {
      if (prev.has(id)) return prev; // No-op if already loaded
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  // Los proyectos de editor son pocos y llegan completos en la primera pagina
  const projectItems = useMemo(
    () =>
      videoProjects.map((project) => ({
        id: project.id,
        file_type: "video",
        url: project.video_url,
        created_at: project.created_at,
        chatName: project.name,
        sourceType: "project",
        id_project: project.id_project,
        project_type: project.project_type,
      })),
    [videoProjects],
  );

  // El servidor ya devuelve filtrado y ordenado por fecha; aqui solo se elige
  // que coleccion mostrar. Antes se ordenaba todo el historico en cada tecla.
  const sortedAttachments =
    galleryFilter === "projects" ? projectItems : items;

  const hasMore = galleryFilter !== "projects" && Boolean(nextCursor);

  // La busqueda va al servidor, asi que se espera a que el usuario deje de teclear
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Recarga la primera pagina cuando cambia el filtro o la busqueda
  useEffect(() => {
    if (galleryFilter === "projects") return;

    const controller = new AbortController();
    let cancelled = false;

    setIsReloading(true);
    getLibrary({
      source: galleryFilter,
      q: debouncedSearch,
      signal: controller.signal,
    })
      .then((data) => {
        if (cancelled) return;
        setItems(data.items || []);
        setNextCursor(data.next_cursor || null);
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          console.error("Error reloading library:", error);
        }
      })
      .finally(() => {
        if (!cancelled) setIsReloading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [galleryFilter, debouncedSearch]);

  // Cargar la siguiente pagina
  const loadMore = useCallback(async () => {
    if (isLoadingMore || !nextCursor) return;
    setIsLoadingMore(true);

    try {
      const data = await getLibrary({
        cursor: nextCursor,
        source: galleryFilter,
        q: debouncedSearch,
      });

      setItems((prev) => {
        // Una generacion puede aterrizar mientras se scrollea y aparecer en dos
        // paginas; se deduplica por id al concatenar.
        const seen = new Set(prev.map((item) => item.id));
        return [...prev, ...(data.items || []).filter((item) => !seen.has(item.id))];
      });
      setNextCursor(data.next_cursor || null);
    } catch (error) {
      console.error("Error loading more library items:", error);
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoadingMore, nextCursor, galleryFilter, debouncedSearch]);

  // IntersectionObserver para detectar scroll al final
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoadingMore) {
          loadMore();
        }
      },
      { threshold: 0.1 },
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => observer.disconnect();
  }, [hasMore, isLoadingMore, loadMore]);

  // Función para eliminar attachment o proyecto
  const handleDeleteAttachment = async () => {
    if (!deleteConfirm) return;
    setIsDeleting(true);
    try {
      let response;
      if (deleteConfirm.sourceType === "project") {
        response = await fetch(
          `${import.meta.env.VITE_APP_BACKEND_URL}projects/delete`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              Authorization: "Bearer " + Cookies.get("token"),
            },
            body: JSON.stringify({
              id: deleteConfirm.id_project || deleteConfirm.id,
            }),
          },
        );
      } else {
        response = await fetch(
          `${import.meta.env.VITE_APP_BACKEND_URL}editor/delete-upload`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              Authorization: "Bearer " + Cookies.get("token"),
            },
            body: JSON.stringify({ id: deleteConfirm.id }),
          },
        );
      }

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (
        data.success ||
        data.message === "Project deleted successfully" ||
        response.ok
      ) {
        if (deleteConfirm.sourceType === "project") {
          setVideoProjects((prev) =>
            prev.filter((p) => p.id !== deleteConfirm.id),
          );
        } else {
          setItems((prev) => prev.filter((att) => att.id !== deleteConfirm.id));
        }
        setDeleteConfirm(null);
        // Si estamos en preview y eliminamos el actual, cerrar el preview
        if (
          currentIndex !== null &&
          sortedAttachments[currentIndex]?.id === deleteConfirm.id
        ) {
          setCurrentIndex(null);
        }
      }
    } catch (error) {
      console.error("Error deleting:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  // Funciones de navegación
  const goToPrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const goToNext = () => {
    if (currentIndex < sortedAttachments.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  // Tira de miniaturas del visor: centra la activa
  const filmRefs = useRef({});
  useEffect(() => {
    filmRefs.current[currentIndex]?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [currentIndex]);

  // Reset editing state when changing attachment
  useEffect(() => {
    setIsEditingName(false);
    setEditingName("");
  }, [currentIndex]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (currentIndex === null) return;

      if (e.key === "ArrowLeft") {
        goToPrevious();
      } else if (e.key === "ArrowRight") {
        goToNext();
      } else if (e.key === "Escape") {
        setCurrentIndex(null);
      }
    };

    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [currentIndex, sortedAttachments.length]);

  const currentAttachment =
    currentIndex !== null ? sortedAttachments[currentIndex] : null;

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

  const handleSaveAttachmentName = async () => {
    if (!currentAttachment || !editingName.trim()) return;
    setIsSavingName(true);
    try {
      if (
        currentAttachment.sourceType === "project" &&
        (currentAttachment.id_project || currentAttachment.id)
      ) {
        // For projects, send to projects/edit
        const info = {
          id: currentAttachment.id_project || currentAttachment.id,
          name: editingName.trim(),
        };

        const response = await fetch(
          `${import.meta.env.VITE_APP_BACKEND_URL}projects/edit`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              Authorization: "Bearer " + Cookies.get("token"),
            },
            body: JSON.stringify(info),
          },
        );

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        if (data.success) {
          setVideoProjects((prev) =>
            prev.map((p) =>
              p.id === currentAttachment.id
                ? { ...p, name: editingName.trim() }
                : p,
            ),
          );
          setIsEditingName(false);
        }
      } else {
        // For chat/unassigned attachments
        const formData = new FormData();
        formData.append("attachment_id", currentAttachment.id);
        formData.append("name", editingName.trim());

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
          setItems((prev) =>
            prev.map((att) =>
              att.id === currentAttachment.id
                ? { ...att, name: editingName.trim() }
                : att,
            ),
          );
          setIsEditingName(false);
        }
      }
    } catch (error) {
      console.error("Error saving attachment name:", error);
    } finally {
      setIsSavingName(false);
    }
  };

  const handleStartEditingName = () => {
    setEditingName(
      currentAttachment?.sourceType === "project"
        ? currentAttachment?.chatName || ""
        : currentAttachment?.name || "",
    );
    setIsEditingName(true);
  };

  const handleCancelEditingName = () => {
    setIsEditingName(false);
    setEditingName("");
  };

  const handleToggleProjectType = async () => {
    if (!currentAttachment || currentAttachment.sourceType !== "project")
      return;
    const newType =
      currentAttachment.project_type === "public" ? "private" : "public";
    setIsTogglingVisibility(true);
    try {
      const info = {
        id: currentAttachment.id_project || currentAttachment.id,
        project_type: newType,
      };

      const response = await fetch(
        `${import.meta.env.VITE_APP_BACKEND_URL}projects/edit`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: "Bearer " + Cookies.get("token"),
          },
          body: JSON.stringify(info),
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        setVideoProjects((prev) =>
          prev.map((p) =>
            p.id === currentAttachment.id ? { ...p, project_type: newType } : p,
          ),
        );
      }
    } catch (error) {
      console.error("Error toggling project visibility:", error);
    } finally {
      setIsTogglingVisibility(false);
    }
  };

  const isProject = currentAttachment?.sourceType === "project";
  const canRename = currentAttachment && (!isProject || currentAttachment.id_project || currentAttachment.id);

  return (
    <div className="relative flex-1 flex flex-col min-h-0 overflow-hidden bg-[#0A0A0B]">
      {/* Report Content Modal (Play Store AI-content policy compliance) */}
      <ReportContentModal
        isOpen={!!reportTarget}
        onClose={() => setReportTarget(null)}
        meta={reportTarget || {}}
      />

      {deleteConfirm && (
        <ConfirmDelete
          title={t("library.delete-title")}
          body={t("library.delete-confirm")}
          busy={isDeleting}
          onCancel={() => setDeleteConfirm(null)}
          onConfirm={handleDeleteAttachment}
        />
      )}

      {/* Visor */}
      {currentAttachment && (
        <div className="ui-fade fixed inset-0 z-[100] bg-[#060607] flex flex-col overflow-hidden" onClick={() => setCurrentIndex(null)}>
          {/* Luz ambiente: el mismo medio, gigante y difuminado */}
          {(currentAttachment.thumbnail_url || currentAttachment.file_type === "image") && (
            <img
              key={`amb-${currentIndex}`}
              src={currentAttachment.thumbnail_url || currentAttachment.url}
              alt=""
              aria-hidden
              className="ui-fade pointer-events-none absolute inset-0 w-full h-full object-cover scale-125 blur-[90px] opacity-35 saturate-150"
            />
          )}
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/70" />

          {/* Barra superior: cerrar + nombre | acciones */}
          <div className="relative z-20 flex items-center gap-3 p-3 md:p-4" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setCurrentIndex(null)}
              aria-label="Close"
              className="w-10 h-10 shrink-0 rounded-full bg-white/[0.08] border border-white/10 backdrop-blur-xl text-white flex items-center justify-center hover:bg-white/[0.16] hover:rotate-90 transition-all duration-300"
            >
              <X size={18} />
            </button>

            <div className="min-w-0 flex-1 max-w-xl">
              {isEditingName ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === "Enter") handleSaveAttachmentName();
                      if (e.key === "Escape") handleCancelEditingName();
                    }}
                    className="flex-1 min-w-0 h-10 px-4 rounded-full bg-black/40 border border-white/15 backdrop-blur-xl text-[14px] text-white placeholder-gray-500 outline-none focus:border-[#DC569D]/60 focus:ring-4 focus:ring-[#DC569D]/20 transition-all"
                    placeholder={t("library.rename-placeholder")}
                    maxLength={255}
                    autoFocus
                  />
                  <button
                    onClick={handleSaveAttachmentName}
                    disabled={isSavingName || !editingName.trim()}
                    aria-label={t("library.save")}
                    className="w-10 h-10 shrink-0 rounded-full bg-[#DC569D] hover:bg-[#e2659f] text-white flex items-center justify-center disabled:opacity-50 transition-colors"
                  >
                    {isSavingName ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  </button>
                  <button onClick={handleCancelEditingName} disabled={isSavingName} aria-label={t("library.cancel")} className={ROUND_BTN}>
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={canRename ? handleStartEditingName : undefined}
                  className="group/name max-w-full flex items-center gap-2 px-2 py-1 rounded-xl text-left hover:bg-white/[0.06] transition-colors"
                  title={canRename ? t("library.rename") : undefined}
                >
                  <span className="min-w-0">
                    <span className="block text-[15px] font-semibold text-white truncate">
                      {isProject ? currentAttachment.chatName || "Unnamed project" : currentAttachment.name || "Unnamed file"}
                    </span>
                    <span className="block text-[12px] text-gray-400 truncate">
                      {t(
                        currentAttachment.file_type === "image"
                          ? "library.images"
                          : currentAttachment.file_type === "audio"
                            ? "library.audio"
                            : "library.videos",
                      )}
                      {currentAttachment.created_at && ` · ${new Date(currentAttachment.created_at).toLocaleDateString()}`}
                      {` · ${currentIndex + 1} / ${sortedAttachments.length}${hasMore ? "+" : ""}`}
                    </span>
                  </span>
                  {canRename && <Pencil className="h-3.5 w-3.5 shrink-0 text-gray-500 group-hover/name:text-white transition-colors" />}
                </button>
              )}
            </div>

            <div className="ml-auto flex items-center gap-1.5 shrink-0">
              {isProject && (currentAttachment.id_project || currentAttachment.id) && (
                <button
                  onClick={handleToggleProjectType}
                  disabled={isTogglingVisibility}
                  title={currentAttachment.project_type === "public" ? t("library.make-private") : t("library.make-public")}
                  className="h-10 px-3.5 rounded-full bg-white/[0.08] border border-white/10 backdrop-blur-xl text-[13px] font-medium text-gray-100 flex items-center gap-1.5 hover:bg-white/[0.16] disabled:opacity-50 transition-colors"
                >
                  {isTogglingVisibility ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : currentAttachment.project_type === "public" ? (
                    <Globe className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Lock className="h-4 w-4 text-amber-400" />
                  )}
                  <span className="hidden md:inline">
                    {currentAttachment.project_type === "public" ? t("library.public") : t("library.private")}
                  </span>
                </button>
              )}
              <div className="flex items-center p-0.5 rounded-full bg-white/[0.08] border border-white/10 backdrop-blur-xl">
                <button
                  onClick={() =>
                    setReportTarget({
                      source: "library",
                      content_url: currentAttachment.url,
                      content_type: currentAttachment.file_type,
                      attachment_id: currentAttachment.id,
                    })
                  }
                  className={ROUND_BTN}
                  title={t("chat.report-tooltip")}
                  aria-label={t("chat.report-tooltip")}
                >
                  <Flag size={16} />
                </button>
                <button
                  onClick={() =>
                    setDeleteConfirm({
                      id: currentAttachment.id,
                      sourceType: currentAttachment.sourceType,
                      id_project: currentAttachment.id_project,
                    })
                  }
                  className={`${ROUND_BTN} hover:!bg-red-500`}
                  title={t("library.delete")}
                  aria-label={t("library.delete")}
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <button
                data-tour="library.download"
                onClick={(e) => handleDownload(e, currentAttachment.url)}
                className="h-10 px-4 rounded-full bg-[#DC569D] hover:bg-[#e2659f] text-white text-[13px] font-medium flex items-center gap-2 shadow-[0_8px_24px_-8px_rgba(220,86,157,0.9)] active:scale-[0.97] transition-all"
                aria-label={t("library.download")}
              >
                <Download size={16} />
                <span className="hidden sm:inline">{t("library.download")}</span>
              </button>
            </div>
          </div>

          {/* Medio */}
          <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center px-4 md:px-24 py-2">
            {currentIndex > 0 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  goToPrevious();
                }}
                aria-label={t("library.prev")}
                className="absolute left-3 md:left-6 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-white/[0.08] border border-white/10 backdrop-blur-xl text-white flex items-center justify-center hover:bg-white/[0.18] hover:scale-105 transition-all"
              >
                <ChevronLeft size={24} />
              </button>
            )}
            {currentIndex < sortedAttachments.length - 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  goToNext();
                }}
                aria-label={t("library.next")}
                className="absolute right-3 md:right-6 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-white/[0.08] border border-white/10 backdrop-blur-xl text-white flex items-center justify-center hover:bg-white/[0.18] hover:scale-105 transition-all"
              >
                <ChevronRight size={24} />
              </button>
            )}

            <div key={currentIndex} className="ui-pop max-w-full max-h-full flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
              {currentAttachment.file_type === "image" ? (
                <img
                  src={currentAttachment.url}
                  alt="Preview"
                  className="max-w-full max-h-[calc(100vh-200px)] w-auto h-auto object-contain rounded-[20px] ring-1 ring-white/10 shadow-[0_50px_100px_-30px_rgba(0,0,0,0.95)] select-none"
                />
              ) : currentAttachment.file_type === "audio" ? (
                <div className="w-[min(520px,90vw)] rounded-[28px] border border-white/10 bg-white/[0.05] backdrop-blur-2xl p-8 flex flex-col items-center gap-6">
                  <div className="group flex items-end gap-1.5 h-20" aria-hidden>
                    {[0.4, 0.8, 0.55, 1, 0.7, 0.9, 0.5, 0.75, 0.45].map((h, k) => (
                      <span
                        key={k}
                        className="eq-bar w-2 rounded-full bg-gradient-to-t from-[#DC569D] to-[#F08BC0]"
                        style={{ height: `${h * 100}%`, animationDelay: `${k * 0.1}s`, animationPlayState: "running" }}
                      />
                    ))}
                  </div>
                  <audio src={currentAttachment.url} className="w-full" controls autoPlay />
                </div>
              ) : (
                <video
                  src={currentAttachment.url}
                  className="max-w-full max-h-[calc(100vh-200px)] rounded-[20px] bg-black ring-1 ring-white/10 shadow-[0_50px_100px_-30px_rgba(0,0,0,0.95)]"
                  controls
                  autoPlay
                  preload="auto"
                />
              )}
            </div>
          </div>

          {/* Tira de miniaturas */}
          <div className="relative z-20 px-3 pb-3 md:pb-4 pt-2" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto max-w-4xl flex gap-2 overflow-x-auto px-1 py-2 [scrollbar-width:none] [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
              {sortedAttachments.map((a, k) => {
                const thumb = a.thumbnail_url || (a.file_type === "image" ? a.url : null);
                const active = k === currentIndex;
                return (
                  <button
                    key={a.id || k}
                    ref={(el) => (filmRefs.current[k] = el)}
                    onClick={() => setCurrentIndex(k)}
                    aria-label={`${k + 1}`}
                    aria-current={active}
                    className={`relative shrink-0 w-14 h-14 rounded-xl overflow-hidden bg-white/[0.06] transition-all duration-300 ${
                      active
                        ? "ring-2 ring-[#DC569D] ring-offset-2 ring-offset-black scale-110 opacity-100"
                        : "opacity-45 hover:opacity-90 hover:scale-105"
                    }`}
                  >
                    {thumb ? (
                      <img src={thumb} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />
                    ) : (
                      <span className="w-full h-full flex items-center justify-center text-gray-400">
                        {a.file_type === "audio" ? <Music size={16} /> : <Video size={16} />}
                      </span>
                    )}
                    {a.file_type === "video" && thumb && (
                      <Play className="absolute bottom-1 right-1 h-3 w-3 text-white drop-shadow" fill="currentColor" />
                    )}
                  </button>
                );
              })}
              {hasMore && (
                <button
                  onClick={loadMore}
                  disabled={isLoadingMore}
                  aria-label={t("library.load-more")}
                  className="shrink-0 w-14 h-14 rounded-xl border border-dashed border-white/20 text-gray-400 hover:text-white hover:border-white/40 flex items-center justify-center transition-colors"
                >
                  {isLoadingMore ? <Loader2 className="h-4 w-4 animate-spin" /> : <ChevronRight className="h-4 w-4" />}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div aria-hidden className="ui-float pointer-events-none absolute -top-48 -right-20 w-[560px] h-[560px] rounded-full bg-[#DC569D]/[0.07] blur-[120px]" />
      <div aria-hidden className="pointer-events-none absolute top-1/2 -left-40 w-[420px] h-[420px] rounded-full bg-[#7b3fa0]/[0.06] blur-[120px]" />

      <div data-tour="library.grid" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 120)} className="relative flex-1 overflow-y-auto">
        {/* Encabezado */}
        <div className="max-w-7xl mx-auto px-4 md:px-8 pt-8 md:pt-12">
          <div className="flex items-center gap-3">
            <h1 className="text-[28px] md:text-[34px] font-semibold tracking-tight text-white">{t("library.title")}</h1>
            <span className="h-7 px-3 rounded-full bg-white/[0.06] border border-white/[0.08] text-[12px] font-medium text-gray-300 flex items-center tabular-nums">
              {sortedAttachments.length}
              {hasMore ? "+" : ""}
            </span>
          </div>
          <p className="mt-1 text-[15px] text-gray-400">{t("library.subtitle")}</p>
        </div>

        {/* Barra pegajosa: filtros y búsqueda */}
        <div className={`sticky top-0 z-30 mt-6 transition-colors duration-300 ${scrolled ? "bg-[#0A0A0B]/80 backdrop-blur-xl" : ""}`}>
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <FilterTabs value={galleryFilter} onChange={setGalleryFilter} />
            <div data-tour="library.search" className="relative sm:w-72">
              {isReloading ? (
                <Loader2 className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#DC569D] animate-spin" />
              ) : (
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              )}
              <input
                type="text"
                placeholder={t("library.search")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full h-11 pl-10 pr-10 rounded-full bg-white/[0.04] border border-white/[0.08] text-[14px] text-white placeholder-gray-500 outline-none hover:bg-white/[0.06] focus:bg-white/[0.06] focus:border-[#DC569D]/50 focus:ring-4 focus:ring-[#DC569D]/15 transition-all"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  aria-label={t("library.cancel")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/[0.1] transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Galería */}
        <div className="max-w-7xl mx-auto px-3 md:px-8 py-5 md:py-6">
          {isReloading && sortedAttachments.length === 0 ? (
            <div className="columns-2 md:columns-3 lg:columns-4 xl:columns-5 gap-3 md:gap-4">
              {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
                <div
                  key={i}
                  className={`relative overflow-hidden rounded-[18px] bg-white/[0.03] border border-white/[0.05] break-inside-avoid mb-3 md:mb-4 ${SKELETON_H[i % SKELETON_H.length]}`}
                >
                  <div
                    className="animate-shimmer absolute inset-0 [transform:translateX(-100%)] bg-gradient-to-r from-transparent via-white/[0.06] to-transparent"
                    style={{ animationDelay: `${(i % 5) * 0.15}s` }}
                  />
                </div>
              ))}
            </div>
          ) : sortedAttachments.length === 0 ? (
            <div className="ui-pop max-w-sm mx-auto mt-16 text-center">
              <span className="ui-float mx-auto mb-6 w-16 h-16 rounded-3xl bg-gradient-to-br from-[#DC569D] to-[#7b3fa0] flex items-center justify-center text-white shadow-[0_16px_40px_-12px_rgba(220,86,157,0.8)]">
                {searchTerm ? <Search size={24} /> : <Images size={26} />}
              </span>
              <p className="text-[15px] text-gray-400">{t("library.empty")}</p>
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="mt-5 h-10 px-5 rounded-full bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-[14px] font-medium text-gray-100 transition-colors"
                >
                  {t("library.clear-search")}
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Reparto por filas (item i -> columna i % n) para que se lea de izquierda a derecha */}
              <div className="flex gap-3 md:gap-4 items-start">
                {Array.from({ length: colCount }, (_, c) => (
                  <div key={c} className="flex-1 min-w-0">
                    {sortedAttachments.map((attachment, idx) =>
                      idx % colCount === c ? (
                        <GalleryItem
                          key={attachment.id || idx}
                          attachment={attachment}
                          idx={idx}
                          onClick={setCurrentIndex}
                          onDelete={setDeleteConfirm}
                          isLoaded={loadedMedia.has(attachment.id)}
                          onLoad={handleMediaLoad}
                        />
                      ) : null,
                    )}
                  </div>
                ))}
              </div>

              {hasMore && (
                <div ref={loadMoreRef} className="flex justify-center items-center py-8">
                  {isLoadingMore ? (
                    <span className="h-10 px-5 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center gap-2 text-[13px] text-gray-400">
                      <Loader2 className="h-4 w-4 animate-spin text-[#DC569D]" />
                      {t("library.loading")}
                    </span>
                  ) : (
                    <button
                      onClick={loadMore}
                      className="h-10 px-5 rounded-full bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-[13px] font-medium text-gray-200 transition-colors"
                    >
                      {t("library.load-more")}
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Library;
