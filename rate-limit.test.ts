import { describe, expect, it, vi } from "vitest";
import { rateLimit } from "../lib/rate-limit";

describe("rateLimit", () => {
  it("bloqueia após o máximo e libera depois da janela", () => {
    vi.useFakeTimers();
    for (let i = 0; i < 3; i++) expect(rateLimit("k", 3, 1000)).toBe(true);
    expect(rateLimit("k", 3, 1000)).toBe(false);
    expect(rateLimit("outra", 3, 1000)).toBe(true);
    vi.advanceTimersByTime(1001);
    expect(rateLimit("k", 3, 1000)).toBe(true);
    vi.useRealTimers();
  });
});
