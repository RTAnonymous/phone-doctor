# Phone Doctor

Website for Phone Doctor, a mobile repair shop and accessories store in Pakistan.

- **Pages:** Home, Repairs (with booking form), Shop (cart, stock), Checkout (cash on delivery / pick-up), Contact.
- **Stock and orders:** kept in a Google Sheet through a small Google Apps Script. See [SETUP.md](SETUP.md).
- **Your shop details** (WhatsApp, phone, address, hours, delivery fee): `assets/js/config.js`.
- **Colours and font:** `assets/css/theme.css`. **Logo:** `assets/img/logo.svg`.
- **Sample products:** `data/products.json` (preview mode) and `data/products-sample.csv`.

Plain HTML, CSS and JavaScript. No build step: GitHub Pages serves the files as they are.
