import {
  Outlet,
  useLoaderData,
  useLocation,
  useRevalidator,
} from "react-router-dom";
import { useCallback, useEffect, useState, lazy, Suspense } from "react";
import ChatSidebar from "./components/chat-sidebar";
import PendingApprovalScreen from "./components/pending-approval-screen";
import { TourProvider } from "../tour/tour-provider";
import { useTour } from "../tour/use-tour";

// 3.5k lineas que antes viajaban en el bundle principal y ejecutaban todos
// sus hooks en cada render del layout, aunque el modal estuviera cerrado.
const AiLabModal = lazy(() => import("./components/ai-lab-modal"));
import { Menu, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "../i18n/i18n-context";

// Cuenta nueva (sin chats): arranca sola la guia "Soy nuevo", una vez por usuario.
function AutoOnboarding({ isNew, userId }) {
  const tour = useTour();
  const { pathname } = useLocation();
  useEffect(() => {
    if (!isNew || pathname !== "/app") return;
    const key = `rm:onboarded:${userId ?? "me"}`;
    try {
      if (localStorage.getItem(key)) return;
    } catch {
      return;
    }
    // La marca se pone al arrancar (no antes): StrictMode monta dos veces.
    const id = setTimeout(() => {
      try {
        localStorage.setItem(key, "1");
      } catch { /* sin storage: igual mostramos la guia */ }
      tour.startTour("recorrido");
    }, 800);
    return () => clearTimeout(id);
  }, [isNew, userId, pathname, tour]);
  return null;
}

function ChatLayout() {
  const chatData = useLoaderData();
  const { t } = useI18n();
  const revalidator = useRevalidator();
  const [searchQuery, setSearchQuery] = useState("");
  const [isAiLabOpen, setIsAiLabOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  // La guia necesita el sidebar visible para señalar sus botones (en movil es un drawer).
  const openSidebarForTour = useCallback(() => {
    if (window.innerWidth < 768) setIsSidebarOpen(true);
  }, []);

  // AI Lab es una accion primaria: se precarga cuando el navegador esta ocioso,
  // asi sale del arranque critico pero abre instantaneo.
  useEffect(() => {
    if (typeof requestIdleCallback !== "function") return;
    const id = requestIdleCallback(() => import("./components/ai-lab-modal"));
    return () => cancelIdleCallback(id);
  }, []);

  // ponytail: red de seguridad para sesiones viejas; el login ya no da token a cuentas sin aprobar
  // y el backend bloquea escrituras (Authenticate). Solo en /app, no /editor.
  if (chatData?.user?.approval_status === "pending") {
    return (
      <div className="flex h-screen">
        <PendingApprovalScreen />
      </div>
    );
  }

  return (
    <TourProvider onNeedSidebar={openSidebarForTour}>
    <AutoOnboarding isNew={(chatData?.chats || []).length === 0} userId={chatData?.user?.id} />
    <div className="relative flex h-screen bg-[#0A0A0B] text-white overflow-hidden">
      {/* Atmósfera: un brillo tenue del acento detrás de todo */}
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 w-[900px] h-[500px] -translate-x-1/2 rounded-full bg-[#DC569D]/[0.07] blur-[140px]" />
      {/* Mobile sidebar backdrop */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-20 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <ChatSidebar
        chats={chatData?.chats || []}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        user={chatData?.user || {}}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        {/* Mobile top bar */}
        <header className="md:hidden relative z-10 flex items-center justify-between gap-3 px-3 pt-[env(safe-area-inset-top)] h-[calc(3.5rem+env(safe-area-inset-top))] border-b border-white/[0.06] bg-[#0A0A0B]/70 backdrop-blur-2xl backdrop-saturate-150 flex-shrink-0">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#DC569D]/40 to-transparent" />
          <button
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Menu"
            className="w-10 h-10 rounded-full flex items-center justify-center bg-white/[0.06] border border-white/[0.08] text-gray-200 active:scale-95 transition-transform"
          >
            <Menu size={19} />
          </button>
          <Link to="/app" className="absolute left-1/2 -translate-x-1/2">
            <img src="/logos/logo_reelmotion.webp" alt="Reelmotion AI" className="h-6" />
          </Link>
          <Link
            to="/app"
            aria-label={t("sidebar.new-chat")}
            className="w-10 h-10 rounded-full flex items-center justify-center bg-[#DC569D] text-white shadow-[0_0_20px_rgba(220,86,157,0.45)] active:scale-95 transition-transform"
          >
            <Plus size={19} />
          </Link>
        </header>
        <Outlet
          context={{
            revalidate: revalidator.revalidate,
            openAiLab: () => setIsAiLabOpen(true),
          }}
        />
      </div>

      {isAiLabOpen && (
        <Suspense fallback={null}>
          <AiLabModal isOpen onClose={() => setIsAiLabOpen(false)} />
        </Suspense>
      )}
    </div>
    </TourProvider>
  );
}

export default ChatLayout;
