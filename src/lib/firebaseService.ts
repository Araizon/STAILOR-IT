"use client";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { db, storage, logFirebaseEvent } from "./firebase";
import { handleFirestoreError, OperationType } from "./firestoreErrors";
import {
  CASE_STUDIES,
  TESTIMONIALS,
  SERVICES_DATA,
  CaseStudyItem,
  ServiceItem,
} from "./constants";
export * from "./firebaseTypes";
import {
  ConsultationRecord,
  BookingRecord,
  ChatInquiryRecord,
  TestimonialItem,
  InsightItem,
  SiteMediaItem,
  SiteBranding,
  SiteContentConfig,
  DEFAULT_INSIGHTS,
  DEFAULT_BRANDING,
  DEFAULT_SITE_CONTENT,
} from "./firebaseTypes";

// -------------------- Storage & Firestore Media Helpers --------------------

export async function compressImageToDataUrl(
  file: File,
  maxDimension = 900,
  maxBytes = 250_000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const scale = Math.min(
          1,
          maxDimension / Math.max(img.width || 1, img.height || 1)
        );
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not supported."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const mime =
          file.type === "image/png" ? "image/webp" : "image/jpeg";
        let quality = 0.82;
        let dataUrl = canvas.toDataURL(mime, quality);
        while (dataUrl.length > maxBytes && quality > 0.35) {
          quality -= 0.12;
          dataUrl = canvas.toDataURL("image/jpeg", quality);
        }
        if (dataUrl.length > 750_000) {
          reject(
            new Error(
              "Image is still too large after compression. Please use a smaller image or paste an external image URL."
            )
          );
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

async function tryStorageUpload(
  file: File,
  storagePath: string,
  onProgress?: (progress: number) => void,
  timeoutMs = 7000
): Promise<string> {
  const storageRef = ref(storage, storagePath);

  return new Promise<string>((resolve, reject) => {
    let settled = false;
    const uploadTask = uploadBytesResumable(storageRef, file, {
      contentType: file.type || "application/octet-stream",
    });

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try {
          uploadTask.cancel();
        } catch {
          // ignore
        }
        reject(new Error("Firebase Storage unavailable or not enabled."));
      }
    }, timeoutMs);

    uploadTask.on(
      "state_changed",
      (snapshot) => {
        if (snapshot.totalBytes > 0 && onProgress) {
          const pct = Math.round(
            (snapshot.bytesTransferred / snapshot.totalBytes) * 100
          );
          onProgress(pct);
        }
      },
      (error) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(error);
        }
      },
      async () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function saveMediaByUrl(
  name: string,
  url: string,
  folder: string = "general"
): Promise<SiteMediaItem> {
  const mediaData = {
    name: name.trim().slice(0, 120) || "External Asset",
    url: url.trim(),
    storagePath: "",
    folder,
    contentType: "image/url",
    size: 0,
  };

  try {
    const docRef = await addDoc(collection(db, "site_media"), {
      ...mediaData,
      createdAt: serverTimestamp(),
    });
    logFirebaseEvent("media_url_saved", { folder });
    return { id: docRef.id, ...mediaData, createdAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, "site_media");
  }
}

export async function uploadMediaFile(
  file: File,
  folder: string = "general",
  onProgress?: (progress: number) => void
): Promise<SiteMediaItem & { storedIn: "storage" | "firestore" }> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `media/${folder}/${Date.now()}_${safeName}`;

  let finalUrl = "";
  let finalStoragePath = storagePath;
  let storedIn: "storage" | "firestore" = "storage";
  let finalSize = file.size;

  try {
    finalUrl = await tryStorageUpload(file, storagePath, onProgress, 7000);
  } catch {
    // Firebase Storage locked/unavailable (e.g. Spark free plan) -> compress & store in Firestore
    if (onProgress) onProgress(75);
    finalUrl = await compressImageToDataUrl(file);
    finalStoragePath = "";
    storedIn = "firestore";
    finalSize = finalUrl.length;
    if (onProgress) onProgress(100);
  }

  const mediaData = {
    name: file.name,
    url: finalUrl,
    storagePath: finalStoragePath,
    folder,
    contentType: storedIn === "firestore" ? "image/webp" : file.type || "image/png",
    size: finalSize,
  };

  try {
    const docRef = await addDoc(collection(db, "site_media"), {
      ...mediaData,
      createdAt: serverTimestamp(),
    });
    logFirebaseEvent("media_uploaded", { folder, fileName: file.name, storedIn });
    return { id: docRef.id, ...mediaData, createdAt: null, storedIn };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, "site_media");
  }
}

export async function fetchSiteMedia(): Promise<SiteMediaItem[]> {
  try {
    const q = query(
      collection(db, "site_media"),
      orderBy("createdAt", "desc"),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map(
      (d) => ({ id: d.id, ...d.data() } as SiteMediaItem)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "site_media");
  }
}

export async function deleteSiteMedia(
  id: string,
  storagePath?: string
): Promise<void> {
  if (storagePath) {
    try {
      await deleteObject(ref(storage, storagePath));
    } catch (err) {
      console.warn("Storage object deletion warning:", err);
    }
  }
  try {
    await deleteDoc(doc(db, "site_media", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `site_media/${id}`);
  }
}

// -------------------- Branding Settings --------------------

export async function fetchSiteBranding(): Promise<SiteBranding> {
  try {
    const snap = await getDoc(doc(db, "site_settings", "branding"));
    if (snap.exists()) {
      const data = snap.data() as Partial<SiteBranding>;
      return {
        logoUrl: data.logoUrl || DEFAULT_BRANDING.logoUrl,
        faviconUrl: data.faviconUrl || DEFAULT_BRANDING.faviconUrl,
        heroVisualUrl: data.heroVisualUrl || "",
        ogImageUrl: data.ogImageUrl || "",
      };
    }
    return DEFAULT_BRANDING;
  } catch {
    return DEFAULT_BRANDING;
  }
}

export async function updateSiteBranding(
  branding: Partial<SiteBranding>
): Promise<void> {
  try {
    await setDoc(
      doc(db, "site_settings", "branding"),
      {
        ...branding,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      "site_settings/branding"
    );
  }
}

export async function fetchSiteContent(): Promise<SiteContentConfig> {
  try {
    const snap = await getDoc(doc(db, "site_settings", "content"));
    if (snap.exists()) {
      const data = snap.data() as Partial<SiteContentConfig>;
      return {
        ...DEFAULT_SITE_CONTENT,
        ...data,
        socials: {
          ...DEFAULT_SITE_CONTENT.socials,
          ...(data.socials || {}),
        },
        metrics:
          Array.isArray(data.metrics) && data.metrics.length > 0
            ? data.metrics
            : DEFAULT_SITE_CONTENT.metrics,
        faqs:
          Array.isArray(data.faqs) && data.faqs.length > 0
            ? data.faqs
            : DEFAULT_SITE_CONTENT.faqs,
      };
    }
    return DEFAULT_SITE_CONTENT;
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

export async function updateSiteContent(
  content: Partial<SiteContentConfig>
): Promise<void> {
  try {
    await setDoc(
      doc(db, "site_settings", "content"),
      {
        ...content,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      "site_settings/content"
    );
  }
}

// -------------------- Public Form Submissions --------------------

export async function submitConsultation(
  payload: Omit<ConsultationRecord, "id" | "status" | "createdAt">
): Promise<string> {
  const cleanPayload = {
    name: payload.name.trim().slice(0, 120),
    email: payload.email.trim().slice(0, 160),
    company: payload.company.trim().slice(0, 160),
    companySize: payload.companySize.slice(0, 80),
    industry: payload.industry.trim().slice(0, 160),
    website: payload.website.trim().slice(0, 300),
    primaryChallenge: payload.primaryChallenge.slice(0, 160),
    budgetRange: payload.budgetRange.slice(0, 80),
    timeline: payload.timeline.slice(0, 80),
    status: "new",
    createdAt: serverTimestamp(),
  };

  try {
    const refDoc = await addDoc(collection(db, "consultations"), cleanPayload);
    logFirebaseEvent("consultation_submitted", {
      challenge: cleanPayload.primaryChallenge,
      budget: cleanPayload.budgetRange,
    });
    return refDoc.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, "consultations");
  }
}

export async function submitBooking(
  payload: Omit<BookingRecord, "id" | "status" | "createdAt">
): Promise<string> {
  const cleanPayload = {
    name: payload.name.trim().slice(0, 120),
    email: payload.email.trim().slice(0, 160),
    company: (payload.company || "").trim().slice(0, 160),
    timezone: payload.timezone.slice(0, 100),
    slot: payload.slot.slice(0, 100),
    notes: (payload.notes || "").trim().slice(0, 500),
    status: "confirmed",
    createdAt: serverTimestamp(),
  };

  try {
    const refDoc = await addDoc(collection(db, "bookings"), cleanPayload);
    logFirebaseEvent("strategy_call_booked", {
      slot: cleanPayload.slot,
      timezone: cleanPayload.timezone,
    });
    return refDoc.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, "bookings");
  }
}

export async function submitChatInquiry(
  payload: Omit<ChatInquiryRecord, "id" | "createdAt">
): Promise<void> {
  try {
    await addDoc(collection(db, "chat_inquiries"), {
      sessionId: payload.sessionId.slice(0, 80),
      userMessage: payload.userMessage.trim().slice(0, 1000),
      aiReply: payload.aiReply.trim().slice(0, 1500),
      actionTriggered: payload.actionTriggered || "",
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    // Do not interrupt user chat UX if rules restrict public writes
    console.warn("Chat inquiry persistence skipped:", error);
  }
}

// -------------------- Admin Lead Queries --------------------

export async function fetchConsultations(): Promise<ConsultationRecord[]> {
  try {
    const q = query(
      collection(db, "consultations"),
      orderBy("createdAt", "desc"),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map(
      (d) => ({ id: d.id, ...d.data() } as ConsultationRecord)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "consultations");
  }
}

export async function updateConsultationStatus(
  id: string,
  status: "new" | "reviewed" | "contacted"
): Promise<void> {
  try {
    await updateDoc(doc(db, "consultations", id), { status });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `consultations/${id}`
    );
  }
}

export async function fetchBookings(): Promise<BookingRecord[]> {
  try {
    const q = query(
      collection(db, "bookings"),
      orderBy("createdAt", "desc"),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map(
      (d) => ({ id: d.id, ...d.data() } as BookingRecord)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "bookings");
  }
}

export async function updateBookingStatus(
  id: string,
  status: "confirmed" | "completed" | "cancelled"
): Promise<void> {
  try {
    await updateDoc(doc(db, "bookings", id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${id}`);
  }
}

export async function fetchChatInquiries(): Promise<ChatInquiryRecord[]> {
  try {
    const q = query(
      collection(db, "chat_inquiries"),
      orderBy("createdAt", "desc"),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map(
      (d) => ({ id: d.id, ...d.data() } as ChatInquiryRecord)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "chat_inquiries");
  }
}

// -------------------- Dynamic Content (Public Read + Admin CRUD) --------------------

export async function fetchCaseStudies(): Promise<CaseStudyItem[]> {
  try {
    const q = query(collection(db, "case_studies"), limit(24));
    const snap = await getDocs(q);
    if (snap.empty) return CASE_STUDIES;
    return snap.docs.map((d) => ({
      ...(d.data() as CaseStudyItem),
      id: d.id,
    }));
  } catch {
    return CASE_STUDIES;
  }
}

export async function saveCaseStudy(
  item: CaseStudyItem
): Promise<void> {
  const id = item.id || item.slug || `case-${Date.now()}`;
  try {
    await setDoc(
      doc(db, "case_studies", id),
      {
        ...item,
        id,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `case_studies/${id}`);
  }
}

export async function deleteCaseStudy(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, "case_studies", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `case_studies/${id}`);
  }
}

export async function fetchTestimonials(): Promise<TestimonialItem[]> {
  try {
    const q = query(collection(db, "testimonials"), limit(24));
    const snap = await getDocs(q);
    if (snap.empty) {
      return TESTIMONIALS.map((t, idx) => ({
        ...t,
        id: `testimonial-${idx + 1}`,
        order: idx + 1,
      }));
    }
    const list = snap.docs.map(
      (d) => ({ id: d.id, ...d.data() } as TestimonialItem)
    );
    return list.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  } catch {
    return TESTIMONIALS.map((t, idx) => ({
      ...t,
      id: `testimonial-${idx + 1}`,
      order: idx + 1,
    }));
  }
}

export async function saveTestimonial(
  item: TestimonialItem
): Promise<void> {
  const id = item.id || `testimonial-${Date.now()}`;
  try {
    await setDoc(
      doc(db, "testimonials", id),
      {
        ...item,
        id,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `testimonials/${id}`);
  }
}

export async function deleteTestimonial(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, "testimonials", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `testimonials/${id}`);
  }
}

export async function fetchInsights(): Promise<InsightItem[]> {
  try {
    const q = query(collection(db, "insights"), limit(30));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_INSIGHTS;
    const list = snap.docs.map(
      (d) => ({ id: d.id, ...d.data() } as InsightItem)
    );
    return list.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  } catch {
    return DEFAULT_INSIGHTS;
  }
}

export async function saveInsight(item: InsightItem): Promise<void> {
  const id = item.id || `insight-${Date.now()}`;
  try {
    await setDoc(
      doc(db, "insights", id),
      {
        ...item,
        id,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `insights/${id}`);
  }
}

export async function deleteInsight(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, "insights", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `insights/${id}`);
  }
}

export async function fetchServices(): Promise<ServiceItem[]> {
  try {
    const q = query(collection(db, "services"), limit(20));
    const snap = await getDocs(q);
    if (snap.empty) return SERVICES_DATA;
    const list = snap.docs.map((d) => ({
      ...(d.data() as ServiceItem),
      id: d.id,
    }));
    return list.sort((a, b) => a.number.localeCompare(b.number));
  } catch {
    return SERVICES_DATA;
  }
}

// -------------------- One-Click Seed Database & Local Assets --------------------

export interface SeedResult {
  seededCollections: string[];
  uploadedAssets: string[];
}

export async function seedDatabaseAndAssets(): Promise<SeedResult> {
  const seededCollections: string[] = [];
  const uploadedAssets: string[] = [];

  // 1. Seed Services
  for (const service of SERVICES_DATA) {
    await setDoc(
      doc(db, "services", service.id),
      { ...service, updatedAt: serverTimestamp() },
      { merge: true }
    );
  }
  seededCollections.push(`services (${SERVICES_DATA.length})`);

  // 2. Check if Firebase Storage is unlocked by uploading /logo.png (3.5s fast probe)
  let storageEnabled = false;
  let logoStorageUrl = "/logo.png";
  const faviconStorageUrl = "/favicon.png";

  try {
    const logoResp = await fetch("/logo.png");
    if (logoResp.ok) {
      const logoBlob = await logoResp.blob();
      const logoFile = new File([logoBlob], "stailor-logo.png", {
        type: logoBlob.type || "image/png",
      });
      logoStorageUrl = await tryStorageUpload(
        logoFile,
        `media/branding/${Date.now()}_stailor-logo.png`,
        undefined,
        3500
      );
      storageEnabled = true;
      await addDoc(collection(db, "site_media"), {
        name: "stailor-logo.png",
        url: logoStorageUrl,
        storagePath: "",
        folder: "branding",
        contentType: "image/png",
        size: logoFile.size,
        createdAt: serverTimestamp(),
      });
      uploadedAssets.push("branding/stailor-logo.png");
    }
  } catch {
    storageEnabled = false;
  }

  await updateSiteBranding({
    logoUrl: logoStorageUrl,
    faviconUrl: faviconStorageUrl,
  });
  await updateSiteContent(DEFAULT_SITE_CONTENT);
  seededCollections.push("site_settings/branding", "site_settings/content");

  // 3. Seed Case Studies (mirror images to Storage only if Storage is unlocked)
  for (const cs of CASE_STUDIES) {
    let finalImageUrl = cs.image;
    if (storageEnabled) {
      try {
        const imgResp = await fetch(cs.image);
        if (imgResp.ok) {
          const blob = await imgResp.blob();
          const file = new File([blob], `${cs.id}.jpg`, {
            type: blob.type || "image/jpeg",
          });
          const uploaded = await uploadMediaFile(file, "case-studies");
          finalImageUrl = uploaded.url;
          uploadedAssets.push(`case-studies/${cs.id}.jpg`);
        }
      } catch {
        // Retain original URL
      }
    }
    await setDoc(
      doc(db, "case_studies", cs.id),
      { ...cs, image: finalImageUrl, updatedAt: serverTimestamp() },
      { merge: true }
    );
  }
  seededCollections.push(`case_studies (${CASE_STUDIES.length})`);

  // 4. Seed Testimonials (mirror avatars to Storage only if Storage is unlocked)
  for (let i = 0; i < TESTIMONIALS.length; i++) {
    const t = TESTIMONIALS[i];
    const id = `testimonial-${i + 1}`;
    let finalAvatarUrl = t.avatar;
    if (storageEnabled) {
      try {
        const avResp = await fetch(t.avatar);
        if (avResp.ok) {
          const blob = await avResp.blob();
          const file = new File([blob], `${id}.jpg`, {
            type: blob.type || "image/jpeg",
          });
          const uploaded = await uploadMediaFile(file, "testimonials");
          finalAvatarUrl = uploaded.url;
          uploadedAssets.push(`testimonials/${id}.jpg`);
        }
      } catch {
        // Retain original URL
      }
    }
    await setDoc(
      doc(db, "testimonials", id),
      {
        ...t,
        id,
        avatar: finalAvatarUrl,
        order: i + 1,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }
  seededCollections.push(`testimonials (${TESTIMONIALS.length})`);

  // 5. Seed Insights
  for (const insight of DEFAULT_INSIGHTS) {
    await setDoc(
      doc(db, "insights", insight.id!),
      { ...insight, updatedAt: serverTimestamp() },
      { merge: true }
    );
  }
  seededCollections.push(`insights (${DEFAULT_INSIGHTS.length})`);

  return { seededCollections, uploadedAssets };
}
