import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppProvider } from "@/contexts/AppContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { WebBlock } from "@/components/WebBlock";
import Splash from "./pages/Splash";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Reports from "./pages/Reports";
import Budgets from "./pages/Budgets";
import Search from "./pages/Search";
import Settings from "./pages/Settings";
import Insights from "./pages/Insights";
import Recurring from "./pages/Recurring";
import Profile from "./pages/Profile";
import SavingsGoals from "./pages/SavingsGoals";
import EmergencyFund from "./pages/EmergencyFund";
import OtherAccounts from "./pages/OtherAccounts";
import OtherAccountDetail from "./pages/OtherAccountDetail";
import ImportSMS from "./pages/ImportSMS";
import SpendingGoals from "./pages/SpendingGoals";
import Upcoming from "./pages/Upcoming";
import AboutUs from "./pages/AboutUs";
import FAQ from "./pages/FAQ";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import Contact from "./pages/Contact";
import Help from "./pages/Help";
import NotificationHistory from "./pages/NotificationHistory";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";
import CategoriesManager from "./pages/CategoriesManager";
import SeoChecker from "./pages/SeoChecker";
import Investments from "./pages/Investments";
import { BuildUpdateBanner } from "@/components/BuildUpdateBanner";

const queryClient = new QueryClient();

const App = () => (
  <WebBlock>
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <AppProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BuildUpdateBanner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Splash />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/budgets" element={<Budgets />} />
              <Route path="/search" element={<Search />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/insights" element={<Insights />} />
              <Route path="/recurring" element={<Recurring />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/savings-goals" element={<SavingsGoals />} />
              <Route path="/emergency-fund" element={<EmergencyFund />} />
              <Route path="/other-accounts" element={<OtherAccounts />} />
              <Route path="/other-accounts/:id" element={<OtherAccountDetail />} />
              <Route path="/investments" element={<Investments />} />
              <Route path="/import-sms" element={<ImportSMS />} />
              <Route path="/spending-goals" element={<SpendingGoals />} />
              <Route path="/upcoming" element={<Upcoming />} />
              <Route path="/about" element={<AboutUs />} />
              <Route path="/faq" element={<FAQ />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/help" element={<Help />} />
              <Route path="/notifications" element={<NotificationHistory />} />
              <Route path="/categories" element={<CategoriesManager />} />
              <Route path="/seo-check" element={<SeoChecker />} />
              <Route path="/menu" element={<Navigate to="/settings" replace />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AppProvider>
    </ThemeProvider>
  </QueryClientProvider>
  </WebBlock>
);

export default App;
