import type { PublicAuthorProfile, XProfile } from '@/types';

type ProviderProfile = Record<string, unknown> | null | undefined;

const firstString = (...values: unknown[]): string | null => {
  const value = values.find((item) => typeof item === 'string' && item.trim());
  return typeof value === 'string' ? value.trim() : null;
};

export function getXProfile(providerUid: string, providerData: ProviderProfile, fallback?: Partial<XProfile> | null): XProfile {
  const profile = providerData ?? {};
  const username = firstString(profile.screen_name, profile.username, profile.user_name, fallback?.username);
  const displayName = firstString(profile.name, profile.displayName, fallback?.displayName) ?? (username ? `@${username}` : 'X user');
  const photoURL = firstString(profile.profile_image_url_https, profile.profile_image_url, profile.photoURL, fallback?.photoURL);
  return {
    id: providerUid || firstString(profile.id_str, profile.id) || fallback?.id || '',
    username,
    displayName,
    photoURL,
    profileURL: username ? `https://x.com/${encodeURIComponent(username)}` : null,
  };
}

export function toPublicAuthorProfile(displayName: string | null | undefined, photoURL: string | null | undefined, showX: boolean, xProfile?: XProfile | null): PublicAuthorProfile {
  if (showX && xProfile?.username) {
    return {
      displayName: xProfile.displayName || `@${xProfile.username}`,
      photoURL: xProfile.photoURL || null,
      identityType: 'x',
      xUsername: xProfile.username,
      xProfileUrl: `https://x.com/${encodeURIComponent(xProfile.username)}`,
    };
  }
  const safeName = firstString(displayName);
  return {
    displayName: safeName && !safeName.includes('@') ? safeName : 'Prompt Lab member',
    photoURL: photoURL || null,
    identityType: 'promptlab',
  };
}

export function getSafePromptAuthorName(name: string | null | undefined): string {
  const value = firstString(name);
  return value && !value.includes('@') ? value : 'Community member';
}

export function hasAlternateSignInProvider(providerIds: string[]): boolean {
  return providerIds.some((providerId) => providerId !== 'twitter.com');
}

export function getXAuthErrorMessage(code: string | undefined, action: 'sign in' | 'connect'): string {
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return 'X sign-in was cancelled.';
  if (code === 'auth/provider-already-linked') return '';
  if (code === 'auth/credential-already-in-use' || code === 'auth/account-exists-with-different-credential') {
    return 'This X account is already linked to another Prompt Lab account. Sign in to that account to use it.';
  }
  return `Could not ${action} with X. Check the provider configuration and try again.`;
}
