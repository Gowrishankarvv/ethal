import type { Metadata } from "next";
import Link from "@/components/Link";
import LegalPage from "@/components/LegalPage";
import { getLang } from "@/lib/i18n/server";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Shipping and delivery policy · Ithaal" };

export default async function Shipping() {
  const en = (await getLang()) === "en";
  return (
    <LegalPage en={en} current="/shipping" title="Shipping and delivery policy"
      ml={<p>പുസ്തകക്കടയിലെ അച്ചടിച്ച പുസ്തകങ്ങൾ എഴുത്തുകാർ നേരിട്ട് അയയ്ക്കുന്നു. പണമടച്ച് 2 പ്രവൃത്തി ദിവസത്തിനകം അയയ്ക്കും, സാധാരണ 3–7 പ്രവൃത്തി ദിവസത്തിനകം കിട്ടും. അയച്ചാൽ &quot;എന്റെ ഓർഡറുകളിൽ&quot; കാണാം. 10 ദിവസത്തിനകം കിട്ടിയില്ലെങ്കിൽ ഞങ്ങളെ അറിയിക്കൂ.</p>}>
      <p>This policy covers printed books bought in the {LEGAL.brand} Bookstore, run by {LEGAL.company}. Memberships are digital and are not shipped.</p>
      <h2>1. Who ships</h2>
      <p>Each book is sold and posted by its writer. {LEGAL.company} runs the store and takes the payment, and is your point of contact for any problem with an order.</p>
      <h2>2. Where we ship</h2>
      <p>Addresses in India only.</p>
      <h2>3. When</h2>
      <ul>
        <li>The writer posts the book within 2 working days of your payment.</li>
        <li>Delivery usually takes 3–7 working days after posting, depending on your PIN code and the courier or India Post.</li>
        <li>Once posted, the order shows as Shipped in <Link href="/store/orders">My orders</Link>, with a tracking number when there is one.</li>
      </ul>
      <h2>4. Shipping charges</h2>
      <p>Shown on the book page and in the total before you pay. Some books ship free.</p>
      <h2>5. Late, lost or damaged</h2>
      <p>If the book has not arrived within 10 working days of payment, or arrives damaged or wrong, write to us at {LEGAL.email} with your order and a photo where it helps. We will have it sent again or refund you in full, as set out in our <Link href="/refunds">Refund policy</Link>.</p>
      <h2>6. Payment</h2>
      <p>Books are prepaid by UPI or card through Razorpay. We do not offer cash on delivery.</p>
    </LegalPage>
  );
}
