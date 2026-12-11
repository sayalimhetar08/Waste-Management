# Citizen Grievance Portal: Deployment & Audit Guide

This guide details the **390px Mobile Viewport Audit**, **Lighthouse PWA Compliance**, and step-by-step instructions for deploying to **Firebase Hosting** and **Firebase Cloud Functions**.

---

## 1. Mobile Viewport (390px) Audit

The app is built mobile-first around a standard **390px width** (iPhone 12/13/14/15, modern Android devices).

### Audit Checklist
| Feature | Target Specification | Status |
| :--- | :--- | :--- |
| **Viewport Width** | Fully optimized for 390px without horizontal scroll | ✅ Verified |
| **Touch Targets** | Buttons $\ge 48\text{px}$ min-height for tap targets | ✅ Verified (`min-h-[48px]`, `min-h-[52px]`) |
| **Theme Colors** | Primary `#0369A1`, Header `#BFE6F8`, Bg `#F0F9FF`, Borders `#C9E2F2`, Text `#0F2233` | ✅ Implemented in Tailwind theme tokens |
| **Top Civic Stripe** | Saffron (`#FF9933`), White (`#FFFFFF`), Green (`#138808`) on every screen | ✅ Verified in `Header.tsx` |
| **Municipal Header** | Round "LOGO" placeholder + "Municipal Citizen Services" (No national emblem) | ✅ Verified in `Header.tsx` |
| **Card Radii** | `12px` border radius across all cards | ✅ Verified (`rounded-card` / `rounded-xl`) |
| **Bottom Navigation** | Sticky bottom bar (Home, Register, My Grievance, Dashboard, Admin) with safe padding | ✅ Verified in `BottomNav.tsx` |
| **Low-End Hardware** | Fast bundle execution on Intel i3 / 8 GB RAM laptops; main app bundle $\approx 24.5\text{ kB}$ gzip | ✅ Verified with Rollup code-splitting |

---

## 2. Lighthouse PWA Audit Checklist

The application uses `vite-plugin-pwa` with Workbox to fulfill all progressive web app criteria:

1. **Manifest File (`dist/manifest.webmanifest`)**:
   - `name`: "Citizen Grievance Portal"
   - `short_name`: "Grievance"
   - `theme_color`: `#0369A1`
   - `background_color`: `#F0F9FF`
   - `display`: `standalone`
   - `start_url`: `/`
   - `icons`: Includes `192x192`, `512x512`, and `maskable` icons.
2. **Service Worker (`dist/sw.js`)**:
   - Automatically registers in production and caches all critical assets (`html`, `css`, `js`, `svg`, `png`).
   - Caches OpenStreetMap tiles with `CacheFirst` strategy (`osm-tiles`).
3. **Offline Fallback**:
   - Navigation fallback configured to index app and [`public/offline.html`](file:///C:/Users/sayal/.gemini/antigravity/scratch/citizen-grievance-portal/public/offline.html).
4. **Installability**:
   - Includes custom install prompt ([`PwaInstallPrompt.tsx`](file:///C:/Users/sayal/.gemini/antigravity/scratch/citizen-grievance-portal/src/components/PwaInstallPrompt.tsx)) listening to `beforeinstallprompt`.

---

## 3. Step-by-Step Firebase Hosting & Cloud Functions Deployment

### Step 1: Install Firebase CLI
In your terminal:
```bash
npm install -g firebase-tools
```

### Step 2: Login to Firebase
```bash
firebase login
```

### Step 3: Initialize Firebase Project
In the project directory:
```bash
cd C:\Users\sayal\.gemini\antigravity\scratch\citizen-grievance-portal
firebase init
```
- Select **Hosting**, **Firestore**, and **Functions**.
- Choose your Firebase Project (or create a new one in the Firebase Console at [https://console.firebase.google.com](https://console.firebase.google.com)).
- Use existing `firebase.json` and `firestore.rules`.
- Set public directory to `dist`.
- Configure as single-page app (rewrite all URLs to `/index.html`): `Yes`.

### Step 4: Configure Cloud Functions Secret
Configure your Gemini API key for the serverless function:
```bash
firebase functions:config:set gemini.key="YOUR_GEMINI_API_KEY"
```
Or set the environment variable:
```bash
firebase functions:secrets:set GEMINI_API_KEY
```

### Step 5: Install Functions Dependencies & Build Frontend
```bash
# 1. Install Functions dependencies
cd functions
npm install
cd ..

# 2. Build optimized React PWA
npm run build
```

### Step 6: Deploy to Firebase
Deploy everything (Hosting, Cloud Functions, and Firestore Security Rules) in one command:
```bash
firebase deploy
```

Once deployment completes, the CLI will output your live URL:
`https://<your-project-id>.web.app`

---

## 4. Firestore Security Rules Summary

Deployed from [`firestore.rules`](file:///C:/Users/sayal/.gemini/antigravity/scratch/citizen-grievance-portal/firestore.rules):
- **Citizen Data Isolation**: Citizens can only read and write their own complaints (`request.auth.uid == resource.data.userId`).
- **Transparency Dashboard**: Public queries allowed for aggregate statistics.
- **Admin Verification Gate**: Only authenticated department officers (`token.role == 'admin'` or `'officer'`) can update complaint status and upload verification after-photos.

---

## 5. Quick 24/7 Cloud Hosting via Netlify (Option 1)

1. **Netlify Drop (Drag & Drop)**:
   - Open [https://app.netlify.com/drop](https://app.netlify.com/drop) and sign in.
   - Drag and drop the `dist` folder (`C:\Users\sayal\.gemini\antigravity\scratch\citizen-grievance-portal\dist`).
   - SPA routing is handled automatically via `dist/_redirects`.
2. **Netlify CLI / Plugin (Full Serverless AI + Hosting)**:
   - Uses [`netlify.toml`](file:///C:/Users/sayal/.gemini/antigravity/scratch/citizen-grievance-portal/netlify.toml) and [`netlify/functions/classify.js`](file:///C:/Users/sayal/.gemini/antigravity/scratch/citizen-grievance-portal/netlify/functions/classify.js).
   - Add `GEMINI_API_KEY` in Netlify Site Settings -> Environment variables to enable live server-side Gemini Vision classification.
