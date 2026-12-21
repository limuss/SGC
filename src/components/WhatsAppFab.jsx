import React from 'react';

const WHATSAPP_NUMBER = '917889434741';
const WHATSAPP_DISPLAY = '+91-7889434741';
const DEFAULT_MESSAGE = 'Hello, I would like to make a direct inquiry.';

export default function WhatsAppFab({ stackAboveQuote = false }) {
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(DEFAULT_MESSAGE)}`;

  const handleTrackClick = () => {
    if (typeof window !== 'undefined' && Array.isArray(window.dataLayer)) {
      window.dataLayer.push({
        event: 'whatsapp_fab_click',
        event_category: 'WhatsApp',
        event_label: `Direct Inquiry ${WHATSAPP_DISPLAY}`,
        link_url: whatsappUrl,
        element_id: 'whatsapp-floating-action-btn',
      });
    }
  };

  return (
    <div
      className={`fixed right-5 z-30 flex items-center gap-3 ${
        stackAboveQuote ? 'bottom-20' : 'bottom-5'
      }`}
    >
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        id="whatsapp-floating-action-btn"
        data-track="whatsapp-fab-click"
        aria-label={`Chat with us on WhatsApp at ${WHATSAPP_DISPLAY}`}
        title={`WhatsApp Direct Inquiry (${WHATSAPP_DISPLAY})`}
        onClick={handleTrackClick}
        className="group relative flex items-center justify-center w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-[0_10px_28px_rgba(37,211,102,0.35)] hover:shadow-[0_14px_34px_rgba(37,211,102,0.5)] ring-2 ring-white/80 dark:ring-white/15 hover:ring-emerald-300/80 transition-all duration-200 hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF7F2] dark:focus-visible:ring-offset-[#060608]"
      >
        {/* Subtle hover label on larger screens */}
        <span className="pointer-events-none hidden sm:flex items-center gap-2 absolute right-full mr-3 px-3.5 py-2 rounded-lg bg-white/95 dark:bg-[#0d101a]/95 border border-stone-200 dark:border-emerald-500/30 text-stone-900 dark:text-white text-xs font-medium whitespace-nowrap shadow-lg opacity-0 translate-x-1.5 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200">
          <span className="w-2 h-2 rounded-full bg-[#25D366] shrink-0" />
          <span className="tracking-wide">WhatsApp Inquiry</span>
          <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">{WHATSAPP_DISPLAY}</span>
        </span>

        {/* Official WhatsApp Icon */}
        <svg
          viewBox="0 0 32 32"
          fill="currentColor"
          aria-hidden="true"
          className="w-7 h-7"
        >
          <path d="M16.004 2.667C8.64 2.667 2.667 8.64 2.667 16c0 2.353.615 4.65 1.784 6.674L2.667 29.333l6.842-1.747A13.28 13.28 0 0 0 16.004 29.333C23.368 29.333 29.333 23.36 29.333 16S23.368 2.667 16.004 2.667zm0 24.426c-2.017 0-3.992-.542-5.714-1.565l-.41-.244-4.06 1.037 1.084-3.957-.267-.424A11.042 11.042 0 0 1 4.907 16c0-6.118 4.978-11.093 11.097-11.093 6.116 0 11.09 4.975 11.09 11.093 0 6.117-4.974 11.093-11.09 11.093zm6.084-8.308c-.334-.167-1.974-.974-2.28-1.085-.305-.111-.528-.167-.75.167-.223.334-.862 1.085-1.057 1.308-.195.222-.39.25-.723.083-.334-.167-1.409-.52-2.683-1.656-.992-.884-1.661-1.976-1.856-2.31-.195-.333-.02-.514.146-.68.15-.15.334-.39.5-.584.167-.195.223-.334.334-.556.111-.223.056-.417-.028-.584-.083-.167-.75-1.808-1.029-2.476-.271-.65-.546-.562-.75-.573-.194-.01-.417-.012-.64-.012s-.584.084-.89.418c-.306.334-1.167 1.14-1.167 2.782s1.196 3.227 1.363 3.45c.167.222 2.353 3.593 5.7 5.039.797.344 1.419.55 1.903.704.8.254 1.528.218 2.104.132.642-.096 1.974-.807 2.252-1.586.278-.779.278-1.447.195-1.586-.084-.14-.306-.223-.64-.39z" />
        </svg>
      </a>
    </div>
  );
}
