import React from "react";
import { Plus } from "lucide-react";
import AnimatedSection from "./animated-section";
import { useI18n } from "../../i18n/i18n-context";

const QUESTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

const FaqSection = () => {
  const { t } = useI18n();

  return (
    <section id="faq" className="py-20 md:py-28 bg-[#0A0A0C]">
      <div className="max-w-3xl mx-auto px-6">
        <AnimatedSection className="text-center mb-12">
          <span className="inline-block text-[10px] font-mono uppercase tracking-[4px] px-4 py-1.5 rounded-full mb-4 bg-white/[0.04] border border-white/10 text-white/60">
            {t("faq.badge")}
          </span>
          <h2 className="text-3xl md:text-5xl font-bold text-white">{t("faq.title")}</h2>
        </AnimatedSection>

        <div className="divide-y divide-white/10 border-y border-white/10">
          {QUESTIONS.map((n) => (
            <details key={n} className="group py-5">
              <summary className="flex items-center justify-between gap-4 cursor-pointer list-none text-lg font-semibold text-white hover:text-[#DC569D] transition-colors focus-visible:outline-2 focus-visible:outline-[#DC569D] rounded [&::-webkit-details-marker]:hidden">
                {t(`faq.q${n}`)}
                <Plus size={20} className="shrink-0 text-[#DC569D] transition-transform duration-200 group-open:rotate-45" />
              </summary>
              <p className="mt-3 text-gray-400 leading-relaxed">{t(`faq.a${n}`)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FaqSection;
