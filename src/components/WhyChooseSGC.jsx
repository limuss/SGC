import { motion } from 'motion/react';
import { ShieldAlert, Award, Star, Lock, HeartHandshake } from 'lucide-react';

export default function WhyChooseSGC() {
  const promises = [
    {
      icon: <ShieldAlert className="w-6 h-6 text-amber-700 dark:text-yellow-500" />,
      title: 'Trust & Integrity',
      desc: 'We believe in building lasting relationships based on absolute honesty and ethical practices.',
    },
    {
      icon: <Award className="w-6 h-6 text-amber-700 dark:text-yellow-500" />,
      title: 'Quality Services',
      desc: 'Excellence is not an accident. We implement rigorous standard procedures in everything we do.',
    },
    {
      icon: <Star className="w-6 h-6 text-amber-700 dark:text-yellow-500" />,
      title: 'Customer First',
      desc: 'Your absolute peace of mind and long term satisfaction is our primary driving priority.',
    },
    {
      icon: <Lock className="w-6 h-6 text-amber-700 dark:text-yellow-500" />,
      title: 'Transparency',
      desc: 'Honest rates, computerized evaluations, and transparent receipts in all business transactions.',
    },
    {
      icon: <HeartHandshake className="w-6 h-6 text-amber-700 dark:text-yellow-500" />,
      title: 'Commitment',
      desc: 'Dedicated to delivering on every single prompt and promise, without compromises.',
    },
  ];

  return (
    <section id="why-sgc" className="py-24 bg-[#F3EDE2]/70 dark:bg-[#090b11] relative overflow-hidden">
      <div className="absolute bottom-0 right-0 w-80 h-80 bg-amber-400/10 dark:bg-yellow-500/5 rounded-full filter blur-[120px] pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
        
        {/* Header Titles */}
        <div className="flex flex-col items-center justify-center space-y-2 mb-16">
          <span className="text-xs sm:text-sm font-bold text-amber-800 dark:text-yellow-500 uppercase tracking-[0.25em]">
            WHY CHOOSE SGC?
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.5rem] font-bold text-stone-900 dark:text-white tracking-tight leading-tight mt-1">
            Our Promise to You
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-gray-400 font-sans max-w-xl mt-3 leading-relaxed">
            Consistent quality, building communities with standard-defining services across divisions.
          </p>
        </div>

        {/* Highlighted Promises 5 Columns Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          {promises.map((prom, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className="bg-white dark:bg-[#0e111d] border border-stone-200 dark:border-yellow-500/10 p-6 rounded-xl flex flex-col items-center text-center space-y-4 hover:border-amber-500/50 dark:hover:border-yellow-500/35 hover:-translate-y-1 transition-all duration-300 shadow-sm dark:shadow-md group"
            >
              <div className="relative w-14 h-14 rounded-full flex items-center justify-center bg-amber-50 dark:bg-yellow-500/5 border border-amber-200 dark:border-yellow-500/25 group-hover:bg-amber-100/80 dark:group-hover:bg-yellow-500/15 transition-colors duration-300">
                {prom.icon}
              </div>

              <h4 className="font-serif text-lg font-bold text-stone-900 dark:text-white group-hover:text-amber-800 dark:group-hover:text-yellow-500 transition-colors">
                {prom.title}
              </h4>

              <p className="text-xs text-stone-600 dark:text-gray-400 font-sans leading-relaxed">
                {prom.desc}
              </p>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}
