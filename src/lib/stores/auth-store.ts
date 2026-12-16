/**
 * Tài khoản demo, lưu trên trình duyệt (localStorage).
 * Khách đăng ký bằng tên và số điện thoại, xác thực bằng mã OTP giả lập hiện ngay trên màn hình
 * (không gửi SMS thật). Mỗi lúc chỉ có một phiên: hoặc khách, hoặc quản lý. Đăng nhập khách thì
 * phiên quản lý bị đăng xuất và ngược lại, nên tài khoản khách không bao giờ vào được trang quản trị.
 */

import { useSyncExternalStore } from "react";

/** Ảnh CCCD giả lập: ảnh chụp thật (data URL, đã thu nhỏ) hoặc "sample" khi dùng ảnh mẫu. */
export type IdCard = { photo: string; at: number };

export type User = {
  id: string;
  name: string;
  phone: string;
  createdAt: number;
  /** Lúc khách đồng ý điều khoản bồi thường và cho lưu SĐT, ảnh CCCD (Nghị định 13/2023/NĐ-CP). */
  consentAt?: number;
  /** Ảnh CCCD, chỉ cần khi thuê món có giá trị trên 1 triệu. Chỉ lưu trên trình duyệt này. */
  idCard?: IdCard;
};

type AuthState = {
  version: 1;
  users: User[];
  /** Khách đang đăng nhập. */
  currentId: string | null;
  /** Đang đăng nhập trang quản trị. */
  admin: boolean;
};

const KEY = "rentnear-auth-v1";

/** Tài khoản quản lý dùng cho buổi demo (số điện thoại hiện sẵn trên trang đăng nhập quản trị). */
export const ADMIN_ACCOUNT = { name: "Quản lý RentNear", phone: "0900000000" };

function initialState(): AuthState {
  return { version: 1, users: [], currentId: null, admin: false };
}

const SERVER_STATE = initialState();
let cache: AuthState | null = null;
const listeners = new Set<() => void>();

function read(): AuthState {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    cache = raw ? { ...initialState(), ...(JSON.parse(raw) as Partial<AuthState>) } : initialState();
    // Dữ liệu cũ có thể còn cả phiên khách lẫn phiên quản lý: giữ phiên khách, bỏ phiên quản lý.
    if (cache.admin && cache.currentId) cache = { ...cache, admin: false };
  } catch {
    cache = initialState();
  }
  return cache;
}

function setState(next: AuthState) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Bỏ qua: vẫn dùng được cho tới khi tải lại trang.
  }
  listeners.forEach((l) => l());
}

/** Đăng ký nghe thay đổi tài khoản (kể cả từ tab khác). Dùng chung cho kho dữ liệu demo. */
export function subscribeAuth(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useAuth() {
  return useSyncExternalStore(subscribeAuth, read, () => SERVER_STATE);
}

export function currentUser(s: AuthState = read()): User | null {
  return s.users.find((u) => u.id === s.currentId) ?? null;
}

/** Id khách đang đăng nhập, dùng để tách dữ liệu demo của từng tài khoản. */
export function currentUserId(): string | null {
  if (typeof window === "undefined") return null;
  return read().currentId;
}

export function allUsers(): User[] {
  return read().users;
}

// ---------- Số điện thoại và OTP ----------

/** Bỏ khoảng trắng, dấu chấm; đổi +84 thành 0. */
export function normalizePhone(input: string) {
  const digits = input.replace(/[^\d+]/g, "");
  return digits.startsWith("+84") ? "0" + digits.slice(3) : digits.replace(/\+/g, "");
}

/** Số di động Việt Nam 10 số: 03x, 05x, 07x, 08x, 09x. */
export function isValidPhone(phone: string) {
  return /^0[35789]\d{8}$/.test(phone);
}

export function formatPhone(phone: string) {
  return phone.length === 10 ? `${phone.slice(0, 4)} ${phone.slice(4, 7)} ${phone.slice(7)}` : phone;
}

export function findUserByPhone(phone: string) {
  return read().users.find((u) => u.phone === phone);
}

export function newOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

// ---------- Hành động ----------

function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/** Tạo tài khoản mới và đăng nhập luôn (gọi sau khi khách nhập đúng OTP). */
export function register(name: string, phone: string, consent = true): User {
  const s = read();
  const existing = s.users.find((u) => u.phone === phone);
  if (existing) {
    setState({ ...s, currentId: existing.id, admin: false });
    return existing;
  }
  const now = Date.now();
  const user: User = { id: uid(), name: name.trim(), phone, createdAt: now, consentAt: consent ? now : undefined };
  setState({ ...s, users: [...s.users, user], currentId: user.id, admin: false });
  return user;
}

function updateCurrent(fn: (u: User) => User) {
  const s = read();
  if (!s.currentId) return;
  setState({ ...s, users: s.users.map((u) => (u.id === s.currentId ? fn(u) : u)) });
}

/** Khách đồng ý điều khoản bồi thường và cho lưu dữ liệu (dùng cho tài khoản tạo trước khi có điều khoản). */
export function giveConsent() {
  updateCurrent((u) => ({ ...u, consentAt: u.consentAt ?? Date.now() }));
}

/** Lưu ảnh CCCD (giả lập) của khách đang đăng nhập. */
export function saveIdCard(photo: string) {
  updateCurrent((u) => ({ ...u, idCard: { photo, at: Date.now() } }));
}

export function userById(id: string) {
  return read().users.find((u) => u.id === id) ?? null;
}

export function login(phone: string): User | null {
  const s = read();
  const user = s.users.find((u) => u.phone === phone);
  if (!user) return null;
  setState({ ...s, currentId: user.id, admin: false });
  return user;
}

export function logout() {
  setState({ ...read(), currentId: null });
}

/** Đăng nhập quản lý: đăng xuất khách đang dùng trên trình duyệt này. */
export function adminLogin() {
  setState({ ...read(), admin: true, currentId: null });
}

/** Số điện thoại của tài khoản quản lý, không dùng để đăng ký tài khoản khách. */
export function isAdminPhone(phone: string) {
  return phone === ADMIN_ACCOUNT.phone;
}

export function adminLogout() {
  setState({ ...read(), admin: false });
}

/** Chỉ cho chuyển hướng về trang trong web (tránh link độc ra ngoài). */
export function safeNext(next: string | null | undefined, fallback = "/") {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/dang-nhap") || next.startsWith("/admin")) {
    return fallback;
  }
  return next;
}
