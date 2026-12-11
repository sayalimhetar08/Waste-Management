# Citizen Grievance Portal PWA

An AI-enabled municipal civic issue and waste-complaint Progressive Web App built with **React, Vite, Tailwind CSS, Framer Motion, Leaflet + OpenStreetMap, Firebase (Spark Free Plan), Firebase AI Logic (Gemini Developer API), and Cloudinary**.

The live app runs **100% on cloud services** over HTTPS—no laptop, localhost server, or paid Firebase Blaze plan required.

---

## Architecture & Free-Tier Stack

- **Frontend PWA**: React + Vite + Tailwind CSS + `vite-plugin-pwa` (Workbox offline cache & standalone install on Android Chrome and iPhone Safari)
- **Database & Auth**: Cloud Firestore + Firebase Authentication (Spark Free Plan)
- **AI Waste Classification**: Firebase AI Logic (`firebase/ai`, Gemini Developer API with structured JSON output for India SWM Rules 2016 categories + optional App Check reCAPTCHA v3)
- **Photo Storage**: **Cloudinary Free Tier** with unsigned upload preset (images are compressed client-side to strictly `< 300 KB` JPEG before upload, keeping Firebase on the free Spark plan)
- **Location & Maps**: `navigator.geolocation.watchPosition` high-accuracy warm-up + best-reading lock, `exifr` EXIF GPS extraction for gallery photos, Leaflet + OpenStreetMap, and Nominatim reverse-geocoding
- **Hosting**: Firebase Hosting (HTTPS, SPA rewrite to `/index.html`, no-cache headers for `/sw.js`)

---

## 1. Cloudinary Setup (Free Tier — Unsigned Upload)

Firebase Cloud Storage requires the Blaze plan, so photos upload directly to Cloudinary and only the `secure_url` is saved in Firestore:

1. Create or log into a free account at [https://cloudinary.com](https://cloudinary.com).
2. On the **Dashboard** (or **Programmable Media -> Dashboard**), copy your **Cloud Name** (e.g., `dxyz123abc`).
3. Go to **Settings (gear icon) -> Upload -> Upload presets -> Add upload preset**:
   - **Upload preset name**: e.g., `citizen_portal_unsigned`
   - **Signing Mode**: select **Unsigned** *(important!)*
   - **Folder** *(optional)*: `citizen-grievance-portal`
   - Click **Save**.
4. Paste your values into `.env` at the project root:
   ```env
   VITE_CLOUDINARY_CLOUD_NAME=your_cloud_name
   VITE_CLOUDINARY_UPLOAD_PRESET=citizen_portal_unsigned
   ```
   *(Centralized upload logic lives in [`src/services/imageUploadService.ts`](src/services/imageUploadService.ts).)*

---

## 2. Firebase Console Setup (Free Spark Plan)

1. Go to [https://console.firebase.google.com](https://console.firebase.google.com) and create or open your project (**Spark plan**).
2. **Register a Web App** (`</>` icon) and copy `firebaseConfig` into `.env`:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=<project-id>.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=<project-id>
   VITE_FIREBASE_STORAGE_BUCKET=<project-id>.firebasestorage.app
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```
   *(Read centrally by [`src/services/firebase.ts`](src/services/firebase.ts).)*
3. **Authentication**:
   - Open **Authentication -> Sign-in method** and enable **Google**, **Email/Password**, and **Anonymous** (for quick guest reporting).
   - Open **Authentication -> Settings -> Authorized domains** and confirm BOTH `<your-project-id>.web.app` and `<your-project-id>.firebaseapp.com` are listed.
4. **Firestore Database (Production Mode)**:
   - Create Firestore Database in **Production mode** (do NOT leave expiring test-mode rules).
   - `firebase deploy` pushes [`firestore.rules`](firestore.rules) automatically: citizens can create and edit only their own complaints (`status`, `department`, `priority`, and `afterPhotoUrl` cannot be altered by citizens), public transparency queries work cleanly, and only admins can update status or delete complaints.
   - To grant an officer admin access on the Spark plan, create a document in collection **`admins`** whose **Document ID** is that officer's email address (e.g., `officer@municipal.gov.in`) or Firebase UID, with `{ "role": "admin" }`.
5. **Firebase AI Logic (Gemini Developer API)**:
   - In the left sidebar, open **AI -> Firebase AI Logic** and click **Get started -> Gemini Developer API** (available on the free Spark tier).
   - **App Check (Recommended)**: In **App Check**, register your web app with **reCAPTCHA v3** and paste the reCAPTCHA v3 Site Key into `.env` as `VITE_FIREBASE_APPCHECK_SITE_KEY=...` to protect your Gemini & Firestore quotas.

---

## 3. Build & Deploy to Firebase Hosting

Run these terminal commands in order from `C:\Users\sayal\.gemini\antigravity\scratch\citizen-grievance-portal`:

```powershell
# 1. Install Firebase CLI (one time)
npm install -g firebase-tools

# 2. Log in to your Google account (browser window opens — complete sign-in before continuing)
firebase login

# 3. Link this folder to your Firebase project (select your project ID when prompted)
firebase use --add

# 4. Build the production PWA bundle (dist/)
npm run build

# 5. Deploy Hosting + Production Firestore Rules
firebase deploy --only hosting,firestore
```

Your live HTTPS app will be available 24/7 at `https://<your-project-id>.web.app`.

---

## 4. Mobile Data Post-Deploy Testing Checklist

Test on a separate phone using **mobile data** (with your laptop switched off):
1. **Live HTTPS & Routing**: Open `https://<your-project-id>.web.app`, confirm padlock/HTTPS, and refresh `/admin` and `/dashboard` directly to verify SPA routing.
2. **PWA Install**: Tap **Install app** on Android Chrome or **Share -> Add to Home Screen** on iPhone Safari; confirm `#38BDF8` theme color, `192px`/`512px` icons, and standalone window launch.
3. **Sign Up / Login (`/login`)**: Test Google Sign-In and Email/Password login.
4. **Camera + AI Classification (`/report`)**: Capture a real waste photo via **Open Camera**, confirm the scanning animation, category + confidence chip, severity badge, and item tags load via Firebase AI Logic.
5. **High-Accuracy GPS + Nominatim (`/report`)**: Grant location permission, verify the Leaflet accuracy circle/badge (`High`/`Medium`/`Low`), drag the pin manually, and confirm road/area/city/pincode reverse-geocodes via Nominatim.
6. **Cloudinary Upload & Submit**: Tap **Submit Complaint**, verify receipt `CMP-XXXX`, and confirm the saved Firestore document uses a Cloudinary `https://res.cloudinary.com/...` image URL (`< 300 KB`).
7. **My Complaints & Public Map (`/complaints`, `/dashboard`)**: Verify the complaint, timeline modal, counters, map pin, and dynamic area bar chart appear across devices.
8. **Admin Dashboard (`/admin`)**: Sign in with your officer account listed in Firestore `/admins`, sort by priority, verify `"Resolved"` is blocked without an After photo, then upload an After photo and save `"Resolved"`.
