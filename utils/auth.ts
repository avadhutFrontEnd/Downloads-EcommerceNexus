import { getCookies } from "$std/http/cookie.ts";
import { storage } from "../server/storage.ts";

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
}

/**
 * Get authenticated user from request headers
 */
export async function getAuthUser(req: Request): Promise<AuthUser | null> {
  const cookies = getCookies(req.headers);
  const sessionId = cookies.session;
  
  if (!sessionId) {
    return null;
  }

  try {
    const userId = parseInt(sessionId);
    const user = await storage.getUser(userId);
    
    if (!user) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName
    };
  } catch {
    return null;
  }
}

/**
 * Check if user is authenticated
 */
export async function isAuthenticated(req: Request): Promise<boolean> {
  const user = await getAuthUser(req);
  return user !== null;
}

/**
 * Require authentication - throws error if not authenticated
 */
export async function requireAuth(req: Request): Promise<AuthUser> {
  const user = await getAuthUser(req);
  
  if (!user) {
    throw new Error("Authentication required");
  }

  return user;
}

/**
 * Create redirect response to login page
 */
export function redirectToLogin(returnUrl?: string): Response {
  const loginUrl = returnUrl 
    ? `/auth/login?redirect=${encodeURIComponent(returnUrl)}`
    : '/auth/login';
    
  return new Response("", {
    status: 302,
    headers: { Location: loginUrl },
  });
}

/**
 * Validate password strength
 */
export function validatePassword(password: string): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (password.length < 6) {
    errors.push("Password must be at least 6 characters long");
  }

  if (!/[A-Za-z]/.test(password)) {
    errors.push("Password must contain at least one letter");
  }

  if (!/\d/.test(password)) {
    errors.push("Password must contain at least one number");
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Generate session token (for more secure implementations)
 */
export function generateSessionToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Hash password for storage (placeholder - actual hashing handled by bcrypt in storage)
 */
export async function hashPassword(password: string): Promise<string> {
  // This is handled by bcrypt in the storage layer
  // This function is here for consistency in the auth utils
  throw new Error("Use storage.createUser() for password hashing");
}

/**
 * Verify password against hash (placeholder - actual verification handled by bcrypt in storage)
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  // This is handled by bcrypt in the storage layer
  // This function is here for consistency in the auth utils
  throw new Error("Use storage.validateUser() for password verification");
}
