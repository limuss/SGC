import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Phone, Menu, X, Building2, ShieldCheck } from 'lucide-react';
import sgcLogo from '../assets/images/sgc_logo_uploaded.webp';
import ThemeToggle from './ThemeToggle';

export default function Navbar({ onOpenInquiries, inquiriesCount, onOpenAdminDashboard, onOpenAboutPage, onSelectGoldWebsite, onOpenKnowledgeCenter, activeWebsite }) {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('home');

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);

      const sections = ['home', 'about', 'businesses', 'why-sgc', 'contact'];
      const scrollPosition = window.scrollY + 120;

      for (const section of sections) {
        const el = document.getElementById(section);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(section);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id) => {
    setIsOpen(false);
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

  const navLinks = [
    { name: 'HOME', id: 'home' },
    { name: 'ABOUT US', id: 'about' },
    { name: 'OUR BUSINESSES', id: 'businesses' },
    { name: 'WHY SGC', id: 'why-sgc' },
    { name: 'KNOWLEDGE CENTER', id: 'knowledge_center' },
    { name: 'CONTACT US', id: 'contact' },
  ];

  return (
    <nav
      id="navbar"
      className={`fixed top-0 left-0 w-full z-40 transition-all duration-300 ${
        scrolled
          ? 'bg-[#FAF7F2]/95 dark:bg-[#090b11]/95 backdrop-blur-md border-b border-stone-200/80 dark:border-yellow-500/10 py-3 shadow-[0_8px_24px_rgba(28,25,23,0.06)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.5)]'
          : 'bg-gradient-to-b from-[#FAF7F2]/95 via-[#FAF7F2]/75 to-transparent dark:from-[#060608]/90 dark:via-[#060608]/50 dark:to-transparent py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          
          {/* Logo & Brand Identity */}
          <div 
            className="flex items-center gap-3 cursor-pointer group shrink-0"
            onClick={() => scrollToSection('home')}
          >
            <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
              <img 
                src={sgcLogo} 
                alt="SGC Group Logo" 
                referrerPolicy="no-referrer"
                className="absolute w-14 h-14 max-w-none object-contain transition-transform duration-300 group-hover:scale-110" 
              />
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-1.5 leading-none">
                <span className="font-serif font-black text-lg sm:text-xl text-amber-800 dark:text-yellow-500 tracking-wider">SALAFIYA</span>
              </div>
              <span className="text-[9px] sm:text-[10px] text-stone-500 dark:text-gray-400 font-sans tracking-[0.25em] leading-none uppercase">Group of Companies</span>
            </div>
          </div>

          {/* Desktop Navlinks */}
          <div className="hidden md:flex items-center space-x-4 lg:space-x-6">
            {navLinks.map((link) => {
              const isLinkActive = activeSection === link.id || (link.id === 'knowledge_center' && activeWebsite === 'knowledge_center');
              return (
                <button
                  key={link.id}
                  onClick={() => {
                    if (link.id === 'about' && onOpenAboutPage) {
                      onOpenAboutPage();
                    } else if (link.id === 'knowledge_center' && onOpenKnowledgeCenter) {
                      onOpenKnowledgeCenter();
                    } else {
                      scrollToSection(link.id);
                    }
                  }}
                  className={`relative py-2 text-xs font-semibold tracking-widest transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isLinkActive
                      ? 'text-amber-800 dark:text-yellow-500'
                      : 'text-stone-600 hover:text-stone-950 dark:text-gray-300 dark:hover:text-white'
                  }`}
                >
                  {link.name}
                  {isLinkActive && (
                    <motion.div
                      layoutId="activeIndicator"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-700 dark:bg-yellow-500"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </button>
              );
            })}

            <button
              onClick={onSelectGoldWebsite}
              className="relative py-1.5 text-[11px] font-bold tracking-widest text-amber-800 hover:text-amber-950 dark:text-yellow-500 dark:hover:text-yellow-400 transition-all flex items-center gap-1.5 cursor-pointer uppercase border border-amber-600/30 dark:border-yellow-500/30 bg-amber-50 hover:bg-amber-100/80 dark:bg-yellow-500/5 dark:hover:bg-yellow-500/10 px-2.5 rounded shadow-sm whitespace-nowrap shrink-0"
              title="Go straight to the high-converting SGC Gold landing page"
              id="navbar-desktop-gold-link"
            >
              SGC Gold Desk
            </button>
          </div>

          {/* Right Controls: Theme Toggle, Admin Portal, Inquiries Inbox & Get In Touch CTA */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <ThemeToggle variant="gold" />

            <button
              onClick={onOpenAdminDashboard}
              className="relative p-2 text-amber-800 hover:text-amber-950 dark:text-yellow-500 dark:hover:text-yellow-400 font-sans transition-all flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100/80 dark:bg-yellow-500/10 dark:hover:bg-yellow-500/15 rounded-lg px-3 py-2 border border-amber-500/25 dark:border-yellow-500/20 text-xs font-bold shadow-sm cursor-pointer whitespace-nowrap shrink-0"
              title="Access central admin console"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>ADMIN</span>
            </button>

            {inquiriesCount > 0 && (
              <button
                onClick={onOpenInquiries}
                className="relative p-2 text-stone-700 hover:text-amber-800 dark:text-gray-300 dark:hover:text-yellow-500 transition-colors flex items-center gap-1.5 bg-white hover:bg-stone-50 dark:bg-[#121520] dark:hover:bg-[#191d2d] rounded-lg px-3 py-2 border border-stone-200 dark:border-yellow-500/15 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                title="View submitted inquiries"
              >
                <span>Inquiries ({inquiriesCount})</span>
              </button>
            )}

            <button
              onClick={() => scrollToSection('contact')}
              className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 dark:bg-transparent dark:hover:bg-yellow-500 text-white dark:text-yellow-500 dark:hover:text-[#060608] border border-amber-600 dark:border-yellow-500/50 dark:hover:border-yellow-500 px-4 py-2 rounded-lg font-semibold text-xs tracking-widest transition-all duration-200 transform active:scale-95 cursor-pointer shadow-sm whitespace-nowrap shrink-0"
            >
              <Phone className="w-3.5 h-3.5" />
              GET IN TOUCH
            </button>
          </div>

          {/* Mobile controls */}
          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle variant="gold" />

            {inquiriesCount > 0 && (
              <button
                onClick={onOpenInquiries}
                className="relative p-2 text-stone-700 hover:text-amber-800 dark:text-gray-300 dark:hover:text-yellow-500 bg-white dark:bg-[#121520] rounded-lg border border-stone-200 dark:border-yellow-500/15"
                aria-label="View submitted inquiries"
              >
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-600 text-white rounded-full text-[9px] flex items-center justify-center font-bold">
                  {inquiriesCount}
                </div>
                <Building2 className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 text-stone-700 hover:text-stone-950 dark:text-gray-300 dark:hover:text-white transition-colors focus:outline-none cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-[#FAF7F2]/98 dark:bg-[#090b11]/98 border-b border-stone-200 dark:border-yellow-500/10 shadow-lg dark:shadow-[0_15px_35px_rgba(0,0,0,0.6)]"
          >
            <div className="px-4 pt-2 pb-6 space-y-2">
              {navLinks.map((link) => {
                const isLinkActive = activeSection === link.id || (link.id === 'knowledge_center' && activeWebsite === 'knowledge_center');
                return (
                  <button
                    key={link.id}
                    onClick={() => {
                      if (link.id === 'about' && onOpenAboutPage) {
                        setIsOpen(false);
                        onOpenAboutPage();
                      } else if (link.id === 'knowledge_center' && onOpenKnowledgeCenter) {
                        setIsOpen(false);
                        onOpenKnowledgeCenter();
                      } else {
                        scrollToSection(link.id);
                      }
                    }}
                    className={`block w-full text-left py-3 px-4 text-sm font-semibold tracking-widest rounded-lg transition-all cursor-pointer ${
                      isLinkActive
                        ? 'text-amber-800 dark:text-yellow-500 bg-amber-100/60 dark:bg-yellow-500/10'
                        : 'text-stone-700 hover:text-stone-950 hover:bg-stone-200/60 dark:text-gray-300 dark:hover:text-white dark:hover:bg-white/5'
                    }`}
                  >
                    {link.name}
                  </button>
                );
              })}

              <button
                onClick={() => {
                  setIsOpen(false);
                  onSelectGoldWebsite();
                }}
                className="w-full text-left py-3.5 px-4 text-sm font-bold tracking-widest rounded-lg bg-amber-50 dark:bg-yellow-500/10 text-amber-800 dark:text-yellow-500 border border-amber-500/25 dark:border-yellow-500/20 flex items-center gap-2 cursor-pointer"
                id="navbar-mobile-gold-link"
              >
                SGC GOLD DESK
              </button>

              <div className="pt-4 border-t border-stone-200 dark:border-yellow-500/10 flex flex-col gap-3">
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenAdminDashboard();
                  }}
                  className="w-full flex items-center justify-center gap-2 bg-white hover:bg-stone-50 dark:bg-[#121520] dark:hover:bg-[#191d2d] text-amber-800 dark:text-yellow-500 px-4 py-3 rounded-lg font-bold text-xs tracking-widest transition-all border border-stone-200 dark:border-yellow-500/20 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  ADMIN PORTAL
                </button>

                <button
                  onClick={() => scrollToSection('contact')}
                  className="w-full flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 dark:bg-yellow-500 text-white dark:text-[#060608] px-4 py-3 rounded-lg font-bold text-xs tracking-widest transition-all cursor-pointer"
                >
                  <Phone className="w-4 h-4" />
                  GET IN TOUCH
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
