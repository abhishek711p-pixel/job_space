import { describe, expect, it } from "vitest";
import { Semaphore } from "@/lib/concurrency";

describe("Semaphore", () => {
  it("runs up to max at once and queues the rest", () => {
    const gate = new Semaphore(2);
    const release: (() => void)[] = [];
    const task = () => new Promise<void>((resolve) => release.push(resolve));
    void gate.run(task, 1000);
    void gate.run(task, 1000);
    void gate.run(task, 1000).catch(() => undefined);
    expect(gate.running).toBe(2);
    expect(gate.waiting).toBe(1);
  });
});
