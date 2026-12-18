import type { Timestamp } from "firebase/firestore";
import { SITE_CONFIG, TRUST_METRICS, FAQ_DATA, FAQItem } from "./constants";

export interface ConsultationRecord {
  id?: string;
  name: string;
  email: string;
  company: string;
  companySize: string;
  industry: string;
  website: string;
  primaryChallenge: string;
  budgetRange: string;
  timeline: string;
  status?: "new" | "reviewed" | "contacted";
  createdAt?: Timestamp | string | null;
}

export interface BookingRecord {
  id?: string;
  name: string;
  email: string;
  company?: string;
  timezone: string;
  slot: string;
  notes?: string;
  status?: "confirmed" | "completed" | "cancelled";
  createdAt?: Timestamp | string | null;
}

export interface ChatInquiryRecord {
  id?: string;
  sessionId: string;
  userMessage: string;
  aiReply: string;
  actionTriggered?: string;
  createdAt?: Timestamp | string | null;
}

export interface TestimonialItem {
  id?: string;
  name: string;
  role: string;
  company: string;
  avatar: string;
  quote: string;
  metric: string;
  rating: number;
  order?: number;
}

export interface InsightItem {
  id?: string;
  title: string;
  category: string;
  readTime: string;
  date: string;
  desc: string;
  image?: string;
  order?: number;
}

export interface SiteMediaItem {
  id?: string;
  name: string;
  url: string;
  storagePath: string;
  folder: string;
  contentType: string;
  size: number;
  createdAt?: Timestamp | string | null;
}

export interface SiteBranding {
  logoUrl: string;
  faviconUrl: string;
  heroVisualUrl?: string;
  ogImageUrl?: string;
  updatedAt?: Timestamp | string | null;
}

export interface TrustMetricItem {
  value: string;
  label: string;
  subtext: string;
}

export interface SiteContentConfig {
  heroEyebrow: string;
  heroAvailability: string;
  heroHeadlineStart: string;
  heroHeadlineHighlight: string;
  heroHeadlineEnd: string;
  heroSubheadline: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  phone: string;
  email: string;
  address: string;
  footerMission: string;
  socials: {
    facebook: string;
    youtube: string;
    twitter: string;
    linkedin: string;
    instagram: string;
  };
  finalCtaBadge: string;
  finalCtaTitle: string;
  finalCtaHighlight: string;
  finalCtaDesc: string;
  finalCtaPrimary: string;
  finalCtaSecondary: string;
  metrics: TrustMetricItem[];
  faqs: FAQItem[];
}

export const DEFAULT_INSIGHTS: InsightItem[] = [
  {
    id: "insight-1",
    title: "How to Build Autonomous AI Workflows into HubSpot & Salesforce",
    category: "AI & Automation",
    readTime: "6 min read",
    date: "August 2026",
    desc: "Learn how we eliminated 25+ hours of manual lead qualification and invoicing using OpenAI function calling and serverless webhooks.",
    order: 1,
  },
  {
    id: "insight-2",
    title: "Enterprise SEO in 2026: Why Semantic Clustering Outranks Keyword Spamming",
    category: "Search Engine Optimization",
    readTime: "8 min read",
    date: "August 2026",
    desc: "A breakdown of Google's latest search ranking architecture and how US & UK B2B companies are securing #1 rankings with zero spam.",
    order: 2,
  },
  {
    id: "insight-3",
    title: "Next.js 15 vs Traditional Monoliths: A CTO's Performance & Security Guide",
    category: "Web Engineering",
    readTime: "5 min read",
    date: "July 2026",
    desc: "Why modern venture-backed startups and mid-market enterprises are migrating to Next.js App Router for sub-second Core Web Vitals.",
    order: 3,
  },
];

export const DEFAULT_BRANDING: SiteBranding = {
  logoUrl: "/logo.png",
  faviconUrl: "/favicon.png",
};

export const DEFAULT_SITE_CONTENT: SiteContentConfig = {
  heroEyebrow: "US & UK Enterprise IT Partner",
  heroAvailability: "Accepting Q3/Q4 Builds",
  heroHeadlineStart: "Data-Driven Digital Growth &",
  heroHeadlineHighlight: "AI Automation",
  heroHeadlineEnd: "for Global Enterprises",
  heroSubheadline:
    "We scale B2B brands across the US & UK through advanced SEO, performance marketing, high-converting web engineering, and custom AI workflow automations.",
  heroPrimaryCta: "Book a Free Strategy Call",
  heroSecondaryCta: "Request a Digital Audit",
  phone: SITE_CONFIG.phone,
  email: SITE_CONFIG.email,
  address: SITE_CONFIG.address,
  footerMission:
    "Tailoring Next-Gen Digital Growth & Intelligent IT Solutions for B2B brands, enterprises, and high-growth startups across the USA, UK, and global markets.",
  socials: { ...SITE_CONFIG.socials },
  finalCtaBadge: "Ready for Scale",
  finalCtaTitle: "Ready to Build",
  finalCtaHighlight: "What's Next?",
  finalCtaDesc:
    "Let's turn your digital challenges into scalable systems, measurable growth, and intelligent AI automation. Schedule your discovery call today.",
  finalCtaPrimary: "Book a Free Strategy Call",
  finalCtaSecondary: "Request a Digital Audit",
  metrics: TRUST_METRICS,
  faqs: FAQ_DATA,
};
