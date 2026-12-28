import { motion } from 'framer-motion';
import { SyllabusIllustration } from '@/components/landing/SyllabusIllustration';

export function SyllabusImportSection() {
  return (
    <section
      id="features"
      className="scroll-mt-20 py-10 sm:py-14"
      aria-labelledby="syllabus-import-heading"
    >
      <div className="mx-auto grid max-w-[1160px] grid-cols-1 items-center gap-10 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="text-center lg:text-left"
        >
          <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#6C35EE]">
            Smart Syllabus Import
          </p>
          <h2
            id="syllabus-import-heading"
            className="mt-2.5 font-[var(--font-display)] text-[30px] font-extrabold leading-[1.12] tracking-[-0.025em] text-[#171735] sm:text-[38px] lg:text-[42px]"
          >
            From PDF to checklist.
          </h2>
          <p className="mt-3 text-[16px] leading-relaxed text-[#55566F] sm:text-[17px]">
            Review your units and topics before you save.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          <SyllabusIllustration />
        </motion.div>
      </div>
    </section>
  );
}
