import { describe, it, expect, beforeEach, vi } from "vitest";
import { purgePersistedAuth, handleSessionExpired } from "@/lib/authStorage";
import { getPurgeLog, clearPurgeLog } from "@/lib/purgeLog";

function seedCachedUser() {
  localStorage.setItem("sb-vrhioruxroyxunrabznr-auth-token", JSON.stringify({ access_token: "fake" }));
  localStorage.setItem("supabase.auth.token", "fake");
  localStorage.setItem("app:user", JSON.stringify({ name: "Demo" }));
  localStorage.setItem("app:profile:42", JSON.stringify({ email: "x@y.z" }));
  localStorage.setItem("user", "Demo");
  localStorage.setItem("profile", "{}");
  localStorage.setItem("unrelated", "keep-me");
  sessionStorage.setItem("app:tab-session", "1");
}

describe("blank cold-start + invalid session handling", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    clearPurgeLog();
  });

  it("purges every persisted auth/profile key on cold start", () => {
    seedCachedUser();
    const removed = purgePersistedAuth("cold-start", "test");

    // All sensitive keys are gone
    expect(localStorage.getItem("sb-vrhioruxroyxunrabznr-auth-token")).toBeNull();
    expect(localStorage.getItem("supabase.auth.token")).toBeNull();
    expect(localStorage.getItem("app:user")).toBeNull();
    expect(localStorage.getItem("app:profile:42")).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
    expect(localStorage.getItem("profile")).toBeNull();
    // Unrelated data is preserved
    expect(localStorage.getItem("unrelated")).toBe("keep-me");
    // Tab-session marker reset → next render boots into Splash → Auth
    expect(sessionStorage.getItem("app:tab-session")).toBeNull();
    // Log recorded the purge with the right reason
    expect(removed.length).toBeGreaterThanOrEqual(6);
    const log = getPurgeLog();
    expect(log[0].reason).toBe("cold-start");
  });

  it("wipes cached data and redirects to splash when session becomes invalid", () => {
    seedCachedUser();

    // Pretend the user is currently on a private page
    const replace = vi.fn();
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { pathname: "/dashboard", replace },
    });

    handleSessionExpired("token refresh failed");

    expect(localStorage.getItem("sb-vrhioruxroyxunrabznr-auth-token")).toBeNull();
    expect(localStorage.getItem("app:user")).toBeNull();
    expect(replace).toHaveBeenCalledWith("/");
    const log = getPurgeLog();
    expect(log[0].reason).toBe("session-expired");
  });

  it("does NOT redirect when already on a public auth route", () => {
    seedCachedUser();
    const replace = vi.fn();
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { pathname: "/auth", replace },
    });

    handleSessionExpired();
    expect(replace).not.toHaveBeenCalled();
  });
});
