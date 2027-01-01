import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'khusus_api_auth_token';
const REMEMBERED_EMAIL_KEY = 'khusus_api_remembered_email';

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return typeof localStorage !== 'undefined'
        ? localStorage.getItem(key)
        : null;
    } catch {
      return null;
    }
  }
  return SecureStore.getItemAsync(key);
}

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, value);
      }
    } catch {
      // Ignore storage errors on restricted web contexts
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function removeItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors on restricted web contexts
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export function getStoredToken(): Promise<string | null> {
  return getItem(TOKEN_KEY);
}

export function setStoredToken(token: string): Promise<void> {
  return setItem(TOKEN_KEY, token);
}

export function removeStoredToken(): Promise<void> {
  return removeItem(TOKEN_KEY);
}

export function getRememberedEmail(): Promise<string | null> {
  return getItem(REMEMBERED_EMAIL_KEY);
}

export function setRememberedEmail(email: string): Promise<void> {
  return setItem(REMEMBERED_EMAIL_KEY, email);
}

export function removeRememberedEmail(): Promise<void> {
  return removeItem(REMEMBERED_EMAIL_KEY);
}
