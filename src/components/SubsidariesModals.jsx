import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Calculator, Info, CheckCircle, 
  Plus, Minus, MapPin, 
  Maximize2, BedDouble, Bath, ChevronRight, 
  SlidersHorizontal, Filter, RefreshCw 
} from 'lucide-react';
import { GOLD_RATES, CATERING_MENU_ITEMS, REAL_ESTATE_LISTINGS } from '../data';
import { useLiveGoldRates } from '../services/goldRateService';

export default function SubsidariesModals({ activeSection, onClose, onInquire }) {
  const { 
    rates: liveGoldRates, 
    loading: isRatesLoading, 
    lastUpdated: ratesLastUpdated, 
    refreshRates 
  } = useLiveGoldRates();

  const [goldWeight, setGoldWeight] = useState(10);
  const [goldPurity, setGoldPurity] = useState('22K');
  const serviceChargePercent = 3;

  const goldCalculation = useMemo(() => {
    const rateGram = liveGoldRates?.[goldPurity] || GOLD_RATES[goldPurity] || 14070;
    const totalMarketValue = goldWeight * rateGram;
    const serviceCharge = (totalMarketValue * serviceChargePercent) / 100;
    const estimatedPayout = totalMarketValue - serviceCharge;

    return {
      ratePerGram: rateGram,
      marketValue: totalMarketValue,
      serviceCharge,
      payout: estimatedPayout,
    };
  }, [goldWeight, goldPurity, liveGoldRates]);

  const [guestCount, setGuestCount] = useState(150);
  const [selectedMenuItems, setSelectedMenuItems] = useState(['app-1', 'main-2', 'des-1', 'bev-1']);

  const handleToggleMenuItem = (id) => {
    setSelectedMenuItems(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const menuCalculation = useMemo(() => {
    const baseItems = CATERING_MENU_ITEMS.filter(item => selectedMenuItems.includes(item.id));
    const costPerPlate = baseItems.reduce((acc, item) => acc + item.pricePerPerson, 0);
    const subtotal = costPerPlate * guestCount;
    const serviceFeePercent = 10;
    const serviceCharge = (subtotal * serviceFeePercent) / 100;
    const grandTotal = subtotal + serviceCharge;

    return {
      costPerPlate,
      subtotal,
      serviceCharge,
      grandTotal,
      selectedCount: baseItems.length,
      itemsSummary: baseItems.map(i => i.name).join(', ')
    };
  }, [guestCount, selectedMenuItems]);

  const [selectedTypeFilter, setSelectedTypeFilter] = useState('All');
  const [maxPriceFilter, setMaxPriceFilter] = useState(40000000);

  const filteredProperties = useMemo(() => {
    return REAL_ESTATE_LISTINGS.filter(prop => {
      const typeMatch = selectedTypeFilter === 'All' || prop.type === selectedTypeFilter;
      const budgetMatch = prop.priceNum <= maxPriceFilter;
      return typeMatch && budgetMatch;
    });
  }, [selectedTypeFilter, maxPriceFilter]);

  const handleCateringBooking = () => {
    onInquire(
      'catering', 
      `Plan for ${guestCount} guests. Menu includes: ${menuCalculation.itemsSummary}. Total Plate Cost: ₹${menuCalculation.costPerPlate}. Est: ₹${menuCalculation.grandTotal.toLocaleString('en-IN')}`
    );
  };

  const handleGoldBooking = () => {
    onInquire(
      'gold', 
      `Request Quote - Weight: ${goldWeight}g Purity: ${goldPurity}. Est payout: ₹${goldCalculation.payout.toLocaleString('en-IN')}`
    );
  };

  const handlePropertyBooking = (prop) => {
    onInquire(
      'real_estate', 
      `Interested in commercial/residential property: "${prop.title}" (${prop.id}) located in ${prop.location} valued at ${prop.price}.`
    );
  };

  return (
    <AnimatePresence>
      {activeSection && (
        <div className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden flex items-center justify-center p-4">
          
          {/* Overlay Background */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-stone-950/60 dark:bg-[#060608]/90 backdrop-blur-md cursor-pointer"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="relative bg-[#FAF7F2] dark:bg-[#0d101a] border border-stone-200 dark:border-yellow-500/20 rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto shadow-2xl z-10 p-6 md:p-8 text-left"
          >
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-600"></div>
            
            <button
              onClick={onClose}
              aria-label="Close modal"
              className="absolute top-6 right-6 p-2 rounded-full bg-white hover:bg-amber-500 text-stone-600 hover:text-stone-950 dark:bg-white/5 dark:text-gray-300 dark:hover:bg-yellow-500 dark:hover:text-[#060608] transition-all duration-200 border border-stone-200 dark:border-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {activeSection === 'gold' && (
              <div className="space-y-6">
                <div className="pr-10">
                  <span className="text-[11px] uppercase tracking-[0.25em] font-bold text-amber-800 dark:text-yellow-500">SGC Gold Division</span>
                  <h3 className="font-serif text-3xl font-bold text-stone-900 dark:text-white mt-1">
                    Gold Liquidation &amp; Settlement Services
                  </h3>
                  <p className="text-sm text-stone-600 dark:text-gray-400 font-sans mt-2 max-w-2xl">
                    SGC Gold operates with maximum precision using state-of-the-art gold testing machinery. We provide spot market value estimation with fully secure, ultra-transparent operations in high-privacy suites.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  
                  {/* Left Column */}
                  <div className="lg:col-span-5 space-y-5">
                    <div className="bg-white dark:bg-[#101423] border border-stone-200 dark:border-yellow-500/10 p-5 rounded-xl space-y-4 shadow-sm">
                      <h4 className="font-serif text-lg font-bold text-amber-800 dark:text-yellow-500 flex items-center gap-2">
                        <Info className="w-4 h-4 text-amber-700 dark:text-yellow-400" />
                        Our Gold Services
                      </h4>
                      <ul className="space-y-3.5">
                        <li className="flex items-start gap-2.5">
                          <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-500 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-bold text-stone-900 dark:text-gray-200">Gold Buying &amp; Exchanges</p>
                            <p className="text-xs text-stone-600 dark:text-gray-400 mt-0.5">We acquire direct gold ornaments, gold coins and bullion at official market payouts.</p>
                          </div>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-500 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-bold text-stone-900 dark:text-gray-200">Gold Loan Settlements</p>
                            <p className="text-xs text-stone-600 dark:text-gray-400 mt-0.5">Overburdened by bank interest? We settle your bank or gold loan directly, reclaim your locked ornaments, and pay you the remaining cash surplus immediately.</p>
                          </div>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-500 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-bold text-stone-900 dark:text-gray-200">Tamper-Proof Cabinets</p>
                            <p className="text-xs text-stone-600 dark:text-gray-400 mt-0.5">Gold melting and purity evaluations happen entirely in front of your eyes using certified testing technology.</p>
                          </div>
                        </li>
                      </ul>
                    </div>

                    <div className="bg-amber-50 dark:bg-amber-500/5 border border-amber-200 dark:border-yellow-500/20 p-4 rounded-xl text-xs text-amber-900 dark:text-amber-400 flex gap-2.5 items-start">
                      <CheckCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
                      <p className="leading-relaxed">
                        <strong>Requirements for Payout:</strong> Valid government identity card (Aadhaar / PAN / Passport), original purchase bill or jewelry invoices (if available) for seamless ownership assurance.
                      </p>
                    </div>
                  </div>

                  {/* Right Column: Gold Calculator */}
                  <div className="lg:col-span-7 bg-white dark:bg-[#111525] border border-stone-200 dark:border-yellow-500/15 p-6 rounded-xl space-y-6 shadow-sm dark:shadow-2xl relative overflow-hidden">
                    
                    <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-yellow-500/10">
                      <div className="flex items-center gap-2.5">
                        <Calculator className="w-5 h-5 text-amber-700 dark:text-yellow-500" />
                        <h4 className="font-serif text-lg font-bold text-stone-900 dark:text-white">Live Gold Payout Estimator</h4>
                      </div>
                      <button
                        type="button"
                        onClick={refreshRates}
                        disabled={isRatesLoading}
                        className="text-[11px] font-mono text-stone-600 hover:text-amber-800 dark:text-gray-400 dark:hover:text-yellow-400 flex items-center gap-1.5 transition-colors cursor-pointer py-1 px-2.5 rounded bg-stone-100 dark:bg-white/5"
                        title="Sync with live market spot price"
                      >
                        <RefreshCw className={`w-3 h-3 ${isRatesLoading ? 'animate-spin text-amber-700 dark:text-yellow-400' : ''}`} />
                        <span>{isRatesLoading ? 'Syncing...' : 'Live Feed'}</span>
                      </button>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <label className="text-stone-700 dark:text-gray-300 font-semibold uppercase tracking-wider">Gold Net Weight (Grams)</label>
                        <span className="font-sans font-bold text-amber-800 dark:text-yellow-500 bg-amber-50 dark:bg-yellow-500/10 px-2.5 py-1 rounded text-sm tabular-nums">{goldWeight} g</span>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setGoldWeight(w => Math.max(1, w - 5))}
                          className="w-10 h-10 rounded-lg bg-stone-100 hover:bg-amber-500 hover:text-stone-950 dark:bg-[#1c2136] dark:hover:bg-yellow-500 dark:hover:text-black flex items-center justify-center font-bold text-stone-800 dark:text-white transition-colors cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <input
                          type="range"
                          min="1"
                          max="250"
                          value={goldWeight}
                          onChange={(e) => setGoldWeight(Number(e.target.value))}
                          className="flex-1 accent-amber-600 dark:accent-yellow-500 cursor-pointer h-1.5 bg-stone-200 dark:bg-[#1a1d2e] rounded-lg"
                        />
                        <button
                          onClick={() => setGoldWeight(w => Math.min(500, w + 5))}
                          className="w-10 h-10 rounded-lg bg-stone-100 hover:bg-amber-500 hover:text-stone-950 dark:bg-[#1c2136] dark:hover:bg-yellow-500 dark:hover:text-black flex items-center justify-center font-bold text-stone-800 dark:text-white transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="text-xs text-stone-700 dark:text-gray-300 font-semibold uppercase tracking-wider block">Select Purity Caratage</label>
                        <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-mono font-semibold">
                          {ratesLastUpdated}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {Object.keys(GOLD_RATES).map((carat) => {
                          const currentRate = (liveGoldRates || GOLD_RATES)[carat];
                          return (
                            <button
                              key={carat}
                              onClick={() => setGoldPurity(carat)}
                              className={`py-2.5 px-1 rounded-lg text-xs font-bold border transition-all duration-200 cursor-pointer text-center ${
                                goldPurity === carat
                                  ? 'bg-amber-500 dark:bg-yellow-500 border-amber-500 dark:border-yellow-500 text-stone-950 shadow-sm'
                                  : 'bg-[#FAF7F2] dark:bg-[#151a2e] border-stone-200 dark:border-yellow-500/15 hover:border-amber-500/50 text-stone-800 dark:text-gray-300'
                              }`}
                            >
                              <span className="block">{carat}</span>
                              <span className={`block text-[10px] font-mono tabular-nums mt-0.5 ${goldPurity === carat ? 'text-stone-950 font-extrabold' : 'text-emerald-700 dark:text-emerald-400 font-semibold'}`}>
                                ₹{currentRate ? currentRate.toLocaleString('en-IN') : '...'}/g
                              </span>
                              <span className="block text-[9px] opacity-75 mt-0.5">
                                {carat === '24K' ? '99.9%' : carat === '22K' ? '91.6%' : carat === '18K' ? '75%' : '58%'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="bg-[#FAF7F2] dark:bg-[#0b0e1b] border border-stone-200/80 dark:border-white/5 rounded-lg p-4 space-y-2">
                      <div className="flex justify-between text-xs text-stone-600 dark:text-gray-400">
                        <span>Rate / Gram ({goldPurity})</span>
                        <span className="font-mono tabular-nums text-stone-900 dark:text-gray-200">₹{goldCalculation.ratePerGram.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between text-xs text-stone-600 dark:text-gray-400">
                        <span>Pure Content Value</span>
                        <span className="font-mono tabular-nums text-stone-900 dark:text-gray-200">₹{goldCalculation.marketValue.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between text-xs text-stone-600 dark:text-gray-400">
                        <span>Service Charge ({serviceChargePercent}%)</span>
                        <span className="font-mono tabular-nums text-red-600 dark:text-red-400">- ₹{goldCalculation.serviceCharge.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="border-t border-stone-200 dark:border-yellow-500/10 pt-2.5 flex justify-between items-center mt-2">
                        <span className="text-xs font-bold text-amber-800 dark:text-yellow-500 uppercase tracking-wider">Estimated Cash Payout</span>
                        <span className="font-mono tabular-nums text-lg font-bold text-emerald-700 dark:text-emerald-400">
                          ₹{Math.round(goldCalculation.payout).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={handleGoldBooking}
                      className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-stone-950 font-bold text-xs tracking-widest uppercase py-4 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                    >
                      <span>Book Instant Payout Consultation</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                </div>
              </div>
            )}

            {activeSection === 'catering' && (
              <div className="space-y-6">
                <div className="pr-10">
                  <span className="text-[11px] uppercase tracking-[0.25em] font-bold text-emerald-700 dark:text-emerald-400">Salafiya Enterprises</span>
                  <h3 className="font-serif text-3xl font-bold text-stone-900 dark:text-white mt-1">
                    Catering Hospitality &amp; Menu Coordinator
                  </h3>
                  <p className="text-sm text-stone-600 dark:text-gray-400 font-sans mt-2 max-w-2xl">
                    From grand traditional Kashmiri weddings serving multi-course Saffron Wazwan feasts, to high-end corporate summits and gatherings. We combine pristine kitchen hygiene with exquisite culinary excellence.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  
                  {/* Menu List */}
                  <div className="lg:col-span-7 bg-white dark:bg-[#111525] border border-stone-200 dark:border-emerald-500/15 p-6 rounded-xl space-y-4 shadow-sm">
                    <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-emerald-500/10 flex-wrap gap-2">
                      <h4 className="font-serif text-lg font-bold text-stone-900 dark:text-white flex items-center gap-2">
                        <SlidersHorizontal className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                        Select Items to Build Your Party Menu
                      </h4>
                      <span className="text-[11px] text-emerald-800 dark:text-emerald-400 font-semibold">
                        Kashmiri Heritage · Veg &amp; Non-Veg
                      </span>
                    </div>

                    <div className="space-y-4 max-h-[380px] overflow-y-auto pr-2">
                      {['appetizers', 'mains', 'desserts', 'beverages'].map((cat) => (
                        <div key={cat} className="space-y-2">
                          <h5 className="text-[11px] text-emerald-800 dark:text-emerald-400 font-bold uppercase tracking-[0.2em] bg-emerald-50 dark:bg-emerald-500/5 py-1.5 px-3 rounded">
                            {cat}
                          </h5>
                          <div className="grid grid-cols-1 gap-2">
                            {CATERING_MENU_ITEMS.filter(item => item.category === cat).map((item) => {
                              const isChecked = selectedMenuItems.includes(item.id);
                              return (
                                <div
                                  key={item.id}
                                  onClick={() => handleToggleMenuItem(item.id)}
                                  className={`p-3 rounded-lg border text-xs flex items-center justify-between cursor-pointer transition-all duration-200 ${
                                    isChecked
                                      ? 'bg-emerald-50/80 dark:bg-emerald-500/10 border-emerald-600 dark:border-emerald-500 text-stone-900 dark:text-white'
                                      : 'bg-[#FAF7F2] dark:bg-[#151a2e] border-stone-200 dark:border-white/5 hover:border-emerald-500/40 text-stone-700 dark:text-gray-300'
                                  }`}
                                >
                                  <div className="flex gap-2.5 items-start">
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() => {}}
                                      className="accent-emerald-600 dark:accent-emerald-500 rounded mt-0.5 shrink-0"
                                    />
                                    <div>
                                      <p className="font-bold text-stone-900 dark:text-white">{item.name}</p>
                                      <p className="text-[11px] text-stone-600 dark:text-gray-400 mt-0.5">{item.description}</p>
                                    </div>
                                  </div>
                                  <span className="font-mono tabular-nums text-emerald-800 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1 rounded shrink-0 ml-2">
                                    ₹{item.pricePerPerson} <span className="text-[9px] font-normal text-stone-500 dark:text-gray-400">/plate</span>
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Catering Budget Calculator */}
                  <div className="lg:col-span-5 bg-white dark:bg-[#111525] border border-stone-200 dark:border-emerald-500/15 p-6 rounded-xl space-y-6 shadow-sm relative overflow-hidden">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-stone-200 dark:border-emerald-500/10">
                      <Calculator className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                      <h4 className="font-serif text-lg font-bold text-stone-900 dark:text-white">Event Budget Estimates</h4>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <label className="text-stone-700 dark:text-gray-300 font-semibold uppercase tracking-wider">Expected Guest Count</label>
                        <span className="font-sans font-bold text-emerald-800 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1 rounded text-sm tabular-nums">{guestCount} Guests</span>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setGuestCount(g => Math.max(50, g - 50))}
                          className="w-10 h-10 rounded-lg bg-stone-100 hover:bg-emerald-600 hover:text-white dark:bg-[#1c2136] dark:hover:bg-emerald-500 dark:hover:text-black flex items-center justify-center font-bold text-stone-800 dark:text-white transition-colors cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <input
                          type="range"
                          min="50"
                          max="2000"
                          step="25"
                          value={guestCount}
                          onChange={(e) => setGuestCount(Number(e.target.value))}
                          className="flex-1 accent-emerald-600 dark:accent-emerald-400 cursor-pointer h-1.5 bg-stone-200 dark:bg-[#1a1d2e] rounded-lg"
                        />
                        <button
                          onClick={() => setGuestCount(g => Math.min(3000, g + 50))}
                          className="w-10 h-10 rounded-lg bg-stone-100 hover:bg-emerald-600 hover:text-white dark:bg-[#1c2136] dark:hover:bg-emerald-500 dark:hover:text-black flex items-center justify-center font-bold text-stone-800 dark:text-white transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 p-3 rounded-lg bg-[#FAF7F2] dark:bg-[#0c0f1b] border border-stone-200/80 dark:border-white/5">
                      <span className="text-[10px] text-emerald-800 dark:text-emerald-400 uppercase font-bold tracking-widest block">Selected Menu Items ({menuCalculation.selectedCount})</span>
                      <p className="text-xs text-stone-700 dark:text-gray-300 overflow-hidden line-clamp-2 leading-relaxed">
                        {menuCalculation.selectedCount > 0 ? menuCalculation.itemsSummary : 'No items selected yet. Choose items on the left.'}
                      </p>
                    </div>

                    <div className="space-y-2 rounded-lg bg-[#FAF7F2] dark:bg-[#0c0f1b] border border-stone-200/80 dark:border-white/5 p-4 text-xs">
                      <div className="flex justify-between text-stone-600 dark:text-gray-400">
                        <span>Plate Cost (Food only)</span>
                        <span className="font-mono tabular-nums text-stone-900 dark:text-gray-200">₹{menuCalculation.costPerPlate} / Plate</span>
                      </div>
                      <div className="flex justify-between text-stone-600 dark:text-gray-400">
                        <span>Food Subtotal ({guestCount} plates)</span>
                        <span className="font-mono tabular-nums text-stone-900 dark:text-gray-200">₹{menuCalculation.subtotal.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between text-stone-600 dark:text-gray-400">
                        <span>Setup, Hospitality &amp; Staff (10%)</span>
                        <span className="font-mono tabular-nums text-stone-900 dark:text-gray-200">₹{menuCalculation.serviceCharge.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="border-t border-stone-200 dark:border-emerald-500/10 pt-2.5 flex justify-between mt-2 font-bold text-sm">
                        <span className="text-emerald-800 dark:text-emerald-400 uppercase tracking-wider text-xs">Estimated Event Budget</span>
                        <span className="font-mono tabular-nums text-lg text-emerald-700 dark:text-emerald-400">
                          ₹{menuCalculation.grandTotal.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={handleCateringBooking}
                      disabled={menuCalculation.selectedCount === 0}
                      className="w-full bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-white dark:text-[#070912] font-bold text-xs tracking-widest uppercase py-4 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                    >
                      <span>Submit Food Menu Inquiry</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                </div>
              </div>
            )}

            {activeSection === 'real_estate' && (
              <div className="space-y-6">
                <div className="pr-10">
                  <span className="text-[11px] uppercase tracking-[0.25em] font-bold text-sky-700 dark:text-sky-400">Salafi Realestate</span>
                  <h3 className="font-serif text-3xl font-bold text-stone-900 dark:text-white mt-1">
                    Premium Real Estate &amp; Property Investments
                  </h3>
                  <p className="text-sm text-stone-600 dark:text-gray-400 font-sans mt-2 max-w-2xl">
                    SGC Property and Land Developers offers verified, conflict-free, high-return residential lands, commercial development sites, retail office zones, and houses across Srinagar and Chandigarh.
                  </p>
                </div>

                <div className="space-y-5">
                  {/* Filters Bar Row */}
                  <div className="bg-white dark:bg-[#111525] border border-stone-200 dark:border-sky-500/10 p-4 rounded-xl flex flex-wrap gap-4 justify-between items-center shadow-sm">
                    
                    <div className="flex items-center gap-2.5">
                      <Filter className="w-4 h-4 text-sky-700 dark:text-sky-400" />
                      <span className="text-xs text-stone-700 dark:text-gray-300 font-bold uppercase tracking-wider">Filter Properties:</span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {['All', 'Commercial', 'Residential Sale', 'Residential Rental', 'Plot / Land'].map((type) => (
                        <button
                          key={type}
                          onClick={() => setSelectedTypeFilter(type)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer ${
                            selectedTypeFilter === type
                              ? 'bg-sky-700 text-white dark:bg-sky-500 dark:text-[#0d101a]'
                              : 'bg-[#FAF7F2] hover:bg-stone-200/70 text-stone-700 border border-stone-200 dark:bg-[#151a2e] dark:hover:bg-[#1a213b] dark:text-gray-300 dark:border-white/5'
                          }`}
                        >
                          {type}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-stone-600 dark:text-gray-400">Max Budget:</span>
                      <select
                        value={maxPriceFilter}
                        onChange={(e) => setMaxPriceFilter(Number(e.target.value))}
                        className="bg-[#FAF7F2] dark:bg-[#151a2e] border border-stone-300 dark:border-sky-500/20 text-sky-800 dark:text-sky-400 text-xs font-bold rounded-lg px-2.5 py-1.5 outline-none"
                      >
                        <option value={500000}>Under ₹5 Lakhs (Rent)</option>
                        <option value={10000000}>Under ₹1 Crore</option>
                        <option value={20000000}>Under ₹2 Crore</option>
                        <option value={50000000}>Under ₹5 Crore</option>
                      </select>
                    </div>
                  </div>

                  {filteredProperties.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredProperties.map((prop) => (
                        <div
                          key={prop.id}
                          className="bg-white dark:bg-[#111525] border border-stone-200 dark:border-white/5 rounded-xl overflow-hidden shadow-sm flex flex-col justify-between group hover:border-sky-500/50 transition-colors"
                        >
                          <div>
                            <div className="relative aspect-[4/3] overflow-hidden">
                              <img
                                src={prop.image}
                                alt={prop.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                              />
                              <div className="absolute top-3 left-3 bg-sky-700 dark:bg-sky-500 text-white dark:text-[#0d101a] text-[10px] font-extrabold px-2.5 py-1 rounded uppercase tracking-wider">
                                {prop.tag}
                              </div>
                            </div>

                            <div className="p-4 space-y-3">
                              <span className="text-[10px] text-sky-700 dark:text-sky-400 font-semibold tracking-wider block leading-none uppercase">
                                {prop.type}
                              </span>
                              <h5 className="font-serif text-base font-bold text-stone-900 dark:text-white group-hover:text-sky-700 dark:group-hover:text-sky-400 transition-colors leading-snug">
                                {prop.title}
                              </h5>
                              <div className="flex items-center gap-1.5 text-xs text-stone-600 dark:text-gray-400">
                                <MapPin className="w-3.5 h-3.5 text-sky-700 dark:text-sky-500 shrink-0" />
                                <span className="truncate">{prop.location}</span>
                              </div>

                              <div className="flex items-center gap-3 pt-2 text-[11px] text-stone-600 dark:text-gray-400 border-t border-stone-100 dark:border-sky-500/10">
                                <span className="flex items-center gap-1">
                                  <Maximize2 className="w-3.5 h-3.5 text-sky-700/80 dark:text-sky-500/80" /> {prop.area}
                                </span>
                                {prop.bedrooms && (
                                  <span className="flex items-center gap-1 border-l border-stone-200 dark:border-white/10 pl-3">
                                    <BedDouble className="w-3.5 h-3.5 text-sky-700/80 dark:text-sky-500/80" /> {prop.bedrooms} Bed
                                  </span>
                                )}
                                {prop.bathrooms && (
                                  <span className="flex items-center gap-1 border-l border-stone-200 dark:border-white/10 pl-3">
                                    <Bath className="w-3.5 h-3.5 text-sky-700/80 dark:text-sky-500/80" /> {prop.bathrooms} Bath
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="p-4 bg-stone-50 dark:bg-[#0c101c] border-t border-stone-100 dark:border-white/5 flex items-center justify-between gap-4">
                            <span className="font-mono tabular-nums text-base font-bold text-emerald-700 dark:text-emerald-400">
                              {prop.price}
                            </span>
                            <button
                              onClick={() => handlePropertyBooking(prop)}
                              className="bg-sky-700 hover:bg-sky-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-[#0d101a] py-2 px-3.5 rounded-lg text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer"
                            >
                              <span>Inquire</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-16 bg-white dark:bg-[#111525] border border-dashed border-stone-300 dark:border-white/10 rounded-xl space-y-2">
                      <p className="text-base text-stone-800 dark:text-gray-300 font-bold">No Properties Found</p>
                      <p className="text-xs text-stone-500 dark:text-gray-500 max-w-xs mx-auto">Try selecting a different filter type or increase your budget range to view available plots.</p>
                      <button
                        onClick={() => { setSelectedTypeFilter('All'); setMaxPriceFilter(40000000); }}
                        className="text-xs text-sky-700 dark:text-sky-400 font-bold underline hover:text-sky-900 dark:hover:text-sky-300 pt-2 block mx-auto cursor-pointer"
                      >
                        Reset Filters
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="mt-8 pt-5 border-t border-stone-200 dark:border-yellow-500/10 text-[11px] text-stone-500 dark:text-gray-500 flex flex-wrap gap-4 justify-between items-center">
              <span>SGC Corporate Group Verification Protocols in Effect · Office: Lal Chowk, Kashmir &amp; Sector 17, Chandigarh.</span>
              <div className="flex gap-4">
                <span>Safe Locker Vaults</span>
                <span>Government Authorized Developer</span>
                <span>ISO 9001 Food Quality Certified</span>
              </div>
            </div>

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
