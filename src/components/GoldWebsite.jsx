import { useState, useMemo, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Sparkles, ShieldCheck, Scale, Award, Info, 
  ChevronRight, ArrowLeft, Sliders, Calculator, 
  MapPin, Phone, Mail, Send, Check, AlertCircle,
  FileText, Shield, UserCheck, HelpCircle, ChevronDown,
  Banknote, Navigation
} from 'lucide-react';
import sgcGold from '../assets/images/sgc_gold_jewelry_1779942518913.webp';
import elderlyLadyGold from '../assets/images/elderly_lady_gold_1779958425132.webp';
import sgcLogo from '../assets/images/sgc_logo_uploaded.webp';
import { GOLD_RATES } from '../data';
import { useLiveGoldRates } from '../services/goldRateService';
import GoldLeadModal from './GoldLeadModal';
import ThemeToggle from './ThemeToggle';

const SITELINK_SECTION_IDS = new Set([
  'xrf-purity-test',
  'instant-payout',
  'visit-mohali',
  'gold-we-buy'
]);

export default function GoldWebsite({ onBackToParent, onSubmitInquiry }) {
  // Lead Generation Modal State - Opens automatically on standard arrivals; stays closed when landing directly on a Google Ads sitelink hash
  const [isLeadModalOpen, setIsLeadModalOpen] = useState(() => {
    try {
      const initialHash = decodeURIComponent(window.location.hash || '').replace(/^#/, '').toLowerCase();
      if (SITELINK_SECTION_IDS.has(initialHash)) {
        return false;
      }
    } catch {
      // ignore hash parsing issues
    }
    return true;
  });

  // Live Gold Rates from Market API
  const { 
    rates: liveRates, 
    loading: isRatesLoading, 
    lastUpdated: ratesLastUpdated, 
    refreshRates, 
    isLive: isRatesLive 
  } = useLiveGoldRates();

  // Calculator States
  const [goldWeight, setGoldWeight] = useState(15);
  const [goldPurity, setGoldPurity] = useState('22K');
  const [isPledged, setIsPledged] = useState(false);
  const [loanAmount, setLoanAmount] = useState('');
  const serviceChargePercent = 3;

  // Form States
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [msg, setMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Accordion FAQ State (first FAQ open by default for instant crawler/visitor clarity)
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  // Clipboard link state
  const [copied, setCopied] = useState(false);

  // References
  const calculatorRef = useRef(null);
  const contactRef = useRef(null);
  const infoRef = useRef(null);

  const handleCopyLandingUrl = () => {
    try {
      // Use the bulletproof query param method so hard reloads on any host never throw a 404
      const directUrl = window.location.origin + '/?division=gold';
      navigator.clipboard.writeText(directUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn('Failed to copy direct URL', err);
    }
  };

  // Smoothly scroll to matching Google Ads sitelink or anchor section on mount and hashchange
  useEffect(() => {
    const scrollToCurrentHash = () => {
      try {
        const targetId = decodeURIComponent(window.location.hash || '').replace(/^#/, '');
        if (!targetId) return;
        if (SITELINK_SECTION_IDS.has(targetId.toLowerCase())) {
          setIsLeadModalOpen(false);
        }
        const targetEl = document.getElementById(targetId);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } catch (err) {
        console.warn('Failed to scroll to hash target', err);
      }
    };

    const timer = setTimeout(scrollToCurrentHash, 120);
    window.addEventListener('hashchange', scrollToCurrentHash);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('hashchange', scrollToCurrentHash);
    };
  }, []);

  const trackSitelinkCallClick = (sectionId, label) => {
    if (typeof window !== 'undefined' && window.dataLayer) {
      window.dataLayer.push({
        event: 'gold_sitelink_call_click',
        event_category: 'Contact',
        event_label: label,
        section_id: sectionId,
        phone: '+919186376081',
        source: `SGC Gold Sitelink (${sectionId})`
      });
    }
  };

  // Inject structured JSON-LD SEO Schema and dynamic SEO tags on Mount
  useEffect(() => {
    // Save original title and descriptions to restore them upon navigating back to group portal
    const previousTitle = document.title;
    
    // Manage dynamic metadata elements for gold business SEO optimization
    let descMeta = document.querySelector('meta[name="description"]');
    const previousDesc = descMeta ? descMeta.getAttribute('content') : '';
    if (!descMeta) {
      descMeta = document.createElement('meta');
      descMeta.setAttribute('name', 'description');
      document.head.appendChild(descMeta);
    }

    let keywordsMeta = document.querySelector('meta[name="keywords"]');
    const previousKeywords = keywordsMeta ? keywordsMeta.getAttribute('content') : '';
    if (!keywordsMeta) {
      keywordsMeta = document.createElement('meta');
      keywordsMeta.setAttribute('name', 'keywords');
      document.head.appendChild(keywordsMeta);
    }

    let ogTitleMeta = document.querySelector('meta[property="og:title"]');
    const previousOgTitle = ogTitleMeta ? ogTitleMeta.getAttribute('content') : '';
    if (!ogTitleMeta) {
      ogTitleMeta = document.createElement('meta');
      ogTitleMeta.setAttribute('property', 'og:title');
      document.head.appendChild(ogTitleMeta);
    }

    let ogDescMeta = document.querySelector('meta[property="og:description"]');
    const previousOgDesc = ogDescMeta ? ogDescMeta.getAttribute('content') : '';
    if (!ogDescMeta) {
      ogDescMeta = document.createElement('meta');
      ogDescMeta.setAttribute('property', 'og:description');
      document.head.appendChild(ogDescMeta);
    }

    let ogUrlMeta = document.querySelector('meta[property="og:url"]');
    const previousOgUrl = ogUrlMeta ? ogUrlMeta.getAttribute('content') : '';
    if (!ogUrlMeta) {
      ogUrlMeta = document.createElement('meta');
      ogUrlMeta.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrlMeta);
    }

    let canonicalLink = document.querySelector('link[rel="canonical"]');
    const previousCanonical = canonicalLink ? canonicalLink.getAttribute('href') : '';
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }

    // Set exact local SEO & Google Search Ads Quality Score metadata
    document.title = "Cash for Gold in Mohali, Chandigarh & Zirakpur | Release Pledged Gold – SGC Gold";
    descMeta.setAttribute('content', "Sell old or broken gold for instant cash and release pledged bank gold loans in Sector 70 Mohali, Chandigarh & Zirakpur. Free XRF purity test, zero melting & instant bank transfer at SGC Gold.");
    keywordsMeta.setAttribute('content', "cash for gold mohali, cash for gold chandigarh, cash for gold zirakpur, sell gold in mohali, sell gold in chandigarh, sell gold in zirakpur, sell gold near me, cash for gold near me, old gold buyer mohali, old gold buyer chandigarh, second hand gold jewellery buyers, instant cash against gold, release pledged gold mohali, release pledged gold chandigarh, release pledged gold zirakpur, bank gold loan settlement, sell pledged gold, gold loan release service, Sector 70 Mohali gold buyer, Jubilee Walk Mohali");
    ogTitleMeta.setAttribute('content', "Cash for Gold in Mohali, Chandigarh & Zirakpur | Release Pledged Gold – SGC Gold");
    ogDescMeta.setAttribute('content', "Sell old or broken gold for instant cash and release pledged bank gold loans in Sector 70 Mohali, Chandigarh & Zirakpur. Free XRF purity test, zero melting & instant bank transfer at SGC Gold.");
    ogUrlMeta.setAttribute('content', "https://www.sgcindia.org/");
    canonicalLink.setAttribute('href', "https://www.sgcindia.org/");

    // Structured Data Schema Markup (LocalBusiness + FAQPage)
    const schema = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "LocalBusiness",
          "@id": "https://www.sgcindia.org/#sgc-gold-localbusiness",
          "name": "SGC Gold",
          "description": "SGC Gold buys old gold jewellery, broken gold ornaments, coins, bars, and scrap gold for instant cash and settles bank and NBFC pledged gold loans in Sector 70 Mohali, Chandigarh, Zirakpur, Kharar, and Panchkula with free German XRF purity testing and zero melting.",
          "url": "https://www.sgcindia.org/",
          "telephone": "+919186376081",
          "priceRange": "₹₹₹",
          "image": "https://www.sgcindia.org/og-sgc-gold.jpg",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "Office No. 412, 4th Floor, Jubilee Walk, Near Sohana Sahib Gurudwara, Sector 70",
            "addressLocality": "Mohali",
            "addressRegion": "Chandigarh",
            "postalCode": "160071",
            "addressCountry": "IN"
          },
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": 30.6924,
            "longitude": 76.7131
          },
          "openingHoursSpecification": {
            "@type": "OpeningHoursSpecification",
            "dayOfWeek": [
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday"
            ],
            "opens": "09:30",
            "closes": "19:00"
          },
          "areaServed": [
            { "@type": "City", "name": "Mohali" },
            { "@type": "City", "name": "Chandigarh" },
            { "@type": "City", "name": "Zirakpur" },
            { "@type": "City", "name": "Kharar" },
            { "@type": "City", "name": "Panchkula" }
          ],
          "hasOfferCatalog": {
            "@type": "OfferCatalog",
            "name": "SGC Gold Services",
            "itemListElement": [
              {
                "@type": "Offer",
                "itemOffered": {
                  "@type": "Service",
                  "name": "Cash for Old Gold",
                  "description": "Sell old gold jewellery, broken ornaments, damaged rings, chains, bangles, hallmarked and non-hallmarked gold, coins, biscuits, bars, and scrap gold at live 24K, 22K, and 18K market rates with free German XRF purity testing."
                }
              },
              {
                "@type": "Offer",
                "itemOffered": {
                  "@type": "Service",
                  "name": "Release Pledged Gold",
                  "description": "Release pledged gold in Mohali, Chandigarh, Zirakpur, Kharar, and Panchkula with transparent German XRF purity testing and instant cash, UPI, IMPS, or RTGS bank transfer."
                }
              },
              {
                "@type": "Offer",
                "itemOffered": {
                  "@type": "Service",
                  "name": "Bank Gold Loan Settlement",
                  "description": "Direct bank and NBFC gold loan settlement at Muthoot, Manappuram, IIFL, SBI, HDFC, and local banks to stop high interest and release pledged gold ornaments the same day."
                }
              }
            ]
          }
        },
        {
          "@type": "FAQPage",
          "@id": "https://www.sgcindia.org/#sgc-gold-faq",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "Where can I sell old gold for instant cash in Sector 70 Mohali?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "You can sell old gold for instant cash at SGC Gold, Office No. 412, 4th Floor, Jubilee Walk, Near Sohana Sahib Gurudwara, Sector 70, Mohali, Chandigarh - 160071, or call +91 91863 76081 for a free gold valuation based on live 24K, 22K, and 18K market rates with instant cash, UPI, IMPS, or RTGS payout."
              }
            },
            {
              "@type": "Question",
              "name": "How do I release pledged gold from a bank or finance company in Chandigarh & Mohali?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Share your bank or NBFC pledge receipt from Muthoot, Manappuram, IIFL, SBI, HDFC, or any local bank with SGC Gold. Our executive accompanies you to the branch, settles your outstanding gold loan directly, tests the released gold using our German XRF karatmeter, and pays you the remaining surplus immediately."
              }
            },
            {
              "@type": "Question",
              "name": "Do you melt gold jewellery during purity testing?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "No. SGC Gold uses non-destructive German XRF karatmeter purity testing right in front of you. There is zero melting, zero weight loss, and zero hidden deductions during your free purity check."
              }
            },
            {
              "@type": "Question",
              "name": "What documents are required to sell gold for cash in Mohali?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Sellers aged 21+ only need simple PAN and Aadhaar KYC verification. If you are releasing pledged gold from a bank or NBFC, please also bring your original loan pledge ticket."
              }
            },
            {
              "@type": "Question",
              "name": "Can I sell broken or non-hallmarked gold jewellery?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes. SGC Gold buys old gold jewellery, broken gold ornaments, damaged rings, chains, and bangles, hallmarked and non-hallmarked gold, as well as gold coins, biscuits, bars, and scrap gold at transparent live market rates."
              }
            }
          ]
        }
      ]
    };

    const scriptId = 'sgc-gold-seo-schema';
    let script = document.getElementById(scriptId);
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.innerHTML = JSON.stringify(schema);
      document.head.appendChild(script);
    }

    return () => {
      // Restore previous SEO states when unmounting
      document.title = previousTitle;
      if (previousDesc) descMeta.setAttribute('content', previousDesc);
      if (previousKeywords) keywordsMeta.setAttribute('content', previousKeywords);
      if (previousOgTitle) ogTitleMeta.setAttribute('content', previousOgTitle);
      if (previousOgDesc) ogDescMeta.setAttribute('content', previousOgDesc);
      if (previousOgUrl) ogUrlMeta.setAttribute('content', previousOgUrl);
      if (previousCanonical) {
        canonicalLink.setAttribute('href', previousCanonical);
      } else {
        canonicalLink.remove();
      }

      const existingScript = document.getElementById(scriptId);
      if (existingScript) {
        existingScript.remove();
      }
    };
  }, []);

  // Handle URL hash & query parameters (e.g. #instant-quote, #quote, #lead-form, ?quote=instant) for Google Ads tracking & sitelinks
  useEffect(() => {
    const handleUrlHashAndQuery = () => {
      const hash = window.location.hash.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      const hasQuoteParam = params.get('quote') || params.get('lead') || params.get('instant-quote');

      if (
        hash === '#instant-quote' ||
        hash === '#quote' ||
        hash === '#get-instant-quote' ||
        hash === '#lead-form' ||
        hash === '#calculator' ||
        hasQuoteParam
      ) {
        setIsLeadModalOpen(true);
        const target = document.getElementById('instant-quote') || calculatorRef.current;
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    };

    handleUrlHashAndQuery();
    window.addEventListener('hashchange', handleUrlHashAndQuery);
    return () => window.removeEventListener('hashchange', handleUrlHashAndQuery);
  }, []);

  // Compute live calculations based on market API rates
  const goldCalculation = useMemo(() => {
    const rateGram = liveRates?.[goldPurity] || GOLD_RATES[goldPurity] || 14070;
    const totalMarketValue = goldWeight * rateGram;
    const serviceCharge = (totalMarketValue * serviceChargePercent) / 100;
    const estimatedValueBeforeLoan = totalMarketValue - serviceCharge;
    
    const parsedLoan = parseFloat(loanAmount) || 0;
    const netSurplusPayout = estimatedValueBeforeLoan - parsedLoan;

    return {
      ratePerGram: rateGram,
      marketValue: totalMarketValue,
      serviceCharge,
      payoutBeforeLoan: estimatedValueBeforeLoan,
      netSurplus: netSurplusPayout,
      loanDeduction: parsedLoan,
    };
  }, [goldWeight, goldPurity, isPledged, loanAmount, liveRates]);

  const scrollToCalculator = () => {
    calculatorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const scrollToContact = () => {
    contactRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const scrollToInfo = () => {
    infoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCalculateSubmit = (e) => {
    e.preventDefault();
    scrollToContact();
    let computedMessage = `I calculated my payout on SGC Gold Website: weight of ${goldWeight}g in ${goldPurity} purity.`;
    if (isPledged && goldCalculation.loanDeduction > 0) {
      computedMessage += ` Outstanding loan of ₹${goldCalculation.loanDeduction.toLocaleString('en-IN')} needs bank release assistance. Estimated surplus payout is ₹${Math.round(goldCalculation.netSurplus).toLocaleString('en-IN')}.`;
    } else {
      computedMessage += ` Estimated payout is ₹${Math.round(goldCalculation.payoutBeforeLoan).toLocaleString('en-IN')}.`;
    }
    computedMessage += ` Please book an assay slot.`;
    setMsg(computedMessage);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;

    setIsSubmitting(true);
    setTimeout(() => {
      onSubmitInquiry({
        name,
        email: 'No email provided (SGC Gold Portal)',
        phone,
        businessSection: 'gold',
        service: 'Gold Spot Appraisal & German XRF Assay',
        source: 'SGC Gold Page Appraisal Form',
        goldWeight: `${goldWeight}g (${goldPurity})`,
        message: msg || `Spot appraisal and gold assessment request. Purity: ${goldPurity}, Weight: ${goldWeight}g.`
      });
      setIsSubmitting(false);
      setSubmitSuccess(true);
      setName('');
      setPhone('');
      setMsg('');
      setTimeout(() => setSubmitSuccess(false), 3000);
    }, 350);
  };

  // Toggle FAQ Accordion
  const toggleFaq = (index) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const faqs = [
    {
      q: "Where can I sell old gold for instant cash in Sector 70 Mohali?",
      a: "You can visit SGC Gold at Office No. 412, 4th Floor, Jubilee Walk, Near Sohana Sahib Gurudwara, Sector 70, Mohali, Chandigarh - 160071, or call +91 91863 76081. We provide a free gold valuation at live 24K, 22K, and 18K market rates with instant cash, UPI, IMPS, or RTGS same-day bank transfer and zero hidden deductions."
    },
    {
      q: "How do I release pledged gold from a bank or finance company in Chandigarh & Mohali?",
      a: "Bring or share your gold loan pledge ticket from Muthoot, Manappuram, IIFL, SBI, HDFC, or any local bank across Mohali, Chandigarh, Zirakpur, Kharar, or Panchkula. An SGC Gold executive accompanies you to the lender branch, settles your outstanding bank gold loan directly, tests your released gold on our German XRF karatmeter, and pays you the remaining surplus immediately."
    },
    {
      q: "Do you melt gold jewellery during purity testing?",
      a: "No. SGC Gold uses non-destructive German XRF karatmeter purity testing right in front of you. Your jewellery is never melted, scraped, or acid-damaged—guaranteeing zero melting weight loss and an accurate digital purity reading in under a minute."
    },
    {
      q: "What documents are required to sell gold for cash in Mohali?",
      a: "Sellers aged 21+ only need simple PAN and Aadhaar KYC verification. If you are using our gold loan release service to settle a pledged bank or NBFC gold loan, please also carry your original pledge receipt."
    },
    {
      q: "Can I sell broken or non-hallmarked gold jewellery?",
      a: "Yes. SGC Gold buys old gold jewellery, broken gold ornaments, damaged rings, chains, and bangles, hallmarked and non-hallmarked gold, as well as gold coins, gold biscuits, gold bars, and scrap gold for instant cash at live market rates."
    }
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F2] dark:bg-[#060608] text-stone-900 dark:text-gray-100 flex flex-col justify-between selection:bg-amber-500/20 selection:text-amber-900 dark:selection:bg-yellow-500/20 dark:selection:text-yellow-400 font-sans transition-colors duration-300">
      
      {/* 1. STICKY SUB-BRAND HEADER */}
      <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 dark:bg-[#060608]/95 backdrop-blur-md border-b border-stone-200 dark:border-yellow-500/10 py-3 sm:py-4 shadow-sm dark:shadow-xl transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
          
          <div className="flex items-center gap-3">
            <button
              onClick={onBackToParent}
              className="flex items-center gap-1.5 bg-amber-500/10 hover:bg-amber-600 hover:text-white dark:bg-yellow-500/10 dark:hover:bg-yellow-500 dark:hover:text-black text-amber-800 dark:text-yellow-500 px-3 py-1.5 rounded transition-all text-[11px] font-bold group cursor-pointer border border-amber-600/25 dark:border-yellow-500/20"
              id="gold-back-to-group"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
              <span>GROUP PORTAL</span>
            </button>
            <div className="relative w-8 h-8 flex items-center justify-center hidden xs:flex shrink-0">
              <img 
                src={sgcLogo} 
                alt="SGC Gold Logo – Cash for Gold & Pledged Gold Release in Sector 70 Mohali" 
                referrerPolicy="no-referrer"
                className="absolute w-10 h-10 max-w-none object-contain" 
              />
            </div>
            <div>
              <div className="flex items-center gap-1 leading-none">
                <span className="font-serif font-black text-sm tracking-wide text-amber-800 dark:text-yellow-500">SGC GOLD</span>
              </div>
              <span className="text-[8px] text-stone-500 dark:text-gray-400 font-sans tracking-[0.18em] leading-none uppercase block mt-0.5">Sector 70 Mohali · Cash for Gold &amp; Pledge Release</span>
            </div>
          </div>

          <div className="hidden lg:flex items-center space-x-6 text-[10px] font-bold tracking-[0.15em] text-stone-700 dark:text-gray-300">
            <a href="#release-guide" onClick={scrollToInfo} className="hover:text-amber-700 dark:hover:text-yellow-500 transition-colors uppercase cursor-pointer no-underline">PLEDGE RELEASE GUIDE</a>
            <a href="#instant-quote" onClick={scrollToCalculator} className="hover:text-amber-700 dark:hover:text-yellow-500 transition-colors uppercase cursor-pointer no-underline">LIVE SURPLUS CALCULATOR</a>
            <a href="#book-slot" onClick={scrollToContact} className="hover:text-amber-700 dark:hover:text-yellow-500 transition-colors uppercase cursor-pointer no-underline">BOOK SLOT</a>
            
            <button
              onClick={handleCopyLandingUrl}
              className="flex items-center gap-1.5 bg-amber-500/10 hover:bg-amber-600 hover:text-white dark:bg-yellow-500/10 dark:hover:bg-yellow-500 dark:hover:text-black text-amber-900 dark:text-gray-200 px-2.5 py-1.5 rounded transition-all text-[9px] font-mono tracking-normal border border-amber-600/25 dark:border-yellow-500/20 cursor-pointer font-bold"
              title="Click to copy direct bookmarkable landing page URL"
              id="gold-copy-header-link"
            >
              <span>URL: /SGC Gold</span>
              {copied ? (
                <span className="text-emerald-700 dark:text-emerald-400 font-bold ml-1">✓ COPIED</span>
              ) : (
                <span className="text-amber-700 dark:text-yellow-500 ml-1">📋</span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle variant="gold" />

            <a
              href="#instant-quote"
              id="get-instant-quote"
              name="get-instant-quote"
              data-track="get-instant-quote"
              aria-label="Get Instant Quote"
              title="Get Instant Gold Valuation & Pledged Loan Quote"
              onClick={(e) => {
                if (typeof window !== 'undefined' && window.dataLayer) {
                  window.dataLayer.push({
                    event: 'get_instant_quote_click',
                    event_category: 'Quote',
                    event_label: 'Header Link',
                    link_url: '#instant-quote',
                    element_id: 'get-instant-quote'
                  });
                }
                setIsLeadModalOpen(true);
                calculatorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className="gtm-instant-quote-link gtm-track-quote bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-stone-950 px-3 py-2 rounded font-bold text-xs tracking-wider uppercase transition-all shadow-[0_2px_15px_rgba(217,119,6,0.28)] flex items-center gap-1.5 border border-amber-400/50 cursor-pointer no-underline"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">GET INSTANT QUOTE</span>
              <span className="sm:hidden">GET QUOTE</span>
            </a>

            <a
              href="tel:+919186376081"
              className="text-xs bg-white dark:bg-[#111322] hover:bg-amber-50 dark:hover:bg-yellow-500/10 text-amber-800 dark:text-yellow-500 hover:text-amber-900 dark:hover:text-yellow-400 px-3 py-2 rounded font-bold tracking-wider transition-all flex items-center gap-1.5 border border-stone-300 dark:border-yellow-500/30 shadow-xs dark:shadow-none"
              id="gold-call-support"
              aria-label="Call SGC Gold at +91 91863 76081"
            >
              <Phone className="w-3.5 h-3.5" />
              <span className="font-mono hidden sm:inline">+91 91863 76081</span>
              <span className="font-mono sm:hidden">CALL</span>
            </a>
          </div>
        </div>
      </header>

      {/* 2. PREMIUM HERO BLOCK */}
      <section className="relative pt-12 pb-20 overflow-hidden bg-gradient-to-b from-[#FAF7F2] via-[#F3EDE2] to-[#FAF7F2] dark:from-[#060608] dark:via-[#0b0c12] dark:to-[#060608] transition-colors duration-300">
        {/* Soft gold backdrop glowing spot */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-amber-400/[0.08] dark:bg-yellow-500/[0.03] rounded-full filter blur-[120px] pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          <div className="lg:col-span-7 space-y-6 text-left">
            <div className="flex flex-wrap gap-2.5 items-center">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-amber-600/25 dark:border-yellow-500/20 bg-amber-500/10 dark:bg-yellow-500/5 text-[9px] font-bold tracking-[0.15em] text-amber-800 dark:text-yellow-500 uppercase">
                🏆 ISO 9001:2015 CERTIFIED TRUSTED GOLD LIQUIDATION AGENTS
              </div>
              <button
                onClick={handleCopyLandingUrl}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-amber-600/30 dark:border-yellow-500/30 bg-white dark:bg-yellow-500/10 hover:bg-amber-50 dark:hover:bg-yellow-500/20 text-[9px] sm:text-[10px] font-mono text-amber-800 dark:text-yellow-500 transition-all cursor-pointer font-semibold shadow-xs hover:border-amber-600 dark:hover:border-yellow-500"
                title="Click to copy direct bookmarkable landing page URL to your clipboard"
                id="gold-hero-copy-url"
              >
                <span>🔗 DIRECT LINK: /SGC Gold</span>
                {copied ? (
                  <span className="text-emerald-700 dark:text-emerald-400 font-sans font-bold">✓ COPIED</span>
                ) : (
                  <span className="text-stone-500 dark:text-gray-400 font-sans">📋 COPY</span>
                )}
              </button>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-black text-stone-900 dark:text-white leading-tight">
              Instant Cash for Gold &amp; <span className="text-amber-700 dark:text-yellow-500 italic font-medium">Pledged Gold Loan Settlement</span> in Mohali, Chandigarh &amp; Zirakpur
            </h1>

            <p className="text-sm sm:text-base text-stone-700 dark:text-gray-300 leading-relaxed font-normal dark:font-light">
              Looking for <strong className="text-stone-900 dark:text-white font-semibold">cash for gold in Mohali, Chandigarh, or Zirakpur</strong>, or need to release pledged gold before rising bank interest eats into your equity? <strong className="text-stone-900 dark:text-white font-semibold">SGC Gold</strong> in Sector 70 Mohali (Jubilee Walk, Near Sohana Sahib Gurudwara) exclusively buys old gold jewellery, broken gold ornaments, coins, bars, and scrap gold, and settles bank and NBFC gold loans at Muthoot, Manappuram, IIFL, SBI, HDFC, and local banks—with free non-destructive German XRF karatmeter purity testing, zero melting weight loss, and instant cash, UPI, IMPS, or RTGS bank transfer.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-stone-300/80 dark:border-yellow-500/10">
              <div className="space-y-1">
                <span className="font-serif text-lg sm:text-xl font-bold text-amber-800 dark:text-yellow-500 block">100% Zero</span>
                <span className="text-[9px] text-stone-600 dark:text-gray-400 uppercase tracking-widest font-sans font-medium dark:font-light">Melting Weight Loss</span>
              </div>
              <div className="space-y-1 border-l border-stone-300/80 dark:border-yellow-500/10 pl-4">
                <span className="font-serif text-lg sm:text-xl font-bold text-amber-800 dark:text-yellow-500 block">Computerized</span>
                <span className="text-[9px] text-stone-600 dark:text-gray-400 uppercase tracking-widest font-sans font-medium dark:font-light">German Assay Scan</span>
              </div>
              <div className="space-y-1 border-l border-stone-300/80 dark:border-yellow-500/10 pl-4">
                <span className="font-serif text-lg sm:text-xl font-bold text-amber-800 dark:text-yellow-500 block">Bank Release</span>
                <span className="text-[9px] text-stone-600 dark:text-gray-400 uppercase tracking-widest font-sans font-medium dark:font-light">Direct Cash Funding</span>
              </div>
              <div className="space-y-1 border-l border-stone-300/80 dark:border-yellow-500/10 pl-4">
                <span className="font-serif text-lg sm:text-xl font-bold text-amber-800 dark:text-yellow-500 block">Spot Payout</span>
                <span className="text-[9px] text-stone-600 dark:text-gray-400 uppercase tracking-widest font-sans font-medium dark:font-light">IMPS / RTGS / Cash</span>
              </div>
            </div>

            <div className="flex gap-3 pt-3 flex-wrap items-center">
              <a
                href="#instant-quote"
                id="hero-get-instant-quote"
                name="get-instant-quote"
                data-track="get-instant-quote"
                aria-label="Get Instant Quote"
                title="Get Instant Quote & Valuation Form"
                onClick={(e) => {
                  if (typeof window !== 'undefined' && window.dataLayer) {
                    window.dataLayer.push({
                      event: 'get_instant_quote_click',
                      event_category: 'Quote',
                      event_label: 'Hero CTA',
                      link_url: '#instant-quote',
                      element_id: 'hero-get-instant-quote'
                    });
                  }
                  setIsLeadModalOpen(true);
                  calculatorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                className="gtm-instant-quote-link gtm-track-quote bg-gradient-to-r from-yellow-500 via-yellow-400 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-stone-950 px-6 py-3.5 rounded font-bold text-xs tracking-widest uppercase transition-all shadow-[0_4px_20px_rgba(217,119,6,0.3)] flex items-center gap-2 cursor-pointer border border-amber-400/50 no-underline"
              >
                <Send className="w-4 h-4" />
                <span>GET INSTANT QUOTE</span>
                <ChevronRight className="w-4 h-4" />
              </a>
              <a
                href="#instant-quote"
                onClick={scrollToCalculator}
                className="border border-amber-600/40 dark:border-yellow-500/30 hover:border-amber-700 dark:hover:border-yellow-500 bg-white dark:bg-yellow-500/5 hover:bg-amber-50 dark:hover:bg-yellow-500/10 text-amber-800 dark:text-yellow-400 px-5 py-3.5 rounded font-bold text-xs tracking-widest uppercase transition-all flex items-center gap-2 cursor-pointer no-underline shadow-xs dark:shadow-none"
                id="hero-open-calculator"
                title="Calculate Gold Loan Surplus Payout"
              >
                <Calculator className="w-4 h-4" />
                <span>SURPLUS ESTIMATOR</span>
              </a>
              <a
                href="#release-guide"
                onClick={scrollToInfo}
                className="border border-stone-300 dark:border-white/10 hover:border-stone-500 dark:hover:border-white/30 bg-white/70 dark:bg-transparent text-stone-700 dark:text-gray-300 px-5 py-3.5 rounded font-bold text-xs tracking-widest uppercase hover:bg-white dark:hover:bg-white/5 transition-all cursor-pointer no-underline"
                id="hero-read-guide"
              >
                RELEASE GUIDE
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 relative flex justify-center">
            <div className="relative w-full max-w-[420px] aspect-[4/5] rounded-xl overflow-hidden border border-stone-300 dark:border-yellow-500/20 shadow-xl dark:shadow-2xl">
              <img
                src={sgcGold}
                alt="SGC Gold Sector 70 Mohali – Cash for Old Gold in Mohali, Chandigarh & Zirakpur with German XRF Purity Testing & Pledged Gold Release"
                referrerPolicy="no-referrer"
                fetchPriority="high"
                decoding="async"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/20 to-transparent flex flex-col justify-end p-6">
                <div className="bg-stone-950/85 dark:bg-[#0c0d16]/90 backdrop-blur-md p-4 rounded border border-yellow-500/25">
                  <span className="text-[9px] text-yellow-400 font-bold tracking-widest uppercase block">SECTOR 70 MOHALI · JUBILEE WALK</span>
                  <h3 className="font-serif text-base font-bold text-white leading-tight mt-1">SGC Gold Valuation &amp; Pledge Release Desk</h3>
                  <p className="text-[10px] text-gray-300 font-sans mt-1 leading-normal">Office No. 412, 4th Floor, Jubilee Walk, Near Sohana Sahib Gurudwara, Sector 70, Mohali — Serving Mohali, Chandigarh, Zirakpur, Kharar &amp; Panchkula.</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* LIVE BULLION SPOT TICKER BANNER */}
      <div className="bg-white/95 dark:bg-[#0b0c16]/95 border-y border-amber-600/20 dark:border-yellow-500/20 py-3 px-4 sticky top-[61px] sm:top-[69px] z-30 shadow-sm dark:shadow-xl backdrop-blur-md transition-colors duration-300">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600 dark:bg-emerald-500"></span>
            </span>
            <span className="font-bold text-stone-900 dark:text-white uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <span>LIVE BULLION RATES:</span>
              <span className="text-[10px] text-stone-500 dark:text-gray-400 font-mono hidden sm:inline">({ratesLastUpdated})</span>
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto py-1 font-mono text-[11px] sm:text-xs">
            <div className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#FAF7F2] dark:bg-black/40 border border-stone-200 dark:border-white/5 whitespace-nowrap">
              <span className="text-stone-500 dark:text-gray-400">24K:</span>
              <span className="text-amber-800 dark:text-yellow-400 font-bold">₹{(liveRates?.['24K'] || GOLD_RATES['24K']).toLocaleString('en-IN')}/g</span>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-50 dark:bg-yellow-500/10 border border-amber-500/35 dark:border-yellow-500/30 whitespace-nowrap">
              <span className="text-amber-800 dark:text-yellow-400 font-bold">22K (Hallmark):</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-black">₹{(liveRates?.['22K'] || GOLD_RATES['22K']).toLocaleString('en-IN')}/g</span>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#FAF7F2] dark:bg-black/40 border border-stone-200 dark:border-white/5 whitespace-nowrap hidden md:flex">
              <span className="text-stone-500 dark:text-gray-400">18K:</span>
              <span className="text-amber-800 dark:text-yellow-400 font-bold">₹{(liveRates?.['18K'] || GOLD_RATES['18K']).toLocaleString('en-IN')}/g</span>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#FAF7F2] dark:bg-black/40 border border-stone-200 dark:border-white/5 whitespace-nowrap hidden lg:flex">
              <span className="text-stone-500 dark:text-gray-400">14K:</span>
              <span className="text-amber-800 dark:text-yellow-400 font-bold">₹{(liveRates?.['14K'] || GOLD_RATES['14K']).toLocaleString('en-IN')}/g</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="#instant-quote"
              onClick={scrollToCalculator}
              className="bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-stone-950 px-3 py-1 rounded text-[10px] font-bold uppercase tracking-wider transition-colors flex items-center gap-1 cursor-pointer no-underline"
              title="Jump to live surplus calculator"
            >
              <Calculator className="w-3 h-3" />
              <span>CALCULATE VALUE</span>
            </a>
          </div>
        </div>
      </div>

      {/* 3. CORE EXPLANATION: HOW TO RELEASE PLEDGED GOLD (JEWEL HOUSE STYLE) */}
      <section id="release-guide" ref={infoRef} className="py-20 bg-[#F3EDE2] dark:bg-[#0a0a0f] border-y border-stone-200 dark:border-white/5 text-left scroll-mt-20 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center space-y-2 mb-16">
            <span className="text-amber-700 dark:text-yellow-500 text-xs font-bold tracking-[0.25em] uppercase">BANK &amp; NBFC GOLD LOAN RELEASE SERVICE</span>
            <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-black text-stone-900 dark:text-white">Release Pledged Gold &amp; Settle Bank / NBFC Gold Loans Instantly</h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-gray-400 max-w-2xl mx-auto font-normal dark:font-light">
              Need to release pledged gold in Mohali, release pledged gold in Chandigarh, or release pledged gold in Zirakpur? SGC Gold handles same-day bank gold loan settlement at Muthoot, Manappuram, IIFL, SBI, HDFC, and local banks so you can sell pledged gold transparently and take home maximum cash surplus.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="bg-white dark:bg-[#10111a] p-6 rounded-lg border border-stone-200 dark:border-yellow-500/5 hover:border-amber-500/40 dark:hover:border-yellow-500/15 shadow-sm dark:shadow-none transition-all space-y-4">
              <div className="w-12 h-12 rounded bg-amber-500/10 border border-amber-600/20 dark:border-yellow-500/20 flex items-center justify-center text-amber-700 dark:text-yellow-500">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-lg font-bold text-amber-800 dark:text-yellow-400">Step 1: Free Gold Valuation &amp; Loan Check</h3>
              <p className="text-xs text-stone-600 dark:text-gray-300 leading-relaxed font-normal dark:font-light">
                Visit SGC Gold at Office No. 412, 4th Floor, Jubilee Walk, Sector 70, Mohali, or submit our online surplus estimator with your pledge ticket. We calculate your live market gold rate (24K, 22K, 18K) and estimated net payout upfront with zero hidden deductions.
              </p>
            </div>

            <div className="bg-white dark:bg-[#10111a] p-6 rounded-lg border border-stone-200 dark:border-yellow-500/5 hover:border-amber-500/40 dark:hover:border-yellow-500/15 shadow-sm dark:shadow-none transition-all space-y-4">
              <div className="w-12 h-12 rounded bg-amber-500/10 border border-amber-600/20 dark:border-yellow-500/20 flex items-center justify-center text-amber-700 dark:text-yellow-500">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-lg font-bold text-amber-800 dark:text-yellow-400">Step 2: Direct Bank / NBFC Loan Settlement</h3>
              <p className="text-xs text-stone-600 dark:text-gray-300 leading-relaxed font-normal dark:font-light">
                Our verified executive accompanies you to your branch (Muthoot, Manappuram, IIFL, SBI, HDFC, or local banks across Mohali, Chandigarh, and Zirakpur), settles your outstanding gold loan directly, and releases your ornaments safely in your presence.
              </p>
            </div>

            <div className="bg-white dark:bg-[#10111a] p-6 rounded-lg border border-stone-200 dark:border-yellow-500/5 hover:border-amber-500/40 dark:hover:border-yellow-500/15 shadow-sm dark:shadow-none transition-all space-y-4">
              <div className="w-12 h-12 rounded bg-amber-500/10 border border-amber-600/20 dark:border-yellow-500/20 flex items-center justify-center text-amber-700 dark:text-yellow-500">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-lg font-bold text-amber-800 dark:text-yellow-400">Step 3: XRF Purity Check &amp; Instant Payout</h3>
              <p className="text-xs text-stone-600 dark:text-gray-300 leading-relaxed font-normal dark:font-light">
                Back at our Sector 70 Mohali desk, we perform a non-destructive German XRF karatmeter purity test in front of you, deduct only the cleared loan amount and flat transparent service fee, and pay the balance via instant cash, UPI, IMPS, or RTGS same-day bank transfer.
              </p>
            </div>
          </div>

          {/* SGC Spectrometer Advantage vs Local Jewelers */}
          <div className="mt-16 bg-white dark:bg-gradient-to-r dark:from-[#0d0d16] dark:to-[#0c0d15] border border-stone-200 dark:border-yellow-500/15 rounded-2xl p-6 sm:p-8 shadow-sm dark:shadow-none grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-1.5 text-amber-800 dark:text-yellow-500 text-xs font-bold tracking-wider uppercase bg-amber-500/10 px-2.5 py-1 rounded">
                <Sparkles className="w-3.5 h-3.5" />
                <span>German XRF Karatmeter vs Acid Testing</span>
              </div>
              <h2 className="font-serif text-xl sm:text-2xl lg:text-3xl font-black text-stone-900 dark:text-white leading-tight">100% Transparent German XRF Gold Purity Testing (Zero Melting)</h2>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-gray-300 leading-relaxed font-normal dark:font-light">
                Traditional local shops often scratch jewellery with nitric acid or melt ornaments before making an offer—causing irreversible damage and 5% to 15% melting losses.
              </p>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-gray-300 leading-relaxed font-normal dark:font-light">
                At <strong className="text-stone-900 dark:text-white">SGC Gold</strong>, every free gold valuation uses computerized <strong className="text-stone-900 dark:text-white">German XRF karatmeter purity testing</strong>. This non-destructive purity check causes <strong className="text-stone-900 dark:text-white">zero melting weight loss</strong>, preserves your ornaments completely, and displays exact 24K, 22K, or 18K purity right in front of your eyes in 60 seconds.
              </p>
            </div>
            <div className="lg:col-span-5 grid grid-cols-1 gap-3 font-sans">
              <div className="bg-[#FAF7F2] dark:bg-[#06060a] p-4 rounded border border-emerald-600/20 dark:border-emerald-500/10 flex gap-3">
                <Check className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-xs font-bold text-stone-900 dark:text-white uppercase tracking-wider">SGC Gold German XRF Karatmeter</h3>
                  <p className="text-[11px] text-stone-600 dark:text-gray-400 mt-0.5">Non-destructive purity check, zero melting weight loss, free gold valuation in 60 seconds with zero hidden deductions.</p>
                </div>
              </div>
              <div className="bg-[#FAF7F2] dark:bg-[#06060a] p-4 rounded border border-red-600/20 dark:border-red-500/10 flex gap-3">
                <span className="text-red-600 dark:text-red-500 text-sm font-bold shrink-0 mt-0.5">✕</span>
                <div>
                  <h3 className="text-xs font-bold text-stone-900 dark:text-white uppercase tracking-wider">Traditional Acid / Melting Checks</h3>
                  <p className="text-[11px] text-stone-600 dark:text-gray-400 mt-0.5">Damages gold jewellery, causes 5% to 15% arbitrary melting deductions, and undervalues old or broken gold.</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 4. INTERACTIVE BANK RELEASE & SURPLUS ESTIMATOR (JEWEL HOUSE STYLE) */}
      <section 
        id="instant-quote" 
        ref={calculatorRef} 
        className="py-20 bg-[#FAF7F2] dark:bg-[#060608] text-left scroll-mt-20 relative transition-colors duration-300"
      >
        {/* Deep Link Anchor Targets for Google Ads */}
        <span id="quote" className="absolute -top-24 left-0 pointer-events-none" />
        <span id="get-instant-quote" className="absolute -top-24 left-0 pointer-events-none" />
        <span id="lead-form" className="absolute -top-24 left-0 pointer-events-none" />
        <span id="calculator" className="absolute -top-24 left-0 pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            <div className="lg:col-span-5 space-y-5">
              <span className="text-xs text-amber-700 dark:text-yellow-500 tracking-[0.25em] font-bold block uppercase">FREE LIVE GOLD VALUATION CALCULATOR</span>
              <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-black text-stone-900 dark:text-white leading-tight">Trusted Old Gold Buyer in Sector 70 Mohali &amp; Tricity</h2>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-gray-300 leading-relaxed font-normal dark:font-light">
                Whether you want to sell gold in Mohali, sell gold in Chandigarh, or sell gold in Zirakpur, SGC Gold is your trusted old gold buyer and second hand gold jewellery buyer for instant cash against gold. Calculate your live 24K, 22K, or 18K payout or pledged bank loan release surplus below—settled with simple PAN &amp; Aadhaar KYC and zero hidden deductions.
              </p>

              <div className="p-4 rounded-xl bg-white dark:bg-[#0f121d] border border-stone-200 dark:border-yellow-500/20 shadow-sm dark:shadow-none text-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="font-bold flex items-center gap-1.5 text-amber-800 dark:text-yellow-400">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600 dark:bg-emerald-500"></span>
                    </span>
                    Live Market Spot Rates (INR/Gram):
                  </p>
                  <button
                    type="button"
                    onClick={refreshRates}
                    disabled={isRatesLoading}
                    className="text-[10px] text-amber-700 hover:text-amber-900 dark:text-yellow-500/80 dark:hover:text-yellow-400 flex items-center gap-1 font-mono transition-colors cursor-pointer"
                    title="Fetch latest spot rates"
                  >
                    <Sliders className={`w-2.5 h-2.5 ${isRatesLoading ? 'animate-spin' : ''}`} />
                    <span>{isRatesLoading ? 'Syncing...' : 'Sync Feed'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px] text-stone-700 dark:text-gray-300">
                  <div className="bg-[#FAF7F2] dark:bg-black/30 p-2 rounded border border-stone-200 dark:border-white/5">
                    <span className="text-stone-500 dark:text-gray-400 block text-[9px] uppercase">24K Pure Gold</span>
                    <span className="text-amber-800 dark:text-yellow-400 font-bold text-xs">₹{(liveRates?.['24K'] || GOLD_RATES['24K']).toLocaleString('en-IN')}/g</span>
                  </div>
                  <div className="bg-amber-50 dark:bg-yellow-500/10 p-2 rounded border border-amber-500/35 dark:border-yellow-500/20">
                    <span className="text-amber-900 dark:text-yellow-300 block text-[9px] uppercase font-bold">22K Hallmark Jewelry</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-black text-xs">₹{(liveRates?.['22K'] || GOLD_RATES['22K']).toLocaleString('en-IN')}/g</span>
                  </div>
                  <div className="bg-[#FAF7F2] dark:bg-black/30 p-2 rounded border border-stone-200 dark:border-white/5">
                    <span className="text-stone-500 dark:text-gray-400 block text-[9px] uppercase">18K Jewelry Gold</span>
                    <span className="text-amber-800 dark:text-yellow-400 font-bold text-xs">₹{(liveRates?.['18K'] || GOLD_RATES['18K']).toLocaleString('en-IN')}/g</span>
                  </div>
                  <div className="bg-[#FAF7F2] dark:bg-black/30 p-2 rounded border border-stone-200 dark:border-white/5">
                    <span className="text-stone-500 dark:text-gray-400 block text-[9px] uppercase">14K White/Rose Gold</span>
                    <span className="text-amber-800 dark:text-yellow-400 font-bold text-xs">₹{(liveRates?.['14K'] || GOLD_RATES['14K']).toLocaleString('en-IN')}/g</span>
                  </div>
                </div>
                <div className="flex justify-between items-center text-[10px] text-stone-500 dark:text-gray-500 font-mono pt-1">
                  <span>Feed: Global Spot + MCX Benchmark</span>
                  <span className="text-emerald-700 dark:text-emerald-400">● {ratesLastUpdated}</span>
                </div>
              </div>

              <div className="border-t border-stone-200 dark:border-yellow-500/10 pt-4 space-y-3">
                <h4 className="text-xs font-bold uppercase text-stone-900 dark:text-white tracking-wider flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-amber-700 dark:text-yellow-500" /> Required Documents (21+ Years):
                </h4>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-stone-600 dark:text-gray-400">
                  <li className="flex items-center gap-1.5">✓ Aadhaar Card</li>
                  <li className="flex items-center gap-1.5">✓ PAN Card</li>
                  <li className="flex items-center gap-1.5">✓ Original Jewelry Invoice</li>
                  <li className="flex items-center gap-1.5">✓ Pledge Ticket (if Pledged)</li>
                </ul>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white dark:bg-[#0b0c14] border border-stone-200 dark:border-yellow-500/15 p-6 sm:p-8 rounded-xl shadow-lg dark:shadow-2xl relative">
              {/* Live Status Header inside Calculator Form */}
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-stone-200 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600 dark:bg-emerald-500"></span>
                  </span>
                  <span className="text-[11px] font-mono tracking-wider text-emerald-700 dark:text-emerald-400 uppercase font-bold">
                    Live Market Rate Synced
                  </span>
                  <span className="text-[10px] text-stone-500 dark:text-gray-500 font-mono hidden sm:inline">
                    ({ratesLastUpdated})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={refreshRates}
                  disabled={isRatesLoading}
                  className="text-[10px] font-mono text-stone-600 dark:text-gray-400 hover:text-amber-800 dark:hover:text-yellow-400 flex items-center gap-1.5 transition-colors cursor-pointer py-1 px-2.5 rounded bg-stone-100 hover:bg-stone-200 dark:bg-white/5 dark:hover:bg-white/10"
                  title="Refresh live market price"
                >
                  <Sliders className={`w-3 h-3 ${isRatesLoading ? 'animate-spin text-amber-700 dark:text-yellow-400' : ''}`} />
                  <span>{isRatesLoading ? 'Fetching...' : 'Refresh API'}</span>
                </button>
              </div>

              <form onSubmit={handleCalculateSubmit} className="space-y-6">
                
                {/* Weight Input */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <label className="text-stone-700 dark:text-gray-300 font-semibold uppercase tracking-wider">Ornaments weight (Grams)</label>
                    <span className="font-mono text-xs text-amber-900 dark:text-yellow-400 bg-amber-100 dark:bg-yellow-500/10 px-3 py-1 font-bold rounded">
                      {goldWeight} g
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setGoldWeight(w => Math.max(1, w - 5))}
                      className="w-10 h-10 rounded bg-[#FAF7F2] dark:bg-[#131521] border border-stone-300 dark:border-white/5 hover:border-amber-600 dark:hover:border-yellow-500/50 hover:bg-amber-500 hover:text-stone-950 flex items-center justify-center font-bold text-stone-800 dark:text-white transition-all cursor-pointer"
                    >
                      -5g
                    </button>
                    <input
                      type="range"
                      min="1"
                      max="300"
                      value={goldWeight}
                      onChange={(e) => setGoldWeight(Number(e.target.value))}
                      className="flex-1 accent-amber-600 dark:accent-yellow-500 cursor-pointer h-1.5 bg-stone-200 dark:bg-[#171a2e] rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => setGoldWeight(w => Math.min(500, w + 5))}
                      className="w-10 h-10 rounded bg-[#FAF7F2] dark:bg-[#131521] border border-stone-300 dark:border-white/5 hover:border-amber-600 dark:hover:border-yellow-500/50 hover:bg-amber-500 hover:text-stone-950 flex items-center justify-center font-bold text-stone-800 dark:text-white transition-all cursor-pointer"
                    >
                      +5g
                    </button>
                  </div>
                </div>

                {/* Carat Option with Live Price Badges */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-xs text-stone-700 dark:text-gray-300 font-semibold uppercase block">Select Gold Purity</label>
                    <span className="text-[10px] text-amber-800 dark:text-yellow-500 font-mono">
                      Current: {goldPurity} @ ₹{(liveRates?.[goldPurity] || GOLD_RATES[goldPurity]).toLocaleString('en-IN')}/g
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {Object.keys(GOLD_RATES).map((carat) => {
                      const caratRate = liveRates?.[carat] || GOLD_RATES[carat];
                      return (
                        <button
                          type="button"
                          key={carat}
                          onClick={() => setGoldPurity(carat)}
                          className={`py-2 px-1 rounded-lg text-center border transition-all cursor-pointer ${
                            goldPurity === carat
                              ? 'bg-gradient-to-r from-yellow-500 to-amber-500 border-amber-500 text-stone-950 shadow-md shadow-amber-500/20'
                              : 'bg-[#FAF7F2] dark:bg-[#131521] border-stone-200 dark:border-yellow-500/10 hover:border-amber-500/50 dark:hover:border-yellow-500/30 text-stone-800 dark:text-gray-300 hover:text-amber-800 dark:hover:text-yellow-400'
                          }`}
                        >
                          <span className="block text-xs font-bold">{carat}</span>
                          <span className={`block text-[10px] font-mono mt-0.5 ${goldPurity === carat ? 'text-stone-950 font-extrabold' : 'text-emerald-700 dark:text-emerald-400 font-semibold'}`}>
                            ₹{caratRate ? caratRate.toLocaleString('en-IN') : '...'}/g
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Is Pledged Toggle */}
                <div className="bg-[#FAF7F2] dark:bg-[#121320] p-4 rounded border border-stone-200 dark:border-white/5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <label className="text-xs text-stone-900 dark:text-white font-bold uppercase tracking-wider block">Is this gold pledged at a bank?</label>
                      <span className="text-[10px] text-stone-500 dark:text-gray-400 block">Select if locked at Muthoot, Manappuram, or local bank</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={isPledged} 
                        onChange={(e) => {
                          setIsPledged(e.target.checked);
                          if (!e.target.checked) setLoanAmount('');
                        }} 
                        className="sr-only peer" 
                      />
                      <div className="w-9 h-5 bg-stone-300 dark:bg-[#1e2030] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white dark:after:bg-gray-300 after:border-stone-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500 dark:peer-checked:bg-yellow-500 peer-checked:after:bg-stone-950 peer-checked:after:border-stone-950"></div>
                    </label>
                  </div>

                  {isPledged && (
                    <div className="space-y-1.5 animate-fadeIn">
                      <label className="text-[11px] text-amber-800 dark:text-yellow-500 uppercase font-bold tracking-wider block">Outstanding Bank Loan Amount (₹)</label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-2.5 text-stone-500 dark:text-gray-400 text-xs font-mono font-bold">₹</span>
                        <input
                          type="number"
                          placeholder="e.g. 50000"
                          value={loanAmount}
                          onChange={(e) => setLoanAmount(e.target.value)}
                          className="w-full bg-white dark:bg-[#171a2a] border border-stone-300 dark:border-[#2d3148] focus:border-amber-600 dark:focus:border-yellow-500/50 rounded p-2.5 pl-7 text-xs outline-none text-stone-900 dark:text-white transition-colors"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Calculation breakdown */}
                <div className="bg-[#F3EDE2] dark:bg-[#07080f] rounded-lg p-5 space-y-3 font-sans text-xs sm:text-sm text-stone-600 dark:text-gray-400 border border-stone-200 dark:border-white/5">
                  <div className="flex justify-between">
                    <span>Rate Per Gram ({goldPurity})</span>
                    <span className="font-mono text-stone-900 dark:text-gray-200 font-semibold">₹{goldCalculation.ratePerGram.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Gold Market Value ({goldWeight}g)</span>
                    <span className="font-mono text-stone-900 dark:text-gray-200 font-semibold">₹{goldCalculation.marketValue.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>SGC Service Fee ({serviceChargePercent}%)</span>
                    <span className="font-mono text-red-600 dark:text-red-400">- ₹{goldCalculation.serviceCharge.toLocaleString('en-IN')}</span>
                  </div>

                  {isPledged && goldCalculation.loanDeduction > 0 && (
                    <div className="flex justify-between border-t border-dashed border-stone-300 dark:border-white/10 pt-2 text-red-600 dark:text-red-400">
                      <span>Cleared Bank Loan (Outstanding)</span>
                      <span className="font-mono">- ₹{goldCalculation.loanDeduction.toLocaleString('en-IN')}</span>
                    </div>
                  )}

                  {isPledged && goldCalculation.netSurplus < 0 ? (
                    <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 p-3 rounded text-red-700 dark:text-red-400 text-xs flex gap-2 items-center mt-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <p>Warning: Outstanding bank loan dues exceed the estimated gold market value. Please contact us to inspect possibilities.</p>
                    </div>
                  ) : (
                    <div className="border-t border-amber-600/25 dark:border-yellow-500/20 pt-3 flex justify-between items-center text-sm font-bold mt-2">
                      <span className="text-amber-800 dark:text-yellow-500 uppercase tracking-wider text-xs">
                        {isPledged ? 'Your Net Profit Surplus' : 'Estimated Cash Payout'}
                      </span>
                      <span className="font-mono text-lg text-emerald-700 dark:text-emerald-400">
                        ₹{Math.round(isPledged ? goldCalculation.netSurplus : goldCalculation.payoutBeforeLoan).toLocaleString('en-IN')}
                      </span>
                    </div>
                  )}
                </div>

                {/* Proceed Button */}
                <button
                  type="submit"
                  disabled={isPledged && goldCalculation.netSurplus < 0}
                  className="w-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 disabled:opacity-40 text-stone-950 py-4 rounded font-bold text-xs tracking-widest uppercase transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_4px_20px_rgba(217,119,6,0.25)]"
                  id="gold-calculate-submit"
                >
                  <Send className="w-4 h-4" />
                  <span>DISPATCH CUSTOM ESTIMATE QUOTE</span>
                  <ChevronRight className="w-4 h-4" />
                </button>

              </form>
            </div>

          </div>
        </div>
      </section>

      {/* 5. EDITORIAL APPRAISAL CHECKLIST SECTION */}
      <section className="py-20 bg-[#F3EDE2] dark:bg-[#0b0c14] text-stone-900 dark:text-gray-100 border-y border-stone-200 dark:border-white/5 relative text-left transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Column: Image with soft drop shadow */}
            <div className="lg:col-span-5">
              <div className="relative aspect-[1.1] rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(112,98,82,0.18)] dark:shadow-2xl border border-[#e5d9c9] dark:border-yellow-500/20">
                <img
                  src={elderlyLadyGold}
                  alt="Sell Old Gold Jewellery & Broken Gold Ornaments for Instant Cash at SGC Gold Sector 70 Mohali with German XRF Purity Testing"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Right Column: Detailed checklists */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-3">
                <span className="text-amber-800 dark:text-yellow-500 text-xs font-bold tracking-[0.25em] block uppercase">WHAT SGC GOLD BUYS FOR INSTANT CASH</span>
                <h2 className="font-serif text-3xl sm:text-4xl font-black text-stone-900 dark:text-white tracking-tight leading-tight">
                  Sell Old Gold Jewellery, Broken Gold, Coins &amp; Bars for Instant Cash
                </h2>
                <p className="text-sm text-stone-700 dark:text-gray-300 leading-relaxed font-normal dark:font-light">
                  SGC Gold exclusively buys gold and settles pledged gold loans—we do not sell retail jewellery. Searching for cash for gold near me or reliable old gold buyers in Mohali and Chandigarh? Bring any of the following items for a free gold valuation and same-day bank transfer:
                </p>
              </div>

              <ul className="space-y-3.5">
                {[
                  { title: "Old Gold Jewellery & Second Hand Ornaments", desc: "Sell old gold jewellery, family heirlooms, bridal sets, necklaces, earrings, and second hand gold ornaments at today's live 24K, 22K, and 18K market gold rate." },
                  { title: "Broken Gold, Damaged Rings, Chains & Bangles", desc: "We buy broken gold ornaments, damaged rings, chains, bangles, tangled pieces, and scrap gold with zero melting weight loss during German XRF purity testing." },
                  { title: "Hallmarked & Non-Hallmarked Gold", desc: "Whether BIS hallmarked or old non-hallmarked jewellery without a bill, our non-destructive German XRF karatmeter verifies exact karat purity in front of you." },
                  { title: "Gold Coins, Gold Biscuits, Gold Bars & Scrap Gold", desc: "Instant cash, UPI, IMPS, or RTGS same-day bank transfer for 24K gold coins, minted gold biscuits, bullion gold bars, and scrap gold with simple PAN & Aadhaar KYC." }
                ].map((item, index) => (
                  <li key={index} className="flex gap-3">
                    <div className="flex items-center justify-center w-5 h-5 rounded-full border border-amber-600/40 dark:border-yellow-500/35 shrink-0 bg-amber-500/15 mt-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-700 dark:bg-yellow-400"></div>
                    </div>
                    <div>
                      <h3 className="text-stone-900 dark:text-white text-xs font-bold uppercase tracking-wider">{item.title}</h3>
                      <p className="text-stone-700 dark:text-gray-400 text-xs leading-relaxed font-normal mt-0.5">{item.desc}</p>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Live Indian Standard Market Price Box */}
              <div className="bg-white dark:bg-[#111322] border border-[#e5d9c9] dark:border-yellow-500/20 rounded-xl overflow-hidden shadow-lg max-w-xl">
                <div className="bg-gradient-to-r from-amber-500 to-yellow-500 px-6 py-3.5 text-center">
                  <h4 className="text-stone-950 font-serif text-xs sm:text-sm font-black tracking-wide leading-none uppercase">
                    SGC Spot Reference rates
                  </h4>
                </div>
                <div className="grid grid-cols-3 divide-x divide-stone-200 dark:divide-yellow-500/15 text-center bg-white dark:bg-[#111322] font-sans text-xs">
                  <div className="p-4">
                    <span className="text-stone-500 dark:text-gray-400 font-bold block">24K Pure Gold</span>
                    <span className="text-stone-950 dark:text-yellow-400 text-sm sm:text-base font-mono font-black mt-1 block">
                      ₹{(liveRates?.['24K'] || GOLD_RATES['24K']).toLocaleString('en-IN')}/g
                    </span>
                  </div>
                  <div className="p-4">
                    <span className="text-stone-500 dark:text-gray-400 font-bold block">22K Jewelry</span>
                    <span className="text-stone-950 dark:text-emerald-400 text-sm sm:text-base font-mono font-black mt-1 block">
                      ₹{(liveRates?.['22K'] || GOLD_RATES['22K']).toLocaleString('en-IN')}/g
                    </span>
                  </div>
                  <div className="p-4">
                    <span className="text-stone-500 dark:text-gray-400 font-bold block">18K Standard</span>
                    <span className="text-stone-950 dark:text-yellow-400 text-sm sm:text-base font-mono font-black mt-1 block">
                      ₹{(liveRates?.['18K'] || GOLD_RATES['18K']).toLocaleString('en-IN')}/g
                    </span>
                  </div>
                </div>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* 6. APPOINTMENT SLOT BOOKING FORM */}
      <section id="book-slot" ref={contactRef} className="py-20 bg-[#FAF7F2] dark:bg-[#0b0b12] text-left border-t border-stone-200 dark:border-white/5 scroll-mt-20 transition-colors duration-300">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center space-y-3 mb-10">
            <span className="text-xs text-amber-700 dark:text-yellow-500 font-bold uppercase tracking-[0.2em]">SECTOR 70 MOHALI · TRICITY GOLD DESK</span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white">Cash for Gold Near You: Mohali, Chandigarh, Zirakpur, Kharar &amp; Panchkula</h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-gray-400 max-w-2xl mx-auto font-normal dark:font-light leading-relaxed">
              Searching for <strong className="text-stone-800 dark:text-gray-200">sell gold near me</strong> or <strong className="text-stone-800 dark:text-gray-200">cash for gold near me</strong>? Visit <strong className="text-stone-800 dark:text-gray-200">SGC Gold</strong> in Sahibzada Ajit Singh Nagar (160071)—conveniently located for visitors from Sector 70 Mohali, Chandigarh, Zirakpur, Kharar, and Panchkula. Book a private XRF valuation slot or bank gold loan release visit below.
            </p>
            <div className="inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-2 text-xs text-stone-700 dark:text-gray-300">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-700 dark:text-yellow-500 shrink-0" />
                <span>Office No. 412, 4th Floor, Jubilee Walk, Near Sohana Sahib Gurudwara, Sector 70, Mohali, Chandigarh - 160071</span>
              </span>
              <a
                href="tel:+919186376081"
                className="inline-flex items-center gap-1.5 font-mono font-bold text-amber-800 dark:text-yellow-400 hover:underline"
              >
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <span>+91 91863 76081</span>
              </a>
            </div>
          </div>

          <div className="bg-white dark:bg-[#060608] border border-stone-200 dark:border-yellow-500/15 rounded-2xl p-6 sm:p-8 shadow-lg dark:shadow-xl">
            <form onSubmit={handleFormSubmit} className="space-y-4">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-stone-600 dark:text-gray-400 uppercase font-bold tracking-wider">Your Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#FAF7F2] dark:bg-[#111322] border border-stone-300 dark:border-white/5 focus:border-amber-600 dark:focus:border-yellow-500/50 rounded p-3 text-xs outline-none text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-gray-500 transition-colors"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-stone-600 dark:text-gray-400 uppercase font-bold tracking-wider">Phone / WhatsApp Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. +91 9906XXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-[#FAF7F2] dark:bg-[#111322] border border-stone-300 dark:border-white/5 focus:border-amber-600 dark:focus:border-yellow-500/50 rounded p-3 text-xs outline-none text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-gray-500 transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-stone-600 dark:text-gray-400 uppercase font-bold tracking-wider">Remarks / Loan Outstanding Details</label>
                <textarea
                  rows={4}
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  placeholder="e.g. I have 45g of gold pledged at Muthoot with 1.2L loan outstanding, please guide me on releasing it and payout surplus."
                  className="w-full bg-[#FAF7F2] dark:bg-[#111322] border border-stone-300 dark:border-white/5 focus:border-amber-600 dark:focus:border-yellow-500/50 rounded p-3 text-xs outline-none text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-gray-500 transition-colors resize-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-2">
                <span className="text-[10px] text-stone-500 dark:text-gray-500 text-center sm:text-left">🔒 Encryption active. We never share customer gold ownership details with third parties.</span>
                
                <button
                  type="submit"
                  disabled={isSubmitting || submitSuccess}
                  className="w-full sm:w-auto bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 disabled:opacity-40 text-stone-950 px-6 py-3 rounded font-bold text-xs tracking-widest uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  id="gold-form-submit"
                >
                  {isSubmitting ? (
                    <span>TRANSMITTING...</span>
                  ) : submitSuccess ? (
                    <span className="flex items-center gap-1"><Check className="w-4 h-4 text-green-900" /> OPENING WHATSAPP...</span>
                  ) : (
                    <span className="flex items-center gap-1.5"><Send className="w-3.5 h-3.5" /> SECURE RESERVATION</span>
                  )}
                </button>
              </div>

            </form>
          </div>

        </div>
      </section>

      {/* 7. DETAILED FAQS SECTION (JEWEL HOUSE STYLE) */}
      <section className="py-20 bg-[#F3EDE2] dark:bg-[#060608] text-left border-t border-stone-200 dark:border-white/5 transition-colors duration-300">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center space-y-2 mb-12">
            <HelpCircle className="w-8 h-8 text-amber-700 dark:text-yellow-500 mx-auto" />
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white">Frequently Asked Questions About Selling Gold &amp; Releasing Pledged Gold in Mohali</h2>
            <p className="text-xs text-stone-600 dark:text-gray-400 font-normal dark:font-light">Clear answers on cash for gold in Mohali, Chandigarh &amp; Zirakpur, German XRF testing, and bank gold loan settlement.</p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div 
                  key={index} 
                  className="border border-stone-200 dark:border-[#1f2030] bg-white dark:bg-[#0c0d16] rounded-xl overflow-hidden transition-all duration-300 shadow-xs dark:shadow-none"
                >
                  <h3 className="m-0">
                    <button
                      type="button"
                      onClick={() => toggleFaq(index)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between p-4 sm:p-5 text-left text-stone-900 dark:text-white font-serif font-bold text-sm sm:text-base hover:bg-amber-50/70 dark:hover:bg-yellow-500/5 transition-colors cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown className={`w-4 h-4 text-amber-700 dark:text-yellow-500 transition-transform duration-300 shrink-0 ml-4 ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                  </h3>
                  {isOpen && (
                    <div className="p-4 sm:p-5 border-t border-stone-200 dark:border-[#1f2030] bg-[#FAF7F2] dark:bg-[#07080f] text-xs sm:text-sm text-stone-700 dark:text-gray-300 leading-relaxed font-normal dark:font-light animate-slideDown">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* GOOGLE ADS SITELINK SECTION 1: FREE GERMAN XRF GOLD PURITY TESTING */}
      <section
        id="xrf-purity-test"
        className="py-12 sm:py-14 bg-[#FAF7F2] dark:bg-[#0b0b12] text-left border-t border-stone-200 dark:border-white/5 scroll-mt-24 transition-colors duration-300"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white dark:bg-[#0c0d16] border border-stone-200 dark:border-yellow-500/15 rounded-2xl p-6 sm:p-8 shadow-sm dark:shadow-none">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="space-y-2.5 max-w-2xl">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-700 dark:text-yellow-500">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>SGC GOLD · NON-DESTRUCTIVE ASSAY</span>
                </span>
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 dark:text-white">
                  Free German XRF Gold Purity Testing
                </h2>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-gray-300 leading-relaxed">
                  Every piece of gold you bring to <strong className="text-stone-900 dark:text-white">SGC Gold</strong> is tested live right in front of you using our advanced non-destructive German XRF karatmeter. Check exact karat purity in minutes across Mohali, Chandigarh, and Zirakpur with complete peace of mind.
                </p>
              </div>
              <div className="shrink-0">
                <a
                  href="tel:+919186376081"
                  onClick={() => trackSitelinkCallClick('xrf-purity-test', 'Call Now - XRF Purity Test')}
                  className="inline-flex items-center justify-center gap-2 w-full sm:w-auto bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-stone-950 px-5 py-3 rounded-xl font-bold text-xs tracking-wider uppercase transition-all shadow-sm no-underline"
                >
                  <Phone className="w-4 h-4 shrink-0" />
                  <span>Call Now</span>
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-5 border-t border-stone-200/80 dark:border-white/10">
              {[
                { title: 'Zero Melting', desc: 'Your ornaments stay 100% intact with no cutting, acid, or fire.' },
                { title: 'Zero Weight Loss', desc: 'Digital scale + XRF testing ensures not a single milligram is lost.' },
                { title: '100% Transparent Report', desc: 'View live purity readings on screen right in front of your eyes.' },
                { title: 'Zero Obligation to Sell', desc: 'Free purity check with no pressure or testing charges.' }
              ].map((item) => (
                <div
                  key={item.title}
                  className="bg-[#FAF7F2] dark:bg-[#111322] border border-stone-200/80 dark:border-white/5 rounded-xl p-3.5 space-y-1"
                >
                  <div className="flex items-center gap-1.5 text-stone-900 dark:text-white font-serif font-bold text-xs sm:text-sm">
                    <Check className="w-3.5 h-3.5 text-amber-700 dark:text-yellow-500 shrink-0" />
                    <span>{item.title}</span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-stone-600 dark:text-gray-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* GOOGLE ADS SITELINK SECTION 2: INSTANT CASH, UPI & BANK TRANSFER PAYOUTS */}
      <section
        id="instant-payout"
        className="py-12 sm:py-14 bg-[#F3EDE2] dark:bg-[#060608] text-left border-t border-stone-200 dark:border-white/5 scroll-mt-24 transition-colors duration-300"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white dark:bg-[#0c0d16] border border-stone-200 dark:border-yellow-500/15 rounded-2xl p-6 sm:p-8 shadow-sm dark:shadow-none">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="space-y-2.5 max-w-2xl">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-700 dark:text-yellow-500">
                  <Banknote className="w-3.5 h-3.5 shrink-0" />
                  <span>SGC GOLD · ON-THE-SPOT PAYOUT</span>
                </span>
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 dark:text-white">
                  Instant Cash, UPI &amp; Bank Transfer Payouts
                </h2>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-gray-300 leading-relaxed">
                  Sell old or broken gold at <strong className="text-stone-900 dark:text-white">SGC Gold</strong> and receive immediate payment on the spot calculated directly from today&apos;s live market gold rate. Fast, transparent payouts for Tricity sellers across Mohali, Chandigarh, and Zirakpur.
                </p>
              </div>
              <div className="shrink-0">
                <a
                  href="tel:+919186376081"
                  onClick={() => trackSitelinkCallClick('instant-payout', 'Call Now - Instant Payout')}
                  className="inline-flex items-center justify-center gap-2 w-full sm:w-auto bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-stone-950 px-5 py-3 rounded-xl font-bold text-xs tracking-wider uppercase transition-all shadow-sm no-underline"
                >
                  <Phone className="w-4 h-4 shrink-0" />
                  <span>Call Now</span>
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6 pt-5 border-t border-stone-200/80 dark:border-white/10">
              {[
                {
                  title: 'Instant Cash, UPI, IMPS or RTGS',
                  desc: 'Choose immediate cash or direct same-minute bank transfer before you leave our desk.'
                },
                {
                  title: 'Zero Hidden Fees or Deductions',
                  desc: 'Full live market rate calculation with clear written weight and purity breakdown.'
                },
                {
                  title: 'Simple PAN & Aadhaar KYC',
                  desc: 'Quick, hassle-free verification with standard government ID for secure billing.'
                }
              ].map((item) => (
                <div
                  key={item.title}
                  className="bg-[#FAF7F2] dark:bg-[#111322] border border-stone-200/80 dark:border-white/5 rounded-xl p-3.5 space-y-1"
                >
                  <div className="flex items-center gap-1.5 text-stone-900 dark:text-white font-serif font-bold text-xs sm:text-sm">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-700 dark:text-yellow-500 shrink-0" />
                    <span>{item.title}</span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-stone-600 dark:text-gray-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* GOOGLE ADS SITELINK SECTION 3: VISIT SGC GOLD IN SECTOR 70, MOHALI */}
      <section
        id="visit-mohali"
        className="py-12 sm:py-14 bg-[#FAF7F2] dark:bg-[#0b0b12] text-left border-t border-stone-200 dark:border-white/5 scroll-mt-24 transition-colors duration-300"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white dark:bg-[#0c0d16] border border-stone-200 dark:border-yellow-500/15 rounded-2xl p-6 sm:p-8 shadow-sm dark:shadow-none">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-7 space-y-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-700 dark:text-yellow-500">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>SGC GOLD · TRICITY WALK-IN OFFICE</span>
                </span>
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 dark:text-white">
                  Visit SGC Gold in Sector 70, Mohali
                </h2>
                <p className="text-xs sm:text-sm text-stone-700 dark:text-gray-200 font-medium leading-relaxed bg-[#FAF7F2] dark:bg-[#111322] border border-stone-200/80 dark:border-white/10 rounded-xl p-3.5">
                  Office No. 412, 4th Floor, Jubilee Walk, Near Sohana Sahib Gurudwara, Sector 70, Mohali, Chandigarh - 160071
                </p>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-gray-400 leading-relaxed">
                  Centrally located on Airport Road / Jubilee Walk with convenient parking and quick, easy access for customers visiting from Mohali, Chandigarh, and Zirakpur (Tricity).
                </p>
              </div>

              <div className="md:col-span-5 flex flex-col gap-3">
                <a
                  href="tel:+919186376081"
                  onClick={() => trackSitelinkCallClick('visit-mohali', 'Call for Directions - Sector 70 Mohali')}
                  className="inline-flex items-center justify-center gap-2 w-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-stone-950 px-5 py-3 rounded-xl font-bold text-xs tracking-wider uppercase transition-all shadow-sm no-underline"
                >
                  <Phone className="w-4 h-4 shrink-0" />
                  <span>Call for Directions (+91 91863 76081)</span>
                </a>
                <a
                  href="https://www.google.com/maps/dir/?api=1&destination=30.6924,76.7131"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full bg-[#FAF7F2] hover:bg-amber-50 dark:bg-[#111322] dark:hover:bg-yellow-500/10 text-stone-900 dark:text-yellow-400 border border-stone-300 dark:border-yellow-500/30 px-5 py-3 rounded-xl font-bold text-xs tracking-wider uppercase transition-all no-underline"
                >
                  <Navigation className="w-4 h-4 shrink-0" />
                  <span>Get Directions (Google Maps)</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* GOOGLE ADS SITELINK SECTION 4: OLD GOLD ITEMS WE BUY FOR CASH */}
      <section
        id="gold-we-buy"
        className="py-12 sm:py-14 bg-[#F3EDE2] dark:bg-[#060608] text-left border-t border-stone-200 dark:border-white/5 scroll-mt-24 transition-colors duration-300"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white dark:bg-[#0c0d16] border border-stone-200 dark:border-yellow-500/15 rounded-2xl p-6 sm:p-8 shadow-sm dark:shadow-none space-y-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-700 dark:text-yellow-500">
                <Scale className="w-3.5 h-3.5 shrink-0" />
                <span>SGC GOLD · ACCEPTED GOLD CATEGORIES</span>
              </span>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 dark:text-white">
                Old Gold Items We Buy for Cash
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-gray-300 leading-relaxed max-w-3xl">
                Bring your unused, old, or damaged gold items to <strong className="text-stone-900 dark:text-white">SGC Gold</strong> in Sector 70, Mohali for instant cash valuation at live market rates across Mohali, Chandigarh, and Zirakpur.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                '24K, 22K, and 18K old gold jewellery',
                'Broken or damaged rings, chains & bangles',
                'Hallmarked and non-hallmarked gold',
                'Gold coins (bank & bullion coins)',
                'Gold bars and gold biscuits',
                'Scrap gold & mismatched ornaments'
              ].map((category) => (
                <div
                  key={category}
                  className="flex items-center gap-2.5 bg-[#FAF7F2] dark:bg-[#111322] border border-stone-200/80 dark:border-white/5 rounded-xl px-4 py-3 text-xs sm:text-sm font-medium text-stone-800 dark:text-gray-200"
                >
                  <Check className="w-4 h-4 text-amber-700 dark:text-yellow-500 shrink-0" />
                  <span>{category}</span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-stone-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <p className="text-xs sm:text-sm font-semibold text-amber-900 dark:text-yellow-400">
                SGC Gold exclusively buys gold — we do not sell gold or jewellery.
              </p>
              <a
                href="tel:+919186376081"
                onClick={() => trackSitelinkCallClick('gold-we-buy', 'Call Now - Old Gold We Buy')}
                className="inline-flex items-center justify-center gap-2 w-full sm:w-auto bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-stone-950 px-5 py-2.5 rounded-xl font-bold text-xs tracking-wider uppercase transition-all shadow-sm no-underline shrink-0"
              >
                <Phone className="w-4 h-4 shrink-0" />
                <span>Call +91 91863 76081</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 8. MINI FOOTER SECTION */}
      <footer className="bg-white dark:bg-[#050507] border-t border-stone-200 dark:border-yellow-500/10 py-8 text-center text-xs text-stone-600 dark:text-gray-500 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2">
          <p>© {new Date().getFullYear()} SGC Gold — Old Gold Buyer &amp; Bank / NBFC Pledged Gold Loan Settlement Desk (Mohali, Chandigarh &amp; Zirakpur).</p>
          <div className="flex justify-center gap-x-6 gap-y-2 text-[11px] flex-wrap mt-2">
            <span>Office No. 412, 4th Floor, Jubilee Walk, Near Sohana Sahib Gurudwara, Sector 70, Mohali, Chandigarh - 160071</span>
            <a href="tel:+919186376081" className="font-mono font-bold text-amber-800 dark:text-yellow-500 hover:underline">
              Tel: +91 91863 76081
            </a>
            <button onClick={onBackToParent} className="text-amber-800 dark:text-yellow-500 font-bold underline hover:text-amber-950 dark:hover:text-yellow-400 cursor-pointer">
              SGC CORPORATE HOME
            </button>
          </div>
        </div>
      </footer>

      {/* Floating Instant Lead / Callback Trigger */}
      <div className="fixed bottom-5 right-5 z-30">
        <a
          href="#instant-quote"
          id="floating-get-instant-quote"
          name="get-instant-quote"
          data-track="get-instant-quote"
          aria-label="Get Instant Quote"
          title="Open instant gold lead &amp; quote form"
          onClick={(e) => {
            if (typeof window !== 'undefined' && window.dataLayer) {
              window.dataLayer.push({
                event: 'get_instant_quote_click',
                event_category: 'Quote',
                event_label: 'Floating CTA',
                link_url: '#instant-quote',
                element_id: 'floating-get-instant-quote'
              });
            }
            setIsLeadModalOpen(true);
          }}
          className="gtm-instant-quote-link gtm-track-quote bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-stone-950 px-4 py-3 rounded-full font-bold text-xs tracking-wider uppercase shadow-[0_10px_35px_rgba(217,119,6,0.4)] flex items-center gap-2 border border-amber-300/60 cursor-pointer hover:scale-105 transition-all group no-underline"
        >
          <div className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping shrink-0" />
          <Send className="w-3.5 h-3.5" />
          <span className="font-serif font-black">GET INSTANT QUOTE</span>
        </a>
      </div>

      {/* Auto-opening Lead Generation Modal */}
      <GoldLeadModal
        isOpen={isLeadModalOpen}
        onClose={() => setIsLeadModalOpen(false)}
        onSubmitInquiry={onSubmitInquiry}
      />

    </div>
  );
}
