import { getCookies, setCookie, deleteCookie } from "$std/http/cookie.ts";

export interface SessionOptions {
  maxAge?: number; // in seconds
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: "Strict" | "Lax" | "None";
  domain?: string;
  path?: string;
}

/**
 * Default session options
 */
const DEFAULT_SESSION_OPTIONS: SessionOptions = {
  maxAge: 60 * 60 * 24 * 7, // 7 days
  httpOnly: true,
  secure: true,
  sameSite: "Lax",
  path: "/",
};

/**
 * Set session cookie
 */
export function setSessionCookie(
  headers: Headers, 
  name: string, 
  value: string, 
  options: SessionOptions = {}
): void {
  const cookieOptions = { ...DEFAULT_SESSION_OPTIONS, ...options };
  
  setCookie(headers, {
    name,
    value,
    ...cookieOptions,
  });
}

/**
 * Get session cookie value
 */
export function getSessionCookie(req: Request, name: string): string | undefined {
  const cookies = getCookies(req.headers);
  return cookies[name];
}

/**
 * Delete session cookie
 */
export function deleteSessionCookie(headers: Headers, name: string): void {
  deleteCookie(headers, name);
}

/**
 * Create user session
 */
export function createUserSession(headers: Headers, userId: number): void {
  setSessionCookie(headers, "session", userId.toString(), {
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

/**
 * Create guest session
 */
export function createGuestSession(headers: Headers, sessionId: string): void {
  setSessionCookie(headers, "guestSession", sessionId, {
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

/**
 * Get user ID from session
 */
export function getUserIdFromSession(req: Request): number | null {
  const sessionValue = getSessionCookie(req, "session");
  
  if (!sessionValue) {
    return null;
  }

  try {
    const userId = parseInt(sessionValue);
    return isNaN(userId) ? null : userId;
  } catch {
    return null;
  }
}

/**
 * Get guest session ID
 */
export function getGuestSessionId(req: Request): string | null {
  return getSessionCookie(req, "guestSession") || null;
}

/**
 * Destroy user session
 */
export function destroyUserSession(headers: Headers): void {
  deleteSessionCookie(headers, "session");
}

/**
 * Destroy guest session
 */
export function destroyGuestSession(headers: Headers): void {
  deleteSessionCookie(headers, "guestSession");
}

/**
 * Destroy all sessions
 */
export function destroyAllSessions(headers: Headers): void {
  destroyUserSession(headers);
  destroyGuestSession(headers);
}

/**
 * Check if session is expired
 */
export function isSessionExpired(createdAt: Date, maxAgeInSeconds: number): boolean {
  const now = new Date();
  const expirationTime = new Date(createdAt.getTime() + (maxAgeInSeconds * 1000));
  return now > expirationTime;
}

/**
 * Generate secure session token
 */
export function generateSessionToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Validate session token format
 */
export function validateSessionToken(token: string): boolean {
  // Check if token is a valid hexadecimal string of expected length
  const hexRegex = /^[a-f0-9]{64}$/i;
  return hexRegex.test(token);
}

/**
 * Create session data object
 */
export function createSessionData(userId?: number, guestSessionId?: string): {
  userId: number | null;
  guestSessionId: string | null;
  isAuthenticated: boolean;
} {
  return {
    userId: userId || null,
    guestSessionId: guestSessionId || null,
    isAuthenticated: !!userId,
  };
}

/**
 * Extract session data from request
 */
export function getSessionData(req: Request): {
  userId: number | null;
  guestSessionId: string | null;
  isAuthenticated: boolean;
} {
  const userId = getUserIdFromSession(req);
  const guestSessionId = getGuestSessionId(req);

  return createSessionData(userId, guestSessionId);
}

/**
 * Set session expiration headers
 */
export function setSessionHeaders(headers: Headers, maxAge: number): void {
  const expirationDate = new Date(Date.now() + (maxAge * 1000));
  
  headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate");
  headers.set("Expires", expirationDate.toUTCString());
  headers.set("Pragma", "no-cache");
}

/**
 * Refresh session (extend expiration)
 */
export function refreshSession(
  req: Request, 
  headers: Headers, 
  options: SessionOptions = {}
): void {
  const sessionData = getSessionData(req);
  
  if (sessionData.isAuthenticated && sessionData.userId) {
    createUserSession(headers, sessionData.userId);
  } else if (sessionData.guestSessionId) {
    createGuestSession(headers, sessionData.guestSessionId);
  }
}

/**
 * Migrate guest session to user session
 */
export function migrateGuestToUserSession(
  headers: Headers, 
  userId: number
): void {
  // Create user session
  createUserSession(headers, userId);
  
  // Remove guest session
  destroyGuestSession(headers);
}
