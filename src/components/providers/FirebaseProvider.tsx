"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import type { User } from "firebase/auth";
import {
  DEFAULT_BRANDING,
  DEFAULT_SITE_CONTENT,
  SiteBranding,
  SiteContentConfig,
} from "@/lib/firebaseTypes";

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  firestoreChecked: boolean;
  firestoreOnline: boolean;
  branding: SiteBranding;
  siteContent: SiteContentConfig;
  refreshBranding: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signOutUser: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue>({
  user: null,
  authReady: false,
  firestoreChecked: false,
  firestoreOnline: false,
  branding: DEFAULT_BRANDING,
  siteContent: DEFAULT_SITE_CONTENT,
  refreshBranding: async () => {},
  signInWithGoogle: async () => {},
  signInWithEmail: async () => {},
  signOutUser: async () => {},
});

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [firestoreChecked, setFirestoreChecked] = useState(false);
  const [firestoreOnline, setFirestoreOnline] = useState(false);
  const [branding, setBranding] = useState<SiteBranding>(DEFAULT_BRANDING);
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(
    DEFAULT_SITE_CONTENT
  );

  const refreshBranding = useCallback(async () => {
    const { fetchSiteBranding, fetchSiteContent } = await import(
      "@/lib/firebaseService"
    );
    const [brandingData, contentData] = await Promise.all([
      fetchSiteBranding(),
      fetchSiteContent(),
    ]);
    setBranding(brandingData);
    setSiteContent(contentData);
  }, []);

  useEffect(() => {
    let active = true;
    let unsubscribeAuth: (() => void) | undefined;

    (async () => {
      try {
        const [{ auth, initAnalytics, testConnection }, { onAuthStateChanged }] =
          await Promise.all([
            import("@/lib/firebase"),
            import("firebase/auth"),
          ]);

        if (!active) return;

        initAnalytics();
        testConnection().then((ok) => {
          if (!active) return;
          setFirestoreOnline(ok);
          setFirestoreChecked(true);
          if (ok) {
            refreshBranding();
          }
        });

        unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
          if (!active) return;
          setUser(currentUser);
          setAuthReady(true);
        });
      } catch (err) {
        console.warn("Firebase client initialization warning:", err);
        if (active) {
          setFirestoreChecked(true);
          setAuthReady(true);
        }
      }
    })();

    return () => {
      active = false;
      if (unsubscribeAuth) unsubscribeAuth();
    };
  }, [refreshBranding]);

  const signInWithGoogle = async () => {
    const [{ auth, googleProvider }, { signInWithPopup }] = await Promise.all([
      import("@/lib/firebase"),
      import("firebase/auth"),
    ]);
    await signInWithPopup(auth, googleProvider);
  };

  const signInWithEmail = async (email: string, password: string) => {
    const [{ auth }, { signInWithEmailAndPassword }] = await Promise.all([
      import("@/lib/firebase"),
      import("firebase/auth"),
    ]);
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signOutUser = async () => {
    const [{ auth }, { signOut }] = await Promise.all([
      import("@/lib/firebase"),
      import("firebase/auth"),
    ]);
    await signOut(auth);
  };

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        firestoreChecked,
        firestoreOnline,
        branding,
        siteContent,
        refreshBranding,
        signInWithGoogle,
        signInWithEmail,
        signOutUser,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase() {
  return useContext(FirebaseContext);
}
