/**
 * PHONE DOCTOR - order & stock system (Google Apps Script)
 * ------------------------------------------------------------------
 * Paste this whole file into your Google Sheet:  Extensions > Apps Script.
 * Then follow SETUP.md (run "setup" once, then Deploy > New deployment > Web app).
 *
 * What it does:
 *  - Sends your "Products" tab to the website (name, price, stock ...).
 *  - Saves each website order in the "Orders" tab and lowers the stock.
 *  - Saves each repair request in the "Repairs" tab.
 *  - Emails you when a new order or repair request arrives.
 *  - If you set an order's Status to "Cancelled", the stock goes back up.
 */

// ===== SETTINGS: keep these the same as in assets/js/config.js =====
var DELIVERY_FEE = 250;          // Rs
var FREE_DELIVERY_OVER = 5000;   // Rs, 0 = never free
var NOTIFY_EMAIL = "";           // "" = your own Google account email
var SEND_EMAILS = true;          // false = no emails
// ===================================================================

var PRODUCT_HEADERS = ["id", "name", "category", "price", "compare_price", "stock", "image", "description", "active", "featured"];
var ORDER_HEADERS = ["Date", "Order ID", "Status", "Name", "Phone", "Delivery / Pick-up", "Address", "City", "Items", "Subtotal", "Delivery", "Total", "Payment", "Note", "Items (do not edit)", "Restocked"];
var REPAIR_HEADERS = ["Date", "Ticket", "Status", "Name", "Phone", "Phone type", "Model", "Problem", "Visit", "Preferred day", "Details"];
var STATUSES = ["New", "Confirmed", "Out for delivery", "Ready for pick-up", "Completed", "Cancelled"];
var REPAIR_STATUSES = ["New", "Quoted", "In repair", "Ready", "Collected", "Cancelled"];

/** Run this ONCE from the Apps Script editor (select "setup" and press Run). */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var p = ss.getSheetByName("Products") || ss.insertSheet("Products");
  if (p.getLastRow() === 0) {
    p.appendRow(PRODUCT_HEADERS);
    var rows = SAMPLE_PRODUCTS.map(function (r) { return PRODUCT_HEADERS.map(function (h) { return r[h] === undefined ? "" : r[h]; }); });
    if (rows.length) p.getRange(2, 1, rows.length, PRODUCT_HEADERS.length).setValues(rows);
  }
  styleHeader_(p, PRODUCT_HEADERS.length);
  p.getRange("A:A").setNumberFormat("@");

  var o = ss.getSheetByName("Orders") || ss.insertSheet("Orders");
  if (o.getLastRow() === 0) o.appendRow(ORDER_HEADERS);
  styleHeader_(o, ORDER_HEADERS.length);
  o.getRange("C2:C").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build());
  o.getRange("E:E").setNumberFormat("@");
  o.hideColumns(15, 2);

  var r = ss.getSheetByName("Repairs") || ss.insertSheet("Repairs");
  if (r.getLastRow() === 0) r.appendRow(REPAIR_HEADERS);
  styleHeader_(r, REPAIR_HEADERS.length);
  r.getRange("C2:C").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(REPAIR_STATUSES, true).build());
  r.getRange("E:E").setNumberFormat("@");

  var s1 = ss.getSheetByName("Sheet1");
  if (s1 && s1.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s1);
  SpreadsheetApp.getUi && safeAlert_("Setup done. Now deploy the web app (see SETUP.md, step 4).");
}

function styleHeader_(sh, n) {
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, n).setFontWeight("bold").setBackground("#0f2a44").setFontColor("#ffffff");
}
function safeAlert_(m) { try { SpreadsheetApp.getUi().alert(m); } catch (e) { Logger.log(m); } }

/* ---------------- web app ---------------- */
function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || "products";
  if (action === "products") return json_({ ok: true, products: readProducts_().filter(function (p) { return isYes_(p.active); }) });
  return json_({ ok: false, error: "Unknown request" });
}

function doPost(e) {
  var data;
  try { data = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: "Bad request" }); }
  if (data.website) return json_({ ok: true, id: "OK" }); // spam bot filled the hidden field
  try {
    if (data.action === "order") return json_(placeOrder_(data));
    if (data.action === "repair") return json_(saveRepair_(data));
  } catch (err) {
    Logger.log(err && err.stack || err);
    return json_({ ok: false, error: "Sorry, something went wrong. Please WhatsApp us your order." });
  }
  return json_({ ok: false, error: "Unknown request" });
}

function placeOrder_(d) {
  var name = clean_(d.name, 80), phone = clean_(d.phone, 20);
  var pickup = d.fulfilment === "pickup";
  var address = pickup ? "" : clean_(d.address, 300), city = pickup ? "" : clean_(d.city, 60);
  var notes = clean_(d.notes, 300);
  if (!name || !validPhone_(phone)) return { ok: false, error: "Please enter your name and a valid mobile number." };
  if (!pickup && (!address || !city)) return { ok: false, error: "Please enter your delivery address and city." };
  var items = Array.isArray(d.items) ? d.items.slice(0, 30) : [];
  if (!items.length) return { ok: false, error: "Your cart is empty." };

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName("Products");
    var values = sh.getDataRange().getValues();
    var head = values[0].map(function (h) { return String(h).trim().toLowerCase(); });
    var iId = head.indexOf("id"), iName = head.indexOf("name"), iPrice = head.indexOf("price"), iStock = head.indexOf("stock"), iActive = head.indexOf("active");
    var rowOf = {};
    for (var r = 1; r < values.length; r++) rowOf[String(values[r][iId]).trim()] = r;

    var problems = [], lines = [], subtotal = 0;
    var merged = {};
    items.forEach(function (it) {
      var id = String(it.id || "").trim(), q = Math.floor(Number(it.qty) || 0);
      if (id && q > 0) merged[id] = (merged[id] || 0) + Math.min(q, 50);
    });
    Object.keys(merged).forEach(function (id) {
      var r = rowOf[id];
      if (r === undefined || !isYes_(values[r][iActive])) { problems.push("An item in your cart is no longer available."); return; }
      var stock = Math.floor(Number(values[r][iStock]) || 0), q = merged[id];
      if (q > stock) { problems.push(values[r][iName] + ": only " + stock + " left."); return; }
      var price = Number(values[r][iPrice]) || 0;
      lines.push({ id: id, name: String(values[r][iName]), qty: q, price: price, row: r });
      subtotal += price * q;
    });
    if (problems.length) return { ok: false, stockChanged: true, error: "Stock changed: " + problems.join(" ") + " Please check your cart." };

    var delivery = pickup ? 0 : (FREE_DELIVERY_OVER && subtotal >= FREE_DELIVERY_OVER ? 0 : DELIVERY_FEE);
    var total = subtotal + delivery;

    // lower the stock
    lines.forEach(function (l) { sh.getRange(l.row + 1, iStock + 1).setValue((Number(values[l.row][iStock]) || 0) - l.qty); });

    var o = ss.getSheetByName("Orders");
    var id = nextId_("PD");
    var itemsText = lines.map(function (l) { return l.name + " x" + l.qty + " (Rs " + l.price * l.qty + ")"; }).join("\n");
    o.appendRow([new Date(), id, "New", safe_(name), "'" + phone, pickup ? "Pick-up" : "Delivery", safe_(address), safe_(city), safe_(itemsText),
      subtotal, delivery, total, "Cash", safe_(notes), JSON.stringify(lines.map(function (l) { return { id: l.id, qty: l.qty }; })), ""]);
    SpreadsheetApp.flush();

    notify_("New order " + id + " - Rs " + total,
      "Order: " + id + "\nName: " + name + "\nPhone: " + phone + "\n" + (pickup ? "Pick-up from shop" : "Deliver to: " + address + ", " + city) +
      "\n\n" + itemsText + "\n\nSubtotal: Rs " + subtotal + "\nDelivery: Rs " + delivery + "\nTotal: Rs " + total + (notes ? "\n\nNote: " + notes : "") +
      "\n\nOpen your sheet: " + ss.getUrl());

    return { ok: true, id: id, subtotal: subtotal, delivery: delivery, total: total,
      items: lines.map(function (l) { return { id: l.id, name: l.name, qty: l.qty, price: l.price }; }) };
  } finally {
    lock.releaseLock();
  }
}

function saveRepair_(d) {
  var name = clean_(d.name, 80), phone = clean_(d.phone, 20);
  if (!name || !validPhone_(phone)) return { ok: false, error: "Please enter your name and a valid mobile number." };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var id = nextId_("R");
    var row = [new Date(), id, "New", safe_(name), "'" + phone, safe_(clean_(d.phoneType, 30)), safe_(clean_(d.model, 80)), safe_(clean_(d.problem, 60)),
      safe_(clean_(d.visit, 60)), safe_(clean_(d.date, 20)), safe_(clean_(d.details, 500))];
    ss.getSheetByName("Repairs").appendRow(row);
    SpreadsheetApp.flush();
    notify_("Repair request " + id + " - " + clean_(d.model, 80),
      "Ticket: " + id + "\nName: " + name + "\nPhone: " + phone + "\nPhone: " + d.phoneType + " - " + d.model + "\nProblem: " + d.problem +
      "\nVisit: " + d.visit + (d.date ? " on " + d.date : "") + (d.details ? "\nDetails: " + d.details : "") + "\n\nOpen your sheet: " + ss.getUrl());
    return { ok: true, id: id };
  } finally {
    lock.releaseLock();
  }
}

/** Puts stock back when you change an order's Status to "Cancelled". Runs by itself. */
function onEdit(e) {
  try {
    var sh = e.range.getSheet();
    if (sh.getName() !== "Orders" || e.range.getColumn() !== 3 || e.range.getRow() < 2 || e.range.getNumRows() !== 1) return;
    if (String(e.value) !== "Cancelled") return;
    var row = e.range.getRow();
    var flag = sh.getRange(row, 16);
    if (flag.getValue() === "yes") return;
    var items = JSON.parse(sh.getRange(row, 15).getValue() || "[]");
    var p = e.source.getSheetByName("Products");
    var values = p.getDataRange().getValues();
    var head = values[0].map(function (h) { return String(h).trim().toLowerCase(); });
    var iId = head.indexOf("id"), iStock = head.indexOf("stock");
    items.forEach(function (it) {
      for (var r = 1; r < values.length; r++) {
        if (String(values[r][iId]).trim() === it.id) { p.getRange(r + 1, iStock + 1).setValue((Number(values[r][iStock]) || 0) + it.qty); break; }
      }
    });
    flag.setValue("yes");
  } catch (err) { Logger.log(err); }
}

/* ---------------- helpers ---------------- */
function readProducts_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Products");
  if (!sh) return [];
  var values = sh.getDataRange().getValues();
  var head = values.shift().map(function (h) { return String(h).trim().toLowerCase(); });
  return values.filter(function (r) { return String(r[0]).trim() !== ""; }).map(function (r) {
    var o = {};
    PRODUCT_HEADERS.forEach(function (h) { var i = head.indexOf(h); o[h] = i < 0 ? "" : r[i]; });
    return o;
  });
}
function nextId_(prefix) {
  var props = PropertiesService.getScriptProperties();
  var key = "counter_" + prefix, n = Number(props.getProperty(key) || 0) + 1;
  props.setProperty(key, String(n));
  return prefix + "-" + Utilities.formatDate(new Date(), "Asia/Karachi", "yyMMdd") + "-" + ("000" + n).slice(-4);
}
function notify_(subject, body) {
  if (!SEND_EMAILS) return;
  try { MailApp.sendEmail(NOTIFY_EMAIL || Session.getEffectiveUser().getEmail(), "[Phone Doctor] " + subject, body); } catch (err) { Logger.log(err); }
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function clean_(v, max) { return String(v == null ? "" : v).replace(/[\u0000-\u0008\u000B-\u001F]/g, "").trim().slice(0, max); }
function safe_(v) { v = String(v == null ? "" : v); return /^[=+\-@]/.test(v) ? "'" + v : v; } // stops formulas being typed into your sheet
function validPhone_(p) { var d = String(p).replace(/\D/g, ""); return d.length >= 10 && d.length <= 13; }
function isYes_(v) { v = String(v == null ? "" : v).trim().toLowerCase(); return v === "" || v === "yes" || v === "y" || v === "true" || v === "1"; }

/* Sample products used only by setup(). Replace them with your own in the Products tab. */
var SAMPLE_PRODUCTS = [
{
"id": "EB-01",
"name": "Wireless Earbuds (Basic)",
"category": "earbuds",
"price": 2499,
"compare_price": 2999,
"stock": 15,
"image": "",
"description": "Bluetooth 5.3 earbuds with charging case and touch controls.",
"active": "yes",
"featured": "yes"
},
{
"id": "EB-02",
"name": "Wireless Earbuds with ANC",
"category": "earbuds",
"price": 5999,
"compare_price": 6999,
"stock": 8,
"image": "",
"description": "Active noise cancelling, low-latency gaming mode, about 5 hours per charge.",
"active": "yes",
"featured": "yes"
},
{
"id": "EB-03",
"name": "Neckband Bluetooth Earphones",
"category": "earbuds",
"price": 1899,
"compare_price": "",
"stock": 12,
"image": "",
"description": "Magnetic earpieces, long battery, ideal for gym and travel.",
"active": "yes",
"featured": "no"
},
{
"id": "HF-01",
"name": "Wired Handsfree 3.5mm",
"category": "handsfree",
"price": 399,
"compare_price": "",
"stock": 40,
"image": "",
"description": "Clear sound with mic and call button. Fits phones with a 3.5mm jack.",
"active": "yes",
"featured": "no"
},
{
"id": "HF-02",
"name": "Type-C Wired Handsfree",
"category": "handsfree",
"price": 799,
"compare_price": "",
"stock": 20,
"image": "",
"description": "For phones without a headphone jack. In-line mic and volume keys.",
"active": "yes",
"featured": "no"
},
{
"id": "HP-01",
"name": "Over-Ear Wireless Headphones",
"category": "headphones",
"price": 3999,
"compare_price": 4499,
"stock": 6,
"image": "",
"description": "Foldable, soft ear cushions, Bluetooth and AUX cable support.",
"active": "yes",
"featured": "yes"
},
{
"id": "CH-01",
"name": "20W USB-C Fast Charger",
"category": "chargers",
"price": 1499,
"compare_price": 1799,
"stock": 25,
"image": "",
"description": "PD fast charging for iPhone and Android. Adapter only.",
"active": "yes",
"featured": "yes"
},
{
"id": "CH-02",
"name": "33W Dual Port Charger with Cable",
"category": "chargers",
"price": 2299,
"compare_price": "",
"stock": 18,
"image": "",
"description": "USB-A plus USB-C ports, cable included.",
"active": "yes",
"featured": "no"
},
{
"id": "CH-03",
"name": "Standard 10W Charger (Micro USB)",
"category": "chargers",
"price": 699,
"compare_price": "",
"stock": 30,
"image": "",
"description": "Simple everyday charger for older Android and keypad phones.",
"active": "yes",
"featured": "no"
},
{
"id": "CH-04",
"name": "Keypad Phone Charger (Small Pin)",
"category": "chargers",
"price": 349,
"compare_price": "",
"stock": 25,
"image": "",
"description": "Charger for most keypad / feature phones.",
"active": "yes",
"featured": "no"
},
{
"id": "CB-01",
"name": "USB-C to USB-C Cable 1m",
"category": "cables",
"price": 599,
"compare_price": "",
"stock": 40,
"image": "",
"description": "Supports fast charging and data transfer.",
"active": "yes",
"featured": "no"
},
{
"id": "CB-02",
"name": "USB to Lightning Cable 1m",
"category": "cables",
"price": 699,
"compare_price": "",
"stock": 35,
"image": "",
"description": "For iPhone charging and sync.",
"active": "yes",
"featured": "no"
},
{
"id": "CB-03",
"name": "Braided 3-in-1 Cable",
"category": "cables",
"price": 899,
"compare_price": "",
"stock": 20,
"image": "",
"description": "Type-C, Lightning and Micro USB heads in one cable.",
"active": "yes",
"featured": "no"
},
{
"id": "SP-01",
"name": "Tempered Glass (most models)",
"category": "screen-protectors",
"price": 299,
"compare_price": "",
"stock": 100,
"image": "",
"description": "9H hardness, bubble-free. Free fitting at the shop.",
"active": "yes",
"featured": "yes"
},
{
"id": "SP-02",
"name": "Privacy Tempered Glass",
"category": "screen-protectors",
"price": 699,
"compare_price": "",
"stock": 30,
"image": "",
"description": "Hides your screen from side angles.",
"active": "yes",
"featured": "no"
},
{
"id": "SP-03",
"name": "Full-Glue Edge-to-Edge Glass",
"category": "screen-protectors",
"price": 499,
"compare_price": "",
"stock": 50,
"image": "",
"description": "Covers the full screen including curved edges on many models.",
"active": "yes",
"featured": "no"
},
{
"id": "SP-04",
"name": "Camera Lens Protector",
"category": "screen-protectors",
"price": 349,
"compare_price": "",
"stock": 40,
"image": "",
"description": "Protects the rear camera glass from scratches.",
"active": "yes",
"featured": "no"
},
{
"id": "BC-01",
"name": "Clear Jelly Case (soft silicone)",
"category": "back-covers",
"price": 299,
"compare_price": "",
"stock": 80,
"image": "",
"description": "Transparent soft back cover. Ask for your model.",
"active": "yes",
"featured": "yes"
},
{
"id": "BC-02",
"name": "Shockproof Back Cover",
"category": "back-covers",
"price": 799,
"compare_price": "",
"stock": 40,
"image": "",
"description": "Reinforced corners for drop protection.",
"active": "yes",
"featured": "no"
},
{
"id": "BC-03",
"name": "Matte Silicone Case",
"category": "back-covers",
"price": 699,
"compare_price": "",
"stock": 35,
"image": "",
"description": "Soft-touch finish with microfibre lining.",
"active": "yes",
"featured": "no"
},
{
"id": "BC-04",
"name": "Magnetic Clear Case (MagSafe style)",
"category": "back-covers",
"price": 1499,
"compare_price": "",
"stock": 15,
"image": "",
"description": "Clear case with magnetic ring for iPhone.",
"active": "yes",
"featured": "no"
},
{
"id": "PB-01",
"name": "Power Bank 10000mAh",
"category": "power-banks",
"price": 3499,
"compare_price": 3999,
"stock": 14,
"image": "",
"description": "Slim power bank with USB-C input and output.",
"active": "yes",
"featured": "yes"
},
{
"id": "PB-02",
"name": "Power Bank 20000mAh Fast Charge",
"category": "power-banks",
"price": 5999,
"compare_price": 6499,
"stock": 8,
"image": "",
"description": "22.5W fast charging, charges two phones at once.",
"active": "yes",
"featured": "no"
},
{
"id": "PB-03",
"name": "Magnetic Wireless Power Bank 5000mAh",
"category": "power-banks",
"price": 4999,
"compare_price": "",
"stock": 0,
"image": "",
"description": "Snaps on the back of magnetic phones. Shown as out of stock to test the site.",
"active": "yes",
"featured": "no"
},
{
"id": "SW-01",
"name": "Smart Watch (calling)",
"category": "smart-watches",
"price": 5499,
"compare_price": 6499,
"stock": 7,
"image": "",
"description": "Bluetooth calling, heart rate and step tracking.",
"active": "yes",
"featured": "yes"
},
{
"id": "SW-02",
"name": "Fitness Band",
"category": "smart-watches",
"price": 2999,
"compare_price": "",
"stock": 10,
"image": "",
"description": "Steps, sleep and notifications. Up to 10 days battery.",
"active": "yes",
"featured": "no"
},
{
"id": "CA-01",
"name": "Car Phone Holder (Air Vent)",
"category": "car",
"price": 999,
"compare_price": "",
"stock": 20,
"image": "",
"description": "One-hand mount for the car air vent.",
"active": "yes",
"featured": "no"
},
{
"id": "CA-02",
"name": "Car Charger Dual USB",
"category": "car",
"price": 899,
"compare_price": "",
"stock": 20,
"image": "",
"description": "Fast charging in the car for two phones.",
"active": "yes",
"featured": "no"
},
{
"id": "HS-01",
"name": "Foldable Desk Phone Stand",
"category": "holders",
"price": 499,
"compare_price": "",
"stock": 30,
"image": "",
"description": "Adjustable angle for video calls and watching.",
"active": "yes",
"featured": "no"
},
{
"id": "HS-02",
"name": "Selfie Stick with Tripod",
"category": "holders",
"price": 1499,
"compare_price": "",
"stock": 12,
"image": "",
"description": "Bluetooth remote, extends for group photos.",
"active": "yes",
"featured": "no"
},
{
"id": "HS-03",
"name": "Pop Socket / Ring Holder",
"category": "holders",
"price": 249,
"compare_price": "",
"stock": 50,
"image": "",
"description": "Better grip and works as a stand.",
"active": "yes",
"featured": "no"
},
{
"id": "SK-01",
"name": "Portable Bluetooth Speaker",
"category": "speakers",
"price": 2499,
"compare_price": 2999,
"stock": 10,
"image": "",
"description": "Compact speaker with loud sound and FM/USB support.",
"active": "yes",
"featured": "no"
},
{
"id": "MC-01",
"name": "Memory Card 64GB",
"category": "memory",
"price": 1799,
"compare_price": "",
"stock": 20,
"image": "",
"description": "microSD card with adapter, for phones and cameras.",
"active": "yes",
"featured": "no"
},
{
"id": "MC-02",
"name": "USB OTG Adapter (Type-C)",
"category": "memory",
"price": 299,
"compare_price": "",
"stock": 40,
"image": "",
"description": "Connect a USB drive or keyboard to your phone.",
"active": "yes",
"featured": "no"
},
{
"id": "OT-01",
"name": "Ring Light 10 inch with Stand",
"category": "other",
"price": 2999,
"compare_price": "",
"stock": 6,
"image": "",
"description": "Three light modes for videos and photos.",
"active": "yes",
"featured": "no"
},
{
"id": "OT-02",
"name": "Waterproof Phone Pouch",
"category": "other",
"price": 399,
"compare_price": "",
"stock": 25,
"image": "",
"description": "Keeps your phone dry near water or in the rain.",
"active": "yes",
"featured": "no"
},
{
"id": "OT-03",
"name": "Phone Cleaning Kit",
"category": "other",
"price": 349,
"compare_price": "",
"stock": 30,
"image": "",
"description": "Screen spray, cloth and port-cleaning brush.",
"active": "yes",
"featured": "no"
}
];
