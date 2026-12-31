/** Bookstore (0019): writers sell printed books and ship them; Ithaal keeps COMMISSION of the book price. */
export const COMMISSION = 0.15;
export const BOOK_COLS = "id, writer_id, story_id, title, description, genre, cover_url, pages, price_paise, shipping_paise, stock, status, updated_at";
export type Book = {
  id: number; writer_id: string; story_id: number | null; title: string; description: string; genre: string;
  cover_url: string | null; pages: number | null; price_paise: number; shipping_paise: number; stock: number;
  status: "draft" | "live" | "hidden"; updated_at: string;
};
export type BookOrder = {
  id: number; book_id: number; writer_id: string; buyer_id: string; qty: number; amount_paise: number; shipping_paise: number;
  commission_paise: number; writer_paise: number; status: string; ship_name: string; ship_phone: string; ship_address: string;
  ship_city: string; ship_state: string; ship_pin: string; tracking: string | null; created_at: string; paid_at: string | null; shipped_at: string | null;
};
export const inr = (paise: number) => "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** Totals for an order of qty copies. Commission is on the books only; shipping goes to the writer who ships. */
export function priceOrder(b: Pick<Book, "price_paise" | "shipping_paise">, qty: number) {
  const books = b.price_paise * qty;
  const amount = books + b.shipping_paise;
  const commission = Math.round(books * COMMISSION);
  return { amount, shipping: b.shipping_paise, commission, writer: amount - commission };
}

export const STATUS_ML: Record<string, [string, string]> = {
  created: ["പണം അടച്ചിട്ടില്ല", "Not paid"], paid: ["അയയ്ക്കാനുണ്ട്", "To be shipped"], shipped: ["അയച്ചു", "Shipped"],
  delivered: ["കിട്ടി", "Delivered"], cancelled: ["റദ്ദാക്കി", "Cancelled"], refunded: ["പണം തിരികെ നൽകി", "Refunded"], failed: ["പണമടയ്ക്കൽ പരാജയം", "Payment failed"],
};

/** Delivery address checks (India). Returns the cleaned address, or the name of the first bad field. */
export function cleanAddress(f: Record<string, unknown>) {
  const s = (k: string, max: number) => String(f[k] ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  const a = { name: s("name", 80), phone: s("phone", 20).replace(/[^\d+]/g, ""), address: s("address", 300), city: s("city", 60), state: s("state", 40), pin: s("pin", 10) };
  if (a.name.length < 2) return { bad: "name" as const };
  if (!/^(\+?91)?[6-9]\d{9}$/.test(a.phone)) return { bad: "phone" as const };
  if (a.address.length < 8) return { bad: "address" as const };
  if (a.city.length < 2) return { bad: "city" as const };
  if (a.state.length < 2) return { bad: "state" as const };
  if (!/^[1-9]\d{5}$/.test(a.pin)) return { bad: "pin" as const };
  return { ok: a };
}
