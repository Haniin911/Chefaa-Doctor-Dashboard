import { Routes, Route, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { setUser } from "./store/authSlice";
import { useGetMeQuery } from "./store/api";
import SplashScreen from "./components/SplashScreen";
import DashboardLayout from "./components/DashboardLayout";
import WelcomePage from "./pages/WelcomPage";
import SignUp from "./pages/SignUp";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgetPassword";
import Home from './pages/Home';
import ClinicManagement from "./pages/ClinicManagement";
import EditProfile from "./pages/EditProfile";
import PasswordSecurity from "./pages/PasswordSecurity";
import ClinicInfo from "./pages/ClinicInfo";
import PatientsPage from "./pages/Patients";
import ClinicProgress from "./pages/ClinicProgress";
import Reviews from "./pages/Reviews";
import PaymentTab from "./pages/PaymentTab";
import AIChatPage from "./pages/Chat";
import AIBriefPage from "./pages/Brief";
import AIFinancialsPage from "./pages/Financials";
import MessagesPage from "./Pages/Messagespage";
import Terms from "./pages/Terms";
import PrivacyPolicy from "./pages/PrivacyPolicy";

export const pageVariants = {
  initial: { opacity: 0, y: 18, scale: 0.98 },
  animate: {
    opacity: 1, y: 0, scale: 1,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0, y: -12, scale: 0.97,
    transition: { duration: 0.3, ease: [0.4, 0, 1, 1] },
  },
};

function App() {
  const location = useLocation();
  const dispatch = useDispatch();
  const token = localStorage.getItem("token");

  // RTK Query hook — skips the request entirely if no token
  // Result is cached automatically; no re-fetch on re-mount
  const { data } = useGetMeQuery(undefined, { skip: !token });

  useEffect(() => {
    if (data?.user) dispatch(setUser(data.user));
  }, [data, dispatch]);

  return (
    <Routes>
      {/* ── Public pages ── */}
      <Route path="/" element={<SplashScreen />} />
      <Route path="/welcome" element={<WelcomePage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/privacy" element={<PrivacyPolicy />} />

      {/* ── Dashboard pages ── */}
      <Route element={<DashboardLayout />}>
        <Route path="/Home" element={<Home />} />
        <Route path="/ClinicManagement" element={<ClinicManagement />} />
        <Route path="/password-security" element={<PasswordSecurity />} />
        <Route path="/edit-profile" element={<EditProfile />} />
        <Route path="/clinic/:id" element={<ClinicInfo />} />
        <Route path="/patients" element={<PatientsPage />} />
        <Route path="/ClinicProgress/:id" element={<ClinicProgress />} />
        <Route path="/PatientReviews" element={<Reviews />} />
        <Route path="/payment" element={<PaymentTab />} />
        <Route path="/ai/chat" element={<AIChatPage />} />
        <Route path="/ai/brief" element={<AIBriefPage />} />
        <Route path="/ai/financials" element={<AIFinancialsPage />} />
        <Route path="/messages" element={<MessagesPage />} />
      </Route>
    </Routes>
  );
}

export default App;