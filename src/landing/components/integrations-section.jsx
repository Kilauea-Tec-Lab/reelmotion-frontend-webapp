import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import AnimatedSection from "./animated-section";
import { useI18n } from "../../i18n/i18n-context";
import { ChatGPTLogo, ClaudeLogo } from "./brand-logos";

// Compact strip for agencies & developers; the full docs live at /developers.
const IntegrationsSection = ({ onOpenAuth }) => {
  const { t } = useI18n();

  return (
    <section id="integrations" className="py-14 bg-[#0C0C0D]">
      <AnimatedSection className="max-w-5xl mx-auto px-6">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 md:p-8 flex flex-col md:flex-row md:items-center gap-6">
          <div className="flex-1">
            <span className="text-[10px] font-mono uppercase tracking-[3px] text-[#A78BFA]">
              {t("integrations.badge")}
            </span>
            <h2 className="text-2xl font-bold text-white mt-2">{t("integrations.title")}</h2>
            <p className="text-sm text-gray-400 mt-2 leading-relaxed">{t("integrations.subtitle")}</p>
            <div className="flex items-center gap-3 mt-4 text-white/60">
              <ClaudeLogo size={20} />
              <ChatGPTLogo size={20} />
              <span className="text-[11px] font-mono text-white/35">{t("integrations.note")}</span>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
            <Link
              to="/developers"
              className="inline-flex justify-center items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold border border-white/15 text-white hover:border-white/30 transition-all"
            >
              {t("integrations.cta")}
              <ArrowRight size={15} />
            </Link>
            <button
              type="button"
              onClick={() => onOpenAuth?.(2)}
              className="inline-flex justify-center items-center px-5 py-3 rounded-xl text-sm font-semibold border border-[#F2D543]/30 bg-[#F2D543]/5 text-[#F2D543] hover:bg-[#F2D543]/10 transition-all"
            >
              {t("pricing.enterprise.cta")}
            </button>
          </div>
        </div>
      </AnimatedSection>
    </section>
  );
};

export default IntegrationsSection;
