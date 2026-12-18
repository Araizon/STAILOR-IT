"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { SITE_CONFIG, SERVICES_DATA, NAV_LINKS } from "@/lib/constants";
import { useFirebase } from "@/components/providers/FirebaseProvider";
import {
  Sparkles,
  ArrowUpRight,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  Facebook,
  Youtube,
  Twitter,
  Linkedin,
  Instagram,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface FooterProps {
  onOpenBooking?: () => void;
  onOpenAudit?: () => void;
}

const socialItems = [
  {
    name: "Facebook",
    href: SITE_CONFIG.socials.facebook,
    icon: Facebook,
    hoverClass:
      "hover:text-[#1877F2] hover:border-[#1877F2]/40 hover:bg-[#1877F2]/10 hover:shadow-lg hover:shadow-[#1877F2]/20",
  },
  {
    name: "YouTube",
    href: SITE_CONFIG.socials.youtube,
    icon: Youtube,
    hoverClass:
      "hover:text-[#FF0000] hover:border-[#FF0000]/40 hover:bg-[#FF0000]/10 hover:shadow-lg hover:shadow-[#FF0000]/20",
  },
  {
    name: "X (Twitter)",
    href: SITE_CONFIG.socials.twitter,
    icon: Twitter,
    hoverClass:
      "hover:text-white hover:border-white/40 hover:bg-white/10 hover:shadow-lg hover:shadow-white/20",
  },
  {
    name: "LinkedIn",
    href: SITE_CONFIG.socials.linkedin,
    icon: Linkedin,
    hoverClass:
      "hover:text-[#0A66C2] hover:border-[#0A66C2]/40 hover:bg-[#0A66C2]/10 hover:shadow-lg hover:shadow-[#0A66C2]/20",
  },
  {
    name: "Instagram",
    href: SITE_CONFIG.socials.instagram,
    icon: Instagram,
    hoverClass:
      "hover:text-[#E4405F] hover:border-[#E4405F]/40 hover:bg-[#E4405F]/10 hover:shadow-lg hover:shadow-[#E4405F]/20",
  },
];

export const Footer: React.FC<FooterProps> = ({ onOpenBooking, onOpenAudit }) => {
  const { branding, siteContent } = useFirebase();
  const socials = siteContent.socials || SITE_CONFIG.socials;
  const email = siteContent.email || SITE_CONFIG.email;
  const phone = siteContent.phone || SITE_CONFIG.phone;
  const address = siteContent.address || SITE_CONFIG.address;
  const mission =
    siteContent.footerMission ||
    "Tailoring Next-Gen Digital Growth & Intelligent IT Solutions for B2B brands, enterprises, and high-growth startups across the USA, UK, and global markets.";

  const dynamicSocialItems = [
    { ...socialItems[0], href: socials.facebook || SITE_CONFIG.socials.facebook },
    { ...socialItems[1], href: socials.youtube || SITE_CONFIG.socials.youtube },
    { ...socialItems[2], href: socials.twitter || SITE_CONFIG.socials.twitter },
    { ...socialItems[3], href: socials.linkedin || SITE_CONFIG.socials.linkedin },
    { ...socialItems[4], href: socials.instagram || SITE_CONFIG.socials.instagram },
  ];

  return (
    <footer className="relative bg-[#02050b] text-foreground pt-20 pb-12 border-t border-white/[0.08] overflow-hidden">
      {/* Subtle background glow */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-primary/5 blur-[140px] pointer-events-none rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 pb-16 border-b border-white/[0.08]">
          {/* Brand & Mission (4 cols) */}
          <div className="lg:col-span-4 flex flex-col space-y-6">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-white/15 bg-white/5 flex items-center justify-center shadow-md shadow-primary/20">
                <Image
                  src={branding.logoUrl || "/logo.png"}
                  alt="Stailor IT Logo"
                  width={40}
                  height={40}
                  className="w-full h-full object-cover"
                  unoptimized={Boolean(branding.logoUrl?.startsWith("data:"))}
                />
              </div>
              <span className="text-2xl font-extrabold tracking-tight text-white">
                STAILOR<span className="text-accent-cyan ml-0.5">IT</span>
              </span>
            </Link>

            <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">
              {mission}
            </p>

            <div className="flex flex-col space-y-2.5 pt-2">
              <div className="inline-flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full w-fit">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                <span>All Systems & AI Agents Operational</span>
              </div>
              <div className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                <ShieldCheck className="w-4 h-4 text-accent-cyan" />
                <span>Enterprise SOC-2 Type II & GDPR Compliant</span>
              </div>
            </div>

            {/* Social Media Channels */}
            <div className="pt-2">
              <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold block mb-3">
                Official Channels
              </span>
              <div className="flex items-center gap-2.5 flex-wrap">
                {dynamicSocialItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <a
                      key={item.name}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Follow STAILOR IT on ${item.name}`}
                      title={item.name}
                      className={cn(
                        "w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-300",
                        "bg-white/[0.04] border border-white/10 text-slate-300",
                        "hover:scale-105 hover:-translate-y-0.5",
                        item.hoverClass
                      )}
                    >
                      <Icon className="w-4 h-4" />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Services (3 cols) */}
          <div className="lg:col-span-3 flex flex-col space-y-4">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
              Core Capabilities
            </h4>
            <ul className="space-y-2.5">
              {SERVICES_DATA.map((service) => (
                <li key={service.id}>
                  <Link
                    href={`/services/${service.slug}`}
                    className="text-xs text-muted-foreground hover:text-accent-cyan transition-colors flex items-center gap-1.5 group"
                  >
                    <span className="w-1 h-1 rounded-full bg-white/20 group-hover:bg-accent-cyan transition-colors" />
                    <span>{service.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company & Solutions (2 cols) */}
          <div className="lg:col-span-2 flex flex-col space-y-4">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
              Navigation
            </h4>
            <ul className="space-y-2.5">
              {NAV_LINKS.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-xs text-muted-foreground hover:text-white transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
              <li>
                <button
                  onClick={onOpenAudit}
                  className="text-xs text-accent-cyan hover:underline transition-colors text-left"
                >
                  Free Digital Audit
                </button>
              </li>
              <li>
                <button
                  onClick={onOpenBooking}
                  className="text-xs text-white hover:underline transition-colors text-left font-medium"
                >
                  Book Strategy Call
                </button>
              </li>
            </ul>
          </div>

          {/* Global Operations & Contact (3 cols) */}
          <div className="lg:col-span-3 flex flex-col space-y-4">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
              Headquarters & Contact
            </h4>
            <div className="space-y-3 text-xs text-muted-foreground">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-accent-cyan shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white block font-medium">Stailor IT Headquarters</strong>
                  {address}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-accent-cyan shrink-0" />
                <a href={`mailto:${email}`} className="hover:text-white transition-colors">
                  {email}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-accent-cyan shrink-0" />
                <a href={`tel:${phone}`} className="hover:text-white transition-colors">
                  {phone}
                </a>
              </div>
            </div>

            <div className="pt-3">
              <button
                onClick={onOpenBooking}
                className="w-full text-xs font-semibold py-3 px-4 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-white flex items-center justify-center gap-2 transition-all hover:border-primary/50"
              >
                <span>Schedule 30-Min Strategy Call</span>
                <ArrowUpRight className="w-4 h-4 text-accent-cyan" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-muted-foreground">
          <p className="order-2 md:order-1 text-center md:text-left">
            © {new Date().getFullYear()} STAILOR IT Inc. All rights reserved.
          </p>

          {/* Social Icons Bar at the very bottom */}
          <div className="order-1 md:order-2 flex items-center gap-2">
            <span className="text-[11px] text-slate-400 font-medium mr-1 hidden sm:inline">Follow us:</span>
            {dynamicSocialItems.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={`bottom-${item.name}`}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`STAILOR IT on ${item.name}`}
                  title={item.name}
                  className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200",
                    "bg-white/[0.04] border border-white/10 text-slate-300",
                    "hover:scale-110",
                    item.hoverClass
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                </a>
              );
            })}
          </div>

          <div className="order-3 flex items-center gap-5 flex-wrap justify-center">
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms of Service
            </Link>
            <Link href="/security" className="hover:text-white transition-colors">
              Security Overview
            </Link>
            <span className="text-white/40 hidden lg:inline">US / UK B2B Standard</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
