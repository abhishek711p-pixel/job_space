import { beforeEach, describe, expect, it, vi } from "vitest";
import { hashOtp, OTP_MAX_ATTEMPTS } from "@/lib/auth/token";

const mock = vi.hoisted(() => ({
  otpCode: {
    findFirst: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  user: { findUnique: vi.fn(), upsert: vi.fn() },
  $executeRaw: vi.fn(),
  $transaction: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ prisma: mock }));
vi.mock("@/lib/env", () => ({ sessionSecret: "test-secret" }));
vi.mock("@/lib/sms", () => ({ sendOtpSms: vi.fn() }));
import { requestOtp, verifyOtp } from "./otp";

const phone = "+919876543210";
const valid = {
  id: "newest",
  consumedAt: null,
  expiresAt: new Date(Date.now() + 60000),
  attempts: 0,
  codeHash: hashOtp(phone, "123456", "test-secret"),
};
beforeEach(() => {
  vi.resetAllMocks();
  let pending = Promise.resolve();
  mock.$transaction.mockImplementation((fn) => {
    const next = pending.then(() => fn(mock));
    pending = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  });
});
describe("OTP reservation and verification", () => {
  it("serializes concurrent resends so only one new code is issued", async () => {
    let latest: { createdAt: Date } | null = null;
    mock.otpCode.findFirst.mockImplementation(async () => latest);
    mock.otpCode.count.mockResolvedValue(0);
    mock.otpCode.create.mockImplementation(async () => {
      latest = { createdAt: new Date() };
    });
    const result = await Promise.all([requestOtp(phone), requestOtp(phone)]);
    expect(result.filter((r) => r.ok)).toHaveLength(1);
    expect(mock.otpCode.create).toHaveBeenCalledTimes(1);
    expect(mock.$executeRaw).toHaveBeenCalledTimes(2);
  });
  it("does not fall back to an older code after the latest one was consumed", async () => {
    mock.otpCode.findFirst.mockResolvedValue({ ...valid, consumedAt: new Date() });
    expect(await verifyOtp(phone, "123456")).toMatchObject({ ok: false });
    expect(mock.otpCode.findFirst).toHaveBeenCalledWith({
      where: { phone },
      orderBy: { createdAt: "desc" },
    });
    expect(mock.user.upsert).not.toHaveBeenCalled();
  });
  it("does not allow verification once the last wrong attempt was used", async () => {
    mock.otpCode.findFirst.mockResolvedValue({ ...valid, attempts: OTP_MAX_ATTEMPTS });
    expect(await verifyOtp(phone, "123456")).toMatchObject({ ok: false });
    expect(mock.otpCode.updateMany).not.toHaveBeenCalled();
  });
});
