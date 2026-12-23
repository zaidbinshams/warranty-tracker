export function formatPrice(
  price: number,
  currency: string
): string {
  const amount =
    price.toLocaleString("en-IN");

  if (currency === "INR") {
    return `₹${amount}`;
  }

  return `${currency} ${amount}`.trim();
}
