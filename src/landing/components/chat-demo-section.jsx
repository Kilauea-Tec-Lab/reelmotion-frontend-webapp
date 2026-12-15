import React from "react";
import AnimatedSection from "./animated-section";
import { useI18n } from "../../i18n/i18n-context";
import { Play } from "lucide-react";

const ChatDemoSection = () => {
  const { t } = useI18n();

  return (
    <section id="demo" className="py-20 md:py-32 bg-[#0C0C0D] relative overflow-hidden">
      {/* Dot grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      <div className="relative z-10">
        {/* Header */}
        <AnimatedSection className="text-center max-w-3xl mx-auto px-6">
          {/* Badge */}
          <div className="flex justify-center mb-4">
            <span
              className="text-[10px] font-mono uppercase tracking-[4px] px-4 py-1.5 rounded-full"
              style={{
                background: "rgba(220,86,157,0.08)",
                border: "1px solid rgba(220,86,157,0.2)",
                color: "rgba(220,86,157,0.8)",
              }}
            >
              ✦ Demo
            </span>
          </div>

          <h2
            className="text-3xl md:text-4xl font-bold pb-[0.15em]"
            style={{
              background: "linear-gradient(135deg, #ffffff 0%, #ffffff 55%, rgba(255,255,255,0.55) 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            {t("demo.title")}
          </h2>
          <p className="text-gray-500 mt-4 text-lg leading-relaxed">
            {t("demo.subtitle")}
          </p>
        </AnimatedSection>

        {/* Product demo video — styled as a premium player */}
        <div className="max-w-4xl mx-auto px-6 mt-12">
          <AnimatedSection>
            {/* Outer glow wrapper */}
            <div
              className="rounded-2xl p-[1px]"
              style={{
                background: "linear-gradient(135deg, rgba(220,86,157,0.3), rgba(242,213,67,0.15), rgba(255,255,255,0.05))",
                boxShadow: "0 0 60px rgba(220,86,157,0.1), 0 30px 80px rgba(0,0,0,0.5)",
              }}
            >
              <div className="rounded-2xl overflow-hidden bg-[#141416]">
                {/* Player chrome */}
                <div
                  className="flex items-center justify-between px-5 py-3"
                  style={{
                    background: "rgba(0,0,0,0.4)",
                    borderBottom: "1px solid rgba(255,255,255,0.06)",
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-red-500/70" />
                      <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
                      <div className="w-3 h-3 rounded-full bg-green-500/70" />
                    </div>
                    <div
                      className="flex-1 bg-[#0C0C0D] rounded-md px-3 py-1 text-xs font-mono text-gray-600"
                      style={{ minWidth: "200px" }}
                    >
                      reelmotion.ai/demo
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Play size={10} className="text-[#DC569D]/70" />
                    <span className="text-[10px] font-mono text-[#DC569D]/70 uppercase tracking-wider">Demo</span>
                  </div>
                </div>

                <video
                  src="/landing/demo-reelmotion-2026.mp4"
                  autoPlay
                  muted
                  loop
                  playsInline
                  controls
                  preload="metadata"
                  className="w-full"
                />
              </div>
            </div>

            <p className="text-xs text-gray-600 text-center mt-4 font-mono">
              {t("demo.caption")}
            </p>
          </AnimatedSection>
        </div>

      </div>
    </section>
  );
};

export default ChatDemoSection;
