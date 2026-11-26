import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Maximize2, MessageCirclePlus, PanelRightClose, Sparkles } from "lucide-react";
import { useI18n } from "../i18n/i18n-context";
import { getChatDetails } from "./functions";
import { DockContext, useChatDock } from "./use-chat-dock";

/**
 * Panel lateral derecho con una sesion del chat. Vive en ChatLayout, asi sigue
 * abierto mientras el usuario navega por /app. Reusa ChatView/Chat en modo
 * `embedded`, igual que el chat del workspace de Studio.
 */

// Diferidos como en App.jsx: arrastran chat-main y no deben cargar hasta abrir el panel.
const Chat = lazy(() => import("./chat"));
const ChatView = lazy(() => import("./chat-view"));

const KEY = "chat-dock";

const CHAT_ROUTE = /^\/app\/[0-9a-f-]{36}$/i;
// Studio ya tiene su propio panel de chat a la derecha.
const STUDIO_ROUTE = /^\/app\/projects\/[^/]+$/;

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

export function ChatDockProvider({ children }) {
  const [state, setState] = useState(() => {
    const s = readSaved();
    return { open: Boolean(s.open), chatId: s.chatId || null };
  });

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* sin storage: el panel simplemente no se recuerda */
    }
  }, [state]);

  const openDock = useCallback(
    (chatId) => setState((s) => ({ open: true, chatId: chatId === undefined ? s.chatId : chatId })),
    [],
  );
  const closeDock = useCallback(() => setState((s) => ({ ...s, open: false })), []);

  return (
    <DockContext.Provider value={{ ...state, openDock, closeDock }}>
      {children}
    </DockContext.Provider>
  );
}

function DockedChat({ chatId, onMissing }) {
  const { t } = useI18n();
  const [data, setData] = useState(null);

  useEffect(() => {
    let alive = true;
    setData(null);
    getChatDetails(chatId)
      .then((d) => alive && setData(d))
      .catch(() => alive && onMissing());
    return () => {
      alive = false;
    };
  }, [chatId, onMissing]);

  if (!data) {
    return <div className="flex flex-1 items-center justify-center text-sm text-gray-500">{t("dock.loading")}</div>;
  }
  return <ChatView key={chatId} chatData={data} embedded />;
}

/** El panel en si; va como hermano de la columna principal en ChatLayout. */
export function ChatDockPanel() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { open, chatId, openDock, closeDock } = useChatDock();
  const resetChat = useCallback(() => openDock(null), [openDock]);

  const hiddenHere = STUDIO_ROUTE.test(pathname) || (chatId && pathname === `/app/${chatId}`);
  if (!open || hiddenHere) return null;

  return (
    <aside
      data-chat-dock
      aria-label={t("dock.title")}
      className="fixed inset-0 z-40 flex flex-col bg-primarioDark pb-[env(safe-area-inset-bottom)] md:pb-0 md:relative md:inset-auto md:z-auto md:w-[420px] md:shrink-0 md:border-l md:border-gray-800"
    >
      <div className="flex h-12 shrink-0 items-center gap-1 border-b border-gray-800 px-3 pt-[env(safe-area-inset-top)] box-content md:pt-0">
        <Sparkles className="h-4 w-4 text-[#DC569D]" />
        <span className="mr-auto text-sm font-semibold">ReelBot</span>
        <button onClick={resetChat} title={t("dock.new")} aria-label={t("dock.new")} className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-white/10 hover:text-white">
          <MessageCirclePlus className="h-4 w-4" />
        </button>
        {chatId && (
          <button
            onClick={() => {
              closeDock();
              navigate(`/app/${chatId}`);
            }}
            title={t("dock.expand")}
            aria-label={t("dock.expand")}
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        )}
        <button onClick={closeDock} title={t("dock.close")} aria-label={t("dock.close")} className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-white/10 hover:text-white">
          <PanelRightClose className="h-4 w-4" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        <Suspense fallback={null}>
          {chatId ? (
            <DockedChat chatId={chatId} onMissing={resetChat} />
          ) : (
            <Chat embedded onChatCreated={openDock} />
          )}
        </Suspense>
      </div>
    </aside>
  );
}

/** Boton flotante para abrir el panel desde paginas que no son el chat. */
export function ChatDockLauncher() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const { open, openDock } = useChatDock();

  if (open || pathname === "/app" || CHAT_ROUTE.test(pathname) || STUDIO_ROUTE.test(pathname)) return null;

  return (
    <button
      data-tour="dock.launcher"
      onClick={() => openDock()}
      className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-5 z-[15] flex items-center gap-2 rounded-full bg-[#DC569D] py-3 pl-4 pr-5 text-sm font-medium text-white shadow-lg shadow-[#DC569D]/30 transition-transform hover:scale-105 hover:bg-[#c9458b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:hover:scale-100"
    >
      <Sparkles className="h-4 w-4" />
      {t("dock.launcher")}
    </button>
  );
}
