import { integer, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const tierEnum = pgEnum("tier", ["pho-thong", "cao-cap"]);
export const lockerSizeEnum = pgEnum("locker_size", ["S", "M", "L"]);
export const lockerStatusEnum = pgEnum("locker_status", ["empty", "stocked", "reserved", "maintenance"]);
export const rentalStatusEnum = pgEnum("rental_status", ["paid", "picked_up", "returned", "cancelled"]);
export const txTypeEnum = pgEnum("tx_type", ["topup", "payment", "deposit_hold", "deposit_refund", "membership"]);

/** Người dùng demo: tạo tự động khi vào web, không thu số điện thoại thật. */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  displayName: text("display_name").notNull(),
  walletBalance: integer("wallet_balance").notNull().default(2_000_000), // tiền ảo
  memberUntil: timestamp("member_until", { withTimezone: true }),
  freeRentalsLeft: integer("free_rentals_left").notNull().default(1), // "lượt thuê đầu miễn phí"
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const items = pgTable("items", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  emoji: text("emoji").notNull(),
  pricePerDay: integer("price_per_day").notNull(),
  deposit: integer("deposit").notNull(),
  retailPrice: integer("retail_price").notNull(),
  tier: tierEnum("tier").notNull(),
  lockerSize: lockerSizeEnum("locker_size").notNull(),
  description: text("description").notNull(),
});

/** Mỗi ngăn tủ chứa tối đa 1 món đồ. */
export const lockers = pgTable("lockers", {
  id: integer("id").primaryKey(), // số ngăn 1..40
  size: lockerSizeEnum("size").notNull(),
  status: lockerStatusEnum("status").notNull().default("empty"),
  itemId: text("item_id").references(() => items.id),
});

export const rentals = pgTable("rentals", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id),
  itemId: text("item_id").notNull().references(() => items.id),
  lockerId: integer("locker_id").notNull().references(() => lockers.id),
  status: rentalStatusEnum("status").notNull().default("paid"),
  days: integer("days").notNull().default(1),
  price: integer("price").notNull(),
  deposit: integer("deposit").notNull(),
  pickupPhoto: text("pickup_photo"),
  returnPhoto: text("return_photo"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  pickedUpAt: timestamp("picked_up_at", { withTimezone: true }),
  dueAt: timestamp("due_at", { withTimezone: true }),
  returnedAt: timestamp("returned_at", { withTimezone: true }),
});

/** Giao dịch ví ảo (không có tiền thật). */
export const walletTransactions = pgTable("wallet_transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id),
  rentalId: uuid("rental_id").references(() => rentals.id),
  type: txTypeEnum("type").notNull(),
  amount: integer("amount").notNull(), // âm = trừ, dương = cộng
  method: text("method"), // "zalopay" | "momo" (giả lập)
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
