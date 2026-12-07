import { RefreshCw, ChevronRight, Mail, Phone, MapPin } from 'lucide-react';

export const metadata = {
  title: 'Refund and Cancellation Policy - RepairCart',
  description: 'Refund and cancellation policy for LED TV inspection, repair and pickup and delivery services booked with RepairCart, a brand of Inchell Corporation.',
};

const sections = [
  { id: 'scope', title: '1. Scope' },
  { id: 'charges', title: '2. Charges' },
  { id: 'cancellation', title: '3. Cancellation' },
  { id: 'refund-due', title: '4. When a Refund Is Due' },
  { id: 'refund-method', title: '5. How Refunds Are Paid' },
  { id: 'warranty', title: '6. Warranty' },
  { id: 'smart-tv-data', title: '7. Smart TV Data' },
  { id: 'unclaimed', title: '8. Unclaimed Television' },
  { id: 'contact', title: '9. Contact' },
];

export default function RefundPolicyPage() {
  return (
    <div className="bg-slate-50 min-h-screen font-sans text-slate-800">
      {/* Hero Section */}
      <section className="relative pt-24 pb-16 bg-[#020617] text-white border-b border-slate-800">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-900/20 via-[#020617] to-[#020617]" />

        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <div className="inline-flex items-center justify-center p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20 mb-4">
            <RefreshCw className="w-8 h-8 text-blue-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-4">
            Refund &amp; Cancellation Policy
          </h1>
          <p className="text-slate-400 text-sm md:text-base max-w-xl mx-auto leading-relaxed">
            Transparent cancellation, refund, and warranty terms for RepairCart LED TV repair services.
          </p>
          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500">
            <span>Last Updated: December 2026</span>
            <span>•</span>
            <span>Version 2.1</span>
          </div>
        </div>
      </section>

      {/* Content Section */}
      <section className="py-16 max-w-4xl mx-auto px-6">
        <div className="grid md:grid-cols-[250px_1fr] gap-10 items-start">
          {/* Quick Navigation Sidebar */}
          <aside className="sticky top-24 hidden md:block space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 px-3">
              Sections
            </h3>
            {sections.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-600 rounded-lg hover:bg-slate-100 hover:text-blue-600 transition-colors"
              >
                <ChevronRight className="w-3 h-3 text-slate-400" />
                {item.title}
              </a>
            ))}
          </aside>

          {/* Policy Content */}
          <div className="bg-white border border-slate-200 rounded-3xl p-8 md:p-10 shadow-sm space-y-8 text-xs text-slate-600 leading-relaxed">
            <div id="scope" className="space-y-2 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900">1. Scope</h2>
              <p>
                This policy applies to LED TV inspection, repair and pickup and delivery services booked with RepairCart, a brand of Inchell Corporation, through the website, phone or WhatsApp. Version 2.1, December 2026.
              </p>
            </div>

            <div id="charges" className="space-y-2 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900">2. Charges</h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>Service and inspection charge: Rs 250 plus GST. Adjusted against the repair bill if the customer approves the repair. Payable if the customer declines.</li>
                <li>Pickup or delivery, TV up to 55 inch: Rs 450 plus GST for each single-side trip within 20 km.</li>
                <li>Pickup or delivery, TV above 55 inch: Rs 750 plus GST for each single-side trip within 20 km.</li>
                <li>If the customer approves the repair, pickup and delivery charges are waived. If the customer declines the repair or the TV is unrepairable, they are payable for each trip made.</li>
              </ul>
            </div>

            <div id="cancellation" className="space-y-2 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900">3. Cancellation</h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>Free cancellation or rescheduling at any time before the technician or pickup vehicle is dispatched. One free reschedule per booking.</li>
                <li>After dispatch, or once the pickup has been made, the service and inspection charge and the applicable pickup charge are payable.</li>
                <li>If the customer declines the repair after inspection, the inspection charge and all pickup and delivery charges incurred are payable. The television is returned to the customer.</li>
              </ul>
            </div>

            <div id="refund-due" className="space-y-2 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900">4. When a Refund Is Due</h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>An online prepayment cancelled before dispatch: 100 percent refund.</li>
                <li>The television cannot be repaired, or the required part is not available, and the customer has paid a repair advance: the advance is refunded in full. The inspection charge and pickup charges are not refunded.</li>
                <li>A duplicate payment or a payment gateway error: the extra amount is refunded in full.</li>
                <li>A repair found to be not done properly within the warranty period: repaired again free of charge. If it cannot be repaired again, the amount paid for that repair is refunded.</li>
              </ul>
            </div>

            <div id="refund-method" className="space-y-2 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900">5. How Refunds Are Paid</h2>
              <p>
                Refunds are initiated within 72 hours of approval, to the original payment method for online payments. For cash payments, the refund is made by UPI or bank transfer to an account in the customer&apos;s name. The credit time depends on the bank or payment gateway and may take up to 5 to 7 working days.
              </p>
            </div>

            <div id="warranty" className="space-y-2 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900">6. Warranty</h2>
              <p>
                A 45-day warranty applies to the specific fault repaired, from the date of delivery. It does not cover new faults, physical or liquid damage, power surges or voltage fluctuation, or tampering by anyone other than RepairCart. The warranty period is the same for all repairs. Where a part is replaced, the invoice states the type of part fitted.
              </p>
            </div>

            <div id="smart-tv-data" className="space-y-2 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900">7. Smart TV Data</h2>
              <p>
                Resets, firmware updates or mainboard replacement can erase apps, accounts and settings. RepairCart does not copy or access customer accounts or data. Customers should sign out of their accounts and back up their data before handover.
              </p>
            </div>

            <div id="unclaimed" className="space-y-2 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900">8. Unclaimed Television</h2>
              <p>
                If the customer does not collect or accept delivery within 30 days of notice, the storage and disposal terms in the Terms and Conditions apply.
              </p>
            </div>

            <div id="contact" className="space-y-4 border-t border-slate-100 pt-6 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900">9. Contact</h2>
              <p>
                Keep your booking or ticket number ready. Email support@repaircart.co.in or call +91 8586-887-887 or +91 8586-807-887, 9:00 AM to 7:00 PM, 7 days a week. Registered office: Inchell Corporation, B-115, Sector-5, Noida, Uttar Pradesh 201301. This policy does not limit the customer&apos;s rights under Indian consumer law. Speaker products sold separately have their own return policy.
              </p>
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-blue-600 shrink-0" />
                  <span><strong>Email:</strong> <a href="mailto:support@repaircart.co.in" className="text-blue-600 hover:underline">support@repaircart.co.in</a></span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-blue-600 shrink-0" />
                  <span><strong>Phone:</strong> <a href="tel:8586887887" className="hover:underline">+91 8586-887-887</a> / <a href="tel:8586807887" className="hover:underline">+91 8586-807-887</a></span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                  <span><strong>Registered Office:</strong> Inchell Corporation, B-115, Sector-5, Noida, Uttar Pradesh 201301</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
