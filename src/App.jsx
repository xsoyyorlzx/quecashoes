import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CatalogProvider } from './context/CatalogContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import SizeGuideModal from './components/SizeGuideModal';
import WithdrawalModal from './components/WithdrawalModal';
import WhatsAppFloat from './components/WhatsAppFloat';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import ProductDetail from './pages/ProductDetail';
import AdminPanel from './pages/AdminPanel';
import SizeGuidePage from './pages/SizeGuidePage';
import FaqPage from './pages/FaqPage';
import ReturnsPage from './pages/ReturnsPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function AppShell() {
  const [sizeGuideState, setSizeGuideState] = useState({ open: false, product: null });
  const [isWithdrawalOpen, setIsWithdrawalOpen] = useState(false);
  const [activeProductContext, setActiveProductContext] = useState(null);

  const handleOpenSizeGuide = useCallback((product = null) => {
    setSizeGuideState({ open: true, product: product && product.id ? product : null });
  }, []);

  return (
    <>
      <ScrollToTop />
      <Navbar onOpenSizeGuide={() => handleOpenSizeGuide(null)} />

      <main id="main-content" tabIndex={-1} style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/productos" element={<Catalog />} />
          <Route path="/categoria/:slug" element={<Catalog />} />
          <Route
            path="/producto/:id"
            element={
              <ProductDetail
                onOpenSizeGuide={(product) => handleOpenSizeGuide(product)}
                onActiveProductChange={setActiveProductContext}
              />
            }
          />
          <Route path="/guia-de-talles" element={<SizeGuidePage />} />
          <Route path="/preguntas-frecuentes" element={<FaqPage />} />
          <Route
            path="/cambios-y-devoluciones"
            element={<ReturnsPage onOpenWithdrawal={() => setIsWithdrawalOpen(true)} />}
          />
          <Route path="/admin" element={<AdminPanel />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <Footer onOpenWithdrawal={() => setIsWithdrawalOpen(true)} />
      <CartDrawer />
      <SizeGuideModal
        isOpen={sizeGuideState.open}
        product={sizeGuideState.product}
        onClose={() => setSizeGuideState((prev) => ({ ...prev, open: false }))}
      />
      <WithdrawalModal
        isOpen={isWithdrawalOpen}
        onClose={() => setIsWithdrawalOpen(false)}
      />
      <WhatsAppFloat activeProductContext={activeProductContext} />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CatalogProvider>
            <CartProvider>
              <AppShell />
            </CartProvider>
          </CatalogProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
