# Smart Local Commerce — Seller PWA & Frontend

A state-of-the-art Progressive Web App (PWA) designed for retail merchants to instantiate AI-driven digital storefronts, manage product catalogs, record spoken cash/credit sales, and fulfill local orders—all installable directly onto mobile devices without needing an app store.

Built with **Vite + React + Vanilla CSS** following modern design ergonomics and robust API architectures.

## Key Highlights & Screen Guide

| Screen / Module | Feature & Capabilities |
|---|---|
| **Instant AI Onboarding** (`StoreOnboardingScreen.jsx`) | **Store Signboard Scan**: Snap a picture of a shop banner/board to extract Name, Address, and GST via NVIDIA Vision AI.<br>**Voice Dictation**: Simply speak out store details aloud in English or Hinglish; transcribed via Whisper and structured via Llama 3.1.<br>**Payment QR Standee Attachment**: Upload photos of existing UPI/GPay/PhonePe payment stickers. |
| **Draft Preview Mode** (`MainLayout.jsx`) | Allows merchants to enter the application immediately after scanning to experiment with their interactive storefront and add test items to their catalog **before requiring any mobile OTP verification**. Once ready, clicking verify transitions all drafted items directly to their verified store. |
| **Phone / OTP Authentication** (`PhoneEntryScreen.jsx`, `OtpVerificationScreen.jsx`) | Secure OTP login and onboarding confirmation, seamlessly linking to the backend auth endpoints and migrating draft catalogs upon signup. |
| **Catalog Management** (`CatalogListScreen.jsx`, `AddProductScreen.jsx`) | Supports both standard manual entry and **AI Photo Cataloging** (take a picture of any product package to automatically populate brand, weight, price, and title). Works dynamically in both Draft Preview and Verified modes. |
| **Sales & Shadow Ledger** (`SalesScreen.jsx`, `SalesLogScreen.jsx`, `UploadBillScreen.jsx`) | Track store revenue, log daily sales by voice dictation ("Ramesh ko 2 kg atta diya 100 rupay udhar"), upload physical customer pad bill photos for automatic OCR extraction, and trigger WhatsApp ledger confirmation invites. |
| **Shop Dashboard & Profile** (`ProfileScreen.jsx`) | View store analytics, download/print generated customer QR standees, display uploaded digital UPI QR codes, and switch between preview and live verified accounts. |

## Design System & Aesthetics

The application follows Smart Local Commerce's signature brand palette defined in `src/index.css`:
- **Clean White & Warm Surface Backgrounds** (`#FFFFFF` & `#FAFAFA`) to ensure high contrast and maximum readability under outdoor market sunlight.
- **Brand Crimson Red (`#C1121F` & `#780000`)** used exclusively for primary calls to action, highlights, and active branding.
- **Light Red Surface Tints (`#FDECEC`)** for badges, preview warning headers, and interactive card states.
- Clean typography and structured layout grids completely free of informal decorative emoji clutter, delivering a premium, trustworthy merchant interface.

## Setup & Native Execution (No Docker Required)

This React application executes directly on bare-metal systems or local servers without Docker containers.

### 1. Installation

```bash
npm install
cp .env.example .env
```

### 2. Configure Environment Variables (`.env`)

```ini
VITE_API_BASE_URL=http://localhost:8000/api/v1
```
- **Local Browser Testing**: Leave as `http://localhost:8000/api/v1` if running on the same workstation as your FastAPI backend.
- **Mobile Device LAN Testing**: When accessing from a smartphone over local Wi-Fi, change `localhost` to your computer's IP address (e.g., `http://192.168.1.100:8000/api/v1`) and ensure the backend is running with `--host 0.0.0.0`.

### 3. Launch the Development Server

```bash
npm run dev
```
Open `http://localhost:5173` in your browser or follow the Vite network link on your mobile device.

### 4. Production Build & Deployment

```bash
npm run build     # Generates static assets in dist/
npm run preview   # Previews the compiled production bundle locally
```
The compiled `dist/` directory can be easily hosted on any static web hosting platform (Amazon S3 + CloudFront CDN, AWS Amplify, Vercel, or Nginx) without requiring containers or servers.

## PWA Mobile Installation

When accessing over HTTPS in production (or over local LAN HTTP during testing):
- **Android (Chrome)**: Tap Menu (3 dots) ➔ **"Add to Home screen" / "Install app"**.
- **iOS (Safari)**: Tap Share icon ➔ **"Add to Home Screen"**.
The application installs with a full-screen standalone storefront interface and automatic local cache support.

## Troubleshooting

- **AI Scan or Voice Transcription Errors**: Verify that your backend `.env` contains a valid `NVIDIA_API_KEY` with available NIM integration credits.
- **Image Previews Failing to Load**: Ensure your backend server is active on Port 8000, as uploaded images and banner banners resolve via backend static asset hosting (`/static/media/...`).
- **Network Connection Refused on Phone**: Double-check that your smartphone and server computer are connected to the exact same local router Wi-Fi network and that firewall settings allow inbound traffic on ports 5173 and 8000.
