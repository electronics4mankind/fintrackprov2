/**
 * End-to-end-ish restart test: simulates the cold-start bootstrap that runs
 * in src/main.tsx and asserts the app would render the Splash → Auth flow
 * with no cached user profile data visible.
 *
 * We re-implement the bootstrap inline (not imported from main.tsx so we
 * don't accidentally mount React) and verify behavior against localStorage.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { purgePersistedAuth } from "@/lib/authStorage";
import { clearPurgeLog, getPurgeLog } from "@/lib/purgeLog";

function bootstrap() {
  const COLD_START_KEY = "app:tab-session";
  const alreadyWarm = sessionStorage.getItem(COLD_START_KEY);
  if (!alreadyWarm) {
    purgePersistedAuth("cold-start", "fresh tab / app restart");
    sessionStorage.setItem(COLD_START_KEY, "1");
  }
}

function seedPreviousUser() {
  localStorage.setItem(
    "sb-vrhioruxroyxunrabznr-auth-token",
    JSON.stringify({ access_token: "stale", user: { email: "old@user.com" } })
  );
  localStorage.setItem("app:user", JSON.stringify({ name: "Old User" }));
  localStorage.setItem("app:profile", JSON.stringify({ avatar: "x" }));
}

describe("restart → Splash → Auth (blank state)", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    clearPurgeLog();
  });

  it("first cold start clears every previously cached user profile key", () => {
    seedPreviousUser();
    bootstrap();

    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      expect(k.startsWith("sb-")).toBe(false);
      expect(k.startsWith("supabase.")).toBe(false);
      expect(k.startsWith("app:user")).toBe(false);
      expect(k.startsWith("app:profile")).toBe(false);
      expect(k === "user" || k === "profile").toBe(false);
    }
    expect(sessionStorage.getItem("app:tab-session")).toBe("1");
    expect(getPurgeLog()[0].reason).toBe("cold-start");
  });

  it("warm tab (same session) does NOT purge, preserving the active login", () => {
    sessionStorage.setItem("app:tab-session", "1");
    localStorage.setItem("sb-vrhioruxroyxunrabznr-auth-token", "live-token");

    bootstrap();

    expect(localStorage.getItem("sb-vrhioruxroyxunrabznr-auth-token")).toBe("live-token");
    expect(getPurgeLog().length).toBe(0);
  });

  it("two consecutive restarts both land on a blank Splash → Auth state", () => {
    seedPreviousUser();
    bootstrap();
    // Simulate full restart (tab closed)
    sessionStorage.clear();
    seedPreviousUser();
    bootstrap();

    expect(localStorage.getItem("sb-vrhioruxroyxunrabznr-auth-token")).toBeNull();
    expect(localStorage.getItem("app:user")).toBeNull();
    expect(localStorage.getItem("app:profile")).toBeNull();
  });
});
