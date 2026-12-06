import { describe, expect, it } from 'vitest';
import { getSafePromptAuthorName, getXAuthErrorMessage, getXProfile, hasAlternateSignInProvider, toPublicAuthorProfile } from './authorIdentity';

describe('X author identity', () => {
  const xProfile = { id: 'x-user-17', username: 'promptmaker', displayName: 'Prompt Maker', photoURL: 'https://img.example/avatar.png', profileURL: 'https://x.com/promptmaker' };

  it('uses the stable X provider id and refreshes profile fields from OAuth data', () => {
    expect(getXProfile('stable-17', { screen_name: 'newhandle', name: 'New Name' }, xProfile)).toEqual({
      id: 'stable-17', username: 'newhandle', displayName: 'New Name', photoURL: xProfile.photoURL, profileURL: 'https://x.com/newhandle',
    });
  });

  it('keeps X identity preference independent and off by default', () => {
    expect(toPublicAuthorProfile('Lab Name', null, false, xProfile)).toEqual({ displayName: 'Lab Name', photoURL: null, identityType: 'promptlab' });
    expect(toPublicAuthorProfile('Lab Name', null, true, xProfile)).toEqual({ displayName: 'Prompt Maker', photoURL: xProfile.photoURL, identityType: 'x', xUsername: 'promptmaker', xProfileUrl: 'https://x.com/promptmaker' });
    expect(toPublicAuthorProfile('Lab Name', null, true, { ...xProfile, username: null })).toEqual({ displayName: 'Lab Name', photoURL: null, identityType: 'promptlab' });
  });

  it('never falls back to an email address as a public display name', () => {
    expect(getSafePromptAuthorName('person@example.com')).toBe('Community member');
    expect(getSafePromptAuthorName('Prompt Lab member')).toBe('Prompt Lab member');
  });

  it('blocks disconnecting the last sign-in method and explains OAuth failures', () => {
    expect(hasAlternateSignInProvider(['twitter.com'])).toBe(false);
    expect(hasAlternateSignInProvider(['twitter.com', 'google.com'])).toBe(true);
    expect(getXAuthErrorMessage('auth/popup-closed-by-user', 'connect')).toContain('cancelled');
    expect(getXAuthErrorMessage('auth/credential-already-in-use', 'connect')).toContain('another Prompt Lab account');
  });
});
