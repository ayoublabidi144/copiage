import { lazy, Suspense, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useTheme } from "@/hooks/useTheme";


const LandingPage = lazy(() => import("./pages/LandingPage"));
const SubjectsPage = lazy(() => import("./pages/DashboardPage"));
const SolverPage = lazy(() => import("./pages/SolverPage"));
const NotFound = lazy(() => import("./pages/NotFound"));
const AuthPage = lazy(() => import("./pages/AuthPage"));
const AuthCallbackPage = lazy(() => import("./pages/AuthCallbackPage"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const AdminAIMonitoring = lazy(() => import("./pages/admin/AdminAIMonitoring"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const RouteFallback = () => (
  <div className="min-h-screen bg-background" aria-hidden="true" />
);

/** Persist the current route so the PWA reopens where the user left off. */
function RouteRestorer() {
  const location = useLocation();
  const navigate = useNavigate();

  // Save current path on every navigation
  useEffect(() => {
    const fullPath = location.pathname + location.search + location.hash;
    try {
      sessionStorage.setItem("pwa_last_route", fullPath);
    } catch {}
  }, [location]);

  // On first mount in standalone mode, restore saved route
  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as any).standalone === true;

    if (!isStandalone) return;

    try {
      const saved = sessionStorage.getItem("pwa_last_route");
      const current = location.pathname + location.search + location.hash;
      if (saved && saved !== current && saved !== "/") {
        navigate(saved, { replace: true });
      }
    } catch {}
    // Only run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

const AppContent = () => {
  useTheme();
  return (
    <BrowserRouter>
      <RouteRestorer />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/subjects" element={<SubjectsPage />} />
          <Route path="/solver" element={<SolverPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/dashboard" element={<AdminLayout />}>
            <Route index element={<AdminAIMonitoring />} />
            <Route path="settings" element={<AdminAIMonitoring />} />
          </Route>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminAIMonitoring />} />
            <Route path="ai" element={<AdminAIMonitoring />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      
      <Toaster />
      <Sonner />
      <AppContent />
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
