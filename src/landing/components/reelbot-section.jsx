import React from "react";
import AnimatedSection from "./animated-section";
import { useI18n } from "../../i18n/i18n-context";
import AgentEditorDemo from "./agent-editor-demo";

const STEPS = ["step1", "step2", "step3"];

const ReelbotSection = () => {
  const { t } = useI18n();

  return (
    <section id="how" className="py-20 md:py-32 relative overflow-hidden" style={{ background: "#0A0A0C" }}>
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      <div className="max-w-6xl mx-auto px-6 relative z-10">
        <AnimatedSection className="max-w-3xl">
          <span
            className="inline-block text-[10px] font-mono uppercase tracking-[3px] px-3 py-1 rounded-full mb-6"
            style={{
              background: "rgba(220,86,157,0.08)",
              border: "1px solid rgba(220,86,157,0.2)",
              color: "rgba(220,86,157,0.8)",
            }}
          >
            {t("how.badge")}
          </span>
          <h2 className="text-3xl md:text-5xl font-bold text-white leading-tight">{t("how.title")}</h2>
          <p className="text-gray-400 mt-4 text-lg leading-relaxed">{t("how.subtitle")}</p>
        </AnimatedSection>

        <AnimatedSection className="mt-10 md:mt-14">
          <AgentEditorDemo />
        </AnimatedSection>

        <ol className="mt-10 md:mt-14 grid gap-6 md:grid-cols-3">
          {STEPS.map((k, i) => (
            <li key={k} className="flex items-start gap-4">
              <span
                className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0"
                style={{
                  background: "linear-gradient(135deg, rgba(220,86,157,0.9), rgba(242,213,67,0.8))",
                  boxShadow: "0 0 14px rgba(220,86,157,0.3)",
                }}
              >
                {i + 1}
              </span>
              <div>
                <p className="text-white font-semibold text-lg">{t(`how.${k}.title`)}</p>
                <p className="text-gray-400 mt-1 leading-relaxed">{t(`how.${k}.desc`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

export default ReelbotSection;
