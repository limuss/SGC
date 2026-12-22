import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Sparkles, Phone, Send, CheckCircle2, 
  Scale, Building2, ArrowRight,
  MessageCircle, ChevronDown
} from 'lucide-react';
import sgcLogo from '../assets/images/sgc_logo_uploaded.webp';
import { submitToFormBold } from '../lib/formbold';
import { pushGoldLeadToSheetsWebhook } from '../lib/googleSheets';
import { useLiveGoldRates } from '../services/goldRateService';

export default function GoldLeadModal({ isOpen, onClose, onSubmitInquiry }) {
  const { rates: liveRates } = useLiveGoldRates();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceType, setServiceType] = useState('pledged_release');
  const [selectedWeight, setSelectedWeight] = useState('25g');
  const [customWeight, setCustomWeight] = useState('');
  const [selectedLender, setSelectedLender] = useState('Muthoot');
  const [loanAmount, setLoanAmount] = useState('');
  const [city, setCity] = useState('Mohali (Sec 70)');
  const [notes, setNotes] = useState('');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeWhatsappUrl, setActiveWhatsappUrl] = useState('');
  const [showMoreOptions, setShowMoreOptions] = useState(false);

  const nameInputRef = useRef(null);
  const callSubmitLockRef = useRef(false);

  useEffect(() => {
    if (isOpen && !isSuccess) {
      const timer = setTimeout(() => {
        nameInputRef.current?.focus();
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [isOpen, isSuccess]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const buildLeadPayload = ({ isCallAction = false } = {}) => {
    const cleanPhone = phone.replace(/[^0-9+]/g, '');
    const finalWeight =
      selectedWeight === 'Custom'
        ? customWeight
          ? `${customWeight}g`
          : 'Unspecified'
        : selectedWeight;

    const serviceLabel =
      serviceType === 'pledged_release'
        ? 'Pledged Gold Loan Settlement & Bank Release'
        : serviceType === 'sell_gold'
        ? 'Sell Physical Gold Ornaments for Instant Cash'
        : 'Free German XRF Spectrometer Purity Assay';

    let constructedMessage = isCallAction
      ? `[Instant Lead Form] [Clicked Give Us a Call: +91 91863 76081] Service: ${serviceLabel}. `
      : `[Instant Lead Form] Service: ${serviceLabel}. `;
    constructedMessage += `Est. Weight: ${finalWeight}. `;
    if (serviceType === 'pledged_release') {
      constructedMessage += `Lender: ${selectedLender}. `;
      if (loanAmount) constructedMessage += `Approx Loan Due: ₹${loanAmount}. `;
    }
    constructedMessage += `Preferred Location: ${city}. `;
    if (notes.trim()) {
      constructedMessage += `Customer Note: "${notes.trim()}".`;
    }

    const inquiryId = `inq-${Date.now()}`;
    const submittedDate = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const resolvedName = name.trim() || 'Direct Call Visitor';
    const resolvedPhone =
      cleanPhone && cleanPhone.length >= 5 ? cleanPhone : 'Direct Call Click';
    const resolvedNotes = isCallAction
      ? notes.trim()
        ? `${notes.trim()} (Clicked Give Us a Call +91 91863 76081)`
        : 'Clicked Give Us a Call (+91 91863 76081)'
      : notes.trim();

    return {
      leadPayload: {
        id: inquiryId,
        date: submittedDate,
        name: resolvedName,
        phone: resolvedPhone,
        email: isCallAction
          ? 'Direct Call Button (SGC Gold)'
          : 'Direct Lead Form (SGC Gold)',
        businessSection: 'gold',
        service: serviceLabel,
        source: isCallAction
          ? 'Instant Gold Lead Modal (Call)'
          : 'Instant Gold Lead Modal',
        goldWeight: finalWeight,
        lender: serviceType === 'pledged_release' ? selectedLender : undefined,
        loanAmount:
          serviceType === 'pledged_release' && loanAmount
            ? `₹${loanAmount}`
            : undefined,
        city: city,
        location: city,
        notes: resolvedNotes,
        message: constructedMessage,
        status: 'new',
        syncedToSheets: false
      },
      finalWeight,
      cleanPhone
    };
  };

  const handleCallClick = () => {
    const { leadPayload, finalWeight } = buildLeadPayload({ isCallAction: true });

    if (typeof window !== 'undefined' && window.dataLayer) {
      window.dataLayer.push({
        event: 'gold_modal_call_click',
        event_category: 'Contact',
        event_label: '+91 91863 76081',
        phone: '+919186376081',
        service: leadPayload.service,
        gold_weight: finalWeight,
        city: city,
        source: 'Instant Gold Lead Modal'
      });
      window.dataLayer.push({
        event: 'generate_lead',
        event_category: 'Lead',
        event_label: `${leadPayload.service} (Call)`,
        service: leadPayload.service,
        gold_weight: finalWeight,
        city: city
      });
      window.dataLayer.push({
        event: 'conversion',
        conversion_event: 'gold_call_clicked'
      });
    }

    // Prevent duplicate recording on rapid double-taps while still allowing native tel: dialer
    if (callSubmitLockRef.current) return;
    callSubmitLockRef.current = true;
    setTimeout(() => {
      callSubmitLockRef.current = false;
    }, 3000);

    // Record the form asynchronously through the exact same Google Sheets + Firestore + FormBold + Formspree flow
    void (async () => {
      try {
        const webhookResult = await Promise.race([
          pushGoldLeadToSheetsWebhook(leadPayload).catch((err) => {
            console.warn('[GoldLeadModal] Call-click Google Sheets auto-save note:', err);
            return { success: false };
          }),
          new Promise((resolve) => setTimeout(() => resolve({ timedOut: true }), 450))
        ]);
        if (webhookResult && webhookResult.success) {
          leadPayload.syncedToSheets = true;
        }
      } catch {
        // Non-blocking: lead is always persisted to Cloud Firestore
      }

      onSubmitInquiry(leadPayload, { skipWhatsAppRedirect: true });
    })();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!name.trim()) {
      setErrorMessage('Please enter your full name');
      return;
    }

    const cleanPhone = phone.replace(/[^0-9+]/g, '');
    if (!cleanPhone || cleanPhone.length < 8) {
      setErrorMessage('Please enter a valid 10-digit mobile or WhatsApp number');
      return;
    }

    setIsSubmitting(true);

    const { leadPayload, finalWeight } = buildLeadPayload({ isCallAction: false });

    submitToFormBold(leadPayload).catch((err) => {
      console.warn('[GoldLeadModal] FormBold direct transmission note:', err);
    });

    // Auto-push SGC Gold Instant Quote to the globally saved one-time Google Sheets Auto-Save URL
    try {
      const webhookResult = await Promise.race([
        pushGoldLeadToSheetsWebhook(leadPayload).catch((err) => {
          console.warn('[GoldLeadModal] Google Sheets auto-save dispatch note:', err);
          return { success: false };
        }),
        new Promise((resolve) => setTimeout(() => resolve({ timedOut: true }), 450))
      ]);
      if (webhookResult && webhookResult.success) {
        leadPayload.syncedToSheets = true;
      }
    } catch {
      // Non-blocking: lead is always persisted to Cloud Firestore even if webhook is unconfigured
    }

    const waText = encodeURIComponent(
      `*SGC GOLD CONSULTATION REQUEST*\n\n` +
      `*Name:* ${name.trim()}\n` +
      `*Phone:* ${cleanPhone}\n` +
      `*Service:* ${leadPayload.service}\n` +
      `*Gold Weight:* ${finalWeight}\n` +
      (serviceType === 'pledged_release' && selectedLender ? `*Pledged Bank / NBFC:* ${selectedLender}\n` : '') +
      (serviceType === 'pledged_release' && loanAmount ? `*Loan Balance Due:* ₹${loanAmount}\n` : '') +
      `*Preferred Branch:* ${city}\n` +
      (notes.trim() ? `*Customer Note:* "${notes.trim()}"\n` : '') +
      `\n_Hello SGC Gold Desk, I just submitted an appraisal request and would like to chat with an appraiser on WhatsApp._`
    );
    const waUrl = `https://wa.me/919186376081?text=${waText}`;
    setActiveWhatsappUrl(waUrl);

    onSubmitInquiry(leadPayload);

    if (typeof window !== 'undefined' && window.dataLayer) {
      window.dataLayer.push({
        event: 'generate_lead',
        event_category: 'Lead',
        event_label: leadPayload.service,
        service: leadPayload.service,
        gold_weight: finalWeight,
        city: city
      });
      window.dataLayer.push({
        event: 'conversion',
        conversion_event: 'gold_quote_submitted'
      });
    }

    setIsSubmitting(false);
    setIsSuccess(true);

    setTimeout(() => {
      try {
        const opened = window.open(waUrl, '_blank');
        if (!opened || opened.closed || typeof opened.closed === 'undefined') {
          window.location.href = waUrl;
        }
      } catch (err) {
        window.location.href = waUrl;
      }
    }, 800);
  };

  const handleResetAndClose = () => {
    setIsSuccess(false);
    setShowMoreOptions(false);
    setName('');
    setPhone('');
    setNotes('');
    setLoanAmount('');
    setCustomWeight('');
    onClose();
  };

  const activeWeightLabel = selectedWeight === 'Custom'
    ? (customWeight ? `${customWeight}g` : 'Custom')
    : selectedWeight;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-stone-950/60 dark:bg-black/85 backdrop-blur-md cursor-pointer"
            id="gold-lead-modal-backdrop"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', damping: 28, stiffness: 380 }}
            className="relative w-full max-w-2xl max-h-[95dvh] overflow-y-auto bg-white dark:bg-[#090b11] border border-stone-200 dark:border-yellow-500/25 rounded-2xl shadow-2xl z-10 text-left"
            id="gold-lead-modal-container"
          >
            {/* Golden top decorative highlight line */}
            <div className="h-1 w-full bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-600"></div>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-3.5 right-3.5 p-2 rounded-full bg-stone-100 hover:bg-stone-200 dark:bg-white/5 dark:hover:bg-white/10 text-stone-600 hover:text-stone-950 dark:text-gray-400 dark:hover:text-white transition-colors cursor-pointer z-20 border border-stone-200 dark:border-white/10"
              title="Close form and explore site"
              aria-label="Close quote modal"
              id="gold-lead-modal-close-btn"
              type="button"
            >
              <X className="w-4 h-4" />
            </button>

            {isSuccess ? (
              <div className="p-6 sm:p-8 text-center space-y-5">
                <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-yellow-500/10 border-2 border-emerald-500 dark:border-yellow-500 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-9 h-9 text-emerald-600 dark:text-emerald-400" />
                </div>

                <div className="space-y-2">
                  <span className="text-[11px] font-mono tracking-widest text-emerald-700 dark:text-emerald-400 uppercase font-bold flex items-center justify-center gap-2">
                    Opening WhatsApp (+91 91863 76081)...
                  </span>
                  <h3 className="font-serif text-2xl sm:text-3xl font-black text-stone-900 dark:text-white">
                    Inquiry Received!
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-600 dark:text-gray-300 max-w-md mx-auto leading-relaxed">
                    Thank you, <strong className="text-stone-900 dark:text-white">{name}</strong>. We are connecting you directly to our Senior Precious Metals Appraiser on WhatsApp so you can chat with us immediately.
                  </p>
                </div>

                <div className="bg-[#FAF7F2] dark:bg-[#0f121d] border border-emerald-200 dark:border-emerald-500/30 rounded-xl p-4 sm:p-5 space-y-3 max-w-md mx-auto text-left">
                  <span className="text-[10px] uppercase font-bold text-stone-500 dark:text-gray-400 tracking-wider block">
                    Chat Directly With SGC Appraiser
                  </span>
                  
                  <a
                    href={activeWhatsappUrl || "https://wa.me/919186376081"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2.5 bg-[#25D366] hover:bg-[#20bd5a] text-stone-950 py-3.5 px-4 rounded-xl font-black text-xs sm:text-sm tracking-wider uppercase transition-all shadow-md cursor-pointer"
                    id="gold-lead-whatsapp-primary"
                  >
                    <MessageCircle className="w-5 h-5 fill-current" />
                    <span>Open WhatsApp Chat Now &rarr;</span>
                  </a>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <a
                      href="tel:+919186376081"
                      className="flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-500 dark:hover:bg-yellow-400 text-stone-950 py-2.5 px-3 rounded-lg font-bold text-xs tracking-wider uppercase transition-all"
                      id="gold-lead-call-now"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call Now</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleResetAndClose}
                      className="flex items-center justify-center gap-1 bg-stone-200 hover:bg-stone-300 text-stone-800 dark:bg-white/10 dark:hover:bg-white/15 dark:text-gray-300 py-2.5 px-3 rounded-lg font-bold text-xs tracking-wider uppercase transition-all cursor-pointer"
                    >
                      <span>Close</span>
                    </button>
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    onClick={handleResetAndClose}
                    className="text-xs text-stone-600 hover:text-amber-800 dark:text-gray-400 dark:hover:text-yellow-500 underline font-medium cursor-pointer transition-colors"
                    id="gold-lead-continue-browsing"
                  >
                    Continue exploring SGC Gold Live Rates &amp; Calculator →
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4 sm:p-6 space-y-3 sm:space-y-4">
                
                {/* Balanced Header with Intro Paragraph & Inline Live Rates */}
                <div className="pr-9 pb-3 sm:pb-3.5 border-b border-stone-200/80 dark:border-white/10 space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center shrink-0">
                      <img 
                        src={sgcLogo} 
                        alt="SGC Gold Sector 70 Mohali – Cash for Gold & Pledged Gold Release" 
                        className="w-7 h-7 sm:w-8 sm:h-8 object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="min-w-0 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <h2 className="font-serif text-lg sm:text-2xl font-black text-stone-900 dark:text-white leading-tight text-balance">
                        Instant Gold Valuation &amp; Loan Quote
                      </h2>
                      <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-mono tabular-nums text-stone-600 dark:text-gray-300">
                        <span className="text-amber-800 dark:text-yellow-400 font-semibold">
                          22K: ₹{liveRates?.['22K']?.toLocaleString('en-IN') || '14,070'}/g
                        </span>
                        <span aria-hidden="true" className="text-stone-400 dark:text-gray-600">·</span>
                        <span>
                          24K: ₹{liveRates?.['24K']?.toLocaleString('en-IN') || '15,350'}/g
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs sm:text-[13px] text-stone-600 dark:text-gray-300 leading-relaxed">
                    Get 100% live IBJA market valuation, same-day bank or NBFC pledged gold release, and free non-destructive German XRF purity testing with instant cash or bank payout.
                  </p>
                </div>

                {errorMessage && (
                  <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-400 text-xs px-3.5 py-2 rounded-lg flex items-center gap-2">
                    <span className="font-bold">!</span>
                    <span>{errorMessage}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-3.5">
                  
                  {/* Service Selection (Single-Row 3-Column Strip on Mobile, Tablet & Desktop) */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-stone-700 dark:text-gray-300 block">
                      Service Needed *
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        {
                          id: 'pledged_release',
                          icon: Building2,
                          shortTitle: 'Pledged Loan',
                          title: 'Release Pledged Loan'
                        },
                        {
                          id: 'sell_gold',
                          icon: Scale,
                          shortTitle: 'Sell Gold',
                          title: 'Sell Old Gold'
                        },
                        {
                          id: 'xrf_assay',
                          icon: Sparkles,
                          shortTitle: 'XRF Assay',
                          title: 'XRF Purity Assay'
                        }
                      ].map((item) => {
                        const Icon = item.icon;
                        const active = serviceType === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setServiceType(item.id)}
                            className={`min-h-[42px] px-2.5 sm:px-3 py-2 rounded-xl border text-center sm:text-left transition-all cursor-pointer flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 whitespace-nowrap ${
                              active
                                ? 'bg-amber-50 border-amber-600 text-amber-900 dark:bg-yellow-500/15 dark:border-yellow-500 dark:text-yellow-400 shadow-xs'
                                : 'bg-[#FAF7F2] dark:bg-[#10121d] border-stone-200 dark:border-white/5 text-stone-700 dark:text-gray-300 hover:border-amber-400/50 dark:hover:border-white/20'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                            <span className="text-xs sm:hidden font-bold truncate">{item.shortTitle}</span>
                            <span className="hidden sm:inline text-xs sm:text-[13px] font-bold truncate">{item.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Name and Mobile Input (Side-by-Side on Mobile, Tablet & Desktop) */}
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-stone-700 dark:text-gray-300 block">
                        Full Name *
                      </label>
                      <input
                        ref={nameInputRef}
                        type="text"
                        required
                        placeholder="Rahul Sharma"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full min-h-[42px] bg-[#FAF7F2] dark:bg-[#121524] border border-stone-300 dark:border-white/10 focus:border-amber-600 dark:focus:border-yellow-500/70 rounded-xl py-2.5 px-3 text-xs sm:text-sm outline-none text-stone-900 dark:text-white transition-all placeholder:text-stone-400 dark:placeholder:text-gray-500"
                        id="gold-lead-input-name"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-stone-700 dark:text-gray-300 block">
                        Mobile / WhatsApp *
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs sm:text-sm font-mono text-stone-500 dark:text-gray-400 select-none">
                          +91
                        </span>
                        <input
                          type="tel"
                          required
                          placeholder="98765 43210"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full min-h-[42px] bg-[#FAF7F2] dark:bg-[#121524] border border-stone-300 dark:border-white/10 focus:border-amber-600 dark:focus:border-yellow-500/70 rounded-xl py-2.5 pr-3 pl-10 sm:pl-12 text-xs sm:text-sm outline-none text-stone-900 dark:text-white font-mono transition-all placeholder:text-stone-400 dark:placeholder:text-gray-500"
                          id="gold-lead-input-phone"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Conditional: Lender & Loan details (Side-by-Side on All Screens) */}
                  {serviceType === 'pledged_release' && (
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 bg-amber-50/70 dark:bg-yellow-500/5 p-2.5 sm:p-3.5 rounded-xl border border-amber-200/80 dark:border-yellow-500/15">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-amber-900 dark:text-yellow-400 block truncate">
                          Pledged At (Lender)
                        </label>
                        <select
                          value={selectedLender}
                          onChange={(e) => setSelectedLender(e.target.value)}
                          className="w-full min-h-[40px] bg-white dark:bg-[#121524] border border-stone-300 dark:border-white/10 rounded-lg py-2 px-2.5 sm:px-3 text-xs sm:text-sm text-stone-900 dark:text-white outline-none cursor-pointer"
                        >
                          <option value="Muthoot Finance">Muthoot Finance</option>
                          <option value="Manappuram Finance">Manappuram Finance</option>
                          <option value="IIFL Finance">IIFL Gold Loan</option>
                          <option value="Commercial Bank">SBI / HDFC / ICICI / PNB</option>
                          <option value="Local Jeweler / Pawn">Local Jeweler / Pawn</option>
                          <option value="Other Institution">Other Institution</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-amber-900 dark:text-yellow-400 block truncate">
                          Loan Due (₹ Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 1,50,000"
                          value={loanAmount}
                          onChange={(e) => setLoanAmount(e.target.value)}
                          className="w-full min-h-[40px] bg-white dark:bg-[#121524] border border-stone-300 dark:border-white/10 rounded-lg py-2 px-2.5 sm:px-3 text-xs sm:text-sm text-stone-900 dark:text-white outline-none font-mono"
                        />
                      </div>
                    </div>
                  )}

                  {/* Mobile & Tablet Disclosure Toggle for Weight & Branch */}
                  <button
                    type="button"
                    onClick={() => setShowMoreOptions((prev) => !prev)}
                    aria-expanded={showMoreOptions}
                    className="lg:hidden w-full min-h-[42px] flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#10121d] border border-stone-200 dark:border-white/10 text-left transition-colors hover:border-amber-400/60 cursor-pointer"
                    id="gold-lead-more-options-btn"
                  >
                    <div className="flex items-center gap-2 min-w-0 text-xs">
                      <span className="font-semibold text-stone-800 dark:text-gray-200 whitespace-nowrap">
                        Weight &amp; Branch
                      </span>
                      <span aria-hidden="true" className="text-stone-400 dark:text-gray-600">·</span>
                      <span className="text-amber-800 dark:text-yellow-400 font-mono tabular-nums truncate">
                        {activeWeightLabel} · {city}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-stone-500 dark:text-gray-400 shrink-0 transition-transform duration-200 ${
                        showMoreOptions ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {/* Weight & Branch (Collapsed behind Toggle on Mobile/Tablet; Always Visible on Desktop) */}
                  <div className={showMoreOptions ? 'space-y-3 sm:space-y-3.5' : 'hidden lg:block space-y-3.5'}>
                    {/* Estimated Gold Weight */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-semibold text-stone-700 dark:text-gray-300">
                          Approximate Gold Weight
                        </label>
                        <span className="text-xs text-amber-800 dark:text-yellow-500 font-mono tabular-nums font-semibold">
                          {activeWeightLabel}
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-2">
                        {['10-20g', '25g', '50g', '100g+', 'Custom'].map((weight) => (
                          <button
                            key={weight}
                            type="button"
                            onClick={() => setSelectedWeight(weight)}
                            className={`py-2 px-2 rounded-lg text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                              selectedWeight === weight
                                ? 'bg-amber-500 dark:bg-yellow-500 text-stone-950 border-amber-500 dark:border-yellow-400'
                                : 'bg-[#FAF7F2] dark:bg-[#10121d] text-stone-700 dark:text-gray-300 border-stone-200 dark:border-white/5 hover:border-amber-400/60'
                            }`}
                          >
                            {weight}
                          </button>
                        ))}
                      </div>
                      {selectedWeight === 'Custom' && (
                        <input
                          type="number"
                          placeholder="Enter weight in grams (e.g. 35)"
                          value={customWeight}
                          onChange={(e) => setCustomWeight(e.target.value)}
                          className="w-full mt-1.5 bg-[#FAF7F2] dark:bg-[#121524] border border-stone-300 dark:border-white/10 focus:border-amber-600 dark:focus:border-yellow-500/70 rounded-lg py-2 px-3 text-xs sm:text-sm outline-none text-stone-900 dark:text-white font-mono"
                        />
                      )}
                    </div>

                    {/* Location Selection */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-stone-700 dark:text-gray-300 block">
                        Preferred Branch
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          { id: 'Mohali (Sec 70)', name: 'Mohali' },
                          { id: 'Chandigarh', name: 'Chandigarh' },
                          { id: 'Zirakpur', name: 'Zirakpur' },
                          { id: 'Kharar / Panchkula', name: 'Kharar / PKL' },
                        ].map((loc) => (
                          <button
                            key={loc.id}
                            type="button"
                            onClick={() => setCity(loc.id)}
                            className={`py-2 px-2 rounded-lg text-xs font-bold border transition-all cursor-pointer text-center truncate ${
                              city === loc.id
                                ? 'bg-amber-50 text-amber-900 border-amber-600 dark:bg-yellow-500/20 dark:text-yellow-400 dark:border-yellow-500/60'
                                : 'bg-[#FAF7F2] dark:bg-[#10121d] text-stone-600 dark:text-gray-400 border-stone-200 dark:border-white/5 hover:border-amber-400/50'
                            }`}
                          >
                            {loc.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Dual-CTA Side-by-Side Footer on Mobile, Tablet & Desktop */}
                  <div className="pt-3 sm:pt-4 mt-1 border-t border-stone-200/80 dark:border-white/10 grid grid-cols-2 gap-2.5 sm:gap-3.5">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full min-h-[50px] sm:min-h-[52px] bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-400 hover:to-yellow-300 active:scale-[0.98] disabled:opacity-50 text-stone-950 py-2.5 px-3 sm:px-5 rounded-xl font-bold text-xs sm:text-[13px] tracking-wide uppercase transition-all shadow-md flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer font-serif border border-amber-400/60 whitespace-nowrap"
                      id="gold-lead-submit-btn"
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-stone-950 border-t-transparent rounded-full animate-spin shrink-0" />
                          <span>Sending...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                          <span className="sm:hidden">Get Free Quote</span>
                          <span className="hidden sm:inline">Get Free Valuation</span>
                          <ArrowRight className="hidden sm:inline w-4 h-4 shrink-0" />
                        </>
                      )}
                    </button>

                    <a
                      href="tel:+919186376081"
                      onClick={handleCallClick}
                      className="w-full min-h-[50px] sm:min-h-[52px] bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 active:scale-[0.98] text-white dark:text-stone-950 py-2.5 px-2.5 sm:px-5 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 sm:gap-2.5 cursor-pointer border border-emerald-700/30 dark:border-emerald-400/50"
                      id="gold-lead-modal-call-btn"
                      aria-label="Give us a call at +91 91863 76081"
                    >
                      <Phone className="w-4 h-4 shrink-0" />
                      <div className="flex flex-col leading-tight text-left min-w-0">
                        <span className="text-[10px] font-semibold opacity-90 uppercase tracking-wider whitespace-nowrap">
                          Give Us a Call
                        </span>
                        <span className="text-xs sm:text-sm font-black font-mono tabular-nums tracking-tight whitespace-nowrap">
                          +91 91863 76081
                        </span>
                      </div>
                    </a>
                  </div>

                </form>
              </div>
            )}

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
