import { motion } from 'framer-motion';
import { appLogoSvg } from '../lib/assets';

export function Splash() {
  return (
    <div className="fixed inset-0 bg-ink-950 flex flex-col items-center justify-center gap-6">
      <motion.img
        src={appLogoSvg(72)}
        width={72}
        height={72}
        alt="ReelGCC"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      />
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-center"
      >
        <h1 className="serif text-3xl text-sand-50 tracking-tightest">
          Reel<span className="text-brass">GCC</span>
        </h1>
        <p className="label mt-2">The Gulf · in Reels</p>
      </motion.div>
    </div>
  );
}
