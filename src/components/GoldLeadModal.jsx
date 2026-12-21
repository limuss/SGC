import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Sparkles, ShieldCheck, Phone, Send, CheckCircle2, 
  Scale, Clock, Building2, Lock, ArrowRight,
  MessageCircle
} from 'lucide-react';
import sgcLogo from '../assets/images/sgc_logo_uploaded.png';
import { submitToFormBold } from '../lib/formbold';
import { pushGoldLeadToSheetsWebhook } from '../lib/googleSheets';
import { updateInquiryInFirestore } from '../lib/firestorePlaceholder';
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
  const [city, setCity] = useState('Chandigarh');
  const [notes, setNotes] = useState('');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeWhatsappUrl, setActiveWhatsappUrl] = useState('');

  const nameInputRef = useRef(null);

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

  const handleSubmit = (e) => {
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

    const finalWeight = selectedWeight === 'Custom' ? (customWeight ? `${customWeight}g` : 'Unspecified') : selectedWeight;
    
    let constructedMessage = `[Instant Lead Form] Service: ${
      serviceType === 'pledged_release' 
        ? 'Pledged Gold Loan Settlement & Bank Release' 
        : serviceType === 'sell_gold' 
        ? 'Sell Physical Gold Ornaments for Instant Cash' 
        : 'Free German XRF Spectrometer Purity Assay'
    }. `;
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

    const leadPayload = {
      id: inquiryId,
      date: submittedDate,
      name: name.trim(),
      phone: cleanPhone,
      email: 'Direct Lead Form (SGC Gold)',
      businessSection: 'gold',
      service: serviceType === 'pledged_release' 
        ? 'Pledged Gold Loan Settlement & Bank Release' 
        : serviceType === 'sell_gold' 
        ? 'Sell Physical Gold Ornaments for Instant Cash' 
        : 'Free German XRF Spectrometer Purity Assay',
      source: 'Instant Gold Lead Modal',
      goldWeight: finalWeight,
      lender: serviceType === 'pledged_release' ? selectedLender : undefined,
      loanAmount: serviceType === 'pledged_release' && loanAmount ? `₹${loanAmount}` : undefined,
      city: city,
      location: city,
      notes: notes.trim(),
      message: constructedMessage,
      status: 'new',
      syncedToSheets: false
    };

    submitToFormBold(leadPayload).catch((e) => {
      console.warn('[GoldLeadModal] FormBold direct transmission note:', e);
    });

    // Auto-push SGC Gold Instant Quote submission to Google Sheets via Apps Script webhook (when configured)
    pushGoldLeadToSheetsWebhook(leadPayload)
      .then((res) => {
        if (res && res.success) {
          updateInquiryInFirestore(inquiryId, { syncedToSheets: true }).catch(() => {});
        }
      })
      .catch((err) => {
        console.warn('[GoldLeadModal] Google Sheets webhook dispatch note:', err);
      });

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
    setName('');
    setPhone('');
    setNotes('');
    setLoanAmount('');
    setCustomWeight('');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-stone-950/60 dark:bg-black/85 backdrop-blur-md cursor-pointer"
            id="gold-lead-modal-backdrop"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="relative w-full max-w-xl bg-white dark:bg-[#090b11] border border-stone-200 dark:border-yellow-500/25 rounded-2xl shadow-2xl overflow-hidden z-10 my-auto text-left"
            id="gold-lead-modal-container"
          >
            {/* Golden top decorative highlight line */}
            <div className="h-1 w-full bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-600"></div>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-stone-100 hover:bg-stone-200 dark:bg-white/5 dark:hover:bg-white/10 text-stone-600 hover:text-stone-950 dark:text-gray-400 dark:hover:text-white transition-all cursor-pointer z-20 border border-stone-200 dark:border-white/10"
              title="Close form and explore site"
              aria-label="Close quote modal"
              id="gold-lead-modal-close-btn"
              type="button"
            >
              <X className="w-5 h-5" />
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
                      href="tel:9186376081"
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
              <div className="p-5 sm:p-7 space-y-5">
                
                {/* Header Badge & Title */}
                <div className="space-y-1.5 pr-8">
                  <div className="flex items-center gap-2">
                    <div className="relative w-6 h-6 flex items-center justify-center shrink-0">
                      <img 
                        src={sgcLogo} 
                        alt="SGC" 
                        className="w-6 h-6 object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <span className="text-[10px] font-bold tracking-[0.2em] text-amber-800 dark:text-yellow-500 uppercase">
                      SGC GOLD BUYERS · INSTANT LEAD FORM
                    </span>
                  </div>
                  <h2 className="font-serif text-xl sm:text-2xl font-black text-stone-900 dark:text-white leading-tight">
                    Get Instant Gold Valuation &amp; Pledged Loan Clearance Quote
                  </h2>
                  <p className="text-xs text-stone-600 dark:text-gray-300 leading-relaxed">
                    Clear bank dues at Muthoot, Manappuram, IIFL or commercial banks. 100% transparent assay, 3% flat handling fee, zero weight melting loss.
                  </p>
                  
                  {/* Live Rate Strip */}
                  <div className="inline-flex flex-wrap items-center gap-2 py-1.5 px-3 rounded-md bg-amber-50 dark:bg-yellow-500/10 border border-amber-200 dark:border-yellow-500/20 text-[11px] font-mono tabular-nums text-amber-900 dark:text-yellow-400">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600 dark:bg-emerald-500"></span>
                    </span>
                    <span>Live 22K (Hallmark): <strong>₹{liveRates?.['22K']?.toLocaleString('en-IN') || '14,070'}/g</strong></span>
                    <span className="text-stone-400 dark:text-gray-500">|</span>
                    <span className="text-stone-700 dark:text-gray-300">24K: ₹{liveRates?.['24K']?.toLocaleString('en-IN') || '15,350'}/g</span>
                  </div>
                </div>

                {errorMessage && (
                  <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-400 text-xs px-3.5 py-2.5 rounded-lg flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-600 dark:bg-red-400"></span>
                    <span>{errorMessage}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  
                  {/* Service Selection */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-bold text-stone-600 dark:text-gray-400 tracking-wider block">
                      Select Service Needed *
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {[
                        {
                          id: 'pledged_release',
                          icon: Building2,
                          title: 'Release Pledged Loan',
                          sub: 'Muthoot, NBFC, Banks'
                        },
                        {
                          id: 'sell_gold',
                          icon: Scale,
                          title: 'Sell Old Gold',
                          sub: 'Spot cash on live rate'
                        },
                        {
                          id: 'xrf_assay',
                          icon: Sparkles,
                          title: 'XRF Purity Assay',
                          sub: 'Zero melting inspection'
                        }
                      ].map((item) => {
                        const Icon = item.icon;
                        const active = serviceType === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setServiceType(item.id)}
                            className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between ${
                              active
                                ? 'bg-amber-50 border-amber-600 text-amber-900 dark:bg-yellow-500/15 dark:border-yellow-500 dark:text-yellow-400 shadow-sm'
                                : 'bg-[#FAF7F2] dark:bg-[#10121d] border-stone-200 dark:border-white/5 text-stone-700 dark:text-gray-300 hover:border-amber-400/50 dark:hover:border-white/20'
                            }`}
                          >
                            <div className="flex items-center justify-between w-full">
                              <Icon className="w-3.5 h-3.5" />
                            </div>
                            <span className="text-xs font-bold mt-1.5 block leading-tight">{item.title}</span>
                            <span className="text-[10px] text-stone-500 dark:text-gray-400 font-normal leading-none mt-0.5">{item.sub}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Name and Mobile Input */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-bold text-stone-600 dark:text-gray-400 tracking-wider block">
                        Full Name *
                      </label>
                      <input
                        ref={nameInputRef}
                        type="text"
                        required
                        placeholder="e.g. Rahul Sharma"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full bg-[#FAF7F2] dark:bg-[#121524] border border-stone-300 dark:border-white/10 focus:border-amber-600 dark:focus:border-yellow-500/70 rounded-lg p-3 text-xs outline-none text-stone-900 dark:text-white transition-all placeholder:text-stone-400 dark:placeholder:text-gray-500"
                        id="gold-lead-input-name"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-bold text-stone-600 dark:text-gray-400 tracking-wider block">
                        Mobile / WhatsApp No. *
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-3 text-xs font-mono text-stone-500 dark:text-gray-400 select-none">
                          +91
                        </span>
                        <input
                          type="tel"
                          required
                          placeholder="98765 43210"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full bg-[#FAF7F2] dark:bg-[#121524] border border-stone-300 dark:border-white/10 focus:border-amber-600 dark:focus:border-yellow-500/70 rounded-lg p-3 pl-11 text-xs outline-none text-stone-900 dark:text-white font-mono transition-all placeholder:text-stone-400 dark:placeholder:text-gray-500"
                          id="gold-lead-input-phone"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Estimated Gold Weight */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] uppercase font-bold text-stone-600 dark:text-gray-400 tracking-wider">
                        Approximate Gold Weight
                      </label>
                      <span className="text-[11px] text-amber-800 dark:text-yellow-500 font-mono font-semibold">Selected: {selectedWeight === 'Custom' ? (customWeight ? `${customWeight}g` : 'Custom') : selectedWeight}</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {['10-20g', '25g', '50g', '100g+', 'Custom'].map((weight) => (
                        <button
                          key={weight}
                          type="button"
                          onClick={() => setSelectedWeight(weight)}
                          className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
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
                        className="w-full mt-1.5 bg-[#FAF7F2] dark:bg-[#121524] border border-stone-300 dark:border-white/10 focus:border-amber-600 dark:focus:border-yellow-500/70 rounded-lg p-2.5 text-xs outline-none text-stone-900 dark:text-white font-mono"
                      />
                    )}
                  </div>

                  {/* Conditional: Lender & Loan details */}
                  {serviceType === 'pledged_release' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-amber-50/70 dark:bg-yellow-500/5 p-3 rounded-lg border border-amber-200/80 dark:border-yellow-500/15">
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-amber-900 dark:text-yellow-400 tracking-wider block">
                          Pledged At (Lender / Bank)
                        </label>
                        <select
                          value={selectedLender}
                          onChange={(e) => setSelectedLender(e.target.value)}
                          className="w-full bg-white dark:bg-[#121524] border border-stone-300 dark:border-white/10 rounded-lg p-2.5 text-xs text-stone-900 dark:text-white outline-none cursor-pointer"
                        >
                          <option value="Muthoot Finance">Muthoot Finance</option>
                          <option value="Manappuram Finance">Manappuram Finance</option>
                          <option value="IIFL Finance">IIFL Gold Loan</option>
                          <option value="Commercial Bank">SBI / HDFC / ICICI / PNB</option>
                          <option value="Local Jeweler / Pawn">Local Jeweler / Pawn Broker</option>
                          <option value="Other Institution">Other Institution</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-amber-900 dark:text-yellow-400 tracking-wider block">
                          Approx Loan Due (₹ Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. ₹1,50,000"
                          value={loanAmount}
                          onChange={(e) => setLoanAmount(e.target.value)}
                          className="w-full bg-white dark:bg-[#121524] border border-stone-300 dark:border-white/10 rounded-lg p-2.5 text-xs text-stone-900 dark:text-white outline-none font-mono"
                        />
                      </div>
                    </div>
                  )}

                  {/* Location Selection */}
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-stone-600 dark:text-gray-400 tracking-wider block">
                      Preferred Branch / Area
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {[
                        { id: 'Chandigarh', name: 'Chandigarh' },
                        { id: 'Mohali', name: 'Mohali' },
                        { id: 'Panchkula', name: 'Panchkula' },
                        { id: 'Srinagar', name: 'Srinagar (Lal Chowk)' },
                      ].map((loc) => (
                        <button
                          key={loc.id}
                          type="button"
                          onClick={() => setCity(loc.id)}
                          className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all cursor-pointer text-center truncate ${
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

                  {/* Submit Button */}
                  <div className="pt-2 space-y-2.5">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-400 hover:to-yellow-300 disabled:opacity-50 text-stone-950 py-3.5 px-6 rounded-xl font-bold text-xs sm:text-sm tracking-wider uppercase transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer font-serif border border-amber-400/50"
                      id="gold-lead-submit-btn"
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-stone-950 border-t-transparent rounded-full animate-spin" />
                          <span>CONNECTING WITH VAULT SPECIALIST...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>GET FREE VALUATION &amp; CALL BACK</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>

                    <div className="flex items-center justify-between text-[11px] text-stone-600 dark:text-gray-400 pt-1 px-1">
                      <span className="flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-amber-700 dark:text-yellow-500" />
                        <span>Zero Melting Loss</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-amber-700 dark:text-yellow-500" />
                        <span>10-Min Bank Clearance</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                        <span>100% Confidential</span>
                      </span>
                    </div>

                    <div className="text-center pt-1">
                      <button
                        type="button"
                        onClick={onClose}
                        className="text-xs text-stone-500 hover:text-stone-800 dark:text-gray-500 dark:hover:text-gray-300 transition-colors cursor-pointer"
                        id="gold-lead-dismiss-subtext"
                      >
                        I&apos;d like to explore the full website first →
                      </button>
                    </div>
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
