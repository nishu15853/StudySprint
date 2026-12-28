import { motion } from 'framer-motion';
import { StudyRoomIllustration } from '@/components/landing/StudyRoomIllustration';

export function StudyRoomsSection() {
  return (
    <section className="py-8 sm:py-12" aria-labelledby="study-rooms-heading">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        <div className="rounded-[26px] border border-[#EAE2FC] bg-[#F2ECFF]/85 px-6 py-10 sm:px-10 sm:py-12 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-9 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            >
              <StudyRoomIllustration />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="text-center lg:text-left"
            >
              <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#6C35EE]">
                Study Rooms
              </p>
              <h2
                id="study-rooms-heading"
                className="mt-2.5 font-[var(--font-display)] text-[30px] font-extrabold leading-[1.12] tracking-[-0.025em] text-[#171735] sm:text-[38px] lg:text-[42px]"
              >
                Study better together.
              </h2>
              <p className="mt-3 text-[16px] leading-relaxed text-[#55566F] sm:text-[17px]">
                Share a syllabus, assign tasks and follow group progress.
              </p>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
