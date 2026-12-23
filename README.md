# Spy Satellite

A Doraemon-inspired gadget web app built with plain **HTML, CSS, and JavaScript** (no frameworks or build step required). Inspired by the Spy Satellite gadget from *Doraemon: Nobita the Explorer Bow! Bow!*

## Features

1. **Explore Any Place**
   - Enter any city or neighborhood (or tap **Use my current location**).
   - Interactive **Satellite** (Esri World Imagery) and **Street** (OpenStreetMap) map view powered by Leaflet.
   - Filter what's happening by category: **Events**, **Restaurants**, **Games & Fun**, and **Sights**.
   - Direct live feeds & deep links for **District**, **Luma**, **Zomato**, **BookMyShow**, and **Google Maps**, paired with live OpenStreetMap Overpass discovery and curated city highlights.

2. **Connect & Privacy Flow**
   - Full **Sign In / Create Account** flow with **Privacy-by-Default** (new accounts start **Private**).
   - Quick one-click demo accounts (password: `dora22`) — **Nobita** (Public), **Shizuka** (Public), and **Suneo** (Private) — to test privacy right away.
   - Connect with other explorers and view their explored places on a mini satellite map **only if their profile is Public**.
   - Private profiles are strictly locked behind the **Bell Shield** (zero place names, notes, or counts revealed).
   - Switching from **Private → Public** requires explicit confirmation, and users can also hide personal notes even when Public.

3. **Mobile Ready**
   - Responsive layout with touch-friendly category pills, map controls, and a sticky bottom navigation bar on phones.

## Files

- `index.html` — Page structure and accessible modals
- `styles.css` — Doraemon sky-blue, white, red collar, and golden bell design system
- `data.js` — City presets, curated highlights, and demo explorer profiles
- `services.js` — Geocoding (Nominatim), live POIs (Overpass), District/Luma/service link builder, and privacy-first local store
- `app.js` — Interactive map, filters, social connections, auth, and privacy controller
- `assets/` — Custom Spy Satellite emblem and Privacy Bell Shield illustrations

## How to Run (Step by Step)

### On Your Computer

1. **Open a terminal** inside the `spy-satellite` project folder.
2. **Start a simple local web server** (Python 3 comes pre-installed on most computers):
   ```bash
   python3 -m http.server 8080
   ```
   *(Alternative with Node.js: `npx serve -l 8080` or VS Code **Live Server** extension.)*
3. **Open your browser** and go to:
   ```
   http://localhost:8080
   ```
   *(You can also double-click `index.html` directly, though a local server gives the cleanest map and browser behavior.)*

### On Your Phone (Same Wi-Fi)

1. Start the server bound to your local network:
   ```bash
   python3 -m http.server 8080 --bind 0.0.0.0
   ```
2. Find your computer's local IP address:
   - **Mac/Linux**: run `ip addr` or `ifconfig` (look for something like `192.168.1.25`).
   - **Windows**: run `ipconfig` (look for **IPv4 Address**).
3. On your phone's browser (connected to the same Wi-Fi), open:
   ```
   http://<YOUR-COMPUTER-IP>:8080
   ```
   For example: `http://192.168.1.25:8080`
4. Tap **Add to Home Screen** on your phone browser if you want it to feel like a native gadget app!

> **Note on local storage**: Because this app uses plain client-side HTML/CSS/JS with no backend server, accounts, connections, and privacy settings are saved in your browser's `localStorage` (with SHA-256 salted password hashing and a safe fallback for LAN `http://` phone testing). To make accounts sync across different phones, connect `SpyStore` in `services.js` to a backend such as Firebase, Supabase, or a REST API.
