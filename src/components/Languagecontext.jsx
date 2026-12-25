import { createContext, useContext, useState, useEffect } from "react";

export const TRANSLATIONS = {
  en: {
    home: "Home",
    patients: "Patients",
    dashboard: "Dashboard",
    schedule: "Schedule",
    reviews: "Reviews",
    payment: "Payment",
    editProfile: "Edit Profile",
    aiChat: "AI Chat",
    dailyBrief: "Daily Brief",
    financials: "Financials",
    logout: "Logout",
    deleteAccount: "Delete account",
    aiAssistant: "AI Assistant",
    sectionMain: "Main",
    sectionAccount: "Account",
    notifTitle: "Notifications",
    markAllRead: "Mark all read",
    goodMorning: "Good morning",
    goodAfternoon: "Good afternoon",
    goodEvening: "Good evening",
    todayPatients: "Today's patients",
    completed: "Completed",
    upcoming: "Upcoming",
    rating: "Rating",
    yourScore: "Your score",
    done: "% done",
    thisWeek: "This week",
    completedLabel: "Completed",
    upcomingLabel: "Upcoming",
    recentActivity: "Recent activity",
    last5: "Last 5",
    noRecent: "No recent appointments",
    messages: "Messages",
    myClinics: "My Clinics",
    addClinic: "+ Add clinic",
    noClinics: "No clinics added yet.",
    personalInfo: "Personal info.",
    basicDetails: "Basic Details",
    passwordSecurity: "Password & Security",
    language: "Language",
    langName: "English",
    version: "Version 1.0.0",
    termsPrivacy: "Terms and Privacy",
    openToday: "Open today",
    closedToday: "Closed today",
    viewProgress: "View progress →",
    editClinic: "Edit clinic →",
    doneLabel: "Done",
    cancelledLabel: "Cancelled",
    pendingLabel: "PENDING",
    activeLabel: "ACTIVE",
    inactiveLabel: "INACTIVE",
    rejectedLabel: "REJECTED",
    addClinicTitle: "Add Clinic",
    clinicName: "Clinic name",
    city: "City",
    priceEGP: "Price (EGP)",
    address: "Address",
    latitude: "Latitude",
    longitude: "Longitude",
    operatingLicense: "Operating license (optional)",
    slotDuration: "Slot duration (minutes)",
    dailyCapacity: "Daily capacity",
    workingDays: "Working days",
    open: "Open",
    close: "Close",
    cancel: "Cancel",
    back: "← Back",
    next: "Next →",
    creating: "Creating…",
    createClinic: "Create clinic",
  },
  ar: {
    home: "الرئيسية",
    patients: "المرضى",
    dashboard: "لوحة التحكم",
    schedule: "الجدول",
    reviews: "التقييمات",
    payment: "المدفوعات",
    editProfile: "تعديل الملف",
    aiChat: "محادثة AI",
    dailyBrief: "الملخص اليومي",
    financials: "المالية",
    logout: "تسجيل الخروج",
    deleteAccount: "حذف الحساب",
    aiAssistant: "المساعد الذكي",
    sectionMain: "الرئيسية",
    sectionAccount: "الحساب",
    notifTitle: "الإشعارات",
    markAllRead: "تعليم الكل كمقروء",
    goodMorning: "صباح الخير",
    goodAfternoon: "مساء الخير",
    goodEvening: "مساء النور",
    todayPatients: "مرضى اليوم",
    completed: "مكتملة",
    upcoming: "القادمة",
    rating: "التقييم",
    yourScore: "نقاطك",
    done: "% منجز",
    thisWeek: "هذا الأسبوع",
    completedLabel: "مكتملة",
    upcomingLabel: "قادمة",
    recentActivity: "النشاط الأخير",
    last5: "آخر 5",
    noRecent: "لا توجد مواعيد حديثة",
    messages: "الرسائل",
    myClinics: "عياداتي",
    addClinic: "+ إضافة عيادة",
    noClinics: "لم تُضف أي عيادات بعد.",
    personalInfo: "المعلومات الشخصية",
    basicDetails: "البيانات الأساسية",
    passwordSecurity: "كلمة المرور والأمان",
    language: "اللغة",
    langName: "العربية",
    version: "الإصدار 1.0.0",
    termsPrivacy: "الشروط والخصوصية",
    openToday: "مفتوح اليوم",
    closedToday: "مغلق اليوم",
    viewProgress: "عرض التقدم ←",
    editClinic: "تعديل العيادة ←",
    doneLabel: "منجز",
    cancelledLabel: "ملغي",
    pendingLabel: "قيد الانتظار",
    activeLabel: "نشط",
    inactiveLabel: "غير نشط",
    rejectedLabel: "مرفوض",
    addClinicTitle: "إضافة عيادة",
    clinicName: "اسم العيادة",
    city: "المدينة",
    priceEGP: "السعر (جنيه)",
    address: "العنوان",
    latitude: "خط العرض",
    longitude: "خط الطول",
    operatingLicense: "رخصة التشغيل (اختياري)",
    slotDuration: "مدة الموعد (دقائق)",
    dailyCapacity: "الطاقة اليومية",
    workingDays: "أيام العمل",
    open: "فتح",
    close: "إغلاق",
    cancel: "إلغاء",
    back: "رجوع →",
    next: "التالي ←",
    creating: "جارٍ الإنشاء…",
    createClinic: "إنشاء العيادة",
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState("en");

  const toggleLang = () => setLang((l) => (l === "en" ? "ar" : "en"));
  const t = (key) => TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key] ?? key;
  const isAr = lang === "ar";

  useEffect(() => {
    document.documentElement.dir = isAr ? "rtl" : "ltr";
    document.documentElement.lang = lang;
    return () => {
      document.documentElement.dir = "ltr";
      document.documentElement.lang = "en";
    };
  }, [isAr, lang]);

  return (
    <LanguageContext.Provider value={{ lang, isAr, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  return useContext(LanguageContext);
}