import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  X, Mail, Phone, Calendar, MessageSquare, Trash2, ClipboardCheck
} from 'lucide-react';

export default function MyInquiriesInbox({ 
  isOpen, 
  onClose, 
  inquiries, 
  onDeleteInquiry
}) {
  
  const [displayedInquiries, setDisplayedInquiries] = useState(inquiries);

  useEffect(() => {
    setDisplayedInquiries(inquiries);
  }, [inquiries]);

  if (!isOpen) return null;

  const getBusinessLabel = (sect) => {
    switch (sect) {
      case 'gold': return { text: 'SGC Gold Quote', style: 'text-amber-800 dark:text-yellow-500' };
      case 'catering': return { text: 'Salafiya Catering Plan', style: 'text-emerald-800 dark:text-emerald-400' };
      case 'real_estate': return { text: 'Realestate Deal', style: 'text-sky-800 dark:text-sky-400' };
      default: return { text: 'General Corporate', style: 'text-stone-700 dark:text-gray-300' };
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
      {/* Backdrop overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        onClick={onClose}
        className="absolute inset-0 bg-stone-950/55 dark:bg-[#060608]/85 backdrop-blur-sm cursor-pointer"
      />

      {/* Floating Side Drawer */}
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative w-full max-w-lg h-full bg-[#FAF7F2] dark:bg-[#0d101a] border-l border-stone-200 dark:border-yellow-500/15 shadow-2xl z-10 flex flex-col justify-between overflow-hidden"
      >
        
        {/* Drawer Header */}
        <div className="p-6 border-b border-stone-200 dark:border-yellow-500/10 flex items-center justify-between bg-white dark:bg-[#111525]">
          <div className="flex items-center gap-2.5 text-left">
            <ClipboardCheck className="w-5 h-5 text-amber-700 dark:text-yellow-500" />
            <div>
              <h3 className="font-serif text-lg font-bold text-stone-900 dark:text-white">Your Inquiries Inbox</h3>
              <p className="text-[11px] text-stone-500 dark:text-gray-400 mt-0.5">Locally stored submissions</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close inquiries inbox"
            className="p-2 rounded-full bg-stone-100 hover:bg-amber-500 text-stone-600 hover:text-stone-950 dark:bg-white/5 dark:text-gray-300 dark:hover:bg-yellow-500 dark:hover:text-[#060608] transition-all duration-200 border border-stone-200 dark:border-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body List */}
        <div className="flex-1 p-6 space-y-4 overflow-y-auto">
          <div className="flex items-center justify-between text-left mb-2">
            <span className="text-[11px] font-sans font-bold text-stone-500 dark:text-gray-400 tracking-wider uppercase block">
              Inquiry Logs ({displayedInquiries.length})
            </span>
          </div>

          {displayedInquiries.length > 0 ? (
            <div className="space-y-4">
              {displayedInquiries.map((inq) => {
                const label = getBusinessLabel(inq.businessSection);
                return (
                  <motion.div
                    key={inq.id}
                    layout
                    className="p-4 rounded-xl bg-white dark:bg-[#111525] border border-stone-200 dark:border-white/5 space-y-3 relative text-left group hover:border-amber-500/40 dark:hover:border-yellow-500/20 transition-all shadow-sm"
                  >
                    
                    <button
                      onClick={() => onDeleteInquiry(inq.id)}
                      className="absolute top-4 right-4 p-1.5 rounded text-stone-400 hover:text-red-600 hover:bg-red-50 dark:text-gray-500 dark:hover:text-red-400 dark:hover:bg-red-500/10 transition-all cursor-pointer"
                      title="Delete log"
                      aria-label="Delete inquiry log"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    {/* Clean unboxed metadata */}
                    <div className="flex items-center gap-2 flex-wrap pr-6 text-[11px]">
                      <span className={`font-bold uppercase tracking-wider ${label.style}`}>
                        {label.text}
                      </span>
                      <span className="text-stone-400 dark:text-gray-600" aria-hidden="true">·</span>
                      <span className="text-stone-500 dark:text-gray-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {inq.date}
                      </span>
                    </div>

                    {/* Customer info */}
                    <div className="space-y-1 pt-1">
                      <h4 className="font-sans font-bold text-sm text-stone-900 dark:text-white">{inq.name}</h4>
                      <div className="flex flex-col gap-1 text-xs text-stone-600 dark:text-gray-400">
                        <span className="flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-amber-700/70 dark:text-yellow-500/60" /> {inq.phone}
                        </span>
                        {inq.email && (
                          <span className="flex items-center gap-1.5">
                            <Mail className="w-3 h-3 text-amber-700/70 dark:text-yellow-500/60" /> {inq.email}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Content message block */}
                    <div className="bg-[#FAF7F2] dark:bg-[#0b0e1b] border border-stone-200/80 dark:border-white/5 rounded-lg p-3 text-xs text-stone-700 dark:text-gray-300 flex gap-2 items-start">
                      <MessageSquare className="w-3.5 h-3.5 text-amber-700/60 dark:text-yellow-500/50 mt-0.5 shrink-0" />
                      <p className="leading-relaxed whitespace-pre-line">{inq.message}</p>
                    </div>

                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="h-full flex flex-col justify-center items-center text-center space-y-4 py-12">
              <div className="w-16 h-16 rounded-full bg-amber-50 dark:bg-yellow-500/10 border border-amber-200 dark:border-yellow-500/15 flex items-center justify-center text-amber-700 dark:text-yellow-500">
                <ClipboardCheck className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h4 className="font-serif text-lg font-bold text-stone-900 dark:text-white">Inbox is Empty</h4>
                <p className="text-xs text-stone-600 dark:text-gray-400 max-w-xs leading-relaxed font-sans">
                  Submit a query through the contact form at the bottom, or use the Business Calculators to register immediate interest leads.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-4 bg-white dark:bg-[#111525] border-t border-stone-200 dark:border-yellow-500/10 text-[11px] text-stone-500 dark:text-gray-500 text-center">
          Persistently saved and registered in your client portal.
        </div>

      </motion.div>
    </div>
  );
}
