import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Stethoscope, ArrowRight } from "lucide-react";
import "../PageCss/SplashScreen.css";

/* ─── Page-level enter / exit ─── */
const pageVariants = {
  initial: { opacity: 0, y: 18, scale: 0.98 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1],
      staggerChildren: 0.1,
      delayChildren: 0.15,
    },
  },
  exit: {
    opacity: 0,
    y: -12,
    scale: 0.97,
    transition: { duration: 0.3, ease: [0.4, 0, 1, 1] },
  },
};

/* ─── Each child fades up individually ─── */
const childVariants = {
  initial: { opacity: 0, y: 20 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
};

const SplashScreen = () => {
  const navigate = useNavigate();

  return (
    <motion.div
      className="splash-container"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Static background layers — not animated */}
      <div className="splash-grid"        aria-hidden="true" />
      <div className="splash-orb splash-orb--1" aria-hidden="true" />
      <div className="splash-orb splash-orb--2" aria-hidden="true" />

      <div className="splash-content">

        <motion.div className="logo-ring" variants={childVariants}>
          <Stethoscope size={30} strokeWidth={1.8} />
        </motion.div>

        <motion.h1 className="brand-text" variants={childVariants}>
          Chefaa
        </motion.h1>

        <motion.p className="brand-subtitle" variants={childVariants}>
          Healthcare Platform
        </motion.p>

        <motion.div
          className="splash-divider"
          variants={childVariants}
          aria-hidden="true"
        />

        <motion.p className="splash-text" variants={childVariants}>
          Smart tools for doctors who care about every detail
        </motion.p>

        <motion.button
          className="start-btn"
          variants={childVariants}
          onClick={() => navigate("/welcome")}
          aria-label="Get started"
          whileHover={{ scale: 1.08, y: -3 }}
          whileTap={{ scale: 0.94 }}
        >
          <ArrowRight size={22} />
        </motion.button>

      </div>
    </motion.div>
  );
};

export default SplashScreen;