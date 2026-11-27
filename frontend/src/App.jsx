import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { useEffect, lazy, Suspense } from 'react';
import { CartProvider } from './context/CartContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import CartDrawer from './components/CartDrawer';
import Footer from './components/Footer';

const Home = lazy(() => import('./pages/Home'));
const Menu = lazy(() => import('./pages/Menu'));
const Gifts = lazy(() => import('./pages/Gifts'));
const Sommelier = lazy(() => import('./pages/Sommelier'));
const ChaiMasala = lazy(() => import('./pages/ChaiMasala'));
const Estates = lazy(() => import('./pages/Estates'));
const Stories = lazy(() => import('./pages/Stories'));
const ArchivistSanctuary = lazy(() => import('./pages/ArchivistSanctuary'));
const Rewards = lazy(() => import('./pages/Rewards'));
const Checkout = lazy(() => import('./pages/Checkout'));
const Premium = lazy(() => import('./pages/Premium'));
const Reservation = lazy(() => import('./pages/Reservation'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Profile = lazy(() => import('./pages/Profile'));
const Invoice = lazy(() => import('./pages/Invoice'));
const AdminDashboard = lazy(() => import('./pages/Admin/AdminDashboard'));

function PageLoader() {
  return (
    <div className="min-h-screen bg-[#120e0a] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-[#F4C430]/30 border-t-[#F4C430] rounded-full animate-spin" />
        <span className="text-[#F4C430]/70 font-headline text-sm tracking-[0.3em] uppercase">
          Opening the Archive...
        </span>
      </div>
    </div>
  );
}

const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (!user.is_staff) return <Navigate to="/" replace />;
  return children;
};

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppContent() {
  const location = useLocation();
  const isMinimal = location.pathname.startsWith('/admin');

  return (
    <>
      <ScrollToTop />
      {!isMinimal && <Navbar />}
      {!isMinimal && <CartDrawer />}
      <main>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/menu" element={<Menu />} />
            <Route path="/gifts" element={<Gifts />} />
            <Route path="/sommelier" element={<Sommelier />} />
            <Route path="/chai-masala" element={<ChaiMasala />} />
            <Route path="/estates" element={<Estates />} />
            <Route path="/stories" element={<Stories />} />
            <Route path="/sanctuary" element={<ArchivistSanctuary />} />
            <Route path="/rewards" element={<Rewards />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/invoice/:orderId" element={<Invoice />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/premium" element={<Premium />} />
            <Route path="/reservation" element={<Reservation />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      {!isMinimal && <Footer />}
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Router>
          <AppContent />
        </Router>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
