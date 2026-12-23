/* =========================================================
   Spy Satellite — Geocoding, Live POI Discovery, Service Links
   & Local Privacy-First Store
   ========================================================= */

(function () {
  const STORE_KEY = "spy_satellite_state_v1";
  const DEMO_PASS_RAW = "dora22";
  const AVATAR_COLORS = ["#009FE3", "#E53935", "#0CA678", "#F08C00", "#EC407A", "#0077B6"];

  /* Pure-JS deterministic salted hash fallback so login/signup also works
     when opened on a phone over plain http://192.168.x.x (non-secure context)
     where window.crypto.subtle is unavailable. */
  function fallbackHash(str) {
    let h1 = 0xdeadbeef ^ str.length;
    let h2 = 0x41c6ce57 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
  }

  async function hashPassword(password, salt) {
    const combined = `${salt}::spy-satellite::${password}`;
    try {
      if (window.crypto && window.crypto.subtle) {
        const buf = new TextEncoder().encode(combined);
        const digest = await window.crypto.subtle.digest("SHA-256", buf);
        return Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
      }
    } catch (_) {
      // Fall through to deterministic fallback hash
    }
    return `fb_${fallbackHash(combined)}`;
  }

  function makeSeededState() {
    const salt = "dora_seed_salt_22";
    const users = window.SPY_DEMO_USERS.map((u) => ({
      ...u,
      salt,
      passwordHash: null, // Computed lazily or matched on first boot
      connections: [...u.connections],
      spots: u.spots.map((s) => ({ ...s }))
    }));
    return {
      users,
      currentUserId: null
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && parsed.users.length > 0) {
          return parsed;
        }
      }
    } catch (_) {
      // Ignore corrupt storage and re-seed
    }
    const fresh = makeSeededState();
    saveState(fresh);
    return fresh;
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage quota issues
    }
  }

  let _state = loadState();

  /* Ensure demo accounts have real SHA-256/fallback hashes populated */
  async function initStore() {
    let changed = false;
    for (const user of _state.users) {
      if (!user.passwordHash) {
        user.salt = user.salt || `salt_${user.id}`;
        user.passwordHash = await hashPassword(DEMO_PASS_RAW, user.salt);
        changed = true;
      }
    }
    if (changed) saveState(_state);
  }

  function getCurrentUser() {
    if (!_state.currentUserId) return null;
    return _state.users.find((u) => u.id === _state.currentUserId) || null;
  }

  function normalizeHandle(raw) {
    return raw.trim().replace(/^@/, "").toLowerCase();
  }

  async function login(identifier, password) {
    await initStore();
    const idClean = normalizeHandle(identifier);
    const user = _state.users.find(
      (u) => u.handle.toLowerCase() === idClean || (u.email && u.email.toLowerCase() === idClean)
    );
    if (!user) {
      return { ok: false, error: "No explorer found with that handle or email." };
    }
    const candidateHash = await hashPassword(password, user.salt);
    const matches = candidateHash === user.passwordHash;
    if (!matches) {
      return { ok: false, error: "Incorrect password. (Demo accounts use: dora22)" };
    }
    _state.currentUserId = user.id;
    saveState(_state);
    return { ok: true, user };
  }

  function demoLogin(handle) {
    const clean = normalizeHandle(handle);
    const user = _state.users.find((u) => u.handle.toLowerCase() === clean);
    if (!user) return { ok: false, error: "Demo account not found." };
    _state.currentUserId = user.id;
    saveState(_state);
    return { ok: true, user };
  }

  async function signup({ name, handle, password, isPublic }) {
    await initStore();
    const cleanHandle = normalizeHandle(handle);
    if (!/^[a-z0-9_]{3,20}$/.test(cleanHandle)) {
      return { ok: false, error: "Handle must be 3–20 letters, numbers, or underscores." };
    }
    if (_state.users.some((u) => u.handle.toLowerCase() === cleanHandle)) {
      return { ok: false, error: "That handle is already taken. Try another!" };
    }
    const salt = `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const passwordHash = await hashPassword(password, salt);
    const newUser = {
      id: `u_${Date.now()}`,
      name: name.trim(),
      handle: cleanHandle,
      email: `${cleanHandle}@spy.local`,
      avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
      bio: "Exploring new places with Spy Satellite.",
      isPublic: Boolean(isPublic),
      hideNotes: false,
      connections: [],
      spots: [],
      salt,
      passwordHash
    };
    _state.users.unshift(newUser);
    _state.currentUserId = newUser.id;
    saveState(_state);
    return { ok: true, user: newUser };
  }

  function logout() {
    _state.currentUserId = null;
    saveState(_state);
  }

  function updatePrivacy({ isPublic, hideNotes }) {
    const me = getCurrentUser();
    if (!me) return null;
    if (typeof isPublic === "boolean") me.isPublic = isPublic;
    if (typeof hideNotes === "boolean") me.hideNotes = hideNotes;
    saveState(_state);
    return me;
  }

  function toggleConnection(targetUserId) {
    const me = getCurrentUser();
    if (!me || me.id === targetUserId) return { ok: false, reason: "auth" };
    const idx = me.connections.indexOf(targetUserId);
    let connected;
    if (idx === -1) {
      me.connections.push(targetUserId);
      connected = true;
    } else {
      me.connections.splice(idx, 1);
      connected = false;
    }
    saveState(_state);
    return { ok: true, connected };
  }

  function addSpot({ name, city, category, note, lat, lng }) {
    const me = getCurrentUser();
    if (!me) return null;
    const spot = {
      id: `sp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      city: city.trim(),
      category: window.SPY_CATEGORIES[category] ? category : "sights",
      note: (note || "").trim(),
      lat: Number(lat),
      lng: Number(lng),
      createdAt: new Date().toISOString()
    };
    me.spots.unshift(spot);
    saveState(_state);
    return spot;
  }

  function deleteSpot(spotId) {
    const me = getCurrentUser();
    if (!me) return false;
    const before = me.spots.length;
    me.spots = me.spots.filter((s) => s.id !== spotId);
    saveState(_state);
    return me.spots.length < before;
  }

  function clearMyLog() {
    const me = getCurrentUser();
    if (!me) return;
    me.spots = [];
    saveState(_state);
  }

  /* STRICT PRIVACY GATE:
     This is the single source of truth for viewing any user's profile.
     When target.isPublic === false and viewer !== target:
     - canViewLog is false
     - spots is ALWAYS []
     - spotCount is ALWAYS null (no count leakage!) */
  function getVisibleProfile(viewerId, targetUserId) {
    const target = _state.users.find((u) => u.id === targetUserId);
    if (!target) return null;
    const isSelf = viewerId === target.id;
    const canViewLog = isSelf || target.isPublic === true;
    const viewer = viewerId ? _state.users.find((u) => u.id === viewerId) : null;
    const isConnected = Boolean(viewer && viewer.connections.includes(target.id));

    return {
      id: target.id,
      name: target.name,
      handle: target.handle,
      avatarColor: target.avatarColor,
      bio: target.bio,
      isPublic: target.isPublic,
      isSelf,
      isConnected,
      canViewLog,
      spotCount: canViewLog ? target.spots.length : null,
      spots: canViewLog
        ? target.spots.map((s) => ({
            ...s,
            note: !isSelf && target.hideNotes ? "" : s.note
          }))
        : []
    };
  }

  function listExplorers(viewerId) {
    return _state.users
      .filter((u) => u.id !== viewerId)
      .map((u) => getVisibleProfile(viewerId, u.id));
  }

  window.SpyStore = {
    initStore,
    getCurrentUser,
    login,
    demoLogin,
    signup,
    logout,
    updatePrivacy,
    toggleConnection,
    addSpot,
    deleteSpot,
    clearMyLog,
    getVisibleProfile,
    listExplorers
  };

  /* =========================================================
     EXTERNAL SERVICES & LIVE OPENSTREETMAP / OVERPASS APIS
     ========================================================= */

  async function fetchWithTimeout(url, options = {}, timeoutMs = 6500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(url, { ...options, signal: controller.signal });
      return resp;
    } finally {
      clearTimeout(timer);
    }
  }

  function findPresetMatch(query) {
    const q = query.trim().toLowerCase();
    for (const [key, preset] of Object.entries(window.SPY_PRESET_PLACES)) {
      if (q === key || q.includes(key) || preset.name.toLowerCase().includes(q)) {
        return { key, ...preset };
      }
    }
    return null;
  }

  async function geocodePlace(query) {
    const q = query.trim();
    const preset = findPresetMatch(q);

    // If user typed a major preset city directly, resolve instantaneously for snappy UX
    if (preset && q.toLowerCase() === preset.key) {
      return preset;
    }

    // Try live OpenStreetMap Nominatim geocoding
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&q=${encodeURIComponent(q)}`;
      const res = await fetchWithTimeout(url, { headers: { Accept: "application/json" } }, 6000);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          const hit = data[0];
          const addr = hit.address || {};
          const shortCity =
            addr.suburb || addr.neighbourhood || addr.city || addr.town || addr.village || addr.state || q;
          const country = addr.country || "";
          const cityKey = (addr.city || addr.town || shortCity).toLowerCase();
          const matchedPreset = findPresetMatch(cityKey) || findPresetMatch(q);
          return {
            key: matchedPreset ? matchedPreset.key : null,
            name: country ? `${shortCity}, ${country}` : hit.display_name.split(",").slice(0, 2).join(", "),
            shortCity,
            country,
            lat: parseFloat(hit.lat),
            lng: parseFloat(hit.lon),
            lumaSlug: matchedPreset ? matchedPreset.lumaSlug : null,
            districtCity: matchedPreset ? matchedPreset.districtCity : null,
            zomatoSlug: matchedPreset ? matchedPreset.zomatoSlug : null,
            bmsSlug: matchedPreset ? matchedPreset.bmsSlug : null
          };
        }
      }
    } catch (_) {
      // Fallback below
    }

    if (preset) return preset;
    return null;
  }

  /* Builds real, working deep-links to District, Luma, Zomato, BookMyShow & Google Maps */
  function buildServiceLinks(place) {
    const cityEnc = encodeURIComponent(place.shortCity || place.name);
    const lumaUrl = place.lumaSlug ? `https://lu.ma/${place.lumaSlug}` : `https://lu.ma/discover`;
    const isIndia = (place.country || "").toLowerCase().includes("india") || Boolean(place.districtCity);

    const links = [
      {
        label: isIndia ? "District Events" : "Local Events",
        url: isIndia
          ? "https://www.district.in/events/"
          : `https://www.google.com/search?q=events+in+${cityEnc}+this+weekend`,
        category: "events"
      },
      {
        label: place.lumaSlug ? `Luma (${place.shortCity})` : "Luma Events",
        url: lumaUrl,
        category: "events"
      },
      {
        label: isIndia ? "Zomato Dining" : "Google Dining",
        url: place.zomatoSlug
          ? `https://www.zomato.com/${place.zomatoSlug}/restaurants`
          : `https://www.google.com/maps/search/?api=1&query=restaurants+in+${cityEnc}`,
        category: "restaurants"
      },
      {
        label: isIndia ? "BookMyShow Fun" : "Arcades & Games",
        url: place.bmsSlug
          ? `https://in.bookmyshow.com/explore/activities-${place.bmsSlug}`
          : `https://www.google.com/maps/search/?api=1&query=arcade+bowling+games+in+${cityEnc}`,
        category: "games"
      },
      {
        label: "Google Maps",
        url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name)}`,
        category: "sights"
      }
    ];
    return links;
  }

  /* Live Overpass API query around searched coordinates */
  async function fetchLiveOverpassPOIs(lat, lng) {
    const radius = 3200; // meters
    const query = `
      [out:json][timeout:6];
      (
        node["amenity"~"restaurant|cafe"](around:${radius},${lat},${lng});
        node["leisure"~"amusement_arcade|bowling_alley|escape_game|sports_centre|park"](around:${radius},${lat},${lng});
        node["tourism"~"attraction|museum|viewpoint"](around:${radius},${lat},${lng});
      );
      out body 24;
    `;
    try {
      const res = await fetchWithTimeout(
        "https://overpass-api.de/api/interpreter",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: `data=${encodeURIComponent(query)}`
        },
        6500
      );
      if (!res.ok) return [];
      const json = await res.json();
      if (!json.elements) return [];

      const seen = new Set();
      const results = [];
      for (const el of json.elements) {
        const name = el.tags && el.tags.name;
        if (!name || seen.has(name.toLowerCase())) continue;
        seen.add(name.toLowerCase());

        let category = "sights";
        let detail = "Notable nearby landmark";
        const tags = el.tags;
        if (tags.amenity === "restaurant" || tags.amenity === "cafe") {
          category = "restaurants";
          detail = tags.cuisine
            ? `${tags.amenity === "cafe" ? "Cafe" : "Restaurant"} · ${tags.cuisine.replace(/;/g, ", ")}`
            : tags.amenity === "cafe"
              ? "Local cafe spot"
              : "Neighborhood restaurant";
        } else if (tags.leisure && tags.leisure !== "park") {
          category = "games";
          detail = `Activities · ${tags.leisure.replace(/_/g, " ")}`;
        } else if (tags.tourism || tags.leisure === "park") {
          category = "sights";
          detail = tags.tourism ? `Explore · ${tags.tourism.replace(/_/g, " ")}` : "Public park & green space";
        }

        results.push({
          id: `osm_${el.id}`,
          name,
          category,
          description: detail.charAt(0).toUpperCase() + detail.slice(1),
          lat: el.lat,
          lng: el.lon,
          source: "Live Map Data",
          externalUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}+${el.lat},${el.lon}`,
          actionLabel: "Directions"
        });
      }
      return results;
    } catch (_) {
      return [];
    }
  }

  /* Synthesizes helpful District & Luma live event entry cards for ANY searched location */
  function buildEventCards(place) {
    const city = place.shortCity || place.name;
    const isIndia = (place.country || "").toLowerCase().includes("india") || Boolean(place.districtCity);
    const cards = [
      {
        id: `ev_luma_${city.toLowerCase().replace(/\s+/g, "_")}`,
        name: `Luma Meetups & Events — ${city}`,
        category: "events",
        description: `Browse live community gatherings, workshops, and pop-ups around ${city} on Luma.`,
        lat: place.lat + 0.006,
        lng: place.lng + 0.007,
        source: "Luma",
        externalUrl: place.lumaSlug ? `https://lu.ma/${place.lumaSlug}` : "https://lu.ma/discover",
        actionLabel: "Open Luma"
      },
      {
        id: `ev_district_${city.toLowerCase().replace(/\s+/g, "_")}`,
        name: `${isIndia ? "District" : "Live"} Concerts & Shows — ${city}`,
        category: "events",
        description: `Check gigs, comedy nights, and weekend happenings near ${city}.`,
        lat: place.lat - 0.005,
        lng: place.lng + 0.005,
        source: isIndia ? "District" : "Google Events",
        externalUrl: isIndia
          ? "https://www.district.in/events/"
          : `https://www.google.com/search?q=events+in+${encodeURIComponent(city)}+this+weekend`,
        actionLabel: isIndia ? "Open District" : "View Events"
      }
    ];
    return cards;
  }

  async function discoverArea(place) {
    const presetKey = place.key;
    const curated = presetKey && window.SPY_CURATED_SPOTS[presetKey]
      ? window.SPY_CURATED_SPOTS[presetKey].map((s) => ({ ...s }))
      : [];

    const livePOIs = await fetchLiveOverpassPOIs(place.lat, place.lng);

    // Combine smartly without duplicates, capping total per category so the UI stays crisp
    const merged = [...curated];
    const seenNames = new Set(merged.map((m) => m.name.toLowerCase()));

    // Ensure District & Luma event cards are always present for any searched place
    if (!merged.some((m) => m.category === "events")) {
      for (const ev of buildEventCards(place)) {
        if (!seenNames.has(ev.name.toLowerCase())) {
          merged.push(ev);
          seenNames.add(ev.name.toLowerCase());
        }
      }
    }

    const counts = { events: 0, restaurants: 0, games: 0, sights: 0 };
    merged.forEach((m) => { counts[m.category] = (counts[m.category] || 0) + 1; });

    for (const poi of livePOIs) {
      if (seenNames.has(poi.name.toLowerCase())) continue;
      if ((counts[poi.category] || 0) >= 5) continue;
      merged.push(poi);
      seenNames.add(poi.name.toLowerCase());
      counts[poi.category] = (counts[poi.category] || 0) + 1;
    }

    // If a remote town has zero Overpass results for restaurants/games/sights, add honest deep-link discovery cards
    if (counts.restaurants === 0) {
      merged.push({
        id: "dl_rest",
        name: `Top Restaurants & Cafes near ${place.shortCity}`,
        category: "restaurants",
        description: `Open live dining ratings, menus, and directions around ${place.shortCity}.`,
        lat: place.lat + 0.004,
        lng: place.lng - 0.006,
        source: "Google Maps",
        externalUrl: `https://www.google.com/maps/search/?api=1&query=restaurants+in+${encodeURIComponent(place.name)}`,
        actionLabel: "Open Maps"
      });
    }
    if (counts.games === 0) {
      merged.push({
        id: "dl_games",
        name: `Arcades, Bowling & Activities — ${place.shortCity}`,
        category: "games",
        description: `Search live gaming zones, escape rooms, and fun activities near ${place.shortCity}.`,
        lat: place.lat - 0.004,
        lng: place.lng - 0.005,
        source: "Google Maps",
        externalUrl: `https://www.google.com/maps/search/?api=1&query=games+arcade+activities+in+${encodeURIComponent(place.name)}`,
        actionLabel: "Find Games"
      });
    }

    return {
      spots: merged,
      liveCount: livePOIs.length,
      serviceLinks: buildServiceLinks(place)
    };
  }

  window.SpyServices = {
    geocodePlace,
    discoverArea,
    buildServiceLinks
  };
})();
