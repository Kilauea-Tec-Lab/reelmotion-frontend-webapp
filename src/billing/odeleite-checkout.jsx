import { useEffect, useRef, useState } from "react";
import Cookies from "js-cookie";
import { ExternalLink, Loader2 } from "lucide-react";
import { useI18n } from "../i18n/i18n-context";

const API = import.meta.env.VITE_APP_BACKEND_URL;
const POLL_MS = 4000;
export const ODELEITE_MAX_USD = 1000; // Límite por link de Odeleite.
const FAILED = ["expired", "cancelled", "failed"];

const authHeaders = () => ({
  "Content-Type": "application/json",
  Accept: "application/json", // Sin esto Laravel responde errores (429, 401) en HTML.
  Authorization: "Bearer " + Cookies.get("token"),
});

/**
 * Pago con cripto vía Odeleite: crea el link en nuestro backend, lo muestra en un
 * iframe y consulta el estado hasta que el backend lo acredite. Los tokens solo
 * los suma el backend al confirmar el pago con Odeleite.
 *
 * @param {{ breakdown: { total: number, tokens: number, vatAmount: number, taxAmount: number },
 *   onPaid: () => Promise<void> | void, onFailed: (message: string) => void }} props
 */
export default function OdeleiteCheckout({ breakdown, onPaid, onFailed }) {
  const { t } = useI18n();
  const [checkout, setCheckout] = useState(null);

  const started = useRef(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Crea el link una sola vez: el ref evita el doble POST del StrictMode (cada uno es un link en Odeleite).
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    fetch(`${API}payments/odeleite`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        amount: breakdown.total,
        tokens: breakdown.tokens,
        tax_amount: breakdown.vatAmount || breakdown.taxAmount,
      }),
    })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.public_url) throw new Error(result.message);
        if (alive.current) setCheckout({ id: result.id, url: result.public_url });
      })
      .catch((error) => {
        if (alive.current) onFailed(error.message || t("chat.tokens.odeleite-error"));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Polling: se detiene al desmontar (cerrar el modal o volver atrás).
  useEffect(() => {
    if (!checkout) return undefined;
    let done = false;
    const tick = async () => {
      try {
        const response = await fetch(`${API}payments/odeleite/${checkout.id}`, { headers: authHeaders() });
        if (!response.ok || done) return;
        const { status, credited } = await response.json();
        if (credited) {
          done = true;
          await onPaid();
        } else if (FAILED.includes(status)) {
          done = true;
          onFailed(t("chat.tokens.odeleite-expired"));
        }
      } catch {
        // Fallo de red puntual: el siguiente tick lo reintenta.
      }
    };
    const timer = setInterval(() => !done && tick(), POLL_MS);
    return () => {
      done = true;
      clearInterval(timer);
    };
  }, [checkout, onPaid, onFailed, t]);

  if (!checkout) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-gray-300">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
        {t("chat.tokens.odeleite-starting")}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <iframe
        src={checkout.url}
        title={t("chat.tokens.crypto")}
        allow="clipboard-write"
        className="h-[min(760px,72vh)] w-full rounded-2xl border-0 bg-transparent"
      />
      <p className="flex items-center gap-2 text-sm text-gray-400" role="status">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        {t("chat.tokens.odeleite-waiting")}
      </p>
      <a
        href={checkout.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-sm text-[#DC569D] hover:underline"
      >
        <ExternalLink className="h-4 w-4" aria-hidden />
        {t("chat.tokens.odeleite-open-tab")}
      </a>
    </div>
  );
}
