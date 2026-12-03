const phoneNumber = (import.meta.env.VITE_WHATSAPP_NUMBER || '6281356347394').replace(/\D/g, '');

export function createWhatsAppUrl(message) {
    return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
}
