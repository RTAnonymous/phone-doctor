# Phone Doctor website: setup guide

This takes about 20 minutes, once. You need a computer for steps 1 to 5 (a phone works for everyday use afterwards).

## How it works (in plain words)

- Your **Google Sheet is your shop's back office**. The "Products" tab holds every product, its price and how many you have in stock. Change a number there and the website shows it within seconds.
- When a customer orders, the order is written into the **"Orders" tab**, the stock goes down by itself, and you get an **email**. The customer also gets a button to send the order to your **WhatsApp**.
- Repair bookings go into the **"Repairs" tab** the same way.
- Payment is **cash on delivery or cash at pick-up**. There is no online payment yet.
- If you set an order's Status to **Cancelled**, the stock goes back up by itself.

Until you finish step 5, the site runs in **preview mode**: it shows sample products and prices, and orders are not saved (an orange bar at the top says so).

---

## 1. Make the Google Sheet

1. Go to sheets.google.com, signed in to the Google account you want orders to go to.
2. Create a **blank** spreadsheet. Name it `Phone Doctor - Shop`.

## 2. Add the script

1. In the sheet, open **Extensions > Apps Script**.
2. Delete everything in the editor, then paste the whole of `apps-script/Code.gs` from this repository.
3. At the top of the script, check the **SETTINGS** (delivery fee, free delivery amount). Keep them the same as in `assets/js/config.js`.
4. Press **Save** (the disk icon).

## 3. Create the tabs (run setup once)

1. In the Apps Script toolbar, choose the function **setup** from the drop-down, then press **Run**.
2. Google asks for permission. Choose your account, then **Advanced > Go to project (unsafe) > Allow**. ("Unsafe" only means Google hasn't reviewed your own script.)
3. Go back to the sheet. You now have **Products** (filled with 37 sample products), **Orders** and **Repairs** tabs.

## 4. Publish the script as a web app

1. In Apps Script, press **Deploy > New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**.
4. Press **Deploy**, allow access again if asked, and **copy the Web app URL** (it starts with `https://script.google.com/macros/s/` and ends with `/exec`).

## 5. Connect the website

1. Open `assets/js/config.js` in this repository on GitHub and press the pencil (edit) icon.
2. Paste the URL between the quotes: `appsScriptUrl: "https://script.google.com/macros/s/.../exec",`
3. Fill in the other ✏️ PLACEHOLDER lines (WhatsApp number, phone, address, city, hours, delivery fee).
4. Press **Commit changes**. The website updates in 1 to 2 minutes.

Test it: place a small order on the website. It should appear in the Orders tab, the stock should go down by one, and you should get an email.

---

## Everyday use

| You want to... | Do this in the Google Sheet |
|---|---|
| Change stock | Products tab, `stock` column. 0 = shows "Out of stock" and can't be ordered. |
| Change a price | `price` column. Put the old price in `compare_price` to show a sale. |
| Add a product | Add a new row. Give it a new unique `id` (e.g. `CH-05`). |
| Hide a product | Set `active` to `no`. |
| Show on the home page | Set `featured` to `yes`. |
| Add a photo | Put a link to the photo in `image` (must start with `https://`), or upload photos to the repo's `assets/img/products/` folder and write `assets/img/products/name.jpg`. |
| Handle an order | Orders tab, change **Status**: Confirmed, Out for delivery, Ready for pick-up, Completed, or Cancelled (puts stock back). |
| Handle a repair | Repairs tab, change Status: Quoted, In repair, Ready, Collected, Cancelled. |

**Categories** you can use in the `category` column: `earbuds`, `handsfree`, `headphones`, `chargers`, `cables`, `screen-protectors`, `back-covers`, `power-banks`, `smart-watches`, `car`, `holders`, `speakers`, `memory`, `other`. A new word also works; it gets its own filter button.

**Don't** rename the tabs or the column headings in row 1, and don't edit the hidden columns at the end of the Orders tab.

## If you change the script later

After editing `Code.gs`, use **Deploy > Manage deployments > edit (pencil) > Version: New version > Deploy**. That keeps the same URL. A *new deployment* would give a new URL, and you'd have to paste it into `config.js` again.

## Limits to know about

- Google allows about 100 emails a day from a free account. Orders are still saved if that runs out.
- If two customers order the last item at the same moment, the script only lets one through.
- Sample prices and products are examples only. Replace them with your own before going live.
