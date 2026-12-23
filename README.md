# Warranty Tracker

Keep track of what you bought, how long it is covered, and the paperwork you need when it breaks.

There are no accounts. Everything you save stays in your own browser.

**Live site:** https://warrantyztracker.pages.dev

![Dashboard with warranty counts and recent products](docs/screenshots/dashboard.png)

## What it does

- **Dashboard:** see how many warranties are active, expiring within 30 days or expired.
- **Products:** save purchase details and add one or more warranties to each product.
- **Receipt import:** upload a receipt and let AI fill in the details. You review everything before it is saved. You can also save the receipt without AI.
- **Documents:** store receipts, warranty cards and manuals, then search and filter them.
- **Claims:** record a warranty claim, follow its status and attach evidence.

| Product page | Claims | Phone |
| --- | --- | --- |
| ![Product page](docs/screenshots/product.png) | ![Claims page](docs/screenshots/claims.png) | ![Products on a phone](docs/screenshots/mobile.png) |

## How it works

| Part | Built with | Job |
| --- | --- | --- |
| Website | React, TypeScript, Vite | Everything you see |
| Storage | Dexie (IndexedDB) | Saves data and files in the browser |
| Server | Express | Sends a receipt to Google Gemini and checks the answer |

The server exists for one reason: the Gemini key must stay secret, and anything inside a website can be read by its visitors. Everything except AI import works without the server.

## Run it on your computer

You need [Node.js](https://nodejs.org) 24.

1. Install the packages:

   ```bash
   npm install
   ```

2. Copy the example settings, then add your [Gemini API key](https://aistudio.google.com/apikey) to `.env`:

   ```bash
   cp .env.example .env
   ```

3. Start the website, then open http://localhost:5173:

   ```bash
   npm run dev
   ```

4. In a second terminal, start the server:

   ```bash
   npm run server
   ```

### Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Tests warranty dates and statuses |
| `npm run lint` | Looks for mistakes in the code |
| `npm run build` | Builds the website into `dist` |

While the server runs, its API is described at http://localhost:3001/api-docs.

## Environment variables

| Name | Used by | Meaning |
| --- | --- | --- |
| `VITE_API_URL` | Website, when it is built | Address of the server |
| `GEMINI_API_KEY` | Server | Your private Gemini key |
| `ALLOWED_ORIGINS` | Server | Websites that may call the server, separated by commas |
| `RATE_LIMIT_MAX` | Server | Receipts each visitor may analyse every 15 minutes (default 10) |
| `CLIENT_IP_HEADER` | Server | Header with the visitor's real address. Use `cf-connecting-ip` on Render and leave it empty locally |

Never put a secret in a variable that starts with `VITE_`. Those are visible to every visitor.

## Privacy

- Products, warranties, claims and documents are saved only in your browser.
- A receipt leaves your device only if you choose **Analyze with AI**. It then goes through this app's server to Google Gemini. The server doesn't save it.
- On Gemini's free tier, Google may use the content to improve its products. Use **Save Without AI** for anything sensitive.
- The font is loaded from Google Fonts, so Google can see that your browser requested it.

## Limits

- Data doesn't sync between browsers or devices, and there is no backup. Clearing the browser's site data deletes everything.
- Files can be PDF, PNG, JPEG or WEBP, up to 10 MB each.
- AI can misread a receipt, so check the details before saving.
- Free hosting puts the server to sleep when nobody uses it. The first import after that can take about a minute.
- The app doesn't send reminders.

## Deployment

The website runs on Cloudflare Pages and the server on Render's free tier.

**Server (Render web service)**

| Setting | Value |
| --- | --- |
| Build command | `npm ci` |
| Start command | `npm run server` |
| Health check path | `/api/health` |
| Variables | `GEMINI_API_KEY`, `ALLOWED_ORIGINS`, `CLIENT_IP_HEADER=cf-connecting-ip` |

**Website (Cloudflare Pages)**

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Output folder | `dist` |
| Variables | `VITE_API_URL` |

Set `ALLOWED_ORIGINS` to the website's address and `VITE_API_URL` to the server's address, both without a slash at the end. `VITE_API_URL` is built into the website, so deploy the website again after changing it.

Cloudflare Pages opens `index.html` for addresses it doesn't know, so pages such as `/claims` keep working after a refresh. Don't add a `404.html`, because that turns this off.

## License

[MIT](LICENSE)
