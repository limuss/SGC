import { useState, useImperativeHandle, forwardRef, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Phone, Send, Sparkles, MessageSquare, ArrowRight, Check,
  AlertCircle, MessageCircle
} from 'lucide-react';

export default forwardRef(function ContactBanner(
  { onSubmitInquiry, prefillMessage, prefillBusiness, onClearPrefills },
  ref
) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [businessSection, setBusinessSection] = useState('general');
  const [message, setMessage] = useState('');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [validationError, setValidationError] = useState('');

  const formElementRef = useRef(null);

  useImperativeHandle(ref, () => ({
    focusForm: () => {
      setShowForm(true);
      if (prefillBusiness) {
        setBusinessSection(prefillBusiness);
      }
      if (prefillMessage) {
        setMessage(prefillMessage);
      }
      setTimeout(() => {
        formElementRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 300);
    },
  }));

  const handleToggleForm = () => {
    setShowForm(!showForm);
    if (!showForm && prefillMessage) {
      setMessage(prefillMessage);
      setBusinessSection(prefillBusiness);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setValidationError('');

    if (!name.trim()) {
      setValidationError('Please input your name.');
      return;
    }
    if (!phone.trim()) {
      setValidationError('Please input your phone number.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 8) {
      setValidationError('Please input a valid phone number.');
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      onSubmitInquiry({
        name,
        email: email || 'No email provided',
        phone,
        businessSection: prefillBusiness !== 'general' ? prefillBusiness : businessSection,
        service: 'Corporate Business Consultation',
        source: 'Corporate Contact Banner',
        message: prefillMessage || message || 'Requesting general information packet.'
      });

      setIsSubmitting(false);
      setSubmittedSuccess(true);
      
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      onClearPrefills();
      
      setTimeout(() => {
        setSubmittedSuccess(false);
        setShowForm(false);
      }, 4000);
    }, 350);
  };

  return (
    <section id="contact" className="py-20 bg-[#FAF7F2] dark:bg-[#060608] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Contact Banner Frame */}
        <div className="relative text-left rounded-3xl overflow-hidden bg-white dark:bg-[#0d0f17] border border-stone-200 dark:border-yellow-500/25 p-8 md:p-10 shadow-[0_14px_36px_rgba(28,25,23,0.08)] dark:shadow-[0_15px_40px_rgba(0,0,0,0.6)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            
            {/* Banner Left Header */}
            <div className="lg:col-span-5 flex items-start gap-4 flex-col sm:flex-row">
              <div className="w-14 h-14 rounded-full flex items-center justify-center bg-amber-50 dark:bg-yellow-500/10 border border-amber-200 dark:border-yellow-500/20 shrink-0 text-amber-700 dark:text-yellow-500">
                <Phone className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <p className="text-amber-800 dark:text-yellow-500 font-serif text-sm tracking-wide font-semibold leading-none">
                  Let&apos;s Build a Better Future Together
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white leading-tight">
                  Get in Touch with Us
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-gray-400 pr-4 leading-normal">
                  We are here to help and answer your questions. Reach out directly or submit your inquiry below.
                </p>
              </div>
            </div>

            {/* Banner Center Contact Actions */}
            <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 divide-y sm:divide-y-0 lg:divide-y divide-stone-200 dark:divide-yellow-500/10">
              {/* Call card */}
              <a 
                href="tel:9186376081" 
                className="flex items-center gap-3.5 group cursor-pointer text-left sm:pr-4"
              >
                <div className="w-10 h-10 rounded-full flex items-center justify-center bg-amber-50 group-hover:bg-amber-100 dark:bg-yellow-500/5 dark:group-hover:bg-yellow-500/10 border border-amber-200/80 dark:border-yellow-500/15 transition-colors shrink-0 text-amber-700 dark:text-yellow-500">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] text-stone-500 dark:text-gray-500 font-bold uppercase tracking-widest leading-none block">Call Us</span>
                  <span className="font-sans font-bold text-base text-stone-900 group-hover:text-amber-800 dark:text-white dark:group-hover:text-yellow-400 mt-1 block">91863 76081</span>
                </div>
              </a>

              {/* Whatsapp card */}
              <a 
                href="https://wa.me/919186376081" 
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3.5 group cursor-pointer text-left pt-4 sm:pt-0 lg:pt-4 sm:pl-4 lg:pl-0"
              >
                <div className="w-10 h-10 rounded-full flex items-center justify-center bg-emerald-50 group-hover:bg-emerald-100 dark:bg-emerald-500/10 dark:group-hover:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/20 transition-colors shrink-0 text-emerald-700 dark:text-emerald-400">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] text-stone-500 dark:text-gray-500 font-bold uppercase tracking-widest leading-none block">WhatsApp Us</span>
                  <span className="font-sans font-bold text-base text-stone-900 group-hover:text-emerald-700 dark:text-white dark:group-hover:text-emerald-400 mt-1 block">91863 76081</span>
                </div>
              </a>
            </div>

            {/* Banner Right Button */}
            <div className="lg:col-span-3 flex justify-end">
              <button
                onClick={handleToggleForm}
                className="w-full sm:w-auto bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-stone-950 font-bold text-xs tracking-widest uppercase px-6 py-4 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-sm hover:shadow-md"
              >
                <span>{showForm ? 'CLOSE FORM' : 'SEND MESSAGE'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>

        {/* Collapsible Form Panel */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              ref={formElementRef}
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 24 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.4 }}
              className="overflow-hidden"
            >
              <div className="bg-white dark:bg-[#0c0e18] border border-stone-200 dark:border-yellow-500/15 rounded-2xl p-6 md:p-8 space-y-6 shadow-sm">
                
                {/* Form header details */}
                <div className="flex items-center justify-between border-b border-stone-200 dark:border-yellow-500/10 pb-4">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-amber-700 dark:text-yellow-500" />
                    <h4 className="font-serif text-lg font-bold text-stone-900 dark:text-white">Direct Advisory Message Channel</h4>
                  </div>
                  
                  {prefillMessage && (
                    <span className="text-[11px] text-amber-800 dark:text-yellow-500 font-semibold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Prefilled by selected business
                    </span>
                  )}
                </div>

                <form onSubmit={handleFormSubmit} className="space-y-4">
                  
                  {validationError && (
                    <div className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-400 rounded-lg text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{validationError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1.5 text-left">
                      <label className="text-xs text-stone-700 dark:text-gray-400 font-bold uppercase tracking-wider block">Your Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="John Doe"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full bg-[#FAF7F2] dark:bg-[#111425] border border-stone-300 dark:border-white/10 focus:border-amber-600 dark:focus:border-yellow-500/50 rounded-lg p-3 text-xs outline-none text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-gray-500 transition-colors"
                      />
                    </div>

                    <div className="space-y-1.5 text-left">
                      <label className="text-xs text-stone-700 dark:text-gray-400 font-bold uppercase tracking-wider block">Email Address</label>
                      <input
                        type="email"
                        placeholder="john@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-[#FAF7F2] dark:bg-[#111425] border border-stone-300 dark:border-white/10 focus:border-amber-600 dark:focus:border-yellow-500/50 rounded-lg p-3 text-xs outline-none text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-gray-500 transition-colors"
                      />
                    </div>

                    <div className="space-y-1.5 text-left">
                      <label className="text-xs text-stone-700 dark:text-gray-400 font-bold uppercase tracking-wider block">Phone Number *</label>
                      <input
                        type="tel"
                        required
                        placeholder="+91 9186 000 000"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full bg-[#FAF7F2] dark:bg-[#111425] border border-stone-300 dark:border-white/10 focus:border-amber-600 dark:focus:border-yellow-500/50 rounded-lg p-3 text-xs outline-none text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-gray-500 transition-colors"
                      />
                    </div>
                  </div>

                  {!prefillMessage && (
                    <div className="space-y-1.5 text-left">
                      <label className="text-xs text-stone-700 dark:text-gray-400 font-bold uppercase tracking-wider block">Which business are you contacting? *</label>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        {[
                          { id: 'general', label: 'General Corporate' },
                          { id: 'gold', label: 'SGC Gold Services' },
                          { id: 'catering', label: 'Salafiya Catering' },
                          { id: 'real_estate', label: 'Salafi Realestate' },
                        ].map((division) => (
                          <button
                            key={division.id}
                            type="button"
                            onClick={() => setBusinessSection(division.id)}
                            className={`py-3 px-2 rounded-lg text-xs font-bold transition-all border outline-none text-center cursor-pointer ${
                              businessSection === division.id
                                ? 'bg-amber-50 border-amber-600 text-amber-900 dark:bg-yellow-500/10 dark:border-yellow-500 dark:text-yellow-500'
                                : 'bg-[#FAF7F2] dark:bg-[#111425] border-stone-200 dark:border-white/10 text-stone-600 dark:text-gray-400 hover:text-stone-900 dark:hover:text-white'
                            }`}
                          >
                            {division.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5 text-left">
                    <label className="text-xs text-stone-700 dark:text-gray-400 font-bold uppercase tracking-wider block">Inquiry / Requirements *</label>
                    <textarea
                      rows={4}
                      required
                      disabled={!!prefillMessage}
                      placeholder="Write your custom messages, project scopes, wedding sizing or real estate location requests here..."
                      value={prefillMessage || message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full bg-[#FAF7F2] dark:bg-[#111425] border border-stone-300 dark:border-white/10 focus:border-amber-600 dark:focus:border-yellow-500/50 disabled:opacity-60 disabled:cursor-not-allowed rounded-lg p-3 text-xs outline-none text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-gray-500 transition-colors resize-none"
                    />
                  </div>

                  <div className="flex md:justify-end gap-3 pt-2">
                    {prefillMessage && (
                      <button
                        type="button"
                        onClick={onClearPrefills}
                        className="p-3 px-4 rounded-lg text-xs font-bold tracking-wider text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 dark:text-gray-400 dark:hover:text-white dark:bg-white/5 transition-colors cursor-pointer"
                      >
                        Reset Form
                      </button>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmitting || submittedSuccess}
                      className="w-full md:w-auto bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-55 text-stone-950 px-6 py-3.5 rounded-lg font-bold text-xs tracking-widest uppercase transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                    >
                      {isSubmitting ? (
                        <span>TRANSMITTING MESSAGE...</span>
                      ) : submittedSuccess ? (
                        <span className="flex items-center gap-1.5 text-emerald-950 font-black">
                          <Check className="w-4 h-4 text-emerald-950" /> OPENING WHATSAPP...
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5">
                          <Send className="w-3.5 h-3.5" /> DISPATCH INQUIRY
                        </span>
                      )}
                    </button>
                  </div>

                </form>

              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </section>
  );
});
