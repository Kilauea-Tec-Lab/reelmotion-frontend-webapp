import React from "react";
import { Link } from "react-router-dom";
import { Palette, RectangleVertical, MessageCircle, Plug, ArrowRight } from "lucide-react";
import AnimatedSection from "./animated-section";
import { GlowCard } from "../../components/ui/spotlight-card";
import { useI18n } from "../../i18n/i18n-context";

const CARDS = [
  { icon: Palette, key: "brand", accent: "#F2D543" },
  { icon: RectangleVertical, key: "formats", accent: "#DC569D" },
  { icon: MessageCircle, key: "support", accent: "#34D399" },
  { icon: Plug, key: "automate", accent: "#A78BFA", to: "/developers", linkKey: "integrations.cta" },
];

const EasySection = () => {
  const { t } = useI18n();

  return (
    <section id="easy" className="py-20 md:py-32 bg-[#0C0C0D] relative overflow-hidden">
      <div className="max-w-6xl mx-auto px-6 relative z-10">
        <AnimatedSection className="text-center max-w-3xl mx-auto mb-14">
          <span
            className="inline-block text-[10px] font-mono uppercase tracking-[4px] px-4 py-1.5 rounded-full mb-4"
            style={{
              background: "rgba(242,213,67,0.07)",
              border: "1px solid rgba(242,213,67,0.18)",
              color: "rgba(242,213,67,0.8)",
            }}
          >
            {t("easy.badge")}
          </span>
          <h2 className="text-3xl md:text-5xl font-bold text-white leading-tight">{t("easy.title")}</h2>
          <p className="text-gray-400 mt-4 text-lg leading-relaxed">{t("easy.subtitle")}</p>
        </AnimatedSection>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {CARDS.map(({ icon: Icon, key, accent, to, linkKey }, i) => (
            <AnimatedSection key={key} delay={i * 0.08} className="h-full">
              <GlowCard glowColor="pink" customSize className="w-full h-full p-6 md:p-8">
                <div className="flex items-start gap-4">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                    style={{ background: `${accent}15`, border: `1px solid ${accent}30` }}
                  >
                    <Icon size={22} style={{ color: accent }} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">{t(`easy.${key}.title`)}</h3>
                    <p className="text-gray-400 mt-2 leading-relaxed">{t(`easy.${key}.desc`)}</p>
                    {to && (
                      <Link to={to} className="inline-flex items-center gap-1.5 mt-3 text-sm font-semibold text-[#A78BFA] hover:text-white transition-colors">
                        {t(linkKey)}
                        <ArrowRight size={15} />
                      </Link>
                    )}
                  </div>
                </div>
              </GlowCard>
            </AnimatedSection>
          ))}
        </div>
      </div>
    </section>
  );
};

export default EasySection;
