/**
 * Nạp dữ liệu mẫu vào database: danh mục đồ + 40 ngăn tủ đã xếp đồ.
 * Chạy: npm run db:seed  (cần DATABASE_URL trong .env.local)
 * Chạy lại bất cứ lúc nào để reset trạm về trạng thái ban đầu.
 */
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../src/db/schema";
import { items as catalogItems } from "../src/data/catalog";
import { initialLockers } from "../src/data/lockers";

try {
  process.loadEnvFile(".env.local");
} catch {}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Thiếu DATABASE_URL. Hãy tạo file .env.local (xem .env.example).");
  process.exit(1);
}

const db = drizzle(neon(url), { schema });

async function main() {
  // Xóa theo thứ tự khóa ngoại
  await db.delete(schema.walletTransactions);
  await db.delete(schema.rentals);
  await db.delete(schema.lockers);
  await db.delete(schema.items);
  await db.delete(schema.users);

  await db.insert(schema.items).values(
    catalogItems.map((i) => ({
      id: i.id,
      name: i.name,
      category: i.category,
      emoji: i.emoji,
      pricePerDay: i.pricePerDay,
      deposit: i.deposit,
      retailPrice: i.retailPrice,
      tier: i.tier,
      lockerSize: i.lockerSize,
      description: i.description,
    })),
  );

  const lockers = initialLockers();
  await db.insert(schema.lockers).values(lockers);

  const stocked = lockers.filter((l) => l.itemId).length;
  console.log(`Đã nạp ${catalogItems.length} món đồ, ${lockers.length} ngăn tủ (${stocked} ngăn có đồ).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
