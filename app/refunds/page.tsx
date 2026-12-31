import type { Metadata } from "next";
import Link from "@/components/Link";
import LegalPage from "@/components/LegalPage";
import { getLang } from "@/lib/i18n/server";
import { LEGAL, or } from "@/lib/legal";

export const metadata: Metadata = { title: "Refund and cancellation policy · Ithaal" };

export default async function Refunds() {
  const en = (await getLang()) === "en";
  return (
    <LegalPage en={en} current="/refunds" title="Refund and cancellation policy"
      ml={<p>അംഗത്വം തനിയെ പുതുക്കില്ല, അതുകൊണ്ട് ക്യാൻസൽ ചെയ്യേണ്ടതില്ല. പണം പോയിട്ടും അംഗത്വം കിട്ടിയില്ലെങ്കിലോ രണ്ടുതവണ പണം പോയാലോ 7 ദിവസത്തിനകം അറിയിക്കൂ, മുഴുവൻ തുകയും തിരിച്ചുതരും. 5–7 പ്രവൃത്തി ദിവസത്തിനകം പണം അതേ വഴിക്ക് തിരിച്ചെത്തും.</p>}>
      <p>This policy covers payments made to {LEGAL.company} on {LEGAL.brand}.</p>

      <h2>1. What you buy</h2>
      <p>Membership is a digital service (printed books are covered in section 5): reading access for a fixed number of days, at the price shown on the <Link href="/membership">Membership</Link> page. It starts the moment your payment succeeds. Nothing is shipped.</p>

      <h2>2. Cancellation</h2>
      <p>Membership is a one-time payment and does not renew by itself, so there is nothing to cancel. Your access simply ends on the date shown on the Membership page.</p>

      <h2>3. When we refund in full</h2>
      <ul>
        <li>Money was taken but your membership did not start.</li>
        <li>You were charged twice for the same membership.</li>
        <li>The Service was unavailable for most of your membership because of a fault on our side.</li>
      </ul>
      <p>Write to us within 7 days of the payment with your registered mobile number and the payment date. Approved refunds are sent back to the original payment method within 5–7 working days; your bank may take a little longer to show it.</p>

      <h2>4. When we do not refund</h2>
      <p>Because chapters open as soon as you pay, we do not refund a membership you have started using simply because you changed your mind, or for the unused days of a membership. If something feels unfair, write to us anyway: we read every message.</p>

      <h2>5. Printed books</h2>
      <p>Books from the Bookstore are covered by our <Link href="/shipping">Shipping policy</Link>. We refund in full, or send the book again, if it does not arrive within 10 working days of payment, arrives damaged, or is not the book you ordered: write to us within 7 days of delivery (or of the 10 days passing) with your order and a photo. Orders cannot be cancelled once the writer has posted them; before that, write to us and we will cancel and refund in full.</p>

      <h2>6. Contact</h2>
      <p>Email: {or(LEGAL.email)}. More ways to reach us are on the <Link href="/contact">Contact</Link> page.</p>
    </LegalPage>
  );
}
