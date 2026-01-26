import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Login from "./pages/Login";
import AuthCallback from "./pages/AuthCallback";
import AppPage from "./pages/App";
import Planos from "./pages/Planos";
import Care from "./pages/Care";
import Redirect from "./pages/Redirect";
import RedirectFast from "./pages/RedirectFast";
import Dashboard from "./pages/Dashboard";
import DashboardPro from "./pages/DashboardPro";
import NotFound from "./pages/NotFound";
import ReviewForm from "./pages/ReviewForm";
import ImovelPublico from "./pages/ImovelPublico";
import Termos from "./pages/Termos";
import Privacidade from "./pages/Privacidade";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/login" element={<Login />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/app" element={<AppPage />} />
          <Route path="/app/leads" element={<AppPage />} />
          <Route path="/app/metricas" element={<AppPage />} />
          <Route path="/app/imoveis" element={<AppPage />} />
          <Route path="/app/destaques" element={<AppPage />} />
          <Route path="/planos" element={<Planos />} />
          <Route path="/care" element={<Care />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/dashboard-pro" element={<DashboardPro />} />
          {/* Institutional pages */}
          <Route path="/termos" element={<Termos />} />
          <Route path="/privacidade" element={<Privacidade />} />
          {/* Review form route */}
          <Route path="/review/:token" element={<ReviewForm />} />
          {/* Fast redirect route for QR codes */}
          <Route path="/r/:slug" element={<RedirectFast />} />
          {/* Public property page */}
          <Route path="/:corretorSlug/:imovelSlug" element={<ImovelPublico />} />
          {/* Full page with profile and buttons */}
          <Route path="/:slug" element={<Redirect />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
