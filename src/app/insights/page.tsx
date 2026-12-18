"use client";

import React, { useEffect, useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CalendlyModal } from "@/components/booking/CalendlyModal";
import { ConsultationForm } from "@/components/forms/ConsultationForm";
import { AIChatWidget } from "@/components/chat/AIChatWidget";
import { ArrowUpRight, Clock, Tag } from "lucide-react";
import { DEFAULT_INSIGHTS, InsightItem } from "@/lib/firebaseTypes";
import { useFirebase } from "@/components/providers/FirebaseProvider";

export default function InsightsPage() {
  const { firestoreChecked, firestoreOnline } = useFirebase();
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [articles, setArticles] = useState<InsightItem[]>(DEFAULT_INSIGHTS);

  useEffect(() => {
    if (!firestoreChecked || !firestoreOnline) return;
    let active = true;
    import("@/lib/firebaseService")
      .then(({ fetchInsights }) => fetchInsights())
      .then((data) => {
        if (active && data.length > 0) {
          setArticles(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [firestoreChecked, firestoreOnline]);

  return (
    <div className="relative min-h-screen bg-[#030712] text-foreground flex flex-col justify-between">
      <Navbar
        onOpenBooking={() => setBookingModalOpen(true)}
        onOpenAudit={() => setAuditModalOpen(true)}
      />

      <main className="flex-1 pt-36 pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            badge="B2B Thought Leadership"
            badgeVariant="cyan"
            title="Strategic Insights on"
            gradientWord="AI & Digital Growth"
            description="Deep-dive architectural essays, performance benchmarks, and growth playbooks written by STAILOR IT senior engineers."
            align="center"
            className="mb-16"
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {articles.map((art, idx) => (
              <div
                key={idx}
                className="p-8 rounded-3xl bg-[#080d1b] border border-white/10 hover:border-accent-cyan/40 transition-all duration-300 flex flex-col justify-between group hover:-translate-y-1 hover:shadow-2xl hover:shadow-primary/10"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-4">
                    <span className="text-accent-cyan font-semibold bg-accent-cyan/10 px-2.5 py-0.5 rounded-full">
                      {art.category}
                    </span>
                    <span className="flex items-center gap-1 font-mono">
                      <Clock className="w-3.5 h-3.5" />
                      {art.readTime}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-white mb-3 group-hover:text-accent-cyan transition-colors">
                    {art.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {art.desc}
                  </p>
                </div>

                <div className="pt-6 mt-6 border-t border-white/[0.06] flex items-center justify-between text-xs font-semibold text-white group-hover:text-accent-cyan">
                  <span>Read Article</span>
                  <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      <Footer
        onOpenBooking={() => setBookingModalOpen(true)}
        onOpenAudit={() => setAuditModalOpen(true)}
      />

      <AIChatWidget
        onOpenBooking={() => setBookingModalOpen(true)}
        onOpenAudit={() => setAuditModalOpen(true)}
      />
      <CalendlyModal isOpen={bookingModalOpen} onClose={() => setBookingModalOpen(false)} />
      <ConsultationForm isOpen={auditModalOpen} onClose={() => setAuditModalOpen(false)} />
    </div>
  );
}
