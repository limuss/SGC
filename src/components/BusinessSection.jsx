import { motion } from 'motion/react';
import { ArrowRight, Sparkles, Utensils, Building2 } from 'lucide-react';
import sgcGold from '../assets/images/sgc_gold_jewelry_1779942518913.webp';
import salafiyaCatering from '../assets/images/salafiya_catering_1779942543592.webp';
import salafiRealestate from '../assets/images/salafi_realestate_1779942569443.webp';

export default function BusinessSection({ onExploreBusiness }) {
  const businesses = [
    {
      id: 'gold',
      name: 'SGC Gold',
      image: sgcGold,
      icon: <Sparkles className="w-5 h-5 text-amber-700 dark:text-yellow-500" />,
      bullets: [
        'Gold Buying Services',
        'Gold Loan Settlement',
        'Instant Cash for Gold',
        'Safe & Transparent Process',
      ],
      btnText: 'EXPLORE SGC GOLD',
      btnClassName:
        'bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-stone-950 font-bold shadow-sm hover:shadow-md',
      cardBg: 'bg-white dark:bg-[#0c0904]',
      colorGlow:
        'border-stone-200 hover:border-amber-500/60 dark:border-yellow-500/15 dark:hover:border-yellow-500/40 shadow-sm dark:shadow-[0_15px_30px_rgba(212,175,55,0.08)]',
      badge: 'GOLD EXPERTISE',
      badgeColor: 'bg-black/70 text-yellow-300 border-yellow-400/30',
      bulletDot: 'bg-amber-700 dark:bg-yellow-500',
      bulletRing: 'border-amber-500/35 dark:border-yellow-500/25',
      titleHover: 'group-hover:text-amber-800 dark:group-hover:text-yellow-500',
    },
    {
      id: 'catering',
      name: 'Salafiya Enterprises',
      image: salafiyaCatering,
      icon: <Utensils className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />,
      bullets: [
        'Catering Services',
        'Food Service Operations',
        'Events & Occasions',
        'Quality You Can Trust',
      ],
      btnText: 'EXPLORE ENTERPRISES',
      btnClassName:
        'border border-emerald-700/40 text-emerald-800 hover:bg-emerald-700 hover:text-white dark:border-emerald-500/50 dark:text-emerald-400 dark:hover:text-[#090b11] dark:hover:bg-emerald-500 font-bold',
      cardBg: 'bg-white dark:bg-[#030d07]',
      colorGlow:
        'border-stone-200 hover:border-emerald-600/50 dark:border-emerald-500/15 dark:hover:border-emerald-500/40 shadow-sm dark:shadow-[0_15px_30px_rgba(16,185,129,0.06)]',
      badge: 'CATERING & FOODS',
      badgeColor: 'bg-black/70 text-emerald-300 border-emerald-400/30',
      bulletDot: 'bg-emerald-700 dark:bg-emerald-500',
      bulletRing: 'border-emerald-600/35 dark:border-emerald-500/30',
      titleHover: 'group-hover:text-emerald-800 dark:group-hover:text-emerald-400',
    },
    {
      id: 'real_estate',
      name: 'Salafi Realestate',
      image: salafiRealestate,
      icon: <Building2 className="w-5 h-5 text-sky-700 dark:text-sky-400" />,
      bullets: [
        'Real Estate Services',
        'Property Buying & Selling',
        'Investment Solutions',
        'Trusted Property Deals',
      ],
      btnText: 'EXPLORE REALESTATE',
      btnClassName:
        'border border-sky-700/40 text-sky-800 hover:bg-sky-700 hover:text-white dark:bg-sky-950/50 dark:border-sky-500 dark:text-sky-300 dark:hover:bg-sky-500 dark:hover:text-black font-bold',
      cardBg: 'bg-white dark:bg-[#040811]',
      colorGlow:
        'border-stone-200 hover:border-sky-600/50 dark:border-sky-500/20 dark:hover:border-sky-500/45 shadow-sm dark:shadow-[0_15px_30px_rgba(14,165,233,0.06)]',
      badge: 'PROPERTIES & REALESTATE',
      badgeColor: 'bg-black/70 text-sky-300 border-sky-400/30',
      bulletDot: 'bg-sky-700 dark:bg-sky-500',
      bulletRing: 'border-sky-600/35 dark:border-sky-500/30',
      titleHover: 'group-hover:text-sky-800 dark:group-hover:text-sky-400',
    },
  ];

  return (
    <section id="businesses" className="py-16 bg-[#FAF7F2] dark:bg-[#060608] relative px-4 sm:px-6 md:px-8 lg:px-12">
      <div className="absolute top-1/2 left-0 w-80 h-80 bg-amber-400/10 dark:bg-yellow-500/5 rounded-full filter blur-[100px] pointer-events-none"></div>

      {/* Elegant Container */}
      <div className="max-w-7xl mx-auto bg-[#F3EDE2]/65 dark:bg-[#0d0f17] border border-stone-200/90 dark:border-yellow-500/15 rounded-3xl p-8 sm:p-12 lg:p-16 shadow-sm dark:shadow-[0_25px_60px_rgba(0,0,0,0.8)] relative overflow-hidden text-center">
        
        {/* Header Title */}
        <div className="flex flex-col items-center justify-center space-y-3 mb-14 relative z-10">
          <div className="flex items-center gap-3">
            <span className="w-8 h-[2px] bg-amber-700/35 dark:bg-yellow-500/40"></span>
            <span className="text-xs sm:text-sm font-bold text-amber-800 dark:text-yellow-500 uppercase tracking-[0.25em]">
              OUR BUSINESSES
            </span>
            <span className="w-8 h-[2px] bg-amber-700/35 dark:bg-yellow-500/40"></span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.6rem] font-black text-stone-900 dark:text-white tracking-tight leading-tight mt-1 [text-wrap:balance]">
            Diverse Services, One Commitment
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-gray-400 font-sans max-w-xl mx-auto mt-2.5 leading-relaxed">
            Every business division under SGC operates with identical standards of absolute transparency, superior hospitality, and long-term customer trust.
          </p>
        </div>

        {/* Operating Businesses Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left relative z-10">
          {businesses.map((biz) => (
            <motion.div
              key={biz.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className={`border rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-300 group hover:-translate-y-1.5 hover:shadow-xl ${biz.cardBg} ${biz.colorGlow}`}
            >
              <div>
                {/* Visual Image Header */}
                <div className="relative aspect-[4/3] overflow-hidden border-b border-stone-200/70 dark:border-yellow-500/10">
                  <img
                    src={biz.image}
                    alt={
                      biz.id === 'gold'
                        ? "SGC Gold Buyers Chandigarh - Settle Pledged Gold Loans & Get Instant Cash for Gold in Chandigarh, Mohali, Panchkula, Zirakpur"
                        : biz.id === 'catering'
                        ? "Salafiya Catering Enterprises - Premium Wedding, Corporate & Event Kashmiri Caterers in Chandigarh, Srinagar & Tricity"
                        : "Salafi Realestate & Land Developers - Commercial Plots, Premium Lands, & Office Spaces in Srinagar & Chandigarh"
                    }
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  
                  {/* Floating Division Label over photo */}
                  <div className="absolute top-4 left-4 z-10">
                    <span className={`text-[10px] font-bold tracking-widest px-2.5 py-1 rounded uppercase border backdrop-blur-md ${biz.badgeColor}`}>
                      {biz.badge}
                    </span>
                  </div>

                  {/* Icon Emblem Circle */}
                  <div className="absolute -bottom-6 left-6 w-12 h-12 rounded-full border-2 border-stone-200 dark:border-yellow-500/30 bg-white dark:bg-[#060608] flex items-center justify-center shadow-md z-10">
                    {biz.icon}
                  </div>
                </div>

                {/* Card Content body */}
                <div className="p-6 pt-10 space-y-4">
                  <h3 className={`font-serif text-2xl font-bold text-stone-900 dark:text-white transition-colors ${biz.titleHover}`}>
                    {biz.name}
                  </h3>

                  <ul className="space-y-3 pt-1">
                    {biz.bullets.map((bullet, idx) => (
                      <li key={idx} className="flex items-center gap-2.5">
                        <div className={`flex items-center justify-center w-4 h-4 rounded-full border shrink-0 bg-transparent ${biz.bulletRing}`}>
                          <div className={`w-1.5 h-1.5 rounded-full ${biz.bulletDot}`}></div>
                        </div>
                        <span className="text-stone-700 dark:text-gray-300 font-sans text-xs sm:text-sm">
                          {bullet}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Action Button footer */}
              <div className="p-6 pt-4 border-t border-stone-100 dark:border-white/5 bg-stone-50/70 dark:bg-black/35">
                <button
                  onClick={() => onExploreBusiness(biz.id)}
                  className={`w-full py-3.5 px-4 rounded-lg text-xs tracking-widest font-bold uppercase transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer ${biz.btnClassName}`}
                >
                  <span>{biz.btnText}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}
