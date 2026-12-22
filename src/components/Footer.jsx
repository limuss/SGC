import { Facebook, Instagram, MessageCircle, MapPin, Phone, Mail } from 'lucide-react';
import sgcLogo from '../assets/images/sgc_logo_uploaded.webp';

export default function Footer({ onOpenAboutPage, onOpenKnowledgeCenter }) {
  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      const offset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - offset;
      
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
  };

  return (
    <footer className="bg-[#F3EDE2] dark:bg-[#090b11] border-t border-stone-200 dark:border-yellow-500/10 pt-16 pb-8 relative overflow-hidden text-left">
      <div className="absolute top-0 left-1/4 w-80 h-80 bg-amber-400/10 dark:bg-yellow-500/5 rounded-full filter blur-[120px] pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 grid grid-cols-1 md:grid-cols-12 gap-10">
        
        {/* Left Column Brand Details */}
        <div className="md:col-span-5 space-y-5">
          <div 
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => scrollToSection('home')}
          >
            <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
              <img 
                src={sgcLogo} 
                alt="SGC Group Logo" 
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                className="absolute w-14 h-14 max-w-none object-contain transition-transform duration-300 group-hover:scale-110" 
              />
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-1.5 leading-none">
                <span className="font-serif font-black text-lg text-amber-800 dark:text-yellow-500 tracking-wider">SALAFIYA</span>
              </div>
              <span className="text-[9px] text-stone-500 dark:text-gray-400 font-sans tracking-[0.25em] leading-none uppercase">
                Group of Companies
              </span>
            </div>
          </div>

          <p className="text-xs text-stone-600 dark:text-gray-400 font-sans leading-relaxed max-w-sm">
            Salafiya Group of Companies (SGC) was established in 2021 with a visionary roadmap to provide trusted, reliable, and premium quality services across multiple commercial divisions in Kashmir and Chandigarh Tricity.
          </p>

          <p className="text-[10px] text-stone-500 dark:text-gray-500 font-serif tracking-wider">
            ESTABLISHED IN 2021 · INCORPORATED SGC
          </p>
        </div>

        {/* Center Column 1 Quick Links */}
        <div className="md:col-span-2 space-y-4">
          <h4 className="font-serif text-xs font-bold text-amber-800 dark:text-yellow-500 uppercase tracking-[0.2em]">
            QUICK LINKS
          </h4>
          <ul className="space-y-2 text-xs">
            {['HOME', 'ABOUT US', 'OUR BUSINESSES', 'WHY SGC', 'KNOWLEDGE CENTER', 'CONTACT US'].map((link) => {
              const ids = {
                'HOME': 'home',
                'ABOUT US': 'about',
                'OUR BUSINESSES': 'businesses',
                'WHY SGC': 'why-sgc',
                'KNOWLEDGE CENTER': 'knowledge_center',
                'CONTACT US': 'contact'
              };
              return (
                <li key={link}>
                  <button
                    onClick={() => {
                      if (link === 'ABOUT US' && onOpenAboutPage) {
                        onOpenAboutPage();
                      } else if (link === 'KNOWLEDGE CENTER' && onOpenKnowledgeCenter) {
                        onOpenKnowledgeCenter();
                      } else {
                        scrollToSection(ids[link]);
                      }
                    }}
                    className="text-stone-600 hover:text-amber-800 dark:text-gray-400 dark:hover:text-yellow-500 transition-colors hover:underline underline-offset-4 cursor-pointer"
                  >
                    {link}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Center Column 2 Operating divisions lists */}
        <div className="md:col-span-2 space-y-4">
          <h4 className="font-serif text-xs font-bold text-amber-800 dark:text-yellow-500 uppercase tracking-[0.2em]">
            OUR BUSINESSES
          </h4>
          <ul className="space-y-2 text-xs">
            {[
              { label: 'SGC Gold Services', id: 'businesses' },
              { label: 'Salafiya Enterprises', id: 'businesses' },
              { label: 'Salafi Realestate', id: 'businesses' },
            ].map((biz, idx) => (
              <li key={idx}>
                <button
                  onClick={() => scrollToSection(biz.id)}
                  className="text-stone-600 hover:text-amber-800 dark:text-gray-400 dark:hover:text-yellow-400 transition-colors hover:underline underline-offset-4 cursor-pointer"
                >
                  {biz.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Right Column Contact Details */}
        <div className="md:col-span-3 space-y-4">
          <h4 className="font-serif text-xs font-bold text-amber-800 dark:text-yellow-500 uppercase tracking-[0.2em]">
            CONTACT INFO
          </h4>
          <ul className="space-y-3.5 text-xs text-stone-600 dark:text-gray-400 font-sans">
            <li className="flex gap-2.5 items-start">
              <MapPin className="w-4 h-4 text-amber-700 dark:text-yellow-500 shrink-0 mt-0.5" />
              <span>
                <strong className="text-stone-800 dark:text-gray-200">Tricity Vaults:</strong> Sector 17 Commercial Area, Chandigarh, 160017
                <br />
                <strong className="text-stone-800 dark:text-gray-200">Head Office:</strong> Lal Chowk, Srinagar, J&amp;K, 190001
              </span>
            </li>
            <li className="flex gap-2.5 items-center">
              <Phone className="w-4 h-4 text-amber-700 dark:text-yellow-500 shrink-0" />
              <a href="tel:9186376081" className="hover:text-amber-800 dark:hover:text-yellow-500 transition-colors">
                91863 76081
              </a>
            </li>
            <li className="flex gap-2.5 items-center">
              <Mail className="w-4 h-4 text-amber-700 dark:text-yellow-500 shrink-0" />
              <a href="mailto:info@salafiyagroup.com" className="hover:text-amber-800 dark:hover:text-yellow-500 transition-colors">
                info@salafiyagroup.com
              </a>
            </li>
          </ul>
        </div>

      </div>

      {/* Bottom Bar Rights and Social handles */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-8 border-t border-stone-200 dark:border-yellow-500/10 flex flex-col sm:flex-row justify-between items-center gap-4">
        
        <p className="text-[11px] text-stone-500 dark:text-gray-500 tracking-wide font-sans">
          &copy; {new Date().getFullYear()} Salafiya Group of Companies (SGC). All Rights Reserved.
        </p>

        {/* Social vectors */}
        <div className="flex items-center gap-4">
          <a
            href="https://facebook.com"
            target="_blank"
            rel="noreferrer"
            aria-label="Facebook"
            className="w-8 h-8 rounded-full flex items-center justify-center bg-white dark:bg-white/5 text-stone-600 dark:text-gray-400 hover:text-amber-800 dark:hover:text-yellow-500 hover:bg-amber-50 dark:hover:bg-yellow-500/15 border border-stone-200 dark:border-white/10 hover:border-amber-400/50 dark:hover:border-yellow-500/30 transition-all cursor-pointer"
          >
            <Facebook className="w-4 h-4" />
          </a>
          <a
            href="https://instagram.com"
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram"
            className="w-8 h-8 rounded-full flex items-center justify-center bg-white dark:bg-white/5 text-stone-600 dark:text-gray-400 hover:text-amber-800 dark:hover:text-yellow-500 hover:bg-amber-50 dark:hover:bg-yellow-500/15 border border-stone-200 dark:border-white/10 hover:border-amber-400/50 dark:hover:border-yellow-500/30 transition-all cursor-pointer"
          >
            <Instagram className="w-4 h-4" />
          </a>
          <a
            href="https://wa.me/919186376081"
            target="_blank"
            rel="noreferrer"
            aria-label="WhatsApp"
            className="w-8 h-8 rounded-full flex items-center justify-center bg-white dark:bg-white/5 text-stone-600 dark:text-gray-400 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 border border-stone-200 dark:border-white/10 hover:border-emerald-400/50 dark:hover:border-emerald-500/30 transition-all cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
          </a>
        </div>

      </div>
    </footer>
  );
}
