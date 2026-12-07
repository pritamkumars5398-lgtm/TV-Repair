'use client';

import { useState } from 'react';
import { ChevronDown, Plus, Minus } from 'lucide-react';

const HOME_FAQS = [
  {
    q: "How quickly can a technician reach my home in Noida?",
    a: "Usually 2 to 4 hours, depending on your area. Service is available in Noida and up to 20 km."
  },
  {
    q: "Is there a visiting or diagnostics fee?",
    a: "Service charge Rs 250 plus GST, adjusted against your repair bill if you approve the repair. Pickup and drop Rs 450 plus GST for each single-side trip within 20 km for TVs up to 55 inch, Rs 750 plus GST above 55 inch. Pickup and drop are free if you approve the repair. 45-day warranty on the repaired fault."
  },
  {
    q: "Do you service on Sundays and public holidays?",
    a: "Service is available 7 days a week, including Sunday, from 9:00 AM to 7:00 PM."
  },
  {
    q: "Which brands of televisions do you repair?",
    a: "We service and repair all major LED, LCD, Smart, QLED, and OLED TVs."
  },
  {
    q: "Do you provide a warranty on repairs?",
    a: "Yes, we offer a 45-day warranty on the repaired fault from the date of delivery."
  },
  {
    q: "How is the pricing decided? Are there hidden charges?",
    a: "We maintain 100% transparent pricing with quality-tested parts. The final estimate includes spare parts cost and labor charges plus applicable GST. We only begin repairs after your explicit approval."
  }
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (i: number) => {
    setOpenIndex(openIndex === i ? null : i);
  };

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {HOME_FAQS.map((faq, i) => {
        const isOpen = openIndex === i;
        return (
          <div
            key={i}
            className="bg-white border border-slate-200 rounded-xl overflow-hidden transition-all duration-300 shadow-sm hover:shadow-md"
          >
            <button
              onClick={() => toggle(i)}
              className="w-full flex items-center justify-between p-5 text-left font-bold text-slate-800 text-sm sm:text-base hover:bg-slate-50/50 transition-colors"
            >
              <span>{faq.q}</span>
              <span className="shrink-0 ml-4 text-primary-500">
                {isOpen ? (
                  <Minus className="w-5 h-5 transition-transform duration-300" />
                ) : (
                  <Plus className="w-5 h-5 transition-transform duration-300" />
                )}
              </span>
            </button>
            
            <div
              className={`transition-all duration-300 overflow-hidden ${
                isOpen ? 'max-h-40 border-t border-slate-100 bg-slate-50/30' : 'max-h-0'
              }`}
            >
              <p className="p-5 text-xs sm:text-sm text-slate-500 font-medium leading-relaxed">
                {faq.a}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
