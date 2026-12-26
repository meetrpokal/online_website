import { MessageCircle } from 'lucide-react';

function WhatsAppContactButton() {
  return (
    <button
      type="button"
      onClick={(e) => e.preventDefault()}
      aria-label="WhatsApp styling assistant (visual preview)"
      title="Chat on WhatsApp (visual component only)"
      className="group fixed right-5 bottom-5 z-40 flex cursor-pointer items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-white shadow-[0_10px_28px_-6px_rgba(37,211,102,0.55)] transition hover:-translate-y-0.5 hover:bg-[#1ebe5a]"
    >
      <MessageCircle className="h-5 w-5 fill-current" />
      <span className="hidden text-xs font-semibold tracking-wide sm:inline">Style Help</span>
    </button>
  );
}

export default WhatsAppContactButton;
