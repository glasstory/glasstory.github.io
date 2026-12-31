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
  contentFormUrl: "https://forms.gle/WWVYieiyBfRXNcos6",
  // Optional: Google Apps Script web-app URL that logs every order into a Google Sheet ("" = off)
  sheetWebhook: "https://script.google.com/macros/s/AKfycbx7-Kb0wvc2RohF8MV9aMXeTcj21YyoUHT1LIDPUj_qMobCU31PhmUKr_l0YPvAldXE/exec",
  // The orders page is at  yoursite/#admin  . Its PIN is set inside the Apps Script, not here.

  // Prices in rupees (per card unless noted)
  minCards: 1,
  // Price per card depends on the total number of cards in the order
  priceTiers: [ { from: 8, price: 1200 }, { from: 4, price: 1600 }, { from: 1, price: 2000 } ],
  basePrice: 1200,
  bulkFrom: 25, // from this many cards the site offers a special bulk price on WhatsApp (never applied automatically)
  qr: { none: 0, voice: 400, mission: 800 }, // per card
  qrVoiceNote: "QR Voice and QR Mission are made only with a voice recording you send us. We don't record or create the voice, so without your recording we can't make the video.",
  // Cards and invites are A4 maximum (not toughened). Bigger or toughened = Printed Glass page.
  sizes: [
    { id: "a4", name: "A4 (300 × 210 mm), up to 5 mm thick, polished edges", price: 0 }
  ],
  bigSizeNote: "A4 is our maximum card size. Want it smaller? Same price, just write the size in the notes below. Need something bigger or toughened? See Printed Glass.",
  // Flat charge per cart line when the customer mixes parts of 2 or 3 designs
  mixFee: 2500,
  // Original design made from the customer's own reference screenshot
  refFee: 2500,
  refNote: "Send us a screenshot of anything you like. We create an original Glasstory design inspired by its feel: layout, mood and colours. We don't copy anyone else's artwork, logos, characters, film posters or brand names, so your cards stay legally safe.",
  finishes: [
    { id: "clear", name: "Clear glass (standard)", price: 0 },
    { id: "backpaint", name: "Back-painted colour", price: 100 }
  ],
  addons: [
    { id: "board", name: "A3 Mission Board for the couple", price: 2999, unit: "board" },
    { id: "coaster", name: "Glass coaster set of 4", price: 999, unit: "set" },
    { id: "tag", name: "Mini glass tag with QR", price: 399, unit: "tag" },
    { id: "sleeve", name: "\"Top Secret\" gift sleeve", price: 49, unit: "sleeve" }
  ],
  volumeDiscounts: [{ from: 8, pct: 10 }], // whole order value, 8+ cards in total
  advancePct: 50,
  // Calendar days needed from complete content to delivery
  leadDays: { none: 14, voice: 21, mission: 28 },
  freeDeliveryNote: "Free delivery in Bangalore for 8+ cards. Rest of India at actual cost.",
  gstNote: "GST extra as applicable."
};
