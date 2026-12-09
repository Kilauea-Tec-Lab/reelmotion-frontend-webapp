import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, BellOff, Film, Image as ImageIcon, AlertCircle, X } from "lucide-react";
import { useI18n } from "../i18n/i18n-context";
import { getUserNotifications, deleteNotification } from "../auth/functions";
import { createPusherClient } from "@/pusher";

function useTimeAgo() {
  const { t } = useI18n();
  return (dateString) => {
    const mins = Math.floor((Date.now() - new Date(dateString)) / 60000);
    const hrs = Math.floor(mins / 60);
    const days = Math.floor(hrs / 24);
    if (mins < 1) return t("chat.time.just-now");
    if (mins < 60) return t("chat.time.minutes-ago").replace("{n}", mins);
    if (hrs < 24) return t(hrs === 1 ? "chat.time.hour-ago" : "chat.time.hours-ago").replace("{n}", hrs);
    return t(days === 1 ? "chat.time.day-ago" : "chat.time.days-ago").replace("{n}", days);
  };
}

// shortcut: el backend no manda el tipo, se deduce del texto; si algún día manda `type`, usarlo aquí.
function kindOf(text = "") {
  if (/fail|error|fall/i.test(text)) return { Icon: AlertCircle, tone: "bg-red-500/15 text-red-300" };
  if (/video/i.test(text)) return { Icon: Film, tone: "bg-[#DC569D]/15 text-[#F08BC0]" };
  if (/image|imagen/i.test(text)) return { Icon: ImageIcon, tone: "bg-emerald-500/15 text-emerald-300" };
  return { Icon: Bell, tone: "bg-white/[0.06] text-gray-300" };
}

/** Campana con dropdown de vidrio. No hay estado "leído" en backend: quitar = borrar. */
export default function Notifications({ userId }) {
  const { t } = useI18n();
  const timeAgo = useTimeAgo();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const load = useCallback(async () => {
    const res = await getUserNotifications();
    const list = res?.data || [];
    setItems(Array.isArray(list) ? list : []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const pusher = createPusherClient();
    if (!pusher || !userId) return;
    const name = `private-get-notifications.${userId}`;
    pusher.subscribe(name).bind("fill-notifications", load);
    return () => {
      pusher.channel(name)?.unbind("fill-notifications", load);
      pusher.unsubscribe(name);
    };
  }, [userId, load]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const dismiss = async (id) => {
    setItems((prev) => prev.filter((x) => x.id !== id));
    await deleteNotification(id);
  };

  const clearAll = async () => {
    const ids = items.map((n) => n.id);
    setItems([]);
    await Promise.all(ids.map((id) => deleteNotification(id)));
    load(); // por si alguna falló, vuelve a mostrarla
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        aria-label={t("chat.notifications")}
        aria-expanded={open}
        className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
          open ? "bg-white/[0.1] text-white" : "text-gray-400 hover:text-white hover:bg-white/[0.08]"
        }`}
      >
        <Bell size={18} />
        {items.length > 0 && (
          <span className="absolute top-0.5 right-0.5 min-w-4 h-4 px-1 rounded-full bg-[#DC569D] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#0A0A0B]">
            {items.length > 9 ? "9+" : items.length}
          </span>
        )}
      </button>

      {open && (
        <div className="ui-fade absolute top-11 left-0 z-50 w-[340px] max-w-[calc(100vw-24px)] rounded-3xl border border-white/[0.14] bg-gradient-to-b from-[#101012] to-[#050506] backdrop-blur-[40px] backdrop-saturate-[1.8] shadow-[inset_0_1px_0_rgba(255,255,255,0.25),inset_0_0_0_1px_rgba(255,255,255,0.04),0_30px_80px_-12px_rgba(0,0,0,0.85),0_0_0_1px_rgba(0,0,0,0.3)] overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute -top-24 -left-16 w-56 h-56 rounded-full bg-[#DC569D]/20 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
          <div className="relative flex items-center justify-between px-5 pt-4 pb-3 border-b border-white/[0.08]">
            <h3 className="text-[16px] font-semibold text-white">{t("chat.notifications")}</h3>
            {items.length > 0 && (
              <button
                onClick={clearAll}
                className="h-8 px-3 rounded-full text-[12px] font-medium text-gray-200 bg-white/[0.08] border border-white/[0.1] hover:bg-white/[0.14] hover:text-white transition-colors"
              >
                {t("shell.clear-all")}
              </button>
            )}
          </div>

          {items.length > 0 ? (
            <ul className="relative max-h-[400px] overflow-y-auto custom-scrollbar p-2">
              {items.map((n) => {
                const kind = kindOf(n.notification);
                return (
                  <li key={n.id} className="group flex items-center gap-3 p-3 rounded-2xl hover:bg-white/[0.08] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-all">
                    <span className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${kind.tone}`}>
                      <kind.Icon size={18} />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[14px] leading-snug text-white">{n.notification}</span>
                      <span className="block text-[12px] text-gray-500 mt-0.5">{timeAgo(n.created_at)}</span>
                    </span>
                    <button
                      onClick={() => dismiss(n.id)}
                      aria-label={t("shell.dismiss")}
                      title={t("shell.dismiss")}
                      className="w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-gray-500 hover:text-white hover:bg-white/[0.08] md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-all"
                    >
                      <X size={15} />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="relative px-8 pt-6 pb-10 text-center">
              <span className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-white/[0.05] flex items-center justify-center">
                <BellOff size={22} className="text-gray-500" />
              </span>
              <p className="text-[15px] font-medium text-white">{t("shell.notifications-empty")}</p>
              <p className="mt-1 text-[13px] text-gray-500 leading-relaxed">{t("shell.notifications-empty-sub")}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
