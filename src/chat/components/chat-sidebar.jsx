import {
  Search,
  MessageSquare,
  LogOut,
  User,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clapperboard,
  LibraryBig,
  Pencil,
  Trash2,
  Loader2,
  Code2,
  LifeBuoy,
  MessageCircle,
  Film,
  Users,
  Briefcase,
  ArrowUpRight,
  X,
} from "lucide-react";
import { Link, useLocation, useParams, useNavigate, useRevalidator } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import Cookies from "js-cookie";
import { useI18n } from "../../i18n/i18n-context";
import { notifyAppLogout } from "../../utils/nativeBridge";
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP_URL } from "../../utils/support";
import { isAdmin } from "../../admin/functions";
import Modal from "../../ui/modal";
import Field from "../../ui/field";
import { BTN_GLOW, BTN_GHOST } from "../../ui/tokens";
import TokenPill from "../../shell/token-pill";
import Notifications from "../../shell/notifications";
import { useTour } from "../../tour/use-tour";

// Menú principal: solo lo esencial. Todo lo demás vive en el menú de usuario.
const NAV = [
  { to: "/app/projects", icon: Film, key: "sidebar.projects", tour: "nav.projects" },
  { to: "/editor", icon: Clapperboard, key: "sidebar.editor", tour: "nav.editor", external: true },
  { to: "/app/library", icon: LibraryBig, key: "sidebar.library", tour: "nav.library" },
  { to: "/app/brands", icon: Briefcase, key: "sidebar.brands", tour: "nav.brands" },
];

async function postChat(path, fields) {
  const formData = new FormData();
  Object.entries(fields).forEach(([k, v]) => formData.append(k, v));
  const response = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}${path}`, {
    method: "POST",
    headers: { Authorization: "Bearer " + Cookies.get("token") },
    body: formData,
  });
  if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
  const data = (response.headers.get("content-type") || "").includes("application/json") ? await response.json() : {};
  if (data?.success === false) throw new Error(data?.message || `Failed: ${path}`);
}

const initials = (name) => {
  if (!name) return "U";
  const parts = name.trim().split(" ");
  return (parts.length >= 2 ? parts[0][0] + parts[1][0] : name[0]).toUpperCase();
};

function ChatSidebar({ chats, searchQuery, onSearchChange, user, isOpen = false, onClose }) {
  // Colapsado solo en desktop; en móvil el sidebar ya es un overlay.
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem("sidebar-collapsed") === "1"; } catch { return false; }
  });
  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem("sidebar-collapsed", next ? "1" : "0"); } catch { /* sin storage */ }
  };
  const lbl = collapsed ? "md:hidden" : "";
  const { pathname } = useLocation();
  const isActive = (to) => (to === "/app" ? pathname === "/app" || pathname === "/app/" : pathname.startsWith(to));

  const { chatId } = useParams();
  const navigate = useNavigate();
  const guide = useTour();
  const revalidator = useRevalidator();
  const { t, locale, setLocale } = useI18n();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const menuRef = useRef(null);

  const [editChatId, setEditChatId] = useState(null);
  const [editChatTitle, setEditChatTitle] = useState("");
  const [deleteChatId, setDeleteChatId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [localChatTitles, setLocalChatTitles] = useState({});

  const handleLogOut = () => {
    Cookies.remove("token");
    notifyAppLogout("user");
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    if (!showUserMenu) return;
    const onDown = (e) => menuRef.current && !menuRef.current.contains(e.target) && setShowUserMenu(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [showUserMenu]);

  const filteredChats = chats.filter((chat) => chat.title.toLowerCase().includes(searchQuery.toLowerCase()));

  const closeEdit = () => !busy && (setEditChatId(null), setEditChatTitle(""));
  const closeDelete = () => !busy && setDeleteChatId(null);

  const handleEditChat = async () => {
    const title = editChatTitle.trim();
    if (!editChatId || !title) return;
    setBusy(true);
    try {
      await postChat("chat/edit-chat", { chat_id: editChatId, title });
      setLocalChatTitles((prev) => ({ ...prev, [editChatId]: title }));
      setEditChatId(null);
      revalidator.revalidate();
    } catch (error) {
      console.error("Error editing chat:", error);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteChat = async () => {
    if (!deleteChatId) return;
    setBusy(true);
    try {
      await postChat("chat/destroy-chat", { chat_id: deleteChatId });
      if (chatId === deleteChatId) navigate("/app");
      setDeleteChatId(null);
      revalidator.revalidate();
    } catch (error) {
      console.error("Error deleting chat:", error);
    } finally {
      setBusy(false);
    }
  };

  const navClass = (to) =>
    `group relative w-full flex items-center gap-3 h-10 px-3 rounded-xl text-[14px] font-medium transition-all duration-200 ${
      isActive(to)
        ? "bg-white/[0.08] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
        : "text-gray-400 hover:text-white hover:bg-white/[0.04]"
    } ${collapsed ? "md:w-10 md:mx-auto md:px-0 md:justify-center" : ""}`;

  const menuItem = "w-full flex items-center gap-3 px-2 h-12 rounded-2xl text-[15px] text-gray-100 hover:bg-white/[0.06] hover:text-white transition-colors";
  const iconTile = "w-8 h-8 shrink-0 rounded-xl bg-white/[0.06] text-gray-300 flex items-center justify-center";
  const sectionLabel = "px-3 pt-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 first:pt-1";
  const helpTile = "flex flex-col items-center justify-center gap-1.5 h-[68px] rounded-2xl bg-white/[0.04] text-[13px] font-medium text-gray-200 hover:bg-white/[0.08] hover:text-white transition-colors";

  return (
    <aside
      className={`fixed md:relative inset-y-0 left-0 z-40 w-full md:w-[272px] ${collapsed ? "md:w-[72px]" : ""} bg-[#0A0A0B] md:bg-[#0E0E10]/70 pt-[env(safe-area-inset-top)] md:pt-0 backdrop-blur-2xl border-r border-white/[0.06] flex flex-col transition-[transform,width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${isOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0`}
    >
      {editChatId && (
        <Modal onClose={closeEdit}>
          <h3 className="text-[22px] font-semibold tracking-[-0.02em] text-white mb-5">{t("sidebar.edit-chat")}</h3>
          <Field
            label={t("sidebar.chat-name")}
            value={editChatTitle}
            onChange={(e) => setEditChatTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleEditChat()}
            autoFocus
          />
          <div className="flex gap-3 mt-6">
            <button onClick={closeEdit} disabled={busy} className={`flex-1 ${BTN_GHOST} h-[52px]`}>
              {t("sidebar.cancel")}
            </button>
            <button onClick={handleEditChat} disabled={busy || !editChatTitle.trim()} className={`flex-1 ${BTN_GLOW} disabled:opacity-50`}>
              <span className="relative flex items-center justify-center gap-2">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {busy ? t("sidebar.saving") : t("sidebar.save")}
              </span>
            </button>
          </div>
        </Modal>
      )}

      {deleteChatId && (
        <Modal onClose={closeDelete}>
          <div className="w-12 h-12 rounded-2xl bg-red-500/10 flex items-center justify-center mb-4">
            <Trash2 className="h-5 w-5 text-red-400" />
          </div>
          <h3 className="text-[22px] font-semibold tracking-[-0.02em] text-white mb-2">{t("sidebar.delete-chat")}</h3>
          <p className="text-[15px] text-gray-400 mb-6">{t("sidebar.delete-confirm")}</p>
          <div className="flex gap-3">
            <button onClick={closeDelete} disabled={busy} className={`flex-1 ${BTN_GHOST} h-[52px]`}>
              {t("sidebar.cancel")}
            </button>
            <button
              onClick={handleDeleteChat}
              disabled={busy}
              className="flex-1 h-[52px] rounded-2xl bg-red-500/90 hover:bg-red-500 text-white text-[15px] font-semibold active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {busy ? t("sidebar.deleting") : t("sidebar.delete")}
            </button>
          </div>
        </Modal>
      )}

      {/* Logo + campana */}
      <div className={`flex items-center shrink-0 h-16 ${collapsed ? "md:flex-col md:justify-center md:h-auto md:py-4 md:gap-3" : ""} px-5 gap-2`}>
        <Link to="/app" onClick={onClose} className="flex-1 min-w-0">
          <img src="/logos/logo_reelmotion.webp" alt="Reelmotion AI" className={`h-6 w-auto ${lbl}`} />
          {collapsed && <img src="/logos/icon_r.png" alt="Reelmotion AI" className="hidden md:block h-7 w-auto mx-auto" />}
        </Link>
        <Notifications userId={user?.id} />
        <button
          onClick={onClose}
          aria-label="Close"
          className="md:hidden w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/[0.08] transition-colors"
        >
          <X size={20} />
        </button>
      </div>

      <button
        onClick={toggleCollapsed}
        className="hidden md:flex absolute top-5 -right-3 h-6 w-6 items-center justify-center rounded-full bg-[#1c1c1f] border border-white/10 text-gray-400 hover:text-white hover:border-[#DC569D]/60 transition-colors z-10"
        aria-label={collapsed ? "Expand" : "Collapse"}
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      {/* Acción principal + navegación */}
      <div className={`px-3 pb-3 space-y-1 ${collapsed ? "md:px-2" : ""}`}>
        <Link
          to="/app"
          onClick={onClose}
          data-tour="nav.new_chat"
          title={t("sidebar.new-chat")}
          className={`group ${BTN_GLOW} !h-11 w-full flex items-center justify-center mb-3 ${collapsed ? "md:w-11 md:mx-auto" : ""}`}
        >
          <span className="relative flex items-center gap-2">
            <Plus size={18} />
            <span className={lbl}>{t("sidebar.new-chat")}</span>
          </span>
        </Link>

        {NAV.map((item) => { const { to, key, tour, external } = item; return (
          <Link key={to} to={to} onClick={(e) => {
            onClose?.();
            // Si una guia del chat apunta al Editor, el editor sigue con su propia guia.
            if (external && guide.target() === tour) { e.preventDefault(); navigate(`${to}?tour=basics`); }
          }} data-tour={tour} title={t(key)} className={navClass(to)}>
            {isActive(to) && <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-[#DC569D] shadow-[0_0_10px_rgba(220,86,157,0.8)]" />}
            <item.icon size={18} className={isActive(to) ? "text-[#DC569D]" : ""} />
            <span className={`flex-1 ${lbl}`}>{t(key)}</span>
            {external && <ArrowUpRight size={14} className={`text-gray-600 group-hover:text-gray-300 transition-colors ${lbl}`} />}
          </Link>
        );})}
      </div>

      {/* Historial de chats */}
      {collapsed && (
        <button
          onClick={toggleCollapsed}
          title={t("sidebar.your-chats")}
          className="hidden md:flex w-10 h-10 mx-auto items-center justify-center rounded-xl text-gray-500 hover:text-white hover:bg-white/[0.04] transition-colors"
        >
          <MessageSquare size={18} />
        </button>
      )}

      <div className={`flex-1 min-h-0 flex flex-col border-t border-white/[0.06] ${lbl}`}>
        <div className="px-3 pt-4 pb-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={15} />
            <input
              type="text"
              placeholder={t("sidebar.search-chats")}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full h-9 bg-white/[0.04] border border-white/[0.06] rounded-xl pl-9 pr-3 text-[13px] text-white placeholder-gray-500 outline-none focus:bg-white/[0.06] focus:border-[#DC569D]/50 transition-all"
            />
          </div>
        </div>
        <p className="px-5 pt-2 pb-1.5 text-[11px] font-medium text-gray-500">{t("sidebar.your-chats")}</p>

        <div className="flex-1 overflow-y-auto custom-scrollbar px-2 pb-2">
          {filteredChats.map((chat) => {
            const active = chatId === String(chat.id);
            return (
              <div key={chat.id} className="relative group">
                <Link
                  to={`/app/${chat.id}`}
                  onClick={onClose}
                  className={`block pl-3 pr-16 py-2 rounded-xl text-[13px] truncate transition-colors ${
                    active ? "bg-white/[0.08] text-white" : "text-gray-400 hover:bg-white/[0.04] hover:text-gray-200"
                  }`}
                >
                  {localChatTitles[chat.id] ?? chat.title}
                </Link>
                <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                  <button
                    onClick={() => {
                      setEditChatId(chat.id);
                      setEditChatTitle(localChatTitles[chat.id] ?? chat.title);
                    }}
                    className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-white/[0.08] transition-colors"
                    aria-label={t("sidebar.edit-chat")}
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    onClick={() => setDeleteChatId(chat.id)}
                    className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-white/[0.08] transition-colors"
                    aria-label={t("sidebar.delete-chat")}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tokens + usuario */}
      <div className={`p-3 space-y-2 border-t border-white/[0.06] ${collapsed ? "md:px-2 md:mt-auto" : ""}`} ref={menuRef}>
        <TokenPill userId={user?.id} collapsed={collapsed} />

        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className={`w-full flex items-center gap-3 p-2 rounded-2xl hover:bg-white/[0.05] transition-colors ${collapsed ? "md:justify-center" : ""}`}
          >
            {user.image ? (
              <img src={user.image} alt="" className="w-8 h-8 rounded-full object-cover ring-1 ring-white/10" />
            ) : (
              <span className="w-8 h-8 shrink-0 rounded-full bg-gradient-to-br from-[#DC569D] to-[#a83e78] flex items-center justify-center text-[12px] font-semibold text-white">
                {initials(user.name)}
              </span>
            )}
            <span className={`flex-1 min-w-0 text-left ${lbl}`}>
              <span className="block text-[13px] font-medium text-white truncate">{user.name || "User"}</span>
              <span className="block text-[11px] text-gray-500 truncate">{user.email || ""}</span>
            </span>
            <ChevronDown size={15} className={`text-gray-500 transition-transform ${lbl} ${showUserMenu ? "rotate-180" : ""}`} />
          </button>

          {showUserMenu && (
            <div
              className={`ui-fade absolute bottom-full left-0 right-0 mb-2 z-50 p-2 rounded-3xl border border-white/10 bg-[#141416]/95 backdrop-blur-2xl shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)] ${
                collapsed ? "md:bottom-0 md:left-full md:right-auto md:ml-3 md:mb-0 md:w-72" : ""
              }`}
              onClick={(e) => e.target.closest("a,[data-close]") && setShowUserMenu(false)}
            >
              <p className={sectionLabel}>{t("shell.account")}</p>
              <Link to="/app/profile" className={menuItem}>
                <span className={iconTile}><User size={16} /></span>
                {t("sidebar.my-profile")}
              </Link>
              <Link to="/app/developers" className={menuItem} data-tour="nav.developers">
                <span className={iconTile}><Code2 size={16} /></span>
                {t("sidebar.developers")}
              </Link>
              {isAdmin(user) && (
                <Link to="/app/users" className={menuItem} data-tour="nav.users">
                  <span className={iconTile}><Users size={16} /></span>
                  <span className="flex-1">{t("sidebar.users")}</span>
                  {user.pending_approvals > 0 && (
                    <span className="min-w-6 h-6 px-2 rounded-full bg-[#DC569D] text-white text-[12px] font-bold flex items-center justify-center">
                      {user.pending_approvals}
                    </span>
                  )}
                </Link>
              )}

              <p className={sectionLabel}>{t("shell.language")}</p>
              <div className="grid grid-cols-2 gap-1.5 px-1">
                {[
                  ["es", "Español"],
                  ["en", "English"],
                ].map(([l, label]) => (
                  <button
                    key={l}
                    onClick={() => setLocale(l)}
                    aria-pressed={locale === l}
                    className={`h-10 rounded-xl text-[14px] font-medium transition-all ${
                      locale === l
                        ? "bg-[#DC569D]/15 text-white ring-1 ring-[#DC569D]/50"
                        : "bg-white/[0.04] text-gray-400 hover:bg-white/[0.08] hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <p className={sectionLabel}>{t("shell.help")}</p>
              <div className="grid grid-cols-2 gap-1.5 px-1">
                <a href={`mailto:${SUPPORT_EMAIL}`} className={helpTile}>
                  <LifeBuoy size={18} className="text-gray-300" />
                  {t("shell.email")}
                </a>
                <a href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={helpTile}>
                  <MessageCircle size={18} className="text-[#25D366]" />
                  WhatsApp
                </a>
              </div>

              <div className="my-2 mx-2 h-px bg-white/[0.06]" />
              <button data-close onClick={handleLogOut} className={`${menuItem} text-red-300 hover:text-red-200 hover:bg-red-500/10`}>
                <span className={`${iconTile} bg-red-500/10 text-red-300`}><LogOut size={16} /></span>
                {t("sidebar.log-out")}
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

export default ChatSidebar;
