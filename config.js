// ============================================================
//  EDIT THIS FILE ONLY. Everything the business may change lives here.
//  After editing, upload the whole folder again to Cloudflare Pages.
// ============================================================
window.CONFIG = {
  brand: "Glasstory",                      // shop name shown everywhere
  tagline: "Stories that don't fade.",
  city: "Bangalore",

  // Orders arrive on this WhatsApp number (country code + number, no + or spaces)
  whatsapp: "919900010983",
  // Advance is paid by UPI straight to this ID
  upiId: "sayyamgadiya@okhdfcbank",
  upiName: "Glasstory",
  email: "glasstory.blr@gmail.com",
  address: "#15/3, New Timberyard Layout, Mysore Road, Bangalore 560026",
  instagram: "glasstory.blr",

  // Google Form where customers upload stories and photos after ordering
  contentFormUrl: "https://forms.gle/your-person-form",
  // Optional: Google Apps Script web-app URL that logs every order into a Google Sheet ("" = off)
  sheetWebhook: "https://script.google.com/macros/s/AKfycbyKkOlUrDV4kHMTS9bv9-gHmo5PAoWUvAF0bZM_cmaOgyouVtf5nLdYv27vVb4ceHOxXw/exec",
  // The orders page is at  yoursite/#admin  . Its PIN is set inside the Apps Script, not here.

  // Prices in rupees (per card unless noted)
  minCards: 8,
  basePrice: 1199,
  qr: { none: 0, voice: 800, mission: 3800 },
  qrVoiceNote: "QR Voice and QR Mission are made only with a voice recording you send us. We don't record or create the voice, so without your recording we can't make the video.",
  // Cards and invites are A4 maximum (not toughened). Bigger or toughened = Printed Glass page.
  sizes: [
    { id: "a4", name: "A4 (297 × 210 mm), polished edges", price: 0 }
  ],
  bigSizeNote: "A4 is our maximum card size. Need something bigger or toughened? See Printed Glass.",
  // Flat charge per cart line when the customer mixes parts of 2 or 3 designs
  mixFee: 2500,
  // Original design made from the customer's own reference screenshot
  refFee: 2500,
  refNote: "Send us a screenshot of anything you like. We create an original Glasstory design inspired by its feel: layout, mood and colours. We don't copy anyone else's artwork, logos, characters, film posters or brand names, so your cards stay legally safe.",
  finishes: [
    { id: "clear", name: "Clear glass (standard)", price: 0 },
    { id: "backpaint", name: "Back-painted colour", price: 250 },
    { id: "frosted", name: "Frosted with clear photo window", price: 300 },
    { id: "mirror", name: "Mirror dossier", price: 350 },
    { id: "metallic", name: "Metallic accents", price: 150 },
    { id: "led", name: "LED-lit base", price: 900 }
  ],
  addons: [
    { id: "board", name: "A3 Mission Board for the couple", price: 2999, unit: "board" },
    { id: "coaster", name: "Glass coaster set of 4", price: 999, unit: "set" },
    { id: "tag", name: "Mini glass tag with QR", price: 399, unit: "tag" },
    { id: "sleeve", name: "\"Top Secret\" gift sleeve", price: 49, unit: "sleeve" }
  ],
  volumeDiscounts: [ { from: 50, pct: 15 }, { from: 20, pct: 10 } ],
  advancePct: 50,
  // Calendar days needed from complete content to delivery
  leadDays: { none: 14, voice: 21, mission: 28 },
  freeDeliveryNote: "Free delivery in Bangalore for 8+ cards. Rest of India at actual cost.",
  gstNote: "GST extra as applicable."
};
