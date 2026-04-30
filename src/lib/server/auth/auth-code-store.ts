import { randomUUID } from "crypto";

export interface AuthCodeData {
  userId: string;
  appId: string;
  clientId: string;
  redirectUri: string;
  expiresAt: Date;
}

const CODE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const CLEANUP_INTERVAL_MS = 60 * 1000; // Cleanup every 1 minute

class AuthCodeStore {
  private store = new Map<string, AuthCodeData>();
  private cleanupTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.startCleanup();
  }

  /**
   * Generate and store a new authorization code.
   * Returns the generated code string.
   */
  generate(data: Omit<AuthCodeData, "expiresAt">): string {
    const code = randomUUID();
    this.store.set(code, {
      ...data,
      expiresAt: new Date(Date.now() + CODE_TTL_MS),
    });
    return code;
  }

  /**
   * Consume (find + delete) an authorization code.
   * Returns the code data if valid and not expired, or null otherwise.
   */
  consume(code: string): AuthCodeData | null {
    const data = this.store.get(code);
    if (!data) return null;

    this.store.delete(code);

    if (new Date() > data.expiresAt) {
      return null; // Expired
    }

    return data;
  }

  /**
   * Peek at a code without consuming it (for debugging/inspection only).
   */
  peek(code: string): AuthCodeData | undefined {
    return this.store.get(code);
  }

  /**
   * Get the current number of stored codes.
   */
  get size(): number {
    return this.store.size;
  }

  /**
   * Remove all expired codes from the store.
   */
  cleanup(): void {
    const now = new Date();
    for (const [code, data] of this.store) {
      if (now > data.expiresAt) {
        this.store.delete(code);
      }
    }
  }

  /**
   * Start periodic cleanup of expired codes.
   */
  private startCleanup(): void {
    if (this.cleanupTimer) return;
    this.cleanupTimer = setInterval(() => {
      this.cleanup();
    }, CLEANUP_INTERVAL_MS);

    // Allow the process to exit even if the timer is still running
    if (this.cleanupTimer && typeof this.cleanupTimer === "object") {
      this.cleanupTimer.unref?.();
    }
  }

  /**
   * Stop periodic cleanup (useful for testing).
   */
  stopCleanup(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
  }
}

// Singleton instance
export const authCodeStore = new AuthCodeStore();
