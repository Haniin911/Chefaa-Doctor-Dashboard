import { AnimatePresence } from "framer-motion";
import { useState, useRef, useEffect, useMemo } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  LayoutDashboard, Users, CalendarDays, Star, CreditCard, UserRound,
  MessageSquare, Bot, Sunrise, TrendingUp, Bell, LogOut, Globe,
  Stethoscope, Sparkles, X, CalendarCheck, CalendarX, MessageCircle,
} from "lucide-react";
import { logout } from "../store/authSlice";
import { useGetAppointmentsQuery } from "../store/api";
import { LanguageProvider, useLang } from "./LanguageContext";
import "../PageCss/tokens.css";
import "../PageCss/DashboardLayout.css";

// ─────────────────────────────────────────────
// STATIC DATA
// ─────────────────────────────────────────────
const NOTIFICATIONS_SEED = [
  { id: 1, type: "booking",  title: "New appointment",    body: "Sara Rashed booked for Sun 29 at 09:00",      time: "5m",  read: false },
  { id: 2, type: "cancel",   title: "Cancellation",       body: "Karim Mostafa cancelled Mon 30 at 11:00",     time: "20m", read: false },
  { id: 3, type: "message",  title: "New message",        body: "Nour Adel sent you a message",                time: "1h",  read: false },
  { id: 4, type: "review",   title: "New review · 5.0",   body: "Anonymous patient left a 5-star review",      time: "3h",  read: true  },
  { id: 5, type: "reminder", title: "Schedule reminder",  body: "Clinic opens tomorrow at 08:00",              time: "1d",  read: true  },
  { id: 6, type: "booking",  title: "New appointment",    body: "Hassan Gamal booked for Thu 30 at 14:00",     time: "2d",  read: true  },
];

// bg/fg come from the shared palette (mint, coral, blue, amber)
const NOTIF_CFG = {
  booking:  { bg: "#d4f1ea", fg: "#0b6f62", dot: "#0f8f7e", Icon: CalendarCheck },
  cancel:   { bg: "#ffe6e3", fg: "#d6453a", dot: "#ff6a5c", Icon: CalendarX },
  message:  { bg: "#e3f2ff", fg: "#2b7fd1", dot: "#2b7fd1", Icon: MessageCircle },
  review:   { bg: "#fff0d9", fg: "#a35f00", dot: "#e89a1c", Icon: Star },
  reminder: { bg: "#ecebfb", fg: "#5b52d6", dot: "#5b52d6", Icon: Bell },
};

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function getTodayDayName() {
  return ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][new Date().getDay()];
}
function getWeekStartISO() {
  const d = new Date(); d.setHours(0,0,0,0);
  const day = d.getDay(); const diff = day === 6 ? 0 : day + 1;
  d.setDate(d.getDate() - diff); return d.toISOString();
}
function resolveTodayWithOverrides(defaultDays, weeklyOverrides, todayName) {
  const wsISO = getWeekStartISO();
  const thisWeekOverride = (weeklyOverrides||[]).find(o => new Date(o.weekStart).toISOString()===wsISO);
  const defDay = (defaultDays||[]).find(d => d.day===todayName)||null;
  const ovDay  = thisWeekOverride?.days?.find(d => d.day===todayName)||null;
  const isClosedThisWeek = !!ovDay && ovDay.isActive===false;
  const isOverride = !!ovDay && ovDay.isActive!==false && !!defDay && defDay.isActive===true;
  const isExtraDay = !!ovDay && ovDay.isActive===true && (!defDay||defDay.isActive!==true);
  if (isClosedThisWeek) return { isOpen:false, isClosedThisWeek:true, isOverride:false, isExtraDay:false };
  const merged = ovDay ? {...defDay,...ovDay} : defDay;
  if (!merged||merged.isActive!==true) return null;
  const parseTime = (val,fallback) => {
    if (val==null) return fallback;
    if (typeof val==="number") return val;
    if (typeof val==="string"&&val.includes(":")) { const [h,m]=val.split(":").map(Number); return h*60+m; }
    return fallback;
  };
  const openMins  = parseTime(ovDay?.open  ?? merged.open,  480);
  const closeMins = parseTime(ovDay?.close ?? merged.close, 1020);
  return {
    isOpen:true, open:openMins, close:closeMins,
    isOverride, isClosedThisWeek:false, isExtraDay,
    defaultOpen:  isOverride?parseTime(defDay?.open,480):undefined,
    defaultClose: isOverride?parseTime(defDay?.close,1020):undefined,
  };
}
const DAY_MAP = {
  Sunday:"Sun",Monday:"Mon",Tuesday:"Tue",Wednesday:"Wed",Thursday:"Thu",Friday:"Fri",Saturday:"Sat",
};
export function mapApiClinicToUi(apiClinic) {
  const sched=apiClinic.defaultSchedule||{};
  const days=sched.days||[];
  const activeDays=days.filter(d=>d.isActive);
  const weeklyOverrides=apiClinic.weeklyOverrides||[];
  const todayName=getTodayDayName();
  const todayResolved=resolveTodayWithOverrides(days,weeklyOverrides,todayName);
  const todaySchedule=todayResolved?.isOpen?{open:todayResolved.open,close:todayResolved.close}:null;
  return {
    id:apiClinic._id, name:apiClinic.name, city:apiClinic.city,
    address:apiClinic.address||"", color:apiClinic.color||"#0f8f7e",
    price:apiClinic.price, status:apiClinic.status,
    operatingLicense:apiClinic.operatingLicense||"",
    days:activeDays.map(d=>DAY_MAP[d.day]||d.day.slice(0,3)),
    activeDayNames:activeDays.map(d=>d.day), scheduleDays:activeDays,
    slotDuration:sched.slotDuration||30, dailyCapacity:sched.dailyCapacity||10,
    patientsPerSlot:sched.patientsPerSlot||1, weeklyOverrides,
    todayResolved, todaySchedule, todayName,
    closed:apiClinic.status==="inactive",
    progress:{completed:0,inProgress:0,upcoming:0,cancelled:0},
  };
}
export function useTodayAppointments(appointments=[]) {
  return useMemo(()=>{
    const cairoNow=new Date(Date.now()+3*60*60*1000);
    const todayStr=cairoNow.toISOString().slice(0,10);
    const todayAppts=appointments.filter(a=>a.date?.slice(0,10)===todayStr);
    const completed=todayAppts.filter(a=>a.status==="completed").length;
    const upcoming=todayAppts.filter(a=>a.status==="upcoming").length;
    const byClinic={};
    todayAppts.forEach(a=>{
      const cid=a.clinic?._id; const cname=a.clinic?.name||"Unknown";
      if(!cid)return;
      if(!byClinic[cid])byClinic[cid]={name:cname,completed:0,upcoming:0,cancelled:0};
      if(a.status==="completed")byClinic[cid].completed++;
      else if(a.status==="upcoming")byClinic[cid].upcoming++;
      else if(a.status==="cancelled")byClinic[cid].cancelled++;
    });
    return {stats:{total:completed+upcoming,completed,upcoming,byClinic}};
  },[appointments]);
}

// ─────────────────────────────────────────────
// ICON SIZE PRESETS
// ─────────────────────────────────────────────
const ICON = { size: 18, strokeWidth: 1.8 };

// ─────────────────────────────────────────────
// INNER LAYOUT (consumes useLang)
// ─────────────────────────────────────────────
function DashboardLayoutInner() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { t, isAr, toggleLang } = useLang();

  const { user } = useSelector((s) => s.auth);

  const [notifications, setNotifications] = useState(NOTIFICATIONS_SEED);
  const [showNotif,     setShowNotif]     = useState(false);
  const notifRef = useRef(null);

  const { data: apptData } = useGetAppointmentsQuery();
  const appointments = apptData?.data || [];

  useEffect(() => {
    const fn = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotif(false);
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  const handleLogout = () => { dispatch(logout()); navigate("/login"); };
  const markAllRead  = () => setNotifications((n) => n.map((x) => ({ ...x, read: true })));

  const unread     = notifications.filter((n) => !n.read).length;
  const doctorName = user?.name || "Doctor";
  const specialty  = user?.specialization || "";
  const locations  = user ? [...new Set((user.clinics||[]).map(c=>c.city).filter(Boolean))] : [];
  const initials   = doctorName.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase();
  const clinicIds  = (user?.clinics||[]).map(c=>c._id).filter(Boolean).join(",");

  const handleNav = (route) => {
    if (route === "/ClinicManagement") {
      navigate(clinicIds ? `/ClinicManagement?clinicIds=${clinicIds}` : route);
    } else {
      navigate(route);
    }
  };

  const path     = location.pathname;
  const isActive = (route) => route === "/Home" ? path === "/Home" : path.startsWith(route);

  const topLinks = [
    { label: t("home"),     route: "/Home"     },
    { label: t("patients"), route: "/patients" },
  ];

  const sideItems = [
    { section: t("sectionMain") },
    { label: t("dashboard"),    route: "/Home",             icon: <LayoutDashboard {...ICON} /> },
    { label: t("patients"),     route: "/patients",         icon: <Users {...ICON} />           },
    { label: t("schedule"),     route: "/ClinicManagement", icon: <CalendarDays {...ICON} />    },
    { section: t("sectionAccount") },
    { label: t("reviews"),      route: "/PatientReviews",   icon: <Star {...ICON} />            },
    { label: t("payment"),      route: "/payment",          icon: <CreditCard {...ICON} />      },
    { label: t("editProfile"),  route: "/edit-profile",     icon: <UserRound {...ICON} />       },
    { section: "ai", isAI: true },
    { label: t("aiChat"),       route: "/ai/chat",          icon: <Bot {...ICON} />,        isAI: true },
    { label: t("dailyBrief"),   route: "/ai/brief",         icon: <Sunrise {...ICON} />,    isAI: true },
    { label: t("financials"),   route: "/ai/financials",    icon: <TrendingUp {...ICON} />, isAI: true },
    { label: t("messages"),     route: "/messages",         icon: <MessageSquare {...ICON} /> },
  ];

  const bottomNavItems = [
    { label: t("home"),     route: "/Home",             icon: <LayoutDashboard {...ICON} /> },
    { label: t("schedule"), route: "/ClinicManagement", icon: <CalendarDays {...ICON} />    },
    { label: t("patients"), route: "/patients",         icon: <Users {...ICON} />           },
    { label: t("reviews"),  route: "/PatientReviews",   icon: <Star {...ICON} />            },
    { label: t("messages"), route: "/messages",         icon: <MessageSquare {...ICON} />   },
  ];

  return (
    <div className="dl-shell">

      {/* ── TOPBAR ── */}
      <header className="dl-topbar">
        <div className="dl-topbar__logo">
          <div className="dl-topbar__logo-mark"><Stethoscope size={20} /></div>
          <span className="dl-topbar__brand">Chefaa</span>
        </div>

        <nav className="dl-topbar__center">
          {topLinks.map((lk) => (
            <button
              key={lk.route}
              className={`dl-topbar__link${isActive(lk.route) ? " dl-topbar__link--active" : ""}`}
              onClick={() => handleNav(lk.route)}
            >
              {lk.label}
            </button>
          ))}
        </nav>

        <div className="dl-topbar__right">
          <button className="dl-lang-btn" onClick={toggleLang} title="Switch language">
            <Globe size={16} strokeWidth={1.9} />
            {isAr ? "English" : "العربية"}
          </button>

          <div ref={notifRef} style={{ position: "relative" }}>
            <button
              className="dl-topbar__icon-btn"
              aria-label={t("notifTitle")}
              onClick={() => setShowNotif((v) => !v)}
            >
              <Bell size={18} strokeWidth={1.9} />
              {unread > 0 && <span className="dl-badge">{unread}</span>}
            </button>

            {/* ── NOTIFICATIONS PANEL ── */}
            {showNotif && (
              <div className="dl-notif">
                <div className="dl-notif__header">
                  <span className="dl-notif__title">{t("notifTitle")}</span>
                  <span className="dl-notif__count">{unread} {isAr ? "غير مقروء" : "unread"}</span>
                  <span className="dl-notif__mark" onClick={markAllRead}>{t("markAllRead")}</span>
                  <button className="dl-notif__close" aria-label="Close" onClick={() => setShowNotif(false)}>
                    <X size={16} />
                  </button>
                </div>
                <div className="dl-notif__list">
                  {notifications.map((n) => {
                    const cfg = NOTIF_CFG[n.type] || NOTIF_CFG.reminder;
                    return (
                      <div key={n.id} className={`dl-notif-item${!n.read ? " dl-notif-item--unread" : ""}`}>
                        <div className="dl-notif-item__icon" style={{ background: cfg.bg, color: cfg.fg }}>
                          <cfg.Icon size={17} strokeWidth={1.9} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="dl-notif-item__title">{n.title}</div>
                          <div className="dl-notif-item__body">{n.body}</div>
                          <div className="dl-notif-item__time">{n.time}</div>
                        </div>
                        {!n.read && <div className="dl-notif-item__pip" style={{ background: cfg.dot }} />}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="dl-topbar__avatar" title={doctorName} onClick={() => navigate("/edit-profile")}>
            {user?.image ? <img src={user.image} alt={doctorName} /> : initials}
          </div>
        </div>
      </header>

      <div className="dl-body">
        {/* ── SIDEBAR ── */}
        <aside className="dl-sidebar">
          <div className="dl-sidebar__profile">
            <div className="dl-sidebar__avatar">
              {user?.image ? <img src={user.image} alt={doctorName} /> : initials}
            </div>
            <div className="dl-sidebar__name">Dr. {doctorName}</div>
            <div className="dl-sidebar__spec">{specialty}</div>
            {locations.length > 0 && (
              <div className="dl-sidebar__chips">
                {locations.map((loc) => <span key={loc} className="dl-sidebar__chip">{loc}</span>)}
              </div>
            )}
          </div>

          {sideItems.map((item, i) => {
            if (item.section) {
              return item.isAI
                ? <div key={i} className="dl-sidebar__section--ai"><Sparkles size={12} /> {t("aiAssistant")}</div>
                : <div key={i} className="dl-sidebar__section">{item.section}</div>;
            }
            const active = isActive(item.route);
            let cls = "dl-sidebar__item";
            if (item.isAI) {
              cls += active ? " dl-sidebar__item--ai-active" : " dl-sidebar__item--ai";
            } else if (active) {
              cls += " dl-sidebar__item--active";
            }
            return (
              <button key={item.route + item.label} className={cls} onClick={() => handleNav(item.route)}>
                {item.icon}
                <span>{item.label}</span>
                {item.badge > 0 && <span className="dl-sidebar__item-badge">{item.badge}</span>}
              </button>
            );
          })}

          <div className="dl-sidebar__divider" />
          <div className="dl-sidebar__bottom">
            <button className="dl-sidebar__logout" onClick={handleLogout}>
              <LogOut size={16} strokeWidth={1.9} /> {t("logout")}
            </button>
            <button className="dl-sidebar__delete">{t("deleteAccount")}</button>
          </div>
        </aside>

        {/* ── PAGE CONTENT ── */}
        <main className="dl-main">
          <AnimatePresence mode="wait" initial={false}>
            <Outlet key={location.pathname} context={{ appointments }} />
          </AnimatePresence>
        </main>
      </div>

      {/* ── BOTTOM NAV (mobile) ── */}
      <nav className="dl-bottom-nav">
        <div className="dl-bottom-nav__inner">
          {bottomNavItems.map((item) => (
            <button
              key={item.route}
              className={`dl-bottom-nav__btn${isActive(item.route) ? " dl-bottom-nav__btn--active" : ""}`}
              onClick={() => handleNav(item.route)}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

// ─────────────────────────────────────────────
// EXPORT: wrap with LanguageProvider
// ─────────────────────────────────────────────
export default function DashboardLayout() {
  return (
    <LanguageProvider>
      <DashboardLayoutInner />
    </LanguageProvider>
  );
}