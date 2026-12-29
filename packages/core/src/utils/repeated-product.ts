/** `factor` to the power of `times`, by plain products: `**` may differ from one browser to another. */
export function repeatedProduct(factor: number, times: number): number {
  let product = 1;
  for (let index = 0; index < times; index++) {
    product *= factor;
  }
  return product;
}
