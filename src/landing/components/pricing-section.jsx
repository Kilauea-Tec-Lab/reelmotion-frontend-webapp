import React from "react";
import { useI18n } from "../../i18n/i18n-context";
import { Check, Coins, Clapperboard, Image as ImageIcon, Mic, ShieldCheck } from "lucide-react";
import AnimatedSection from "./animated-section";

// Costs mirror backend config/api_models.php: Kling V3 720p 10 tok/s, Nano Banana 2.1 5 tok,
// ElevenLabs 12 tok per started 1k chars, music 3 tok/s; editor export 1080p = 25 tok. 1 token = $0.01.
const EXAMPLES = [
  { icon: Clapperboard, key: "video", tokens: 50 },
  { icon: ImageIcon, key: "image", tokens: 5 },
  { icon: Mic, key: "voice", tokens: 12 },
];

const AD_BREAKDOWN = [
  { key: "clips", tokens: 150 },
  { key: "voice", tokens: 12 },
  { key: "music", tokens: 45 },
  { key: "export", tokens: 25 },
];
const AD_TOTAL = AD_BREAKDOWN.reduce((sum, row) => sum + row.tokens, 0);
const usd = (tokens) => "$" + (tokens / 100).toFixed(2);

const INCLUDED = ["video", "image", "voice", "models", "editor", "agent", "brands", "library"];

const PricingSection = ({ onOpenAuth }) => {
  const { t } = useI18n();

  return (
    <section id="pricing" className="py-20 md:py-32 bg-[#0C0C0D] relative overflow-hidden">
      {/* Dot grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />
      {/* Top glow */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[200px] pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at top, rgba(242,213,67,0.06) 0%, transparent 70%)",
          filter: "blur(30px)",
        }}
      />

      <div className="relative z-10">
        <div className="text-center">
          <AnimatedSection>
            {/* Badge */}
            <div className="flex justify-center mb-4">
              <span
                className="text-[10px] font-mono uppercase tracking-[4px] px-4 py-1.5 rounded-full"
                style={{
                  background: "rgba(242,213,67,0.07)",
                  border: "1px solid rgba(242,213,67,0.18)",
                  color: "rgba(242,213,67,0.7)",
                }}
              >
                ✦ {t("nav.pricing")}
              </span>
            </div>

            <h2
              className="text-3xl md:text-5xl font-bold pb-[0.15em]"
              style={{
                background: "linear-gradient(135deg, #ffffff 0%, #ffffff 50%, rgba(255,255,255,0.55) 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                paddingBottom: "0.2em",
              }}
            >
              {t("pricing.title")}
            </h2>
            <p className="text-gray-500 mt-4 text-lg max-w-2xl mx-auto px-6 leading-relaxed">
              {t("pricing.subtitle")}
            </p>
          </AnimatedSection>
        </div>

        {/* Pay-as-you-go card */}
        <AnimatedSection delay={0.1}>
          <div className="max-w-5xl mx-auto px-6 mt-12">
            <div className="rounded-2xl border border-[#DC569D]/40 ring-1 ring-[#DC569D]/20 bg-white/5 backdrop-blur-sm overflow-hidden grid md:grid-cols-[1fr_1.2fr]">
              <div className="p-6 md:p-8 border-b md:border-b-0 md:border-r border-white/5">
                <div className="flex items-center gap-2 mb-5">
                  <div className="w-7 h-7 rounded-full flex items-center justify-center bg-[#DC569D]/20">
                    <Coins size={14} className="text-[#DC569D]" />
                  </div>
                  <span className="text-white font-semibold">{t("pricing.payg.name")}</span>
                  <span className="ml-auto text-[10px] text-[#DC569D] border border-[#DC569D]/30 rounded-full px-2 py-0.5">
                    {t("pricing.payg.badge")}
                  </span>
                </div>
                <p className="text-sm text-white/60">{t("pricing.payg.from")}</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-bold text-white">$0.25</span>
                  <span className="text-lg text-white/60">{t("pricing.payg.per")}</span>
                </div>
                <p className="text-sm text-white/40 mt-2">{t("pricing.payg.rate")}</p>
                <p className="text-sm text-white/40">{t("pricing.payg.min")}</p>
                <button
                  onClick={() => onOpenAuth()}
                  className="w-full mt-6 py-3 rounded-xl text-sm font-semibold bg-[#DC569D] hover:bg-[#c44a87] text-white transition-all"
                >
                  {t("pricing.payg.cta")}
                </button>
              </div>

              <div className="p-6 md:p-8">
                <p className="text-[10px] font-mono uppercase tracking-[3px] text-white/40 mb-4">
                  {t("pricing.payg.included")}
                </p>
                <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5">
                  {INCLUDED.map((k) => (
                    <li key={k} className="flex items-center gap-2 text-sm text-white/70">
                      <Check size={15} className="text-[#DC569D] shrink-0" />
                      {t(`pricing.includes.${k}`)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </AnimatedSection>

        {/* What a full ad costs */}
        <AnimatedSection delay={0.15}>
          <div className="max-w-5xl mx-auto px-6 mt-6">
            <div className="rounded-2xl border border-[#F2D543]/25 bg-[#F2D543]/[0.03] p-6 md:p-8">
              <h3 className="text-xl md:text-2xl font-bold text-white">{t("pricing.ad.title")}</h3>
              <dl className="mt-5 divide-y divide-white/10">
                {AD_BREAKDOWN.map(({ key, tokens }) => (
                  <div key={key} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                    <dt className="text-white/70">{t(`pricing.ad.${key}`)}</dt>
                    <dd className="text-white/50 font-mono whitespace-nowrap">{tokens} tokens</dd>
                  </div>
                ))}
                <div className="flex items-baseline justify-between gap-4 pt-4">
                  <dt className="text-white font-semibold">{t("pricing.ad.total")}</dt>
                  <dd className="whitespace-nowrap">
                    <span className="text-3xl md:text-4xl font-bold text-[#F2D543]">{usd(AD_TOTAL)}</span>
                    <span className="text-xs text-white/40 ml-2">{AD_TOTAL} tokens</span>
                  </dd>
                </div>
              </dl>
              <p className="text-xs text-white/40 mt-2">{t("pricing.ad.note")}</p>
            </div>
          </div>
        </AnimatedSection>

        {/* Real cost examples */}
        <AnimatedSection delay={0.2}>
          <div className="max-w-5xl mx-auto px-6 mt-6 grid sm:grid-cols-3 gap-4">
            {EXAMPLES.map(({ icon: Icon, key, tokens }) => (
              <div key={key} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <div className="flex items-center gap-2 text-white/40 text-xs mb-2">
                  <Icon size={14} />
                  {t(`pricing.example.${key}`)}
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-white">{usd(tokens)}</span>
                  <span className="text-xs text-white/40">{tokens} tokens</span>
                </div>
              </div>
            ))}
          </div>
          <p className="flex items-center justify-center gap-2 text-sm font-semibold text-white/80 mt-6 px-6 max-w-5xl mx-auto">
            <ShieldCheck size={18} className="text-[#34D399] shrink-0" />
            {t("pricing.example.note")}
          </p>
        </AnimatedSection>

      </div>
    </section>
  );
};

export default PricingSection;
