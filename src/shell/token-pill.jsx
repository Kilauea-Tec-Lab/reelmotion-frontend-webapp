import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Cookies from "js-cookie";
import { Coins, Plus } from "lucide-react";
import { useI18n } from "../i18n/i18n-context";
import { createPusherClient } from "@/pusher";

// Stripe/PayPal solo se cargan cuando alguien abre la compra.
const BuyTokensModal = lazy(() => import("../billing/buy-tokens-modal"));

/** Saldo de tokens + botón comprar. Dueño único del modal de compra en /app. */
export default function TokenPill({ userId, collapsed = false }) {
  const { t } = useI18n();
  const [tokens, setTokens] = useState(null);
  const [open, setOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  const fetchTokens = useCallback(async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}users/tokens`, {
        headers: { Authorization: "Bearer " + Cookies.get("token") },
      });
      if (res.ok) setTokens(Number((await res.json()).data) || 0);
    } catch (error) {
      console.error("Error fetching tokens:", error);
    }
  }, []);

  useEffect(() => {
    fetchTokens();
  }, [fetchTokens]);

  useEffect(() => {
    const pusher = createPusherClient();
    if (!pusher || !userId) return;
    const name = `private-get-user-tokens.${userId}`;
    pusher.subscribe(name).bind("fill-user-tokens", fetchTokens);
    return () => {
      pusher.channel(name)?.unbind("fill-user-tokens", fetchTokens);
      pusher.unsubscribe(name);
    };
  }, [userId, fetchTokens]);

  // Otras pantallas piden la compra con este evento.
  useEffect(() => {
    const openModal = () => setOpen(true);
    window.addEventListener("openTokenModal", openModal);
    return () => window.removeEventListener("openTokenModal", openModal);
  }, []);

  // /app?buyTokens=1 abre la compra (el editor externo enlaza aquí).
  useEffect(() => {
    if (searchParams.get("buyTokens") !== "1") return;
    setOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete("buyTokens");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const balance = tokens === null ? "—" : tokens.toLocaleString();

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        title={t("chat.buy-tokens")}
        data-tour="header.tokens"
        className={`group w-full flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] hover:border-[#DC569D]/40 transition-all ${
          collapsed ? "md:w-10 md:h-10 md:mx-auto md:justify-center md:p-0 px-3 py-2.5" : "px-3 py-2.5"
        }`}
      >
        <Coins size={18} className="text-[#F2D543] shrink-0" />
        <span className={`flex-1 text-left min-w-0 ${collapsed ? "md:hidden" : ""}`}>
          <span className="block text-[11px] text-gray-500 leading-none mb-1">{t("shell.tokens")}</span>
          <span className="block text-[15px] font-semibold text-white leading-none tabular-nums">{balance}</span>
        </span>
        <span
          className={`w-7 h-7 rounded-full bg-[#DC569D] text-white flex items-center justify-center shadow-[0_4px_16px_-4px_rgba(220,86,157,0.7)] group-hover:scale-110 transition-transform ${collapsed ? "md:hidden" : ""}`}
        >
          <Plus size={16} />
        </span>
      </button>
      {open && (
        <Suspense fallback={null}>
          <BuyTokensModal tokens={tokens ?? 0} onClose={() => setOpen(false)} onPurchased={fetchTokens} />
        </Suspense>
      )}
    </>
  );
}
