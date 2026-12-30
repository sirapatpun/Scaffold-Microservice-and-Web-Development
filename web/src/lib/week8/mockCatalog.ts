export const mockCatalog = [
  {
    productId: 'notebook',
    productName: 'สมุด',
    unitPriceSatang: 12900
  }
] as const;

export function findMockProduct(productId: string) {
  return mockCatalog.find((product) => product.productId === productId);
}