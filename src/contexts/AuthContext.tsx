import React, { createContext, useContext, useEffect, useState } from "react";
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  TwitterAuthProvider,
  linkWithPopup,
  unlink,
  getAdditionalUserInfo,
} from "firebase/auth";
import { auth, firebaseConfigured, googleProvider, db } from "../lib/firebase";
import { deleteField, doc, getDoc, setDoc, serverTimestamp, writeBatch } from "firebase/firestore";
import { PublicAuthorProfile, User, XProfile } from "../types";
import { getXAuthErrorMessage, getXProfile, hasAlternateSignInProvider, toPublicAuthorProfile } from "@/lib/authorIdentity";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithX: () => Promise<void>;
  connectGoogle: () => Promise<void>;
  connectX: () => Promise<void>;
  changeX: () => Promise<void>;
  disconnectX: () => Promise<void>;
  setShowXAsAuthor: (show: boolean) => Promise<void>;
  logout: () => Promise<void>;
  isAdmin: () => boolean;
  isCreator: () => boolean;
  canEditPrompt: (creatorId: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    if (firebaseConfigured) return null;
    try { return JSON.parse(localStorage.getItem("prompt-lab-local-user") || "null") as User | null; } catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  const persistPublicAuthor = async (uid: string, profile: PublicAuthorProfile) => {
    if (!db) return;
    await setDoc(doc(db!, "publicAuthorProfiles", uid), profile);
  };

  const persistXProfile = async (firebaseUser: NonNullable<typeof auth>['currentUser'] & object, providerProfile?: Record<string, unknown> | null) => {
    if (!db) return null;
    const linkedProvider = firebaseUser.providerData.find((provider) => provider.providerId === "twitter.com");
    if (!linkedProvider) return null;
    const userRef = doc(db, "users", firebaseUser.uid);
    const currentDoc = await getDoc(userRef);
    const current = currentDoc.data();
    const existing = (current?.xProfile ?? null) as XProfile | null;
    const xProfile = getXProfile(linkedProvider.uid, providerProfile ?? linkedProvider as unknown as Record<string, unknown>, existing);
    await setDoc(userRef, {
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      displayName: firebaseUser.displayName || "Prompt Lab member",
      photoURL: firebaseUser.photoURL || "",
      ...(currentDoc.exists() ? {} : { role: "viewer", createdAt: serverTimestamp() }),
      xProfile,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    const showX = current?.show_x_as_author === true;
    await persistPublicAuthor(firebaseUser.uid, toPublicAuthorProfile(firebaseUser.displayName, firebaseUser.photoURL, showX, xProfile));
    return xProfile;
  };

  useEffect(() => {
    if (!firebaseConfigured || !auth || !db) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDocRef = doc(db!, "users", firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);

          if (userDoc.exists()) {
            // Update last login
            await setDoc(
              userDocRef,
              {
                lastLogin: serverTimestamp(),
              },
              { merge: true }
            );

            const userData = userDoc.data();
            setUser({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: firebaseUser.displayName || "Prompt Lab member",
              photoURL: firebaseUser.photoURL || "",
              role: userData.role || "viewer",
              createdAt: userData.createdAt,
              lastLogin: userData.lastLogin,
              providers: firebaseUser.providerData.map((provider) => provider.providerId),
              xProfile: userData.xProfile || null,
              show_x_as_author: userData.show_x_as_author === true,
            });
            const twitterProvider = firebaseUser.providerData.find((provider) => provider.providerId === "twitter.com");
            if (twitterProvider) {
              const profile = getXProfile(twitterProvider.uid, twitterProvider as unknown as Record<string, unknown>, userData.xProfile);
              const showX = userData.show_x_as_author === true;
              await setDoc(userDocRef, { xProfile: profile }, { merge: true });
              await persistPublicAuthor(firebaseUser.uid, toPublicAuthorProfile(firebaseUser.displayName, firebaseUser.photoURL, showX, profile));
            } else {
              await persistPublicAuthor(firebaseUser.uid, toPublicAuthorProfile(firebaseUser.displayName, firebaseUser.photoURL, userData.show_x_as_author === true, null));
            }
          } else {
            // Create new user with viewer role
            const newUser = {
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: firebaseUser.displayName || "Prompt Lab member",
              photoURL: firebaseUser.photoURL || "",
              role: "viewer",
              createdAt: serverTimestamp(),
              lastLogin: serverTimestamp(),
              show_x_as_author: false,
            };
            await setDoc(userDocRef, newUser);
            setUser({ ...newUser, providers: firebaseUser.providerData.map((provider) => provider.providerId), xProfile: null } as unknown as User);
            await persistPublicAuthor(firebaseUser.uid, toPublicAuthorProfile(firebaseUser.displayName, firebaseUser.photoURL, false, null));
          }
        } catch (error) {
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    const useLocalUser = () => {
      const localUser: User = { uid: "local-google-user", email: "local@example.com", displayName: "Local Google user", photoURL: "", role: "viewer", createdAt: new Date().toISOString(), lastLogin: new Date().toISOString() };
      localStorage.setItem("prompt-lab-local-user", JSON.stringify(localUser));
      setUser(localUser);
    };
    if (!auth || !googleProvider) {
      useLocalUser();
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      // Keep local development usable when Firebase keys or authorized domains
      // have not been configured yet. Production deployments still use Google.
      if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
        useLocalUser();
        return;
      }
      throw new Error("Failed to sign in with Google. Please try again.");
    }
  };

  const getTwitterProvider = () => {
    if (!auth) throw new Error("X sign-in is unavailable until Firebase Authentication is configured.");
    const provider = new TwitterAuthProvider();
    provider.setCustomParameters({ lang: "en" });
    return provider;
  };

  const throwProviderError = (error: unknown, action: "sign in" | "connect") => {
    const code = (error as { code?: string })?.code;
    if (code === "auth/provider-already-linked") return;
    throw new Error(getXAuthErrorMessage(code, action));
  };

  const signInWithX = async () => {
    if (!auth || !db) throw new Error("X sign-in is unavailable until Firebase Authentication is configured.");
    try {
      const result = await signInWithPopup(auth, getTwitterProvider());
      const additionalInfo = getAdditionalUserInfo(result);
      const xProfile = await persistXProfile(result.user, additionalInfo?.profile as Record<string, unknown> | null);
      setUser((current) => current ? { ...current, email: result.user.email, displayName: result.user.displayName || current.displayName, photoURL: result.user.photoURL || current.photoURL, providers: result.user.providerData.map((provider) => provider.providerId), xProfile } : current);
    } catch (error) {
      throwProviderError(error, "sign in");
    }
  };

  const connectX = async () => {
    const firebaseUser = auth?.currentUser;
    if (!firebaseUser || !db) throw new Error("Sign in before connecting an X account.");
    if (firebaseUser.providerData.some((provider) => provider.providerId === "twitter.com")) {
      const currentX = firebaseUser.providerData.find((provider) => provider.providerId === "twitter.com");
      if (currentX) await persistXProfile(firebaseUser, currentX as unknown as Record<string, unknown>);
      return;
    }
    try {
      const result = await linkWithPopup(firebaseUser, getTwitterProvider());
      const additionalInfo = getAdditionalUserInfo(result);
      const xProfile = await persistXProfile(result.user, additionalInfo?.profile as Record<string, unknown> | null);
      setUser((current) => current ? { ...current, providers: result.user.providerData.map((provider) => provider.providerId), xProfile } : current);
    } catch (error) {
      throwProviderError(error, "connect");
    }
  };

  const connectGoogle = async () => {
    const firebaseUser = auth?.currentUser;
    if (!firebaseUser || !googleProvider) throw new Error("Sign in before connecting Google.");
    if (firebaseUser.providerData.some((provider) => provider.providerId === "google.com")) return;
    try {
      const result = await linkWithPopup(firebaseUser, googleProvider);
      setUser((current) => current ? { ...current, providers: result.user.providerData.map((provider) => provider.providerId) } : current);
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") throw new Error("Google connection was cancelled.");
      if (code === "auth/credential-already-in-use" || code === "auth/account-exists-with-different-credential") throw new Error("This Google account is already associated with another Prompt Lab account.");
      throw new Error("Could not connect Google. Please try again.");
    }
  };

  const changeX = async () => {
    const firebaseUser = auth?.currentUser;
    if (!firebaseUser || !db) throw new Error("Sign in before changing your X account.");
    const linkedProvider = firebaseUser.providerData.find((provider) => provider.providerId === "twitter.com");
    if (!linkedProvider) return connectX();
    if (!hasAlternateSignInProvider(firebaseUser.providerData.map((provider) => provider.providerId))) {
      throw new Error("Connect another sign-in method before changing your X account.");
    }
    const userRef = doc(db, "users", firebaseUser.uid);
    const userSnap = await getDoc(userRef);
    const userData = userSnap.data();
    const batch = writeBatch(db);
    batch.set(userRef, { xProfile: deleteField(), show_x_as_author: false, updatedAt: serverTimestamp() }, { merge: true });
    batch.set(doc(db, "publicAuthorProfiles", firebaseUser.uid), toPublicAuthorProfile(firebaseUser.displayName, firebaseUser.photoURL, false, null));
    await batch.commit();
    try {
      await unlink(firebaseUser, "twitter.com");
    } catch (error) {
      const restore = writeBatch(db);
      restore.set(userRef, { xProfile: userData?.xProfile ?? deleteField(), show_x_as_author: userData?.show_x_as_author === true }, { merge: true });
      restore.set(doc(db, "publicAuthorProfiles", firebaseUser.uid), toPublicAuthorProfile(firebaseUser.displayName, firebaseUser.photoURL, userData?.show_x_as_author === true, (userData?.xProfile ?? null) as XProfile | null));
      await restore.commit().catch(() => undefined);
      throw error;
    }
    setUser((current) => current ? { ...current, providers: firebaseUser.providerData.filter((provider) => provider.providerId !== "twitter.com").map((provider) => provider.providerId), xProfile: null, show_x_as_author: false } : current);
    try {
      const result = await linkWithPopup(firebaseUser, getTwitterProvider());
      const additionalInfo = getAdditionalUserInfo(result);
      const xProfile = await persistXProfile(result.user, additionalInfo?.profile as Record<string, unknown> | null);
      setUser((current) => current ? { ...current, providers: result.user.providerData.map((provider) => provider.providerId), xProfile } : current);
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        throw new Error("The X change was cancelled. Your previous X profile was disconnected; you can connect an X profile again at any time.");
      }
      throwProviderError(error, "connect");
    }
  };

  const setShowXAsAuthor = async (show: boolean) => {
    const firebaseUser = auth?.currentUser;
    if (!firebaseUser || !db) throw new Error("Sign in to update your public author identity.");
    const userRef = doc(db, "users", firebaseUser.uid);
    const userSnap = await getDoc(userRef);
    const userData = userSnap.data();
    const linkedProvider = firebaseUser.providerData.find((provider) => provider.providerId === "twitter.com");
    const xProfile = (userData?.xProfile ?? null) as XProfile | null;
    if (show && (!linkedProvider || !xProfile?.username)) throw new Error("Connect an X profile with a username before enabling this option.");
    const publicProfile = toPublicAuthorProfile(firebaseUser.displayName, firebaseUser.photoURL, show, xProfile);
    const batch = writeBatch(db);
    batch.set(userRef, { show_x_as_author: show, updatedAt: serverTimestamp() }, { merge: true });
    batch.set(doc(db, "publicAuthorProfiles", firebaseUser.uid), publicProfile);
    await batch.commit();
    setUser((current) => current ? { ...current, show_x_as_author: show } : current);
  };

  const disconnectX = async () => {
    const firebaseUser = auth?.currentUser;
    if (!firebaseUser || !db) throw new Error("Sign in before disconnecting X.");
    const linkedProvider = firebaseUser.providerData.find((provider) => provider.providerId === "twitter.com");
    if (!linkedProvider) return;
    if (!hasAlternateSignInProvider(firebaseUser.providerData.map((provider) => provider.providerId))) {
      throw new Error("Connect another sign-in method before disconnecting X, so you can still access Prompt Lab.");
    }
    const userRef = doc(db, "users", firebaseUser.uid);
    const userSnap = await getDoc(userRef);
    const userData = userSnap.data();
    const xProfile = (userData?.xProfile ?? null) as XProfile | null;
    const wasShown = userData?.show_x_as_author === true;
    const batch = writeBatch(db);
    batch.set(userRef, { xProfile: deleteField(), show_x_as_author: false, updatedAt: serverTimestamp() }, { merge: true });
    batch.set(doc(db, "publicAuthorProfiles", firebaseUser.uid), toPublicAuthorProfile(firebaseUser.displayName, firebaseUser.photoURL, false, null));
    await batch.commit();
    try {
      await unlink(firebaseUser, "twitter.com");
    } catch (error) {
      const restore = writeBatch(db);
      restore.set(userRef, { xProfile, show_x_as_author: wasShown }, { merge: true });
      restore.set(doc(db, "publicAuthorProfiles", firebaseUser.uid), toPublicAuthorProfile(firebaseUser.displayName, firebaseUser.photoURL, wasShown, xProfile));
      await restore.commit().catch(() => undefined);
      throw error;
    }
    setUser((current) => current ? { ...current, providers: firebaseUser.providerData.filter((provider) => provider.providerId !== "twitter.com").map((provider) => provider.providerId), xProfile: null, show_x_as_author: false } : current);
  };

  const logout = async () => {
    if (!auth) { localStorage.removeItem("prompt-lab-local-user"); setUser(null); return; }
    try {
      await signOut(auth);
    } catch (error) {
      throw new Error("Failed to sign out. Please try again.");
    }
  };

  const isAdmin = () => user?.role === "admin";
  const isCreator = () => user?.role === "creator" || user?.role === "admin";
  const canEditPrompt = (creatorId: string) => {
    if (!user) return false;
    return user.role === "admin" || user.uid === creatorId;
  };

  const value = {
    user,
    loading,
    signInWithGoogle,
    signInWithX,
    connectGoogle,
    connectX,
    changeX,
    disconnectX,
    setShowXAsAuthor,
    logout,
    isAdmin,
    isCreator,
    canEditPrompt,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
