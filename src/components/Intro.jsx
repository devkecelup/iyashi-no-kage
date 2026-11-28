import { useEffect, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { profile } from '../data/links.js';

export default function Intro({ onDone }) {
  const [visible, setVisible] = useState(false);
  const finishedRef = useRef(false);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setVisible(false);
    setTimeout(onDone, 500);
  }, [onDone]);

  useEffect(() => {
    setVisible(true);

    const timer = setTimeout(finish, 3200);

    const handleKey = () => finish();
    window.addEventListener('keydown', handleKey, { once: true });

    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [finish]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.5, ease: 'easeIn' }}
          onClick={finish}
          role="button"
          aria-label="Lewati splash screen"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && finish()}
        >
          <motion.div
            className="intro-logo-wrap"
            initial={{ scale: 0.5, opacity: 0, rotate: -180 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            <img src={profile.avatar} alt="" className="intro-logo" />
          </motion.div>

          <motion.h2
            className="intro-title"
            initial={{ opacity: 0, y: 26, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ delay: 0.55, duration: 0.8, ease: 'easeOut' }}
          >
            {profile.name}
          </motion.h2>

          <motion.span
            className="intro-skip"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.3, duration: 0.5 }}
          >
            Klik untuk mulai
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
