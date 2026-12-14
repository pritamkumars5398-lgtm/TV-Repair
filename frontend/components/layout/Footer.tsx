import Link from 'next/link';
import Image from 'next/image';
import { Phone, Mail, MapPin } from 'lucide-react';

const SOCIAL_LINKS = [
  {
    name: 'Instagram',
    href: process.env.NEXT_PUBLIC_INSTAGRAM_URL || 'https://www.instagram.com/repaircart',
    svg: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    ),
  },
  {
    name: 'Facebook',
    href: process.env.NEXT_PUBLIC_FACEBOOK_URL || 'https://www.facebook.com/repaircart',
    svg: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
      </svg>
    ),
  },
  {
    name: 'LinkedIn',
    href: process.env.NEXT_PUBLIC_LINKEDIN_URL || 'https://www.linkedin.com/company/repaircart',
    svg: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect width="4" height="12" x="2" y="9" />
        <circle cx="4" cy="4" r="2" />
      </svg>
    ),
  },
];

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-slate-50 text-slate-600 border-t border-slate-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">

          {/* Brand */}
          <div className="space-y-5">
            <Link href="/" className="inline-block">
              <Image
                src="/logo.png"
                alt="RepairCart"
                width={140}
                height={48}
                className="h-10 w-auto"
              />
            </Link>
            <p className="text-sm leading-relaxed text-slate-500">
              Your trusted partner for LED TV repair in Noida. Trained technicians, quality-tested parts, 45-day warranty.
            </p>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">We Fix It Right</p>
            <div className="flex items-center gap-2.5 pt-1">
              {SOCIAL_LINKS.map(({ name, href, svg }) => (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`RepairCart on ${name}`}
                  className="h-9 w-9 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-primary-600 hover:border-primary-300 transition-colors flex items-center justify-center"
                >
                  {svg}
                </a>
              ))}
            </div>
          </div>

          {/* Services */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Services</h3>
            <ul className="space-y-2.5 text-sm">
              {['LED TV Panel Repair', 'Power Board / SMPS Repair', 'Backlight Replacement', 'Motherboard Service'].map((s) => (
                <li key={s}>
                  <Link href="/services" className="hover:text-primary-600 transition-colors">{s}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Quick Links</h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { href: '/book', label: 'Book a Service' },
                { href: '/track', label: 'Track Repair' },
                { href: '/about', label: 'About Us' },
                { href: '/story', label: 'Our Story (Tribute)' },
                { href: '/contact', label: 'Contact Us' },
                { href: '/portal', label: 'Customer Login' },
                { href: '/technician/login', label: 'Technician Login' },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-primary-600 transition-colors">{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Contact</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-3">
                <MapPin className="h-4 w-4 mt-0.5 text-primary-500 shrink-0" />
                <a
                  href="https://www.google.com/maps/search/?api=1&query=B-115,+Sector-5,+Noida,+UP-201301"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-500 hover:text-primary-600 transition-colors"
                  title="View on Google Maps"
                >
                  B-115, Sector-5, Noida, UP-201301
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="h-4 w-4 text-primary-500 shrink-0 mt-1" />

                <div className="flex flex-col">
                  <a
                    href="tel:8586887887"
                    className="hover:text-primary-600 transition-colors text-slate-500"
                  >
                    +91 8586-887-887
                  </a>

                  <a
                    href="tel:8586807887"
                    className="hover:text-primary-600 transition-colors text-slate-500"
                  >
                    +91 8586-807-887
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="h-4 w-4 text-primary-500 shrink-0 mt-1" />
                <div className="flex flex-col">
                  <a href="mailto:support@repaircart.co.in" className="hover:text-primary-600 transition-colors text-slate-500">
                    support@repaircart.co.in
                  </a>
                  <a href="mailto:info@repaircart.co.in" className="hover:text-primary-600 transition-colors text-slate-500">
                    info@repaircart.co.in
                  </a>
                </div>
              </li>
              <li className="text-xs text-slate-400 mt-2">Mon-Sun: 9:00 AM - 7:00 PM</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-200 pt-6 flex flex-col gap-3 text-xs text-slate-400">
          <p className="font-semibold text-slate-500 text-center sm:text-left">
            Inchell Corporation | GSTIN: 09ARBPK3110H1Z8
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <p>© {currentYear} RepairCart, a brand of Inchell Corporation. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <Link href="/terms" className="hover:text-primary-600 transition-colors">Terms & Conditions</Link>
              <Link href="/privacy-policy" className="hover:text-primary-600 transition-colors">Privacy Policy</Link>
              <Link href="/refund-policy" className="hover:text-primary-600 transition-colors">Refund & Cancellation Policy</Link>
              <Link href="/contact" className="hover:text-primary-600 transition-colors">Contact Us</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
