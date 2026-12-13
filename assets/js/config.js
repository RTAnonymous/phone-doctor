/*
 * PHONE DOCTOR - SITE SETTINGS
 * ---------------------------------------------------------------
 * This is the ONE file you edit to change your shop details.
 * Everything marked  ✏️ PLACEHOLDER  must be replaced with your real details.
 * Keep the quote marks " " around text. Save, then upload/commit the file.
 */
window.PD_CONFIG = {
  shopName: "Phone Doctor",
  tagline: "Mobile Repair & Accessories",

  // ✏️ PLACEHOLDER - WhatsApp number in international format, digits only.
  // Example for 0300 1234567  ->  "923001234567"
  whatsappNumber: "923000000000",

  // ✏️ PLACEHOLDER - phone number shown to customers (any format)
  phoneDisplay: "0300 0000000",

  // ✏️ PLACEHOLDER - email shown on the contact page (leave "" to hide)
  email: "",

  // ✏️ PLACEHOLDER - shop address and city
  address: "Shop #, Market / Plaza name, Main Road",
  city: "Your City",

  // ✏️ PLACEHOLDER - opening hours (one line per row)
  hours: [
    "Monday - Saturday: 11:00 AM - 10:00 PM",
    "Friday: break 1:00 PM - 3:00 PM",
    "Sunday: 2:00 PM - 9:00 PM"
  ],

  // Optional: Google Maps "Embed a map" link (Google Maps > Share > Embed a map > copy the src="..." part).
  // Leave "" to show a placeholder box with a "Open in Google Maps" button instead.
  mapEmbedUrl: "",

  // Optional social links (leave "" to hide)
  facebookUrl: "",
  instagramUrl: "",
  tiktokUrl: "",

  // ✏️ PLACEHOLDER - delivery rules (in Rs). Set deliveryFee to 0 for free delivery.
  deliveryFee: 250,
  freeDeliveryOver: 5000,      // orders at or above this amount get free delivery (0 = never)
  deliveryNote: "Delivery inside the city in 1-2 days. Other cities by courier in 3-5 days.",

  // ✏️ PLACEHOLDER - check each of these is TRUE for your shop before going live.
  whyChooseUs: [
    { icon: "⏱️", title: "Quick repairs", text: "Most screen and battery jobs are done the same day." },
    { icon: "🛡️", title: "Repair warranty", text: "Every repair comes with a written warranty on parts and work." },
    { icon: "🔍", title: "Free check-up", text: "We check your phone and tell you the price before we start." },
    { icon: "🔒", title: "Your data stays private", text: "We don't open your photos, chats or files." }
  ],

  // Link to your Google Apps Script web app (see SETUP.md, step 4).
  // While this is "", the site runs in PREVIEW MODE: it shows the sample products
  // in data/products.json and orders are NOT saved anywhere (only sent by WhatsApp).
  appsScriptUrl: "",

  currency: "Rs"
};
