import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

/**
 * Kết nối Postgres (Neon). Trả về null khi chưa cấu hình DATABASE_URL,
 * để app vẫn chạy được bằng dữ liệu mẫu trong src/data/catalog.ts.
 */
export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return drizzle(neon(url), { schema });
}
