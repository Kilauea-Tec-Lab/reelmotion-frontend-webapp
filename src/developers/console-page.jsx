import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Cookies from "js-cookie";
import { BookOpen, KeyRound, Plug, ShieldCheck, Coins, Zap } from "lucide-react";
import { ChatGPTLogo, ClaudeLogo, CursorLogo } from "./brand-icons";
import { useI18n } from "../i18n/i18n-context";
import { listApiKeys, listAuthorizations, listOAuthClients } from "./api-functions";
import { MCP, samples } from "./content";
import { ApiKeysTab, ConnectedAppsTab, CopyButton, OAuthClientsTab } from "./api-tabs";
import { MCP_URL, strings } from "./console-strings";
import { PILL, SPOTLIGHT, SURFACE, trackSpotlight } from "../ui/tokens";

const TABS = [
  { id: "keys", icon: KeyRound, Component: ApiKeysTab },
  { id: "apps", icon: ShieldCheck, Component: ConnectedAppsTab },
  { id: "clients", icon: Plug, Component: OAuthClientsTab },
];

const SNIPPETS = [
  { id: "curl", sample: "curlMe" },
  { id: "claude", sample: "claudeCode" },
  { id: "cursor", sample: "cursor" },
  { id: "header", sample: "mcpApiKey" },
];

const ASSISTANTS = [
  { id: "claude", icon: ClaudeLogo },
  { id: "chatgpt", icon: ChatGPTLogo },
  { id: "cursor", icon: CursorLogo },
];

async function fetchBalance() {
  const r = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}users/tokens`, {
    headers: { Accept: "application/json", Authorization: "Bearer " + Cookies.get("token") },
  });
  const j = await r.json();
  return Number(j.data) || 0;
}

function Tile({ label, value, icon: Icon, accent, action }) {
  return (
    <div onMouseMove={trackSpotlight} className={`group/card overflow-hidden p-5 ${SURFACE}`}>
      <div aria-hidden className={SPOTLIGHT} />
      <div className={`absolute -top-8 -right-8 w-24 h-24 rounded-full blur-3xl opacity-25 ${accent}`} />
      <div className="relative flex items-center justify-between">
        <p className="text-[13px] text-gray-400">{label}</p>
        <div className="w-8 h-8 rounded-xl bg-white/[0.06] flex items-center justify-center text-gray-300">
          <Icon size={15} />
        </div>
      </div>
      <div className="relative mt-3 flex items-end justify-between gap-3">
        <p className="text-4xl font-semibold tracking-tight text-white tabular-nums">{value ?? "—"}</p>
        {action}
      </div>
    </div>
  );
}

function QuickStart({ t, freshKey }) {
  const [active, setActive] = useState("curl");
  const code = samples[SNIPPETS.find((s) => s.id === active).sample]
    .replaceAll(MCP, MCP_URL)
    .replaceAll("rm_YOUR_API_KEY", freshKey || "rm_YOUR_API_KEY");

  return (
    <section data-tour="dev.quickstart" className="rounded-[24px] border border-white/[0.08] bg-[#0e0e10]/80 backdrop-blur-xl overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_30px_80px_-30px_rgba(220,86,157,0.45)]">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.06] bg-white/[0.02]">
        <div className="flex gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
        </div>
        <p className="text-[13px] font-medium text-gray-300">{t.quick.title}</p>
        <div className="ml-auto flex gap-0.5 p-1 rounded-full bg-white/[0.04] border border-white/[0.06] overflow-x-auto">
          {SNIPPETS.map((s) => (
            <button
              key={s.id}
              onClick={() => setActive(s.id)}
              className={`text-[12px] font-medium px-3 py-1 rounded-full whitespace-nowrap transition-all ${
                active === s.id ? "bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]" : "text-gray-500 hover:text-gray-200"
              }`}
            >
              {t.quick.tabs[s.id]}
            </button>
          ))}
        </div>
      </div>
      <div className="relative">
        <pre className="p-5 pr-24 overflow-x-auto font-mono text-[13px] leading-relaxed text-gray-200">
          <code>{code}</code>
        </pre>
        <CopyButton value={code} t={t} className="absolute top-3 right-3 bg-white/[0.06] border border-white/[0.08] rounded-full px-3 py-1.5 backdrop-blur" />
      </div>
      <p className="px-5 py-3 text-xs text-gray-500 border-t border-white/[0.06]">{t.quick.hint}</p>
    </section>
  );
}

function McpCards({ t }) {
  return (
    <section data-tour="dev.mcp" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-white font-semibold text-lg tracking-tight">{t.mcp.title}</h2>
        <div className={`${PILL} font-mono text-[11px] min-w-0 hover:bg-white/[0.06]`}>
          <span className="text-gray-500">{t.mcp.url}</span>
          <span className="truncate text-gray-200">{MCP_URL}</span>
          <CopyButton value={MCP_URL} t={t} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {ASSISTANTS.map(({ id, icon: Icon }) => (
          <div key={id} onMouseMove={trackSpotlight} className={`group/card p-5 hover:-translate-y-0.5 ${SURFACE}`}>
            <div aria-hidden className={SPOTLIGHT} />
            <div className="relative flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-2xl bg-white/[0.06] border border-white/[0.08] flex items-center justify-center text-white">
                <Icon />
              </div>
              <p className="text-white text-[15px] font-semibold">{t.mcp[id].name}</p>
            </div>
            <p className="relative text-[13px] text-gray-400 leading-relaxed">{t.mcp[id].how}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function DeveloperConsole() {
  const { locale } = useI18n();
  const t = strings[locale] || strings.en;
  const [tab, setTab] = useState("keys");
  const [data, setData] = useState({ keys: [], apps: [], clients: [], balance: null });
  const [loadError, setLoadError] = useState("");
  const [freshKey, setFreshKey] = useState(null);

  // One load feeds the tiles and every tab; tabs call reload() after mutations.
  const reload = useCallback(async () => {
    try {
      const [keys, apps, clients, balance] = await Promise.all([
        listApiKeys(),
        listAuthorizations(),
        listOAuthClients(),
        fetchBalance().catch(() => null),
      ]);
      setData({ keys, apps, clients, balance });
      setLoadError("");
    } catch (err) {
      setLoadError(err.message || t.error);
    }
  }, [t.error]);

  useEffect(() => {
    reload();
  }, [reload]);

  const Active = TABS.find((x) => x.id === tab).Component;
  const tabProps = { keys: data.keys, apps: data.apps, clients: data.clients };

  return (
    <main className="relative flex-1 overflow-y-auto">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/3 w-[40rem] h-[40rem] rounded-full bg-[#DC569D]/10 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute top-96 -right-40 w-[30rem] h-[30rem] rounded-full bg-violet-500/[0.06] blur-3xl" />

      <div className="relative max-w-6xl mx-auto px-4 py-6 md:px-8 md:py-10 space-y-8">
        <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <p className="text-[13px] font-medium text-[#DC569D] mb-2">{t.eyebrow}</p>
            <h1 className="text-3xl md:text-[40px] font-semibold tracking-tight text-white leading-tight">{t.title}</h1>
            <p className="text-[15px] text-gray-400 mt-2 max-w-2xl">{t.subtitle}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className={`${PILL} hover:bg-white/[0.06]`}>
              <span className="relative flex w-2 h-2">
                <span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-60 animate-ping" />
                <span className="relative inline-flex w-2 h-2 rounded-full bg-emerald-400" />
              </span>
              {t.online}
            </span>
            <Link data-tour="dev.docs" to="/developers" className={`${PILL} whitespace-nowrap`}>
              <BookOpen size={15} className="text-[#DC569D]" /> {t.docs}
            </Link>
          </div>
        </header>

        <div className="grid gap-3 sm:grid-cols-3">
          <Tile label={t.tiles.keys} value={data.keys.length} icon={KeyRound} accent="bg-[#DC569D]" />
          <Tile label={t.tiles.apps} value={data.apps.length} icon={ShieldCheck} accent="bg-emerald-400" />
          <Tile
            label={t.tiles.balance}
            value={data.balance === null ? null : Math.floor(data.balance).toLocaleString("en-US")}
            icon={Coins}
            accent="bg-amber-300"
            action={
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event("openTokenModal"))}
                className="inline-flex items-center gap-1.5 h-9 rounded-full bg-[#DC569D] px-4 text-[13px] font-semibold text-white hover:bg-[#e2659f] hover:shadow-[0_8px_24px_-6px_rgba(220,86,157,0.6)] active:scale-[0.97] transition-all whitespace-nowrap"
              >
                <Zap size={13} /> {t.tiles.recharge}
              </button>
            }
          />
        </div>

        <QuickStart t={t} freshKey={freshKey} />
        <McpCards t={t} />

        <section className="rounded-[28px] border border-white/[0.08] bg-white/[0.02] backdrop-blur-xl p-4 md:p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <div data-tour="dev.tabs" className="flex w-full sm:inline-flex sm:w-auto gap-1 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.06] mb-6 overflow-x-auto">
            {TABS.map(({ id, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 h-9 px-4 text-[13px] font-medium rounded-xl whitespace-nowrap transition-all ${
                  tab === id ? "bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]" : "text-gray-400 hover:text-white"
                }`}
              >
                <Icon size={15} className={tab === id ? "text-[#DC569D]" : ""} /> {t.tabs[id]}
              </button>
            ))}
          </div>
          {loadError && <p className="text-sm text-red-400 mb-3">{loadError}</p>}
          <Active t={t} reload={reload} onCreated={setFreshKey} {...tabProps} />
        </section>
      </div>
    </main>
  );
}
