import { findMockProduct } from '../../../../lib/week8/mockCatalog';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { message: 'รูปแบบข้อมูลไม่ถูกต้อง' },
      { status: 422 }
    );
  }

  if (typeof body !== 'object' || body === null) {
    return Response.json(
      { message: 'กรุณาส่งข้อมูลสินค้าให้ถูกต้อง' },
      { status: 422 }
    );
  }

  const { productId, quantity } = body as Record<string, unknown>;

    if (
    typeof productId !== 'string' ||
    typeof quantity !== 'number' ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 99
    ) {
    return Response.json(
      { message: 'รหัสสินค้าไม่ถูกต้อง หรือจำนวนสินค้าต้องอยู่ระหว่าง 1-99' },
      { status: 422 }
    );
  }

  const product = findMockProduct(productId);

  if (!product) {
    return Response.json(
      { message: 'ไม่พบสินค้าที่เลือก' },
      { status: 422 }
    );
  }

  const lineTotalSatang = product.unitPriceSatang * quantity;

  return Response.json(
    {
      orderId: 'week8-order-1',
      orderStatus: 'placed',
      paymentStatus: 'unpaid',
      item: {
        productId: product.productId,
        productName: product.productName,
        unitPriceSatang: product.unitPriceSatang,
        quantity,
        lineTotalSatang
      },
      totalSatang: lineTotalSatang
    },
    { status: 201 }
  );
};