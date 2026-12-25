import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  motion,
  AnimatePresence,
  MotionConfig,
  useScroll,
  useSpring,
} from "framer-motion";
import {
  Stethoscope, ArrowRight, Play, Clock, Mail, MapPin, Users, HeartPulse,
  ShieldCheck, Award, CalendarCheck, FileText, Pill, BarChart3, Lock,
  Smartphone, ClipboardList, BellRing, Headphones, CheckCircle2,
  Lightbulb, Search, Menu, X, ChevronDown, Bell, UserPlus, BadgeCheck,
  Building2,
} from "lucide-react";
import "../PageCss/WelcomePage.css";

/* ───────────── Motion presets ───────────── */
const ease = [0.22, 1, 0.36, 1];
const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const rise = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease } },
};
const view = { initial: "hidden", whileInView: "show", viewport: { once: true, amount: 0.2 } };

/* ───────────── Data ───────────── */
const navLinks = [
  ["Home", "home"], ["Features", "features"], ["How it works", "how"],
  ["About", "about"], ["Doctor tips", "tips"], ["FAQ", "faq"], ["Contact", "contact"],
];
const sectionIds = navLinks.map(([, id]) => id);

const highlights = [
  { icon: Users, title: "Patient first", text: "Every record, note and visit is organized around the patient." },
  { icon: HeartPulse, title: "Clear overview", text: "See history, vitals and follow-ups on one screen." },
  { icon: ShieldCheck, title: "Private by design", text: "Encrypted records with role-based access." },
  { icon: Award, title: "Built for doctors", text: "Fast workflows that save time in every consultation." },
];

const features = [
  { icon: HeartPulse, title: "Patient records", text: "Full history, allergies and lab results in one profile." },
  { icon: CalendarCheck, title: "Scheduling", text: "Appointments, reminders and rescheduling made simple." },
  { icon: FileText, title: "Visit notes", text: "Write diagnoses and plans with quick templates." },
  { icon: Pill, title: "Prescriptions", text: "Create, track and renew medications with dose alerts." },
  { icon: BarChart3, title: "Practice insights", text: "Daily load and patient flow at a glance." },
  { icon: ShieldCheck, title: "Secure data", text: "End-to-end encryption and private access control." },
];

const tour = [
  { id: "records", icon: HeartPulse, title: "Patient records", text: "One profile with history, allergies, vitals and notes." },
  { id: "schedule", icon: CalendarCheck, title: "Smart schedule", text: "See your day, move visits and send reminders." },
  { id: "rx", icon: Pill, title: "Prescriptions", text: "Dose, duration and allergy checks before you save." },
  { id: "insights", icon: BarChart3, title: "Practice insights", text: "Daily load and patient flow at a glance." },
];

const stats = [
  { icon: Users, num: "24/7", label: "Access anywhere" },
  { icon: FileText, num: "1 place", label: "For your whole practice" },
  { icon: Lock, num: "100%", label: "Encrypted records" },
  { icon: Smartphone, num: "Any", label: "Device, any time" },
];

const howSteps = [
  { icon: UserPlus, title: "Create your account", text: "Sign up with your details and choose your specialization." },
  { icon: BadgeCheck, title: "Get verified", text: "Upload your membership card. We activate your account after review." },
  { icon: Building2, title: "Set up your clinic", text: "Add your clinic, working hours and appointment slots." },
  { icon: HeartPulse, title: "Start seeing patients", text: "Open records, add notes and follow up, all in one place." },
];

const aboutChecks = [
  "One profile for each patient",
  "Reminders for follow-ups",
  "Works on phone, tablet and desktop",
  "Verified doctors only",
];

const dayTimeline = [
  { time: "08:30", title: "Review today's schedule", text: "See who is coming and what to prepare." },
  { time: "10:30", title: "Consultation", text: "Open the record, check allergies, add notes." },
  { time: "13:00", title: "Notes and prescriptions", text: "Finish documentation while it's fresh." },
  { time: "16:00", title: "Follow-ups", text: "Set reminders so no case is forgotten." },
];

const tips = [
  { icon: ClipboardList, title: "Review history first", text: "Open the patient profile before the visit to check allergies, past diagnoses and current medications." },
  { icon: FileText, title: "Document right away", text: "Write visit notes during or just after the consultation, while the details are fresh." },
  { icon: BellRing, title: "Set follow-up reminders", text: "Schedule a follow-up before the patient leaves so no case is forgotten." },
  { icon: Pill, title: "Double-check prescriptions", text: "Confirm dose, duration and interactions before saving any prescription." },
  { icon: Lock, title: "Protect patient privacy", text: "Log out on shared devices and never share your account credentials." },
  { icon: Search, title: "Use search and templates", text: "Find any patient in seconds and reuse templates for common visits." },
];

const faqs = [
  { q: "Who can use Chefaa?", a: "Chefaa is built for licensed doctors. When you sign up, you upload your membership card so we can verify you before activating the account." },
  { q: "How long does verification take?", a: "After you submit your details, our team reviews your membership card and sends an email as soon as your account is activated." },
  { q: "Is patient data secure?", a: "Records are encrypted and access is limited by role. Always log out on shared devices and keep your credentials private." },
  { q: "Can I use it on my phone?", a: "Yes. Chefaa works on phones, tablets and desktops, so your schedule and patient records are always at hand." },
  { q: "What if I forget my password?", a: "Use the Forgot password link on the login page and follow the steps to reset it." },
];

const bottom = [
  { icon: Headphones, title: "Support", text: "Help when you need it" },
  { icon: CalendarCheck, title: "Easy scheduling", text: "Manage visits in few clicks" },
  { icon: ShieldCheck, title: "Data security", text: "Encrypted and private" },
  { icon: Smartphone, title: "Any device", text: "Phone, tablet or desktop" },
];

const schedule = [
  { i: "AH", n: "Ahmed Hassan", t: "Follow-up", time: "09:00", cls: "is-done" },
  { i: "SM", n: "Sara Mohamed", t: "Check-up", time: "10:30", cls: "is-now" },
  { i: "OK", n: "Omar Khaled", t: "Consultation", time: "11:15", cls: "" },
];

/* ───────────── Small pieces ───────────── */
function Ecg({ className = "" }) {
  return (
    <svg
      className={`wp-ecg ${className}`}
      viewBox="0 0 400 80"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
    >
      <path
        pathLength="100"
        d="M0 40H60L72 40L80 20L92 62L102 8L112 40H170L182 40L190 28L198 40H260L272 40L280 20L292 62L302 8L312 40H400"
      />
    </svg>
  );
}

function SectionHead({ kicker, title, lead, center = true }) {
  return (
    <motion.div className={`wp-head ${center ? "is-center" : ""}`} variants={stagger} {...view}>
      <motion.p className="wp-kicker" variants={rise}>{kicker}</motion.p>
      <motion.h2 className="wp-title" variants={rise}>{title}</motion.h2>
      {lead && <motion.p className="wp-lead" variants={rise}>{lead}</motion.p>}
    </motion.div>
  );
}

function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [ids]);
  return active;
}

function Faq({ q, a, open, onToggle }) {
  return (
    <div className={`wp-faq ${open ? "is-open" : ""}`}>
      <button className="wp-faq-q" onClick={onToggle} aria-expanded={open}>
        <span>{q}</span>
        <ChevronDown size={18} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            className="wp-faq-a"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease }}
          >
            <p>{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* Sample content for the product tour (demo data only) */
function TourPanel({ id }) {
  if (id === "records") {
    return (
      <div className="wp-tp">
        <div className="wp-tp-head">
          <span className="wp-avatar lg">SM</span>
          <div><b>Sara Mohamed</b><small>34 years · Female</small></div>
          <span className="wp-chip warn">Allergy: Penicillin</span>
        </div>
        <div className="wp-tp-vitals">
          {[["Blood pressure", "118/76"], ["Heart rate", "72 bpm"], ["Temperature", "36.8°C"]].map(([k, v]) => (
            <div key={k}><small>{k}</small><b>{v}</b></div>
          ))}
        </div>
        <ul className="wp-tp-list">
          {[["12 Oct", "Follow-up", "Blood pressure check"], ["03 Sep", "Check-up", "Routine lab work"], ["18 Jul", "Consultation", "Recurring headaches"]].map(([d, t, n]) => (
            <li key={d}><em>{d}</em><div><b>{t}</b><small>{n}</small></div></li>
          ))}
        </ul>
      </div>
    );
  }

  if (id === "schedule") {
    return (
      <div className="wp-tp">
        <div className="wp-tp-days">
          {["Sun", "Mon", "Tue", "Wed", "Thu"].map((d, i) => (
            <span key={d} className={i === 2 ? "is-on" : ""}>{d}<b>{20 + i}</b></span>
          ))}
        </div>
        <ul className="wp-tp-list">
          {[["09:00", "Ahmed Hassan", "Follow-up", "is-done"], ["10:30", "Sara Mohamed", "Check-up", "is-now"], ["11:15", "Omar Khaled", "Consultation", ""], ["12:00", "Open slot", "Available", "is-free"]].map(([t, n, k, c]) => (
            <li key={t} className={c}><em>{t}</em><div><b>{n}</b><small>{k}</small></div></li>
          ))}
        </ul>
      </div>
    );
  }

  if (id === "rx") {
    return (
      <div className="wp-tp">
        <div className="wp-tp-head">
          <span className="wp-tp-icon"><Pill size={18} /></span>
          <div><b>New prescription</b><small>Sara Mohamed</small></div>
        </div>
        <ul className="wp-tp-list">
          {[["Amlodipine 5 mg", "Once daily · 30 days"], ["Paracetamol 500 mg", "When needed · 3 days"]].map(([n, d]) => (
            <li key={n}><span className="wp-tp-icon sm"><Pill size={14} /></span><div><b>{n}</b><small>{d}</small></div></li>
          ))}
        </ul>
        <div className="wp-tp-ok"><CheckCircle2 size={16} /> Allergy and interaction check passed</div>
      </div>
    );
  }

  const bars = [["Sun", 8], ["Mon", 12], ["Tue", 10], ["Wed", 14], ["Thu", 9]];
  return (
    <div className="wp-tp">
      <div className="wp-tp-head">
        <div><b>Patients this week</b><small>Sample data</small></div>
        <span className="wp-chip">53 total</span>
      </div>
      <div className="wp-bars">
        {bars.map(([d, v], i) => (
          <div className="wp-bar-col" key={d}>
            <motion.span
              className="wp-bar"
              initial={{ height: 0 }}
              animate={{ height: `${(v / 14) * 100}%` }}
              transition={{ duration: 0.7, delay: i * 0.08, ease }}
            />
            <small>{d}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────────── Page ───────────── */
const WelcomePage = () => {
  const navigate = useNavigate();
  const goLogin = () => navigate("/login");
  const goSignup = () => navigate("/signup");

  const [menuOpen, setMenuOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);
  const active = useActiveSection(sectionIds);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });

  // smooth anchor scrolling, only while this page is mounted
  useEffect(() => {
    const prev = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "smooth";
    return () => { document.documentElement.style.scrollBehavior = prev; };
  }, []);

  // product tour auto-advances (restarts after a manual click)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const t = setTimeout(() => setTab((n) => (n + 1) % tour.length), 7000);
    return () => clearTimeout(t);
  }, [tab]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="wp">
        <motion.div className="wp-progress" style={{ scaleX }} />

        {/* Top bar */}
        <div className="wp-topbar">
          <div className="wp-wrap wp-topbar-in">
            <span><Clock size={14} /> Platform available 24/7</span>
            <span className="wp-hide-sm"><Mail size={14} /> support@chefaa.com</span>
            <span className="wp-hide-sm"><MapPin size={14} /> Egypt</span>
          </div>
        </div>

        {/* Navbar */}
        <header className="wp-nav">
          <div className="wp-wrap wp-nav-in">
            <a href="#home" className="wp-logo">
              <span className="wp-logo-icon"><Stethoscope size={20} /></span>
              <span className="wp-logo-text">Chefaa<small>Healthcare platform</small></span>
            </a>

            <nav className={`wp-links ${menuOpen ? "is-open" : ""}`}>
              {navLinks.map(([label, id]) => (
                <a
                  key={id}
                  href={`#${id}`}
                  className={active === id ? "is-active" : ""}
                  onClick={() => setMenuOpen(false)}
                >
                  {label}
                </a>
              ))}
              <div className="wp-links-cta">
                <button className="wp-btn wp-btn-outline" onClick={goLogin}>Login</button>
              </div>
            </nav>

            <div className="wp-nav-actions">
              <button className="wp-btn wp-btn-ghost wp-hide-sm" onClick={goLogin}>Login</button>
              <button className="wp-btn wp-btn-primary" onClick={goSignup}>Create account</button>
              <button
                className="wp-burger"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                onClick={() => setMenuOpen((v) => !v)}
              >
                {menuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section id="home" className="wp-hero">
          <div className="wp-wrap wp-hero-in">
            <div className="wp-hero-text">
              <span className="wp-badge rise" style={{ "--i": 0 }}>
                <i className="wp-dot" /> <ShieldCheck size={14} /> Secure doctor portal
              </span>
              <h1 className="rise" style={{ "--i": 1 }}>
                Smart care.<br />Better practice.<br />
                <span>Stronger tomorrow.</span>
              </h1>
              <p className="rise" style={{ "--i": 2 }}>
                Chefaa gives doctors one place to manage patients, appointments
                and records, so you can spend more time on care.
              </p>
              <div className="wp-hero-btns rise" style={{ "--i": 3 }}>
                <button className="wp-btn wp-btn-primary wp-btn-lg" onClick={goSignup}>
                  Get started <ArrowRight size={18} />
                </button>
                <a href="#features" className="wp-btn wp-btn-outline wp-btn-lg">
                  <Play size={16} /> See features
                </a>
              </div>
              <ul className="wp-trust rise" style={{ "--i": 4 }}>
                <li><CheckCircle2 size={16} /> Verified doctors only</li>
                <li><CheckCircle2 size={16} /> Encrypted records</li>
                <li><CheckCircle2 size={16} /> Works on any device</li>
              </ul>
            </div>

            <div className="wp-hero-visual" aria-hidden="true">
              <div className="wp-chip-card wp-notif wp-float" style={{ "--d": "0s" }}>
                <span className="wp-notif-icon"><Bell size={14} /></span>
                <div><b>New appointment</b><small>Sara booked · 10:30 AM</small></div>
              </div>

              <div className="wp-mock">
                <div className="wp-mock-head">
                  <span className="wp-mock-icon"><CalendarCheck size={17} /></span>
                  <div><b>Today's schedule</b><small>3 appointments</small></div>
                </div>
                <ul>
                  {schedule.map((r) => (
                    <li key={r.n} className={r.cls}>
                      <span className="wp-avatar">{r.i}</span>
                      <div><b>{r.n}</b><small>{r.t}</small></div>
                      <em>{r.time}</em>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="wp-vitals wp-float" style={{ "--d": "-2s" }}>
                <div className="wp-vitals-top">
                  <span><HeartPulse size={15} /></span> Heart rate
                </div>
                <div className="wp-vitals-val">72 <small>bpm</small></div>
                <Ecg className="wp-ecg-mini" />
              </div>

              <div className="wp-chip-card wp-rx wp-float" style={{ "--d": "-4s" }}>
                <span className="wp-rx-icon"><CheckCircle2 size={14} /></span>
                <div><b>Prescription saved</b><small>Allergy check passed</small></div>
              </div>

              <Ecg className="wp-ecg-wide" />
            </div>
          </div>
        </section>

        {/* Highlights */}
        <div className="wp-wrap wp-highlights-wrap">
          <motion.div className="wp-highlights" variants={stagger} {...view}>
            {highlights.map(({ icon: Icon, title, text }) => (
              <motion.div className="wp-hl" key={title} variants={rise}>
                <span className="wp-hl-icon"><Icon size={22} strokeWidth={1.8} /></span>
                <div><b>{title}</b><p>{text}</p></div>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Features */}
        <section id="features" className="wp-section">
          <div className="wp-wrap">
            <SectionHead
              kicker="Platform features"
              title="Everything your practice needs"
              lead="From the first appointment to the last follow-up, Chefaa keeps your day organized."
            />

            <motion.div className="wp-cards" variants={stagger} {...view}>
              {features.map(({ icon: Icon, title, text }, i) => (
                <motion.div className="wp-card" key={title} variants={rise}>
                  <span className="wp-card-num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="wp-card-icon"><Icon size={26} strokeWidth={1.7} /></span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                  <button className="wp-link" onClick={goLogin}>
                    Learn more <ArrowRight size={14} />
                  </button>
                </motion.div>
              ))}
            </motion.div>

            {/* Product tour */}
            <motion.div className="wp-tour" variants={stagger} {...view}>
              <motion.div className="wp-tour-tabs" variants={rise}>
                <p className="wp-tour-label">See it in action</p>
                {tour.map(({ id, icon: Icon, title, text }, i) => (
                  <button
                    key={id}
                    className={`wp-tab ${tab === i ? "is-active" : ""}`}
                    onClick={() => setTab(i)}
                  >
                    <span className="wp-tab-icon"><Icon size={18} /></span>
                    <span className="wp-tab-body"><b>{title}</b><small>{text}</small></span>
                  </button>
                ))}
              </motion.div>

              <motion.div className="wp-tour-stage" variants={rise}>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={tour[tab].id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.28, ease }}
                  >
                    <TourPanel id={tour[tab].id} />
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            </motion.div>

            <div className="wp-center">
              <button className="wp-btn wp-btn-primary wp-btn-lg" onClick={goSignup}>
                Start using Chefaa <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </section>

        {/* Stats band */}
        <section className="wp-stats">
          <Ecg className="wp-stats-ecg" />
          <motion.div className="wp-wrap wp-stats-in" variants={stagger} {...view}>
            {stats.map(({ icon: Icon, num, label }) => (
              <motion.div className="wp-stat" key={label} variants={rise}>
                <span className="wp-stat-icon"><Icon size={22} strokeWidth={1.7} /></span>
                <b>{num}</b>
                <span>{label}</span>
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* How it works */}
        <section id="how" className="wp-section">
          <div className="wp-wrap">
            <SectionHead
              kicker="How it works"
              title="From sign-up to first patient"
              lead="Four simple steps and your practice is up and running."
            />
            <motion.ol className="wp-steps" variants={stagger} {...view}>
              {howSteps.map(({ icon: Icon, title, text }, i) => (
                <motion.li className="wp-step" key={title} variants={rise}>
                  <span className="wp-step-num">{i + 1}</span>
                  <span className="wp-step-icon"><Icon size={22} strokeWidth={1.8} /></span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </motion.li>
              ))}
            </motion.ol>
          </div>
        </section>

        {/* About */}
        <section id="about" className="wp-section wp-about">
          <div className="wp-wrap wp-about-in">
            <motion.div className="wp-about-text" variants={stagger} {...view}>
              <motion.p className="wp-kicker" variants={rise}>About Chefaa</motion.p>
              <motion.h2 className="wp-title" variants={rise}>
                A healthcare platform made for doctors
              </motion.h2>
              <motion.p className="wp-lead" variants={rise}>
                Chefaa brings patient records, appointments, visit notes and
                prescriptions together, with privacy and security built in from
                the start.
              </motion.p>
              <motion.ul className="wp-checks" variants={stagger}>
                {aboutChecks.map((c) => (
                  <motion.li key={c} variants={rise}><CheckCircle2 size={18} /> {c}</motion.li>
                ))}
              </motion.ul>
              <motion.div variants={rise}>
                <button className="wp-btn wp-btn-dark" onClick={goSignup}>
                  Join Chefaa <ArrowRight size={16} />
                </button>
              </motion.div>
            </motion.div>

            <motion.div className="wp-day" variants={rise} {...view}>
              <div className="wp-day-head">
                <span><CalendarCheck size={16} /></span>
                <div><b>Built around your day</b><small>A typical day on Chefaa</small></div>
              </div>
              <ol>
                {dayTimeline.map((d) => (
                  <li key={d.time}>
                    <em>{d.time}</em>
                    <div><b>{d.title}</b><small>{d.text}</small></div>
                  </li>
                ))}
              </ol>
            </motion.div>
          </div>
        </section>

        {/* Doctor tips */}
        <section id="tips" className="wp-section wp-tips">
          <div className="wp-wrap">
            <SectionHead
              kicker="Doctor tips"
              title="Get the most out of every visit"
              lead="Small habits that keep your records accurate and your patients safe."
            />
            <motion.div className="wp-tips-grid" variants={stagger} {...view}>
              {tips.map(({ icon: Icon, title, text }) => (
                <motion.div className="wp-tip" key={title} variants={rise}>
                  <span className="wp-tip-icon"><Icon size={20} strokeWidth={1.8} /></span>
                  <div><h3>{title}</h3><p>{text}</p></div>
                </motion.div>
              ))}
            </motion.div>
            <p className="wp-note">
              <Lightbulb size={16} /> These tips support, and never replace, your clinical judgment.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="wp-section">
          <div className="wp-wrap wp-faq-in">
            <motion.div className="wp-faq-side" variants={stagger} {...view}>
              <motion.p className="wp-kicker" variants={rise}>FAQ</motion.p>
              <motion.h2 className="wp-title" variants={rise}>Questions, answered</motion.h2>
              <motion.p className="wp-lead" variants={rise}>
                Can't find what you're looking for? Reach out and we'll help.
              </motion.p>
              <motion.a className="wp-mail" href="mailto:support@chefaa.com" variants={rise}>
                <Mail size={16} /> support@chefaa.com
              </motion.a>
            </motion.div>

            <motion.div className="wp-faq-list" variants={rise} {...view}>
              {faqs.map((f, i) => (
                <Faq
                  key={f.q}
                  q={f.q}
                  a={f.a}
                  open={openFaq === i}
                  onToggle={() => setOpenFaq(openFaq === i ? -1 : i)}
                />
              ))}
            </motion.div>
          </div>
        </section>

        {/* CTA */}
        <section className="wp-cta-wrap">
          <div className="wp-wrap">
            <motion.div className="wp-cta" variants={stagger} {...view}>
              <Ecg className="wp-cta-ecg" />
              <motion.h2 variants={rise}>Ready to run a smarter practice?</motion.h2>
              <motion.p variants={rise}>
                Create your account, get verified, and start managing patients today.
              </motion.p>
              <motion.div className="wp-cta-btns" variants={rise}>
                <button className="wp-btn wp-btn-primary wp-btn-lg" onClick={goSignup}>
                  Create account <ArrowRight size={18} />
                </button>
                <button className="wp-btn wp-btn-light wp-btn-lg" onClick={goLogin}>Login</button>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* Contact strip + footer */}
        <section id="contact" className="wp-bottom">
          <div className="wp-wrap wp-bottom-in">
            {bottom.map(({ icon: Icon, title, text }) => (
              <div className="wp-bt" key={title}>
                <span><Icon size={20} strokeWidth={1.7} /></span>
                <div><b>{title}</b><small>{text}</small></div>
              </div>
            ))}
          </div>
        </section>

        <footer className="wp-footer">
          <div className="wp-wrap wp-footer-in">
            <div className="wp-foot-brand">
              <a href="#home" className="wp-logo wp-logo-light">
                <span className="wp-logo-icon"><Stethoscope size={20} /></span>
                <span className="wp-logo-text">Chefaa<small>Healthcare platform</small></span>
              </a>
              <p>One place for patients, appointments and records, built for doctors.</p>
            </div>
            <div className="wp-foot-col">
              <b>Platform</b>
              <a href="#features">Features</a>
              <a href="#how">How it works</a>
              <a href="#tips">Doctor tips</a>
              <a href="#faq">FAQ</a>
            </div>
            <div className="wp-foot-col">
              <b>Account</b>
              <button onClick={goLogin}>Login</button>
              <button onClick={goSignup}>Create account</button>
            </div>
            <div className="wp-foot-col">
              <b>Contact</b>
              <span><Mail size={14} /> support@chefaa.com</span>
              <span><MapPin size={14} /> Egypt</span>
              <span><Clock size={14} /> Available 24/7</span>
            </div>
          </div>
          <div className="wp-wrap wp-copy">
            © {new Date().getFullYear()} Chefaa Healthcare Platform. All rights reserved.
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
};

export default WelcomePage;