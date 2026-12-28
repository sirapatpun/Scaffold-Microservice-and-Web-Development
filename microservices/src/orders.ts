import { eq } from "drizzle-orm";
import { db } from "./db/client";
import { orderItems, orders, products } from "./db/schema";

type CreateOrderInput = {
  productId: string;
  quantity: number;
};

export function createOrder(
  database: typeof db,
  actorId: string,
  input: CreateOrderInput,
) {
  if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 5) {
    throw new Error("Quantity must be an integer between 1 and 5");
  }

  return database.transaction((tx) => {
    const product = tx
      .select()
      .from(products)
      .where(eq(products.id, input.productId))
      .get();

    if (!product) {
      throw new Error("Product not found");
    }

    const orderId = crypto.randomUUID();

    tx.insert(orders)
      .values({
        id: orderId,
        ownerId: actorId,
        status: "pending",
        createdAt: new Date(),
      })
      .run();

    tx.insert(orderItems)
      .values({
        id: crypto.randomUUID(),
        orderId,
        productId: product.id,
        productNameSnapshot: product.name,
        unitPriceCents: product.priceCents,
        quantity: input.quantity,
      })
      .run();

    return { orderId };
  });
}

export function cancelOrder(
  database: typeof db,
  actorId: string,
  orderId: string,
) {
  return database.transaction((tx) => {
    const order = tx
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .get();

    if (!order) {
      throw new Error("Order not found");
    }

    if (order.ownerId !== actorId) {
      throw new Error("Not authorized to cancel this order");
    }

    if (order.status !== "pending") {
      throw new Error("Only pending orders can be cancelled");
    }

    tx.update(orders)
      .set({ status: "cancelled" })
      .where(eq(orders.id, orderId))
      .run();

    return { orderId, status: "cancelled" };
  });
}