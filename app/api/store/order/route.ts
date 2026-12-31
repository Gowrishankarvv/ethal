import { NextResponse } from "next/server";
import { fail, requireUser } from "@/lib/api";
import { razorpay } from "@/lib/razorpay";
import { SITE, paymentsReady } from "@/lib/config";
import { isDemoUser } from "@/lib/demo-login";
import { BOOK_COLS, cleanAddress, priceOrder, type Book } from "@/lib/store";

/** Start a book order: checks the book and address, stores the order, opens a Razorpay order. */
export async function POST(req: Request) {
  if (!paymentsReady()) return fail(503, "Payments are not switched on yet");
  const s = await requireUser();
  if ("error" in s) return s.error;
  if (isDemoUser(s.user)) return fail(403, "Demo account: payments are off.");
  const b = await req.json().catch(() => ({}));
  const bookId = Number(b.bookId), qty = Math.floor(Number(b.qty) || 1);
  if (!Number.isFinite(bookId) || qty < 1 || qty > 10) return fail(400, "bad request");
  const addr = cleanAddress(b.address ?? {});
  if ("bad" in addr) return NextResponse.json({ error: "address", field: addr.bad }, { status: 400 });
  const { data: book } = await s.admin.from("books").select(BOOK_COLS).eq("id", bookId).eq("status", "live").maybeSingle<Book>();
  if (!book) return fail(404, "Book not found");
  if (book.writer_id === s.user.id) return fail(400, "own book");
  if (book.stock < qty) return NextResponse.json({ error: "stock", left: book.stock }, { status: 409 });
  const t = priceOrder(book, qty);
  const order = await razorpay().orders.create({ amount: t.amount, currency: "INR", receipt: `b_${bookId}_${Date.now()}`, notes: { kind: "book", book_id: String(bookId), user_id: s.user.id } });
  const a = addr.ok;
  const { error } = await s.admin.from("book_orders").insert({
    book_id: bookId, writer_id: book.writer_id, buyer_id: s.user.id, qty, amount_paise: t.amount, shipping_paise: t.shipping,
    commission_paise: t.commission, writer_paise: t.writer, razorpay_order_id: order.id,
    ship_name: a.name, ship_phone: a.phone, ship_address: a.address, ship_city: a.city, ship_state: a.state, ship_pin: a.pin,
  });
  if (error) return fail(500, error.message);
  return NextResponse.json({ orderId: order.id, amount: t.amount, keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID, name: SITE.name,
    description: `${book.title} × ${qty}`, prefill: { name: a.name, contact: a.phone.startsWith("+") ? a.phone : `+91${a.phone.slice(-10)}` } });
}
