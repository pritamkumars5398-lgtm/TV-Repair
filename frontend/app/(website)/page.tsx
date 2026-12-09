import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {
  Tv, Zap, Wrench, Monitor, Lightbulb, Sparkles,
  Speaker, Headphones, Shield, Clock, CheckCircle2,
  Star, ArrowRight, Phone, Mail, MapPin, ChevronRight,
} from 'lucide-react';
import { HeroSlideshow } from '@/components/website/HeroSlideshow';
import { FaqAccordion } from '@/components/website/FaqAccordion';
import { CtaSection } from '@/components/website/CtaSection';
import { getWhatsAppUrl } from '@/lib/constants/whatsapp';

export const metadata: Metadata = {
  title: 'RepairCart — LED TV Repair in Noida | Inchell Corporation',
  description: 'LED TV Repair in Noida and up to 20 km. Pickup, repair and delivery with a 45-day warranty by Inchell Corporation.',
};

const services = [
  { icon: Tv, title: 'LED TV Panel Repair', desc: '40,000 sq ft facility with 10,000 sq ft of clean rooms (Class 1000 bonding, Class 10,000 assembly, Class 100K polarizer).', active: true },
];

const stats = [
  { value: '40,000 sq ft', label: 'Repair Facility' },
  { value: '10,000 sq ft', label: 'Clean Rooms' },
  { value: 'Noida + 20 km', label: 'Service Area' },
  { value: '45 Days', label: 'Fault Warranty' },
];

const features = [
  { icon: Shield, title: 'Clean Room Infrastructure', desc: 'Class 1000 bonding room, Class 10,000 assembly room, Class 100K polarizer room.' },
  { icon: CheckCircle2, title: 'Quality-Tested Parts', desc: 'Expert repairs with quality-tested parts and transparent pricing.' },
  { icon: Clock, title: 'Quick Arrival', desc: 'Usually 2 to 4 hours, depending on your area.' },
  { icon: MapPin, title: 'Noida & 20 km Coverage', desc: 'Dedicated pickup and delivery within 20 km of our Noida service centre.' },
];

const blogPosts = [
  {
    id: 1,
    title: 'The Future of LED Panel Repair: Class 100K Clean Rooms',
    category: 'Technology',
    date: 'Oct 12, 2023',
    desc: 'Discover how advanced clean room environments are revolutionizing the way we bond and repair large-scale LED panels.',
    img: '/realimages/BONDING/DSC05309.webp'
  },
  {
    id: 2,
    title: 'Why DOA Management is Crucial for Electronics Brands',
    category: 'Business',
    date: 'Nov 05, 2023',
    desc: 'Dead on Arrival (DOA) stock can bleed revenue. Learn how proper refurbishment and master checking can save millions.',
    img: '/realimages/QC/DSC05425.webp'
  },
  {
    id: 3,
    title: 'Sustainable E-Waste: Recycling Beyond Economic Repair',
    category: 'Sustainability',
    date: 'Nov 28, 2023',
    desc: 'E-waste is a growing concern. Explore our eco-friendly recycling processes for units that are beyond economic repair.',
    img: '/realimages/ASSEMBLY/DSC05238.webp'
  }
];

const localBusinessSchema = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  name: 'RepairCart by Inchell Corporation',
  description: 'LED TV Repair in Noida and up to 20 km. Pickup, repair and delivery with a 45-day warranty.',
  url: 'https://www.repaircart.co.in',
  telephone: '+918586887887',
  email: 'support@repaircart.co.in',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'B-115, Sector-5',
    addressLocality: 'Noida',
    addressRegion: 'Uttar Pradesh',
    postalCode: '201301',
    addressCountry: 'IN',
  },
  hasMap: "https://www.google.com/maps/search/?api=1&query=B-115,+Sector-5,+Noida,+UP-201301",
  openingHoursSpecification: [
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: '09:00', closes: '19:00' },
  ],
  priceRange: '₹₹',
  image: 'https://www.repaircart.co.in/realimages/BUILDING/DSC05423.webp',
};

export default function HomePage() {
  return (
    <div className="bg-slate-50 font-sans">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema) }} />

      {/* ── Hero ── */}
      <section className="relative bg-gradient-to-b from-[#f8fafc] via-[#f1f5f9]/50 to-white text-slate-800 pt-16 sm:pt-20 pb-12 sm:pb-16 overflow-hidden border-b border-slate-200/60">
        {/* Technical Grid Pattern & Soft Radial Glow */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary-100/20 via-white to-white pointer-events-none" />
        <div className="absolute top-1/4 -right-1/4 w-[600px] h-[600px] bg-primary-100/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 z-10">
          <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-8 lg:gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-primary-150 bg-primary-50/50 px-3.5 py-1.5 text-[11px] font-extrabold text-primary-700 shadow-sm mb-3 backdrop-blur-sm" data-aos="fade-up">
                <span className="w-1.5 h-1.5 rounded-full bg-primary-600 animate-pulse" />
                <span>RepairCart by Inchell Corporation</span>
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08] text-slate-900 mb-4" data-aos="fade-up" data-aos-delay="100">
                LED TV Repair in <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700">Noida.</span>
              </h1>
              <p className="text-slate-655 text-sm md:text-base leading-relaxed mb-5 max-w-lg font-medium" data-aos="fade-up" data-aos-delay="150">
                Pickup, repair and delivery with a 45-day warranty. Service available in Noida and up to 20 km.
              </p>
              <div className="flex flex-col sm:flex-row flex-wrap gap-3.5" data-aos="fade-up" data-aos-delay="200">
                <a
                  href="tel:8586887887"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-primary-600 hover:bg-primary-700 text-white font-extrabold rounded-xl hover:-translate-y-0.5 transition-all text-xs w-full sm:w-auto shadow-md shadow-primary-600/10"
                >
                  <Phone className="h-4 w-4" /> Call Now
                </a>
                <a
                  href={getWhatsAppUrl('Hi RepairCart! I want to book an LED TV repair.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#25D366] hover:bg-[#1ebe57] text-white font-extrabold rounded-xl transition-all text-xs shadow-sm hover:-translate-y-0.5 w-full sm:w-auto"
                >
                  WhatsApp
                </a>
                <Link
                  href="/book"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white hover:bg-slate-50 text-slate-700 font-extrabold rounded-xl border border-slate-200 hover:border-slate-300 transition-all text-xs shadow-sm hover:-translate-y-0.5 w-full sm:w-auto"
                >
                  Book Repair <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Hero image card */}
            <div className="block relative mt-8 lg:mt-0" data-aos="fade-left" data-aos-delay="300">
              {/* Glowing spots */}
              <div className="absolute -top-12 -right-12 w-36 h-36 bg-blue-400/20 rounded-full blur-2xl pointer-events-none" />
              <div className="absolute -bottom-12 -left-12 w-44 h-44 bg-indigo-400/20 rounded-full blur-2xl pointer-events-none" />

              {/* Hero Slide Card - Flush rounded corners without white gaps */}
              <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200/80 h-[240px] sm:h-[380px] z-10 bg-slate-900">
                <HeroSlideshow />
              </div>
              {/* Warranty Badge - Mobile position fixed inside card corner, desktop position -bottom-5 -left-5 */}
              <div className="absolute bottom-3 left-3 sm:-bottom-5 sm:-left-5 bg-white border border-slate-200/90 rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 shadow-md flex items-center gap-2.5 sm:gap-3.5 backdrop-blur-md z-20 whitespace-nowrap">
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg sm:rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                  <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div>
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">Warranty</p>
                  <p className="text-[11px] sm:text-xs font-extrabold text-slate-800 mt-0.5 sm:mt-1 leading-tight">45 Days Same Fault Warranty</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="bg-white py-6 sm:py-8 relative z-10 mt-6 sm:-mt-10 mx-4 sm:mx-auto max-w-5xl rounded-xl border border-slate-200/80" data-aos="fade-up">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-y-4 md:gap-y-0">
          {stats.map((s, idx) => (
            <div
              key={s.label}
              className={`py-4 px-6 text-center border-slate-100
                ${idx === 0 ? 'border-r border-b md:border-b-0' : ''}
                ${idx === 1 ? 'border-b md:border-b-0' : ''}
                ${idx === 2 ? 'border-r' : ''}
                ${idx < 3 ? 'md:border-r' : ''}
              `}
            >
              <p className="text-2xl font-black text-slate-800 mb-1">{s.value}</p>
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{s.label}</p>
            </div>
          ))}
        </div>
      </section>



      {/* ── Services Grid ── */}
      <section className="py-20 relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center max-w-xl mx-auto" data-aos="fade-up">
            <h2 className="text-2xl font-extrabold text-slate-900 mb-2">LED TV Repair Service</h2>
            <p className="text-sm text-slate-500 font-medium">Expert repairs with quality-tested parts and transparent pricing.</p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {services.map((svc, i) => (
              svc.active ? (
                <Link
                  key={svc.title}
                  href="/book"
                  data-aos="fade-up"
                  data-aos-delay={i * 50}
                  className="group relative flex flex-col gap-2.5 sm:gap-3 p-3.5 sm:p-5 bg-white rounded-xl border-2 border-primary-500/50 shadow-sm hover:shadow-md hover:border-primary-600 transition-all ring-2 ring-primary-500/10"
                >
                  <span className="absolute top-3 right-3 text-[9px] font-extrabold uppercase tracking-wider bg-primary-600 text-white px-2 py-0.5 rounded-full">
                    Active
                  </span>
                  <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg bg-primary-50 text-primary-600 group-hover:bg-primary-600 group-hover:text-white flex items-center justify-center transition-colors border border-primary-100 shrink-0">
                    <svc.icon className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2} />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-slate-900 mb-1 leading-snug">{svc.title}</p>
                    <p className="text-[11px] sm:text-xs text-slate-500 leading-relaxed">{svc.desc}</p>
                  </div>
                  <div className="mt-auto pt-2.5 sm:pt-3 border-t border-slate-50">
                    <span className="inline-flex items-center text-[10px] sm:text-[11px] font-bold text-primary-600 uppercase tracking-wider">
                      Book Service <ArrowRight className="ml-1 sm:ml-1.5 h-3 w-3 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              ) : (
                <div
                  key={svc.title}
                  data-aos="fade-up"
                  data-aos-delay={i * 50}
                  className="relative flex flex-col gap-2.5 sm:gap-3 p-3.5 sm:p-5 bg-slate-50/50 rounded-xl border border-dashed border-slate-200/90 opacity-40 cursor-not-allowed select-none transition-all"
                  title="Coming Soon - Not available for booking"
                >
                  <span className="absolute top-3 right-3 text-[9px] font-bold uppercase tracking-wider bg-slate-200 text-slate-500 px-1.5 py-0.5 rounded-full">
                    Coming Soon
                  </span>
                  <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg bg-slate-100 text-slate-400 flex items-center justify-center border border-slate-200 shrink-0">
                    <svc.icon className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2} />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-500 mb-1 leading-snug">{svc.title}</p>
                    <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed">{svc.desc}</p>
                  </div>
                  <div className="mt-auto pt-2.5 sm:pt-3 border-t border-slate-100">
                    <span className="inline-flex items-center text-[10px] sm:text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Unavailable
                    </span>
                  </div>
                </div>
              )
            ))}
          </div>
          <div className="mt-10 text-center" data-aos="fade-up" data-aos-delay="200">
            <Link href="/services" className="inline-flex items-center gap-2 px-6 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-md transition-all text-xs shadow-sm">
              Explore All Services <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>



      {/* ── Why Us ── */}
      <section className="py-12 sm:py-20 bg-white border-y border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            {/* Image */}
            <div className="relative rounded-2xl overflow-hidden h-[240px] sm:h-[400px] border border-slate-200 shadow-md" data-aos="fade-right">
              <Image
                src="/realimages/BONDING/DSC05309.webp"
                alt="TV repair workshop"
                fill
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5">
                <div className="flex items-center gap-3 bg-white/95 backdrop-blur rounded-xl p-3 shadow-sm border border-white/20">
                  <div className="h-10 w-10 rounded-lg bg-primary-100 flex items-center justify-center shrink-0">
                    <Shield className="h-5 w-5 text-primary-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">RepairCart Service Centre</p>
                    <p className="text-xs text-slate-500 font-medium">Noida and up to 20 km</p>
                  </div>
                </div>
              </div>
            </div>
            {/* Text */}
            <div data-aos="fade-left">
              <p className="text-primary-600 text-[10px] font-bold uppercase tracking-widest mb-1 sm:mb-2">Why Choose Us</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2 sm:mb-3 leading-tight">
                Quality service and<br />customer satisfaction.
              </h2>
              <p className="text-slate-500 leading-relaxed mb-3.5 sm:mb-5 text-sm font-medium">
                RepairCart provides expert LED TV repair with quality-tested parts and transparent pricing in Noida and up to 20 km. Our 40,000 sq ft facility with 10,000 sq ft of clean rooms (Class 1000 bonding, Class 10,000 assembly, Class 100K polarizer) ensures precision repairs.
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                {features.map((f) => (
                  <div key={f.title} className="p-3 sm:p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col justify-between">
                    <div>
                      <div className="h-7 w-7 sm:h-8 sm:w-8 rounded bg-white flex items-center justify-center mb-2 sm:mb-3 shadow-sm border border-slate-100 shrink-0">
                        <f.icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary-600" strokeWidth={2.5} />
                      </div>
                      <p className="text-xs font-bold text-slate-900 mb-1 leading-snug">{f.title}</p>
                      <p className="text-[10px] sm:text-[11px] text-slate-500 leading-relaxed">{f.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Advanced Infrastructure & Machinery ── */}
      <section className="py-20 bg-slate-50 border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center max-w-xl mx-auto" data-aos="fade-up">
            <span className="text-[10px] font-bold text-primary-600 bg-primary-50 px-2.5 py-1 rounded-full uppercase tracking-wider">
              Inside Our Lab
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-3 mb-2">Class-Leading Repair Infrastructure</h2>
            <p className="text-sm text-slate-500 font-medium">We invest in the highest grade robotic repair machinery for precise screen panel bonding and diagnostics.</p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {[
              {
                title: 'Laser COF Bonding Machine',
                desc: 'Precise robotic laser welding of screen gate drivers and flex cables to resolve vertical line faults.',
                icon: Zap,
                badge: 'Industry Standard'
              },
              {
                title: 'Clean Room Environment',
                desc: 'Class 1000 bonding room, Class 10,000 assembly room, Class 100K polarizer room for dust-free panel repairs.',
                icon: Shield,
                badge: 'Dust Free'
              },
              {
                title: 'Tab Bonding / ACF Bonder',
                desc: 'Anisotropic Conductive Film bonding machines to restore connection signals between PCB & Glass.',
                icon: Tv,
                badge: 'High Precision'
              },
              {
                title: 'Digital Oscilloscopes',
                desc: 'Microsecond signal capturing and volt-ampere line tracking to identify microchip component failures.',
                icon: Wrench,
                badge: 'OEM Diagnostics'
              }
            ].map((mach, i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-xl sm:rounded-2xl p-3.5 sm:p-6 flex flex-col justify-between shadow-sm hover:shadow-md transition-all">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="h-10 w-10 rounded-lg bg-slate-50 text-slate-600 flex items-center justify-center border border-slate-100">
                      <mach.icon className="h-5 w-5" strokeWidth={2} />
                    </div>
                    <span className="text-[9px] font-bold text-slate-400 border border-slate-200 px-2 py-0.5 rounded uppercase tracking-wider">
                      {mach.badge}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 mb-2 leading-tight">
                    {mach.title}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">
                    {mach.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* ── How It Works ── */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12" data-aos="fade-up">
            <span className="inline-block px-3 py-1 rounded-full bg-primary-50 text-primary-700 font-bold text-[10px] tracking-widest uppercase mb-4 border border-primary-100">
              Our Process
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 mb-2">How it works</h2>
            <p className="text-sm text-slate-500 font-medium">Get your TV repaired in 8 simple steps — from doorstep booking to certified lab repair.</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {[
              { step: '01', title: 'Book Online', desc: 'Fill a quick form and choose a time slot.', img: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=400&q=75' },
              { step: '02', title: 'Doorstep Visit', desc: 'Our technician visits at your chosen time and checks your TV. Service charge Rs 250 plus GST.', img: '/realimages/BUILDING/DSC05217.webp' },
              { step: '03', title: 'Fault Analysis', desc: 'We identify the fault and share the cost estimate. No work starts until you approve.', img: '/realimages/QC/DSC05425.webp' },
              { step: '04', title: 'Free Pickup', desc: 'If you approve, we pick up your TV. Pickup and drop are free.', img: 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?w=400&q=75' },
              { step: '05', title: 'Safe Packaging', desc: 'TV is packaged securely in custom thick transit boxes.', img: '/realimages/ASSEMBLY/DSC05247.webp' },
              { step: '06', title: 'Precision Repair', desc: 'Laser COF panel bonding and board level repair in clean lab.', img: '/realimages/BONDING/DSC05309.webp' },
              { step: '07', title: 'Stress Testing', desc: 'Rigorous 12-hour color, resolution & heat checking.', img: '/realimages/QC/DSC05431.webp' },
              { step: '08', title: 'Warranty Delivery', desc: 'TV returned securely with standard 45-day same fault warranty.', img: '/realimages/BUILDING/DSC05424.webp' },
            ].map((item, i) => (
              <div key={item.step} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md hover:-translate-y-1 transition-all duration-300" data-aos="fade-up" data-aos-delay={i * 50}>
                <div className="relative h-36 bg-slate-100 overflow-hidden">
                  <Image src={item.img} alt={item.title} fill className="object-cover" />
                  <div className="absolute inset-0 bg-slate-950/30" />
                  <span className="absolute top-3 left-3 bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-lg text-xs font-black text-white border border-white/10 shadow-sm">
                    {item.step}
                  </span>
                </div>
                <div className="p-4 space-y-1">
                  <p className="text-xs sm:text-sm font-extrabold text-slate-900 leading-tight">{item.title}</p>
                  <p className="text-[11px] text-slate-500 leading-relaxed font-semibold">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── AMC Pricing Plans ── */}

      {/* <section className="py-20 bg-slate-50 border-t border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center max-w-xl mx-auto" data-aos="fade-up">
            <span className="text-[10px] font-bold text-primary-600 bg-primary-50 px-2.5 py-1 rounded-full uppercase tracking-wider">
              Annual Protection
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-3 mb-2">Annual Maintenance Plans</h2>
            <p className="text-sm text-slate-500 font-medium">Protect your home electronics with our yearly maintenance plans.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch max-w-5xl mx-auto">
            
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-sm hover:shadow-md transition-all relative">
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Smart TV AMC Plan</h3>
                  <div className="mt-4 flex items-baseline">
                    <span className="text-3xl font-black text-slate-950">₹1,499</span>
                    <span className="text-xs text-slate-400 font-medium ml-1">/year</span>
                  </div>
                </div>

                <hr className="border-slate-100" />

                <ul className="space-y-3.5">
                  {[
                    '2 scheduled health & cleaning visits',
                    'Backlight & LED dust extraction',
                    'Firmware check & OS calibration',
                    'Priority response within 24 hours',
                    '15% discount on spare parts & labor'
                  ].map((feat, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs text-slate-600 font-semibold">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-50">
                <a
                  href={getWhatsAppUrl('Hi, I am interested in the Smart TV AMC Plan (₹1,499/year).')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white text-center font-extrabold text-xs rounded-xl shadow-sm transition-all active:scale-[0.98] block"
                >
                  Enquire on WhatsApp
                </a>
              </div>
            </div>

            
            <div className="bg-white border-2 border-primary-600 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-md hover:shadow-lg transition-all relative scale-105">
              <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 bg-gradient-to-r from-primary-600 to-cyan-600 text-white font-extrabold text-[9px] uppercase tracking-widest rounded-full shadow-sm">
                Popular
              </span>
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Dual TV Combo AMC</h3>
                  <div className="mt-4 flex items-baseline">
                    <span className="text-3xl font-black text-slate-950">₹2,499</span>
                    <span className="text-xs text-slate-400 font-medium ml-1">/year</span>
                  </div>
                </div>

                <hr className="border-slate-100" />

                <ul className="space-y-3.5">
                  {[
                    'Protection for up to 2 TVs in one home',
                    '2 full panel cleaning & diagnostics visits',
                    'Display software updates & calibration',
                    'Priority same-day technician visit',
                    '20% discount on motherboard/panel repair'
                  ].map((feat, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs text-slate-600 font-semibold">
                      <span className="text-primary-600 font-bold">✓</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-50">
                <a
                  href={getWhatsAppUrl('Hi, I am interested in the Dual TV Combo AMC Plan (₹2,499/year).')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 bg-gradient-to-r from-primary-600 to-cyan-600 hover:from-primary-500 hover:to-cyan-500 text-white text-center font-extrabold text-xs rounded-xl shadow-sm transition-all active:scale-[0.98] block"
                >
                  Enquire on WhatsApp
                </a>
              </div>
            </div>

            
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-sm hover:shadow-md transition-all relative">
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Full Home Electronics AMC</h3>
                  <div className="mt-4 flex items-baseline">
                    <span className="text-3xl font-black text-slate-950">₹3,999</span>
                    <span className="text-xs text-slate-400 font-medium ml-1">/year</span>
                  </div>
                </div>

                <hr className="border-slate-100" />

                <ul className="space-y-3.5">
                  {[
                    'Covers all TVs, home theaters & soundbars',
                    '3 scheduled preventative maintenance checks',
                    'Zero diagnostics/visiting fee on call-outs',
                    'Priority same-day priority repair visit',
                    'Free standby TV unit during major repairs'
                  ].map((feat, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs text-slate-600 font-semibold">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-50">
                <a
                  href={getWhatsAppUrl('Hi, I am interested in the Full Home Electronics AMC Plan (₹3,999/year).')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white text-center font-extrabold text-xs rounded-xl shadow-sm transition-all active:scale-[0.98] block"
                >
                  Enquire on WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </section> */}





      {/* ── FAQ Section ── */}
      <section className="py-20 bg-white border-t border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center max-w-xl mx-auto" data-aos="fade-up">
            <span className="inline-block px-3 py-1 rounded-full bg-primary-50 text-primary-700 font-bold text-[10px] tracking-widest uppercase mb-4 border border-primary-100">
              People Also Ask
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-2 mb-2">Common Questions — TV & Electronics Repair</h2>
            <p className="text-sm text-slate-500 font-medium">Quick answers to common questions about our repair doorstep services.</p>
          </div>
          <FaqAccordion />
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <CtaSection />
    </div>
  );
}
