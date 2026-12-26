import { Outlet } from 'react-router-dom';
import AnnouncementBar from '../components/AnnouncementBar.jsx';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import WhatsAppContactButton from '../components/WhatsAppContactButton.jsx';
import { useStore } from '../context/StoreContext.jsx';

const TOAST_STYLES = {
  success: 'bg-charcoal text-ivory border border-gold/50',
  error: 'bg-rose-700 text-white border border-rose-500',
  info: 'bg-charcoal text-ivory border border-ivory/15',
};

function MainLayout() {
  const { toast, toastType } = useStore();

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-charcoal">
      <AnnouncementBar />
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <WhatsAppContactButton />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 left-1/2 z-50 max-w-[92vw] -translate-x-1/2 rounded-full px-5 py-2.5 text-center text-xs font-medium tracking-wide shadow-xl ${
            TOAST_STYLES[toastType] || TOAST_STYLES.info
          }`}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default MainLayout;
