import { useRouteError, Navigate } from "react-router-dom";
import Cookies from "js-cookie";
import { AlertTriangle, Home, RotateCw, SearchX } from "lucide-react";
import { useI18n } from "../i18n/i18n-context";
import { BTN_GHOST, BTN_GLOW, CARD_GLASS } from "../ui/tokens";

function ErrorBoundary() {
  const error = useRouteError();
  const { t } = useI18n();
  const status = error?.status;

  // Sesión vencida: limpiar token y mandar al login.
  if (status === 401) {
    Cookies.remove("token");
    return <Navigate to="/login" replace />;
  }

  const missing = status === 404 || status === 403;
  const Icon = missing ? SearchX : AlertTriangle;

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[#0A0A0B] px-5 overflow-hidden">
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-[#DC569D]/10 blur-[120px]" />
      <div className={`${CARD_GLASS} max-w-md p-8 text-center`}>
        <span
          className={`mx-auto mb-5 w-14 h-14 rounded-2xl flex items-center justify-center ${
            missing ? "bg-white/[0.06] text-gray-300" : "bg-red-500/15 text-red-300"
          }`}
        >
          <Icon size={24} />
        </span>
        <h1 className="text-[22px] font-semibold text-white">
          {t(missing ? "shell.error-missing" : "shell.error-title")}
        </h1>
        <p className="mt-2 text-[15px] text-gray-400 leading-relaxed">
          {t(missing ? "shell.error-missing-sub" : "shell.error-sub")}
        </p>
        <div className="mt-7 flex flex-col gap-2">
          <button onClick={() => window.location.assign("/app")} className={`${BTN_GLOW} w-full flex items-center justify-center gap-2`}>
            <Home size={17} />
            {t("shell.error-home")}
          </button>
          {!missing && (
            <button onClick={() => window.location.reload()} className={`${BTN_GHOST} w-full h-[52px]`}>
              <RotateCw size={16} />
              {t("shell.error-retry")}
            </button>
          )}
        </div>
        {status && <p className="mt-5 text-[12px] text-gray-600">{t("shell.error-code").replace("{n}", status)}</p>}
      </div>
    </div>
  );
}

export default ErrorBoundary;
