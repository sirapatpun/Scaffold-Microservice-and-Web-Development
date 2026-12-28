import { afterEach, beforeEach, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import * as schema from "../src/db/schema";
import { orderItems, orders, products } from "../src/db/schema";
import { eq } from "drizzle-orm";
import { cancelOrder, createOrder } from "../src/orders";

function makeDatabase() {
  const sqlite = new Database(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");

  const database = drizzle(sqlite, { schema });
  migrate(database, { migrationsFolder: "./drizzle" });

  return { sqlite, database };
}

let sqlite: Database;
let database: ReturnType<typeof makeDatabase>["database"];

beforeEach(() => {
  const testDatabase = makeDatabase();
  sqlite = testDatabase.sqlite;
  database = testDatabase.database;
});

afterEach(() => {
  sqlite.close();
});

test("สร้าง Order สำเร็จและบันทึกข้อมูลสินค้า", () => {
  database.insert(products)
    .values({
      id: "product-1",
      sku: "SKU-001",
      name: "Sample notebook",
      priceCents: 12900,
      createdAt: new Date(),
    })
    .run();

  const result = createOrder(database, "user-1", {
    productId: "product-1",
    quantity: 2,
  });

  const order = database.select()
    .from(orders)
    .where(eq(orders.id, result.orderId))
    .get();

  const items = database.select()
    .from(orderItems)
    .all();

  expect(order?.ownerId).toBe("user-1");
  expect(order?.status).toBe("pending");
  expect(items.length).toBe(1);
  expect(items[0]?.quantity).toBe(2);
});

test("บันทึกชื่อและราคาเป็น Snapshot ณ เวลาสร้าง Order", () => {
  database.insert(products)
    .values({
      id: "product-2",
      sku: "SKU-002",
      name: "Original notebook",
      priceCents: 12900,
      createdAt: new Date(),
    })
    .run();

  const result = createOrder(database, "user-1", {
    productId: "product-2",
    quantity: 1,
  });

  database.update(products)
    .set({
      name: "Updated notebook",
      priceCents: 14900,
    })
    .where(eq(products.id, "product-2"))
    .run();

  const item = database.select()
    .from(orderItems)
    .where(eq(orderItems.orderId, result.orderId))
    .get();

  expect(item?.productNameSnapshot).toBe("Original notebook");
  expect(item?.unitPriceCents).toBe(12900);
});

test("ปฏิเสธ quantity ที่ไม่ใช่จำนวนเต็มหรืออยู่นอกช่วง 1-5", () => {
  expect(() =>
    createOrder(database, "user-1", {
      productId: "product-1",
      quantity: 0,
    }),
  ).toThrow("Quantity must be an integer between 1 and 5");

  expect(() =>
    createOrder(database, "user-1", {
      productId: "product-1",
      quantity: 6,
    }),
  ).toThrow("Quantity must be an integer between 1 and 5");

  expect(() =>
    createOrder(database, "user-1", {
      productId: "product-1",
      quantity: 1.5,
    }),
  ).toThrow("Quantity must be an integer between 1 and 5");
});

test("ปฏิเสธการสร้าง Order เมื่อไม่พบสินค้า", () => {
  expect(() =>
    createOrder(database, "user-1", {
      productId: "unknown-product",
      quantity: 1,
    }),
  ).toThrow("Product not found");

  expect(database.select().from(orders).all()).toHaveLength(0);
  expect(database.select().from(orderItems).all()).toHaveLength(0);
});

test("เจ้าของสามารถยกเลิก Order ที่มีสถานะ pending ได้", () => {
  database.insert(products)
    .values({
      id: "product-3",
      sku: "SKU-003",
      name: "Test product",
      priceCents: 5000,
      createdAt: new Date(),
    })
    .run();

  const result = createOrder(database, "user-1", {
    productId: "product-3",
    quantity: 1,
  });

  const cancelled = cancelOrder(database, "user-1", result.orderId);

  const order = database.select()
    .from(orders)
    .where(eq(orders.id, result.orderId))
    .get();

  expect(cancelled.status).toBe("cancelled");
  expect(order?.status).toBe("cancelled");
});

test("ผู้ใช้ที่ไม่ใช่เจ้าของไม่สามารถยกเลิก Order ได้", () => {
  database.insert(products)
    .values({
      id: "product-4",
      sku: "SKU-004",
      name: "Test product",
      priceCents: 5000,
      createdAt: new Date(),
    })
    .run();

  const result = createOrder(database, "user-1", {
    productId: "product-4",
    quantity: 1,
  });

  expect(() =>
    cancelOrder(database, "user-2", result.orderId),
  ).toThrow("Not authorized to cancel this order");

  const order = database.select()
    .from(orders)
    .where(eq(orders.id, result.orderId))
    .get();

  expect(order?.status).toBe("pending");
});

test("ไม่สามารถยกเลิก Order ที่มีสถานะ confirmed ได้", () => {
  database.insert(products)
    .values({
      id: "product-5",
      sku: "SKU-005",
      name: "Test product",
      priceCents: 5000,
      createdAt: new Date(),
    })
    .run();

  const result = createOrder(database, "user-1", {
    productId: "product-5",
    quantity: 1,
  });

  database.update(orders)
    .set({ status: "confirmed" })
    .where(eq(orders.id, result.orderId))
    .run();

  expect(() =>
    cancelOrder(database, "user-1", result.orderId),
  ).toThrow("Only pending orders can be cancelled");

  const order = database.select()
    .from(orders)
    .where(eq(orders.id, result.orderId))
    .get();

  expect(order?.status).toBe("confirmed");
});

test("ไม่สามารถยกเลิก Order ที่ถูกยกเลิกไปแล้วซ้ำได้", () => {
  database.insert(products)
    .values({
      id: "product-6",
      sku: "SKU-006",
      name: "Test product",
      priceCents: 5000,
      createdAt: new Date(),
    })
    .run();

  const result = createOrder(database, "user-1", {
    productId: "product-6",
    quantity: 1,
  });

  cancelOrder(database, "user-1", result.orderId);

  expect(() =>
    cancelOrder(database, "user-1", result.orderId),
  ).toThrow("Only pending orders can be cancelled");

  const order = database.select()
    .from(orders)
    .where(eq(orders.id, result.orderId))
    .get();

  expect(order?.status).toBe("cancelled");
});