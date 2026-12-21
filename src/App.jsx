import { useState, useEffect, useRef } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import StatsBar from './components/StatsBar';
import BusinessSection from './components/BusinessSection';
import SubsidariesModals from './components/SubsidariesModals';
import AboutUs from './components/AboutUs';
import WhyChooseSGC from './components/WhyChooseSGC';
import ContactBanner from './components/ContactBanner';
import Footer from './components/Footer';
import MyInquiriesInbox from './components/MyInquiriesInbox';
import CompanyAdminDashboard from './components/CompanyAdminDashboard';
import GoldWebsite from './components/GoldWebsite';
import CateringWebsite from './components/CateringWebsite';
import RealEstateWebsite from './components/RealEstateWebsite';
import AboutPage from './components/AboutPage';
import KnowledgeCenter from './components/KnowledgeCenter';
import { 
  saveInquiryToFirestore, 
  auth, 
  subscribeToFirestoreInquiries,
  syncWithSupabase,
  subscribeToSupabaseRealtime
} from './lib/firestorePlaceholder';
import { deleteInquiryFromSupabase } from './lib/supabaseClient';
import { submitToFormBold } from './lib/formbold';
import { onAuthStateChanged } from 'firebase/auth';
import { appendInquiriesToSpreadsheet } from './lib/googleSheets';
import { sendInquiryEmail } from './lib/gmail';
import ToastContainer from './components/ToastContainer';
import WhatsAppFab from './components/WhatsAppFab';

export const ADMIN_EMAILS = [
  'salafimubashirlone@gmail.com',
  'salafiyagroupodcompanies@gmail.com',
  'salafiyagroupofcompanies@gmail.com',
  'muslimnazirlonekmr@gmail.com'
];

export default function App() {
  const [activeWebsite, setActiveWebsite] = useState(() => {
    try {
      const path = decodeURIComponent(window.location.pathname).toLowerCase();
      const hash = decodeURIComponent(window.location.hash).toLowerCase();
      const params = new URLSearchParams(window.location.search);
      
      if (
        path.includes('group') || 
        path.includes('portal') || 
        path.includes('corporate') || 
        hash.includes('group') || 
        hash.includes('corporate') || 
        params.get('division') === 'sgc' || 
        params.get('division') === 'group'
      ) {
        return 'sgc';
      }
      if (
        path.includes('sgc gold') || 
        path.includes('gold') || 
        hash.includes('gold') || 
        hash.includes('quote') || 
        hash.includes('instant-quote') || 
        params.get('division') === 'gold' ||
        params.get('quote')
      ) {
        return 'gold';
      }
      if (
        path.includes('catering') || 
        hash.includes('catering') || 
        params.get('division') === 'catering'
      ) {
        return 'catering';
      }
      if (
        path.includes('real_estate') || 
        path.includes('realestate') || 
        hash.includes('real_estate') || 
        params.get('division') === 'real_estate'
      ) {
        return 'real_estate';
      }
      if (
        path.includes('about') || 
        hash.includes('about') || 
        params.get('division') === 'about'
      ) {
        return 'about';
      }
      if (
        path.includes('knowledge') || 
        path.includes('resources') || 
        path.includes('blog') ||
        hash.includes('knowledge') || 
        params.get('division') === 'knowledge_center'
      ) {
        return 'knowledge_center';
      }
    } catch (e) {
      console.warn('Failed to parse active website from URL', e);
    }
    // Main default page when someone opens the site: SGC Gold
    return 'gold';
  });

  // URL sync logic to enable clean, bookmarkable URLs (like /SGC Gold or /Catering)
  useEffect(() => {
    try {
      const currentPath = decodeURIComponent(window.location.pathname).toLowerCase();
      if (activeWebsite === 'gold' && !currentPath.includes('sgc gold') && !currentPath.includes('gold') && currentPath !== '/' && currentPath !== '') {
        window.history.pushState({ website: 'gold' }, '', '/SGC Gold');
      } else if (activeWebsite === 'catering' && !currentPath.includes('catering')) {
        window.history.pushState({ website: 'catering' }, '', '/Catering');
      } else if (activeWebsite === 'real_estate' && !currentPath.includes('real_estate') && !currentPath.includes('realestate')) {
        window.history.pushState({ website: 'real_estate' }, '', '/Real Estate');
      } else if (activeWebsite === 'about' && !currentPath.includes('about')) {
        window.history.pushState({ website: 'about' }, '', '/About');
      } else if (activeWebsite === 'knowledge_center' && !currentPath.includes('knowledge')) {
        window.history.pushState({ website: 'knowledge_center' }, '', '/Knowledge Center');
      } else if (activeWebsite === 'sgc' && !currentPath.includes('group') && !currentPath.includes('portal')) {
        window.history.pushState({ website: 'sgc' }, '', '/Group Portal');
      }
    } catch (e) {
      console.warn('Failed to sync state to URL bar', e);
    }
  }, [activeWebsite]);

  // Listener to handle browser Back and Forward navigation buttons gracefully
  useEffect(() => {
    const handlePopState = () => {
      try {
        const path = decodeURIComponent(window.location.pathname).toLowerCase();
        const hash = decodeURIComponent(window.location.hash).toLowerCase();
        const params = new URLSearchParams(window.location.search);
        
        if (
          path.includes('group') || 
          path.includes('portal') || 
          path.includes('corporate') || 
          hash.includes('group') || 
          hash.includes('corporate') || 
          params.get('division') === 'sgc' || 
          params.get('division') === 'group'
        ) {
          setActiveWebsite('sgc');
        } else if (
          path.includes('sgc gold') || 
          path.includes('gold') || 
          hash.includes('gold') || 
          params.get('division') === 'gold'
        ) {
          setActiveWebsite('gold');
        } else if (
          path.includes('catering') || 
          hash.includes('catering') || 
          params.get('division') === 'catering'
        ) {
          setActiveWebsite('catering');
        } else if (
          path.includes('real_estate') || 
          path.includes('realestate') || 
          hash.includes('real_estate') || 
          params.get('division') === 'real_estate'
        ) {
          setActiveWebsite('real_estate');
        } else if (
          path.includes('about') || 
          hash.includes('about') || 
          params.get('division') === 'about'
        ) {
          setActiveWebsite('about');
        } else if (
          path.includes('knowledge') || 
          path.includes('resources') || 
          path.includes('blog') ||
          hash.includes('knowledge') || 
          params.get('division') === 'knowledge_center'
        ) {
          setActiveWebsite('knowledge_center');
        } else {
          setActiveWebsite('gold');
        }
      } catch (e) {
        console.warn('Failed to parse URL in popstate listener', e);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const [activeModalSection, setActiveModalSection] = useState(null);
  const [isInboxOpen, setIsInboxOpen] = useState(false);
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState(false);
  const [inquiries, setInquiries] = useState([]);
  const [toasts, setToasts] = useState([]);

  // Toast dispatch and management helpers
  const addToast = (message, type = 'success', description = '', duration = 5000) => {
    const id = Date.now() + Math.random().toString(36).substr(2, 5);
    setToasts((prev) => [...prev, { id, message, type, description, duration }]);
    
    if (type !== 'syncing') {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
    return id;
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Prefill buffers for contacting/inquiring directly from calculators or listings
  const [contactPrefillMsg, setContactPrefillMsg] = useState('');
  const [contactPrefillBiz, setContactPrefillBiz] = useState('general');

  const contactBannerRef = useRef(null);

  const [currentUser, setCurrentUser] = useState(null);
  const prevInquiryIdsRef = useRef(null);

  // Load local cache exclusively
  useEffect(() => {
    try {
      const stored = localStorage.getItem('sgc_customer_inquiries');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setInquiries(parsed);
        }
      }
    } catch (e) {
      console.error('Failed to read cached inquiries from local storage', e);
    }
  }, []);

  // Sync with Firestore in Real-time if admin is logged in
  useEffect(() => {
    let isMounted = true;
    let isAdminSession = false;
    let unsubscribeSnap = null;
    let unsubscribeSupabase = null;
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (user && ADMIN_EMAILS.includes(user.email)) {
        isAdminSession = true;
        // Fetch and merge Supabase inquiries initially; open realtime channel only if reachable
        syncWithSupabase().then(() => {
          if (isMounted && isAdminSession && !unsubscribeSupabase) {
            unsubscribeSupabase = subscribeToSupabaseRealtime();
          }
        });

        unsubscribeSnap = subscribeToFirestoreInquiries((liveInquiries) => {
          // Detect and alert on new real-time inquiries/leads
          if (prevInquiryIdsRef.current !== null && Array.isArray(liveInquiries)) {
            const currentIds = new Set(prevInquiryIdsRef.current);
            const newlyAdded = liveInquiries.filter(inq => inq && inq.id && !currentIds.has(inq.id));
            
            if (newlyAdded.length > 0) {
              newlyAdded.forEach((newInq) => {
                const sourceLabel = newInq.source ? ` (${newInq.source.toUpperCase()})` : '';
                addToast(
                  `New Lead Received!`,
                  'success',
                  `${newInq.name || 'A customer'} submitted an inquiry${sourceLabel}.`,
                  8000
                );
              });
            }
          }
          // Update tracking ref with latest IDs
          if (Array.isArray(liveInquiries)) {
            prevInquiryIdsRef.current = liveInquiries.map(inq => inq.id).filter(Boolean);
          }

          setInquiries(liveInquiries);
          try {
            localStorage.setItem('sgc_customer_inquiries', JSON.stringify(liveInquiries));
          } catch (e) {
            console.error('Failed to sync to local storage', e);
          }
        }, (err) => {
          console.error('[App] Firestore snapshot error:', err);
        });
      } else {
        isAdminSession = false;
        // Reset ref on signout
        prevInquiryIdsRef.current = null;
        // If logged out, reload from local storage to revert to personal cached inquiries
        if (unsubscribeSnap) {
          unsubscribeSnap();
          unsubscribeSnap = null;
        }
        if (unsubscribeSupabase) {
          unsubscribeSupabase();
          unsubscribeSupabase = null;
        }
        try {
          const stored = localStorage.getItem('sgc_customer_inquiries');
          if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) {
              setInquiries(parsed);
            }
          }
        } catch (e) {
          console.error('Failed to read local cache on signout', e);
        }
      }
    });

    return () => {
      isMounted = false;
      isAdminSession = false;
      unsubscribeAuth();
      if (unsubscribeSnap) {
        unsubscribeSnap();
      }
      if (unsubscribeSupabase) {
        unsubscribeSupabase();
      }
    };
  }, []);

  // Save inquiries to localStorage when modified
  const saveInquiriesToStorage = (updatedList) => {
    setInquiries(updatedList);
    try {
      localStorage.setItem('sgc_customer_inquiries', JSON.stringify(updatedList));
    } catch (e) {
      console.error('Failed to write inquiries database logs to local storage', e);
    }
  };

  // Callback to submit a new client inquiry
  const handleAddInquiry = async (newInq) => {
    const formattedInq = {
      ...newInq,
      id: newInq.id || `inq-${Date.now()}`,
      date: newInq.date || new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      syncedToSheets: Boolean(newInq.syncedToSheets),
      syncedToDatabase: true
    };

    console.log('[App] Storing lead in local storage for ID:', formattedInq.id);
    const updated = [formattedInq, ...inquiries.filter((item) => item.id !== formattedInq.id)];
    saveInquiriesToStorage(updated);

    // 1. FUTURE FIRESTORE INTEGRATION HOOK
    // This function conforms exactly to the database schema and handles the trigger.
    // Your developer/friend can connect the live database in 'src/lib/firestorePlaceholder.js'.
    try {
      await saveInquiryToFirestore(formattedInq);
    } catch (dbErr) {
      console.warn('[App] Firestore blueprint placeholder logged an issue:', dbErr);
    }

    // 1.5. FORMBOLD LEAD ROUTING WORKFLOW (https://formbold.com)
    // Dispatches every client inquiry across all website forms to FormBold serverless endpoint
    try {
      submitToFormBold({
        name: formattedInq.name,
        phone: formattedInq.phone,
        email: formattedInq.email,
        businessSection: formattedInq.businessSection,
        service: formattedInq.service || formattedInq.serviceType,
        source: formattedInq.source || 'SGC Lead Form',
        location: formattedInq.city || formattedInq.location,
        goldWeight: formattedInq.goldWeight,
        lender: formattedInq.lender,
        loanAmount: formattedInq.loanAmount,
        message: formattedInq.message,
        date: formattedInq.date
      }).then((res) => {
        if (res && res.success) {
          console.log('[App] Successfully recorded lead in FormBold.');
        } else {
          console.info('[App] FormBold dispatch result:', res?.error || 'Processed');
        }
      }).catch((err) => {
        console.warn('[App] FormBold transmission note:', err);
      });
    } catch (fbErr) {
      console.warn('[App] FormBold submission catch:', fbErr);
    }

    // 1.6. FORMSPREE LEAD ROUTING WORKFLOW
    // Send form data automatically to the requested Formspree endpoint: https://formspree.io/f/xzdldwdo
    try {
      fetch('https://formspree.io/f/xzdldwdo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          inquiryId: formattedInq.id,
          name: formattedInq.name,
          phone: formattedInq.phone,
          email: formattedInq.email || 'Not provided',
          division: formattedInq.businessSection,
          message: formattedInq.message || 'No additional details provided',
          dateSubmitted: formattedInq.date
        })
      }).then(res => {
        if (res.ok) {
          console.log('[App] Successfully dispatched lead to Formspree.');
        } else {
          console.warn('[App] Formspree returned non-ok status.');
        }
      }).catch(err => {
        console.error('[App] Error dispatching to Formspree:', err);
      });
    } catch (formspreeErr) {
      console.error('[App] Formspree submission failed:', formspreeErr);
    }

    addToast(
      'Inquiry Submitted!',
      'success',
      `Lead registered. Redirecting to WhatsApp (+91 91863 76081)...`,
      4500
    );

    // 2. WHATSAPP REDIRECTION WORKFLOW
    // Centralized redirection to the SGC J&K Mobile WhatsApp Desk: +91 91863 76081
    const divisionLabels = {
      gold: '👑 SGC Gold Buying & Loan Settlement',
      real_estate: '🏢 SGC Real Estate Advisory',
      catering: '🍽️ Salafiya Premium Catering Services',
      general: '💼 General Corporate Business Inquiry'
    };

    const label = divisionLabels[formattedInq.businessSection] || divisionLabels.general;
    let whatsappMessage = `*SGC GROUP OF COMPANIES - NEW CUSTOMER INQUIRY*\n\n` +
      `*Division:* ${label}\n` +
      `*Client Name:* ${formattedInq.name}\n` +
      `*Contact Number:* ${formattedInq.phone}\n`;

    if (formattedInq.service) {
      whatsappMessage += `*Service Requested:* ${formattedInq.service}\n`;
    }
    if (formattedInq.goldWeight) {
      whatsappMessage += `*Estimated Gold Weight:* ${formattedInq.goldWeight}\n`;
    }
    if (formattedInq.lender) {
      whatsappMessage += `*Pledged Lender:* ${formattedInq.lender}\n`;
    }
    if (formattedInq.loanAmount) {
      whatsappMessage += `*Approx Loan Due:* ${formattedInq.loanAmount}\n`;
    }
    if (formattedInq.city || formattedInq.location) {
      whatsappMessage += `*Preferred City:* ${formattedInq.city || formattedInq.location}\n`;
    }
    if (formattedInq.email && !formattedInq.email.includes('No email provided') && !formattedInq.email.includes('Direct Lead Form')) {
      whatsappMessage += `*Email Address:* ${formattedInq.email}\n`;
    }
    whatsappMessage += `*Message / Notes:* ${formattedInq.message || 'Customer requested call/valuation'}\n\n` +
      `_Hello SGC Desk, I just submitted an inquiry on your website and would like to chat on WhatsApp._`;

    const encodedText = encodeURIComponent(whatsappMessage);
    const whatsappUrl = `https://wa.me/919186376081?text=${encodedText}`;

    // Perform secure, responsive redirect after 600ms so the user sees the confirmation toast
    setTimeout(() => {
      try {
        const opened = window.open(whatsappUrl, '_blank');
        if (!opened || opened.closed || typeof opened.closed === 'undefined') {
          // Fallback if browser popup blocker stops new tab
          window.location.href = whatsappUrl;
        }
      } catch (err) {
        window.location.href = whatsappUrl;
      }
    }, 600);
  };

  // Delete inquiries
  const handleDeleteInquiry = async (id) => {
    const filtered = inquiries.filter(i => i.id !== id);
    saveInquiriesToStorage(filtered);

    // Sync deletion to Supabase (non-blocking if offline)
    try {
      await deleteInquiryFromSupabase(id);
    } catch (err) {
      console.warn('[Sync Engine] Supabase delete skipped:', err);
    }

    addToast(
      'Inquiry Deleted',
      'success',
      'The inquiry has been removed successfully from your active sessions and Supabase.',
      3500
    );
  };

  // Handles clicking "Submit Menu Quote" or "Book Payout Portfolio" in modal
  const handleModalInquire = (business, details) => {
    setActiveModalSection(null); // Close the active dialog modal
    setContactPrefillBiz(business);
    setContactPrefillMsg(details);

    // Call focus form on ContactBanner to slide it open and scroll smoothly
    setTimeout(() => {
      contactBannerRef.current?.focusForm();
    }, 100);
  };

  // Helper scroll triggers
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

  const handleClearPrefills = () => {
    setContactPrefillMsg('');
    setContactPrefillBiz('general');
  };

  if (activeWebsite === 'gold') {
    return (
      <>
        <GoldWebsite 
          onBackToParent={() => {
            setActiveWebsite('sgc');
            window.scrollTo(0, 0);
          }}
          onSubmitInquiry={handleAddInquiry}
        />
        <WhatsAppFab stackAboveQuote />
      </>
    );
  }

  if (activeWebsite === 'catering') {
    return (
      <>
        <CateringWebsite 
          onBackToParent={() => {
            setActiveWebsite('sgc');
            window.scrollTo(0, 0);
          }}
          onSubmitInquiry={handleAddInquiry}
        />
        <WhatsAppFab />
      </>
    );
  }

  if (activeWebsite === 'real_estate') {
    return (
      <>
        <RealEstateWebsite 
          onBackToParent={() => {
            setActiveWebsite('sgc');
            window.scrollTo(0, 0);
          }}
          onSubmitInquiry={handleAddInquiry}
        />
        <WhatsAppFab />
      </>
    );
  }

  if (activeWebsite === 'about') {
    return (
      <>
        <AboutPage 
          onBackToParent={() => {
            setActiveWebsite('sgc');
            window.scrollTo(0, 0);
          }}
          onOpenInquiries={() => setIsInboxOpen(true)}
          inquiriesCount={inquiries.length}
          onOpenAdminDashboard={() => setIsAdminDashboardOpen(true)}
          onSubmitInquiry={handleAddInquiry}
        />
        <WhatsAppFab />
      </>
    );
  }

  if (activeWebsite === 'knowledge_center') {
    return (
      <>
        <KnowledgeCenter 
          onBackToParent={() => {
            setActiveWebsite('sgc');
            window.scrollTo(0, 0);
          }}
          onSubmitInquiry={handleAddInquiry}
        />
        <WhatsAppFab />
      </>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#FAF7F2] dark:bg-[#060608] font-sans antialiased text-stone-900 dark:text-[#f3f4f6] transition-colors duration-200">
      
      {/* Primary Sticky Header */}
      <Navbar 
        onOpenInquiries={() => setIsInboxOpen(true)}
        inquiriesCount={inquiries.length}
        onOpenAdminDashboard={() => setIsAdminDashboardOpen(true)}
        onOpenAboutPage={() => {
          setActiveWebsite('about');
          window.scrollTo(0, 0);
        }}
        onSelectGoldWebsite={() => {
          setActiveWebsite('gold');
          window.scrollTo(0, 0);
        }}
        onOpenKnowledgeCenter={() => {
          setActiveWebsite('knowledge_center');
          window.scrollTo(0, 0);
        }}
        activeWebsite={activeWebsite}
      />

      <main className="relative pb-4">
        
        {/* Hero Section */}
        <Hero 
          onExploreBusinesses={() => scrollToSection('businesses')}
          onAboutSgc={() => {
            setActiveWebsite('about');
            window.scrollTo(0, 0);
          }}
        />

        {/* Translucent Key Statistics Bar overlay */}
        <StatsBar />

        {/* About the parent company structure (SGC) and values */}
        <AboutUs 
          onOpenAboutPage={() => {
            setActiveWebsite('about');
            window.scrollTo(0, 0);
          }}
        />

        {/* Core modular business divisions (cards with details popup trigger) */}
        <BusinessSection 
          onExploreBusiness={(id) => {
            setActiveWebsite(id);
            window.scrollTo(0, 0);
          }}
        />

        {/* Why Choose SGC / Commitments Grid */}
        <WhyChooseSGC />

        {/* Contact Ornate Banner & Advisory form */}
        <ContactBanner
          ref={contactBannerRef}
          onSubmitInquiry={handleAddInquiry}
          prefillMessage={contactPrefillMsg}
          prefillBusiness={contactPrefillBiz}
          onClearPrefills={handleClearPrefills}
        />

      </main>

      {/* Ornate Sitemaps Footer */}
      <Footer 
        onOpenAboutPage={() => {
          setActiveWebsite('about');
          window.scrollTo(0, 0);
        }}
        onOpenKnowledgeCenter={() => {
          setActiveWebsite('knowledge_center');
          window.scrollTo(0, 0);
        }}
      />

      {/* Subsidary Interactive Dialog Modals (Gold estimator, Catering cost menu planner) */}
      <SubsidariesModals
        activeSection={activeModalSection}
        onClose={() => setActiveModalSection(null)}
        onInquire={handleModalInquire}
      />

      {/* Submitted Inquiries Customer Drawer inbox */}
      <MyInquiriesInbox
        isOpen={isInboxOpen}
        onClose={() => setIsInboxOpen(false)}
        inquiries={inquiries}
        onDeleteInquiry={handleDeleteInquiry}
        onUpdateInquiries={saveInquiriesToStorage}
      />

      {/* Central Secured Corporate Admin Dashboard */}
      {isAdminDashboardOpen && (
        <CompanyAdminDashboard
          isOpen={isAdminDashboardOpen}
          onClose={() => setIsAdminDashboardOpen(false)}
          inquiries={inquiries}
          onDeleteInquiry={handleDeleteInquiry}
          onUpdateInquiries={saveInquiriesToStorage}
        />
      )}

      {/* Floating WhatsApp Direct Inquiry Button */}
      {!isAdminDashboardOpen && <WhatsAppFab />}

      {/* Modern Fixed Toast notifications banner container overlay */}
      <ToastContainer toasts={toasts} removeToast={removeToast} />

    </div>
  );
}
