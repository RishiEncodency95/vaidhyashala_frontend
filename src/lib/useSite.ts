"use client";

// The clinic's contact details the chat window shows (call / WhatsApp / email buttons).
const PHONE = "+91 9654900525";
const WHATSAPP = "919654900525";

export function useSiteContact() {
  return {
    name: "Vaidhyashala",
    tagline: "Ayurvedic Clinic & Panchakarma Centre",
    phone: PHONE,
    phoneHref: `tel:${PHONE.replace(/\s/g, "")}`,
    email: "info@vaidhyashala.com",
    whatsappHref: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Hello Vaidhyashala, I need assistance.")}`,
  };
}
