# KST Bills — Complete Step-by-Step Setup Guide (From Scratch)

This guide covers every manual step needed to run **KST Bills (Kalasurbhi Textile)** just like VyaparApp:
1. **Windows Desktop App** pinned on Desktop/Taskbar with **Auto-Start when PC turns on**
2. **24/7 Cloud Database** (Supabase PostgreSQL) so PC & Mobile always stay in sync
3. **Mobile App / Installable `.apk`** synced live with your shop PC
4. **TSC TE244 Printer & Mandatory WhatsApp Billing** setup

---

## Step 1: Windows Shop Counter App (Desktop Icon, Taskbar Pin & Auto-Start)

The Windows launcher and shortcuts are already configured for this PC:
- **Desktop Icon:** `KST Bills` on your Windows Desktop (`%USERPROFILE%\Desktop\KST Bills.lnk`)
- **Start Menu:** `KST Bills` in Windows Start Menu
- **Auto-Start on Turn-On:** Enabled in Windows Startup (`%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\KST Bills.lnk`), so both the `TSC TE244` Print/WhatsApp Bridge (`127.0.0.1:17440`) and KST Bills open automatically whenever your shop PC boots (with no CMD windows cluttering your screen).

### Your Manual Action on Windows (Takes 10 seconds):
1. Double-click **`KST Bills`** on your Desktop and let the standalone app window open.
2. Right-click the **`KST Bills`** icon on the bottom **Windows Taskbar** and click **Pin to taskbar**.
3. **Optional Auto-Start Toggle:**
   - To disable Auto-Start anytime: double-click `scripts\Disable-AutoStart.bat`
   - To re-enable Auto-Start + Desktop icon anytime: double-click `scripts\Setup-Desktop-And-AutoStart.bat`
4. **Wait before turning off Vyapar Auto-Start:** Keep VyaparApp in Startup until you complete Step 3 (Vyapar data import + test prints). Once you are satisfied, press `Win + R`, type `shell:startup`, press **Enter**, and delete `VyaparApp - Shortcut` so only **KST Bills** auto-starts.

---

## Step 2: Set Up Your Free 24/7 Cloud Database (Supabase)

Without Cloud Sync, bills saved on your PC stay only on that PC. Supabase runs 24/7 in the cloud so your mobile phone stays synced even when your shop PC is turned off.

1. Open [https://supabase.com](https://supabase.com) in Chrome/Edge and click **Start your project**.
2. Sign in with your GitHub account (`dhanrajgupta2736`).
3. Click **New project**:
   - **Name:** `kst-bills`
   - **Database Password:** Create a strong password and save it safely.
   - **Region:** Choose **Mumbai (`ap-south-1`)** for fastest speed in India.
   - Click **Create new project** and wait ~2 minutes for setup to finish.
4. Once ready, copy your two project keys from **Project Settings (gear icon) → API**:
   - **Project URL** (looks like `https://xxxxxxxx.supabase.co`)
   - **anon / public key** (long string starting with `eyJhbGci...`)
5. Run the **3 SQL Migration Files in Exact Order**:
   - In Supabase left sidebar, click **SQL Editor → + New query**.
   - **Query 1:** Open `supabase\migrations\001_init.sql` from this folder, copy everything, paste into Supabase SQL Editor, and click **Run** (must show `Success`).
   - **Query 2:** Click **+ New query**, open `supabase\migrations\002_realtime_mobile_sync.sql`, paste everything, and click **Run** (enables `<1s` Realtime PC ↔ Mobile sync).
   - **Query 3:** Click **+ New query**, open `supabase\migrations\003_auth_rls_security.sql`, paste everything, and click **Run** (locks your tables so only signed-in shop users can read/write data).
6. **Create Your Shop Owner Login Account (Important):**
   - In Supabase left sidebar, click **Authentication → Users → Add user → Create new user**.
   - Enter your **Email** and a **Password** (minimum 6 characters).
   - Keep **Auto Confirm User** checked **ON** and click **Create user**. *(This lets you log in immediately on both PC and Mobile without confirmation-email delays.)*

---

## Step 3: Connect Desktop App, Import Vyapar Data & Set Up Hardware

1. Open **`KST Bills`** on your Shop PC.
2. In the left sidebar, click **Mobile Sync**.
3. Under **1. Connect Supabase Cloud Database**:
   - Paste your **Supabase Project URL** and **Supabase Anon Public Key**.
   - Click **Test & Connect 24/7 Cloud**.
4. The **Cloud Sign In** screen will appear — sign in with the **Email & Password** you created in Step 2.6.
5. **Import Your Vyapar Data (Optional, Once):**
   - Export your Items / Parties / Transactions Excel files from Vyapar.
   - Click **Vyapar Import** in the KST Bills sidebar and upload those Excel files.
   - Then open **Mobile Sync** and click **Push Local PC Data → Cloud** so all existing items, parties, stock, and balances upload to Supabase.
6. **Configure `TSC TE244` Printer & Shop Profile:**
   - Open **Settings** in the sidebar.
   - Verify Shop Name (`Kalasurbhi Textile`), Mobile Number, Receipt width, and click **Detect Printers** to select **`TSC TE244`**.
   - Load your **3" receipt roll** and run a test print; swap to your **4" True-Ally 50×38mm sticker roll** and test 1 strip in **Tag Studio**.
7. **Connect WhatsApp Auto-Bill Sending (Anti-Flagging):**
   - Click **WhatsApp** in the top bar (or on Home).
   - Either:
     - **Phone QR Link (Free · Paced):** Click connect, scan the QR code from your shop WhatsApp (`Linked Devices`), and bills on the shop PC will auto-send silently with randomized typing delays & daily cap when customer mobile is entered.
     - **Official Meta Cloud API (0% Ban Risk):** Enter Meta Phone Number ID, Permanent Access Token, and Utility template name if you also want automatic silent sending when billing from your phone away from the shop PC.

---

## Step 4: Host the Mobile Web/APK Backend on Vercel (Free)

To open your mobile app over 4G/5G anywhere (and to generate an `.apk`), deploy your GitHub repo once to Vercel (every future push to GitHub auto-updates it):

1. Open [https://vercel.com](https://vercel.com) and sign in with **GitHub (`dhanrajgupta2736`)**.
2. Click **Add New... → Project**, select the **`KST_BLLS`** repository, and click **Import**.
3. Leave Build Settings as detected (`Vite` / `npm run build` / `dist`), and optionally add **Environment Variables** if you want the hosted URL pre-filled with your database:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase Anon Public Key
4. Click **Deploy** (~1 minute).
5. Copy your live HTTPS URL (for example `https://kst-blls.vercel.app`).
6. On your Shop PC in **KST Bills → Mobile Sync → Link Mobile App via QR Code**, paste that `https://...vercel.app` URL into **Hosted Mobile App URL (HTTPS)**.

---

## Step 5: Install KST Bills on Your Phone (Synced Mobile App or `.apk`)

Choose **either** Option A (fastest, zero Play Protect warnings) **or** Option B (downloadable `.apk` file):

### Option A — Instant Mobile App Install (Recommended — Auto-Updates)
1. On your Shop PC under **Mobile Sync**, scan the **QR Code** using your phone's camera (or tap **Copy Link** and WhatsApp it to yourself).
2. Open the link in **Chrome (Android)** or **Safari (iPhone)**.
3. Sign in once using your Supabase Owner **Email & Password** from Step 2.6.
4. Install it onto your home screen:
   - **Android Chrome:** Tap the **Install Mobile App** button inside KST Bills (or Chrome `⋮` menu → **Install app** / **Add to Home screen**).
   - **iPhone Safari:** Tap **Share** (`↑`) → **Add to Home Screen** → **Add**.
5. Everything (Items, Stock, Parties, Bills, Exchanges) now syncs live in `<1 second` between your Desktop PC and Mobile App.

### Option B — Generate an Installable Android `.apk` File (via PWABuilder — Zero Android Studio Needed)
If you specifically want a shareable **`KST-Bills.apk`** file to install on Android phones:
1. Open [https://www.pwabuilder.com](https://www.pwabuilder.com) on your PC.
2. Paste your live Vercel URL (`https://kst-blls.vercel.app`) and click **Start**.
3. Under **Android**, click **Package For Stores → Download Package** (or Generate APK/Signed Android package).
4. Extract the downloaded `.zip` — inside is the installable **`.apk`** file along with `assetlinks.json`.
   - Transfer the `.apk` to your Android phone and tap it to install (**Allow installs from this source** when prompted).
   - *(Optional, to remove the tiny top browser bar inside a TWA `.apk`)*: Put the generated `assetlinks.json` inside `public\.well-known\assetlinks.json` in this repo and push to GitHub so Vercel serves it automatically.
5. Open the installed app, paste your **Mobile Sync Pairing Link** once under **Mobile Sync** (or sign in directly if `VITE_SUPABASE_*` env vars were added on Vercel in Step 4.3), and log in with your Owner Email & Password.

---

## Quick Daily Checklist Once Live
- **Turn on Shop PC:** `KST Bills` + `TSC TE244` Print Bridge + WhatsApp Bridge start automatically.
- **Add / update items on PC:** Appears on your Mobile App in `<1 second`.
- **Create bill on Mobile away from shop:** Appears on Shop PC automatically; customer gets WhatsApp bill automatically when mobile number is entered.
- **Adding future features:** Make changes cleanly via additive Supabase SQL migrations (`004_*.sql`+) and `git push origin main` — existing bills, stock, and party balances remain 100% intact.
