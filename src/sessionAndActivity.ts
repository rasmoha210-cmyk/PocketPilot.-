// src/sessionAndActivity.ts
// Single-device session token management, browser/device labeling & immutable account activity queries

import { SupabaseClient } from '@supabase/supabase-js';
import { generateUUID } from './typesAndData';

const DEVICE_SESSION_KEY = 'pocketpilot_device_session_token_v1';

export type ActivityEventType =
  | 'login_success'
  | 'login_failed'
  | 'logout'
  | 'password_changed'
  | 'password_recovery_requested'
  | 'email_verified'
  | 'session_revoked'
  | 'new_device_login';

export interface AccountActivityItem {
  id: string;
  userId: string;
  eventType: ActivityEventType;
  description: string;
  deviceInfo: string;
  createdAt: string;
}

export const getDeviceSessionToken = (): string => {
  try {
    let token = sessionStorage.getItem(DEVICE_SESSION_KEY);
    if (!token || token.length < 16) {
      token = generateUUID();
      sessionStorage.setItem(DEVICE_SESSION_KEY, token);
    }
    return token;
  } catch {
    return generateUUID();
  }
};

export const rotateDeviceSessionToken = (): string => {
  const token = generateUUID();
  try {
    sessionStorage.setItem(DEVICE_SESSION_KEY, token);
  } catch {
    // Ignore storage restriction
  }
  return token;
};

export const clearDeviceSessionToken = () => {
  try {
    sessionStorage.removeItem(DEVICE_SESSION_KEY);
  } catch {
    // Ignore
  }
};

export const getCurrentDeviceLabel = (): string => {
  if (typeof navigator === 'undefined') return 'Web Browser';
  const ua = navigator.userAgent || '';
  const os = /Android/i.test(ua)
    ? 'Android'
    : /iPhone|iPad|iPod/i.test(ua)
    ? 'iOS'
    : /Windows/i.test(ua)
    ? 'Windows'
    : /Mac OS X/i.test(ua)
    ? 'macOS'
    : /Linux/i.test(ua)
    ? 'Linux'
    : 'Unknown OS';

  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /Chrome\//i.test(ua) && !/Edg\//i.test(ua)
    ? 'Chrome'
    : /Firefox\//i.test(ua)
    ? 'Firefox'
    : /Safari\//i.test(ua) && !/Chrome\//i.test(ua)
    ? 'Safari'
    : 'Browser';

  return `${browser} on ${os}`;
};

export const claimSingleDeviceSession = async (client: SupabaseClient): Promise<{ replacedPrevious: boolean }> => {
  const token = rotateDeviceSessionToken();
  const deviceInfo = getCurrentDeviceLabel();

  // Revoke other refresh-token sessions in Supabase Auth
  try {
    await client.auth.signOut({ scope: 'others' });
  } catch {
    // Continue to server RPC lock even if scope signOut is unsupported on older project configs
  }

  const { data, error } = await client.rpc('claim_active_session', {
    p_session_token: token,
    p_device_info: deviceInfo
  });
  if (error) throw error;
  return { replacedPrevious: Boolean((data as { replaced_previous?: boolean } | null)?.replaced_previous) };
};

export const checkServerSessionStillActive = async (client: SupabaseClient): Promise<boolean> => {
  const token = getDeviceSessionToken();
  const { data, error } = await client.rpc('verify_active_session', {
    p_session_token: token
  });
  if (error) return false;
  return Boolean(data);
};

export const releaseSingleDeviceSession = async (client: SupabaseClient): Promise<void> => {
  const token = getDeviceSessionToken();
  const deviceInfo = getCurrentDeviceLabel();
  try {
    await client.rpc('release_active_session', {
      p_session_token: token,
      p_device_info: deviceInfo
    });
  } finally {
    clearDeviceSessionToken();
  }
};

export const recordAccountActivity = async (
  client: SupabaseClient,
  eventType: ActivityEventType,
  description: string
): Promise<void> => {
  try {
    await client.rpc('log_account_activity', {
      p_event_type: eventType,
      p_description: description,
      p_device_info: getCurrentDeviceLabel()
    });
  } catch {
    // Do not block primary user workflow if audit log write fails transiently
  }
};

export const fetchAccountActivity = async (
  client: SupabaseClient,
  userId: string
): Promise<AccountActivityItem[]> => {
  const { data, error } = await client
    .from('account_activity')
    .select('id, user_id, event_type, description, device_info, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(40);

  if (error) throw error;

  return (data || []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    eventType: row.event_type as ActivityEventType,
    description: row.description,
    deviceInfo: row.device_info || 'Web Browser',
    createdAt: row.created_at
  }));
};
      
