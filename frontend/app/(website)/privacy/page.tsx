import Link from 'next/link';
import { Shield, Lock, Eye, FileText, ChevronRight, Mail, Phone, MapPin } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy - RepairCart',
  description: 'Learn about how RepairCart, a brand of Inchell Corporation, collects, uses, and protects your personal information and TV device repair data.',
};

export default function PrivacyPage() {
  return (
    <div className="bg-slate-50 min-h-screen font-sans text-slate-800">
      {/* Hero Section */}
      <section className="relative pt-24 pb-16 bg-[#020617] text-white border-b border-slate-800">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-900/20 via-[#020617] to-[#020617]" />

        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <div className="inline-flex items-center justify-center p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20 mb-4">
            <Shield className="w-8 h-8 text-blue-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-4">
            Privacy Policy
          </h1>
          <p className="text-slate-400 text-sm md:text-base max-w-xl mx-auto leading-relaxed">
            At RepairCart, we prioritize the protection of your personal information, address data, and device service records.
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
            {[
              { label: 'Introduction', href: '#introduction' },
              { label: 'Purpose of Use', href: '#use' },
              { label: 'Photos and Videos', href: '#photos' },
              { label: 'Cookies & Advertising Tools', href: '#cookies' },
              { label: 'Who Sees Your Data', href: '#sharing' },
              { label: 'How Long We Keep Data', href: '#retention' },
              { label: 'Smart TV Accounts', href: '#smart-tv' },
              { label: 'Security', href: '#security' },
              { label: 'Your Rights', href: '#rights' },
              { label: 'Privacy Contact', href: '#contact' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-600 rounded-lg hover:bg-slate-100 hover:text-blue-600 transition-colors"
              >
                <ChevronRight className="w-3 h-3 text-slate-400" />
                {item.label}
              </a>
            ))}
          </aside>

          {/* Policy Text */}
          <div className="bg-white border border-slate-200 rounded-3xl p-8 md:p-10 shadow-sm space-y-8 text-xs text-slate-600 leading-relaxed">
            <div id="introduction" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" /> 1. Introduction
              </h2>
              <p>
                Welcome to RepairCart (accessible at{' '}
                <Link href="/" className="text-blue-600 font-semibold hover:underline">
                  repaircart.co.in
                </Link>
                ), a brand of Inchell Corporation. Version 2.1, December 2026.
              </p>
            </div>

            <div id="use" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Eye className="w-5 h-5 text-blue-600" /> 2. Purpose of Use
              </h2>
              <p>
                We use your information to book and carry out repairs, send confirmations, OTPs and status updates, issue invoices, provide warranty support and handle complaints. With your separate, optional consent we may also send service reminders, offers and requests for reviews. Each promotional message includes an option to stop receiving it. Version 2.1, December 2026.
              </p>
            </div>

            <div id="photos" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900">3. Photos and Videos</h2>
              <p>
                Photos and videos taken at pickup record the condition of your television. They are used only for service, damage and warranty matters and are kept for 12 months after delivery. We will use any photo, video or review of yours in our advertising only with your written consent (a WhatsApp message is enough). Our team is instructed not to capture the inside of your home or other people.
              </p>
            </div>

            <div id="cookies" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900">4. Cookies and Advertising Tools</h2>
              <p>
                Our website may use cookies and analytics and advertising tools, such as Google and Meta, to understand visits and show our advertisements. These tools may receive information about how you use the site. You can disable cookies in your browser settings. We do not give advertisers your name, phone number or address.
              </p>
            </div>

            <div id="sharing" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Lock className="w-5 h-5 text-blue-600" /> 5. Who Sees Your Data
              </h2>
              <p>
                Our assigned technicians and pickup staff, our service centre team, Inchell Corporation, Razorpay (payments), MSG91 (SMS and OTP), WhatsApp (Meta) for messages, and our website hosting provider. We disclose information to authorities only when the law requires it. We do not sell your data.
              </p>
            </div>

            <div id="retention" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900">6. How Long We Keep Data</h2>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="py-3 px-4 font-bold text-slate-800">Record Type</th>
                      <th className="py-3 px-4 font-bold text-slate-800">Retention Period</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-3 px-4 font-semibold text-slate-700">Ticket, repair and warranty records</td>
                      <td className="py-3 px-4">1 year after delivery</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-semibold text-slate-700">Pickup photos and videos</td>
                      <td className="py-3 px-4">45 days after delivery</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-semibold text-slate-700">Address and contact details</td>
                      <td className="py-3 px-4">While your account is active, plus 12 months</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-semibold text-slate-700">Tax invoices</td>
                      <td className="py-3 px-4">As required by tax law</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div id="smart-tv" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900">7. Smart TV Accounts</h2>
              <p>
                We do not copy or access your streaming, Google or other accounts. Please sign out or reset them before handover.
              </p>
            </div>

            <div id="security" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Shield className="w-5 h-5 text-blue-600" /> 8. Security
              </h2>
              <p>
                We limit access by role, so technicians see only the jobs assigned to them. Payments are handled by Razorpay and we do not store card details. We use industry-standard encryption. If a data breach affects you, we will inform you and the authorities as the law requires.
              </p>
            </div>

            <div id="rights" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900">9. Your Rights</h2>
              <p>
                You may ask to see, correct or delete your information, or withdraw marketing consent, by emailing{' '}
                <a href="mailto:privacy@repaircart.co.in" className="text-blue-600 font-semibold hover:underline">
                  privacy@repaircart.co.in
                </a>
                . We reply within 7 days. We cannot delete records that the law requires us to keep, such as tax invoices.
              </p>
            </div>

            <div id="contact" className="space-y-4 border-t border-slate-100 pt-6 scroll-mt-24">
              <h2 className="text-xl font-bold text-slate-900">10. Privacy Contact</h2>
              <p>
                Privacy and Grievance Officer: Mahesh Garg, Inchell Corporation, B-115, Sector-5, Noida, Uttar Pradesh 201301. Email privacy@repaircart.co.in. Complaints are acknowledged within 48 hours.
              </p>
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-blue-600 shrink-0" />
                  <span><strong>Email:</strong> <a href="mailto:privacy@repaircart.co.in" className="text-blue-600 hover:underline">privacy@repaircart.co.in</a></span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-blue-600 shrink-0" />
                  <span><strong>Phone:</strong> <a href="tel:8586887887" className="hover:underline">+91 8586-887-887</a> / <a href="tel:8586807887" className="hover:underline">+91 8586-807-887</a></span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                  <span><strong>Address:</strong> Inchell Corporation, B-115, Sector-5, Noida, Uttar Pradesh 201301</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
