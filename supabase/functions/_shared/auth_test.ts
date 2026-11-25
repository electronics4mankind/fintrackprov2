import { getConfirmedAuthEmail } from "./auth.ts";

Deno.test("only confirmed authentication emails are eligible recipients", () => {
  const confirmed = getConfirmedAuthEmail({
    email: "owner@example.com",
    email_confirmed_at: "2026-01-01T00:00:00.000Z",
  });
  if (confirmed !== "owner@example.com") {
    throw new Error("A confirmed authentication email should be returned.");
  }

  const unconfirmed = getConfirmedAuthEmail({
    email: "unconfirmed@example.com",
    email_confirmed_at: null,
  });
  if (unconfirmed !== null) {
    throw new Error("An unconfirmed email must not be eligible as a recipient.");
  }
});