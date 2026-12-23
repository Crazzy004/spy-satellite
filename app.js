/* =========================================================
   Spy Satellite — Main Interactive App Controller
   Plain Vanilla JS (no build step, mobile-ready)
   ========================================================= */

(function () {
  "use strict";

  const state = {
    activeView: "explore",
    activePlace: { key: "bengaluru", ...window.SPY_PRESET_PLACES.bengaluru },
    activeCategory: "all",
    activeLayer: "satellite",
    currentSpots: [],
    highlightedSpotId: null,
    explorerFilter: "all",
    explorerQuery: "",
    pendingSpotAction: false
  };

  let exploreMap = null;
  let streetLayer = null;
  let satelliteLayer = null;
  let satLabelsLayer = null;
  let markersLayer = null;
  let markerIndex = new Map();
  let tileErrorCount = 0;

  let profileMiniMap = null;

  /* ---------- Utilities ---------- */
  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatCoords(lat, lng) {
    const ns = lat >= 0 ? "N" : "S";
    const ew = lng >= 0 ? "E" : "W";
    return `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lng).toFixed(4)}° ${ew}`;
  }

  function formatDate(iso) {
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric"
      });
    } catch (_) {
      return "";
    }
  }

  function getInitial(name) {
    return (name || "?").trim().charAt(0).toUpperCase() || "?";
  }

  function showToast(message) {
    const region = $("toastRegion");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    region.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  function openModal(id) {
    const el = $(id);
    if (!el) return;
    el.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal(id) {
    const el = $(id);
    if (!el) return;
    el.hidden = true;
    // Destroy explorer mini-map cleanly when closing
    if (id === "explorerModal" && profileMiniMap) {
      profileMiniMap.remove();
      profileMiniMap = null;
    }
    const anyOpen = document.querySelector(".modal-backdrop:not([hidden])");
    if (!anyOpen) {
      document.body.style.overflow = "";
    }
  }

  function makePinIcon(category) {
    const cfg = window.SPY_CATEGORIES[category] || window.SPY_CATEGORIES.sights;
    return L.divIcon({
      className: "spy-pin-wrap",
      html: `<div class="spy-pin" style="background:${cfg.color}"><span>${cfg.short}</span></div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 29],
      popupAnchor: [0, -26]
    });
  }

  /* ---------- Navigation ---------- */
  function switchView(viewName) {
    state.activeView = viewName;
    document.querySelectorAll(".view").forEach((sec) => {
      sec.classList.toggle("is-active", sec.id === `view-${viewName}`);
    });
    document.querySelectorAll(".nav-tab, .mobile-nav-btn[data-view]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.view === viewName);
    });

    if (viewName === "explore" && exploreMap) {
      setTimeout(() => exploreMap.invalidateSize(), 120);
    } else if (viewName === "explorers") {
      renderExplorers();
    } else if (viewName === "mylog") {
      renderMyLog();
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- Map Initialization ---------- */
  function initExploreMap() {
    if (typeof L === "undefined") {
      $("mapOfflineNote").hidden = false;
      $("mapOfflineNote").textContent = "Map library could not load offline. Place lists and service links still work.";
      return;
    }

    exploreMap = L.map("exploreMap", {
      center: [state.activePlace.lat, state.activePlace.lng],
      zoom: 13,
      zoomControl: true,
      scrollWheelZoom: false
    });

    const onTileError = () => {
      tileErrorCount += 1;
      if (tileErrorCount >= 4) {
        $("mapOfflineNote").hidden = false;
      }
    };

    streetLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors"
    }).on("tileerror", onTileError);

    satelliteLayer = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        maxZoom: 18,
        attribution: "Imagery &copy; Esri"
      }
    ).on("tileerror", onTileError);

    satLabelsLayer = L.tileLayer(
      "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
      {
        maxZoom: 18,
        opacity: 0.9
      }
    );

    markersLayer = L.layerGroup().addTo(exploreMap);
    applyMapLayer(state.activeLayer);
  }

  function applyMapLayer(layerName) {
    state.activeLayer = layerName;
    document.querySelectorAll(".layer-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.layer === layerName);
    });
    if (!exploreMap) return;

    tileErrorCount = 0;
    $("mapOfflineNote").hidden = true;

    if (exploreMap.hasLayer(streetLayer)) exploreMap.removeLayer(streetLayer);
    if (exploreMap.hasLayer(satelliteLayer)) exploreMap.removeLayer(satelliteLayer);
    if (exploreMap.hasLayer(satLabelsLayer)) exploreMap.removeLayer(satLabelsLayer);

    if (layerName === "satellite") {
      satelliteLayer.addTo(exploreMap);
      satLabelsLayer.addTo(exploreMap);
    } else {
      streetLayer.addTo(exploreMap);
    }
  }

  /* ---------- Explore Area Scan ---------- */
  async function scanPlace(placeInput, { animate = true } = {}) {
    const query = typeof placeInput === "string" ? placeInput.trim() : placeInput.name;
    if (!query) return;

    const overlay = $("scanOverlay");
    const statusText = $("scanStatusText");
    if (animate) {
      statusText.textContent = `Targeting ${query}...`;
      overlay.classList.add("is-scanning");
    }

    let resolved = typeof placeInput === "object" ? placeInput : await window.SpyServices.geocodePlace(query);
    if (!resolved) {
      overlay.classList.remove("is-scanning");
      showToast(`Couldn't locate "${query}". Try a city name like Bengaluru, Mumbai, or Tokyo.`);
      return;
    }

    state.activePlace = resolved;
    $("activePlaceName").textContent = resolved.name;
    $("activePlaceCoords").textContent = formatCoords(resolved.lat, resolved.lng);
    $("placeInput").value = resolved.shortCity || resolved.name;

    if (exploreMap) {
      exploreMap.flyTo([resolved.lat, resolved.lng], 13, { duration: animate ? 0.9 : 0 });
    }

    if (animate) {
      statusText.textContent = `Scanning ${resolved.shortCity || resolved.name}...`;
    }

    const discovery = await window.SpyServices.discoverArea(resolved);
    state.currentSpots = discovery.spots;
    renderServiceLinks(discovery.serviceLinks);
    renderExploreResults(discovery.liveCount);

    if (exploreMap && discovery.spots.length > 1) {
      const pts = discovery.spots.map((s) => [s.lat, s.lng]);
      exploreMap.fitBounds(pts, {
        paddingTopLeft: [46, 36],
        paddingBottomRight: [28, 28],
        maxZoom: 14,
        animate
      });
    }

    if (animate) {
      setTimeout(() => overlay.classList.remove("is-scanning"), 520);
    }
  }

  function renderServiceLinks(links) {
    const container = $("serviceLinks");
    container.innerHTML = links
      .map(
        (lnk) =>
          `<a class="service-link" href="${escapeHtml(lnk.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(lnk.label)} &#8599;</a>`
      )
      .join("");
  }

  function getFilteredSpots() {
    if (state.activeCategory === "all") return state.currentSpots;
    return state.currentSpots.filter((s) => s.category === state.activeCategory);
  }

  function renderExploreResults(liveCount = null) {
    const spots = getFilteredSpots();
    const listEl = $("resultsList");
    const catLabel =
      state.activeCategory === "all"
        ? "all categories"
        : window.SPY_CATEGORIES[state.activeCategory].label.toLowerCase();

    $("resultsHeading").textContent =
      state.activeCategory === "all"
        ? "What's Happening"
        : window.SPY_CATEGORIES[state.activeCategory].label;

    const liveNote = liveCount && liveCount > 0 ? ` · ${liveCount} live map spots` : "";
    $("resultsSubtitle").textContent = `${spots.length} spots (${catLabel}) in ${state.activePlace.shortCity || state.activePlace.name}${liveNote}`;

    // Render Markers
    markerIndex.clear();
    if (markersLayer) {
      markersLayer.clearLayers();
      for (const spot of spots) {
        const cfg = window.SPY_CATEGORIES[spot.category] || window.SPY_CATEGORIES.sights;
        const marker = L.marker([spot.lat, spot.lng], { icon: makePinIcon(spot.category) }).addTo(markersLayer);
        marker.bindPopup(
          `<div style="min-width:170px">
            <strong style="font-size:13px">${escapeHtml(spot.name)}</strong><br>
            <span style="font-size:11px;color:${cfg.color};font-weight:700">${escapeHtml(cfg.label)} · ${escapeHtml(spot.source)}</span><br>
            <p style="margin:5px 0 7px;font-size:12px;color:#415a70">${escapeHtml(spot.description)}</p>
            <a href="${escapeHtml(spot.externalUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:12px;font-weight:700;color:#0077b6">${escapeHtml(spot.actionLabel || "Open")} &#8599;</a>
          </div>`
        );
        marker.on("click", () => highlightSpotCard(spot.id));
        markerIndex.set(spot.id, marker);
      }
    }

    if (spots.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <img src="assets/spy-satellite-logo.png" alt="">
          <h3>No ${escapeHtml(catLabel)} pinned yet</h3>
          <p>Switch back to "All" or open a live partner feed below the map to see more options.</p>
          <button type="button" class="btn-secondary btn-sm" id="resetCatBtn">Show All Categories</button>
        </div>
      `;
      const resetBtn = $("resetCatBtn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => setCategory("all"));
      }
      return;
    }

    listEl.innerHTML = spots
      .map((spot) => {
        const cfg = window.SPY_CATEGORIES[spot.category] || window.SPY_CATEGORIES.sights;
        const isHi = spot.id === state.highlightedSpotId ? " is-highlighted" : "";
        return `
          <article class="place-card${isHi}" data-spot-id="${escapeHtml(spot.id)}">
            <div class="place-card-top">
              <span class="cat-badge cat-${escapeHtml(spot.category)}">${escapeHtml(cfg.label)}</span>
              <span class="source-tag">${escapeHtml(spot.source)}</span>
            </div>
            <h3 class="place-title">${escapeHtml(spot.name)}</h3>
            <p class="place-desc">${escapeHtml(spot.description)}</p>
            <div class="place-card-actions">
              <div class="card-action-group">
                <a class="link-btn" href="${escapeHtml(spot.externalUrl)}" target="_blank" rel="noopener noreferrer" data-stop-card="true">
                  ${escapeHtml(spot.actionLabel || "Open")} &#8599;
                </a>
                <button type="button" class="log-mini-btn" data-log-spot="${escapeHtml(spot.id)}" data-stop-card="true">
                  + Log Spot
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    // Bind card interactions
    listEl.querySelectorAll(".place-card").forEach((card) => {
      card.addEventListener("click", (e) => {
        if (e.target.closest("[data-stop-card]")) return;
        const sid = card.dataset.spotId;
        const spot = state.currentSpots.find((s) => s.id === sid);
        if (!spot) return;
        highlightSpotCard(sid);
        if (exploreMap) {
          exploreMap.flyTo([spot.lat, spot.lng], 15, { duration: 0.6 });
          const marker = markerIndex.get(sid);
          if (marker) marker.openPopup();
        }
      });
    });

    listEl.querySelectorAll("[data-log-spot]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const spot = state.currentSpots.find((s) => s.id === btn.dataset.logSpot);
        openLogSpotModal(spot);
      });
    });
  }

  function highlightSpotCard(spotId) {
    state.highlightedSpotId = spotId;
    document.querySelectorAll(".place-card").forEach((c) => {
      const match = c.dataset.spotId === spotId;
      c.classList.toggle("is-highlighted", match);
      if (match) {
        c.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  }

  function setCategory(cat) {
    state.activeCategory = cat;
    document.querySelectorAll(".chip[data-category]").forEach((ch) => {
      ch.classList.toggle("is-active", ch.dataset.category === cat);
    });
    renderExploreResults();
  }

  /* ---------- Account & Privacy UI ---------- */
  function syncHeaderAccount() {
    const me = window.SpyStore.getCurrentUser();
    const avatar = $("accountAvatar");
    const nameEl = $("accountName");
    const privEl = $("accountPrivacyLabel");

    if (!me) {
      avatar.textContent = "?";
      avatar.style.background = "";
      avatar.style.color = "";
      nameEl.textContent = "Sign in";
      privEl.textContent = "Guest mode";
      return;
    }

    avatar.textContent = getInitial(me.name);
    avatar.style.background = me.avatarColor;
    avatar.style.color = "#fff";
    nameEl.textContent = me.name.split(" ")[0];
    privEl.textContent = me.isPublic ? "Public profile" : "Private profile";
  }

  function syncPrivacyModal() {
    const me = window.SpyStore.getCurrentUser();
    if (!me) return;

    $("settingsUserHandle").textContent = `${me.name} · @${me.handle}`;
    const toggle = $("privacyToggleBtn");
    toggle.setAttribute("aria-checked", String(me.isPublic));
    $("hideNotesToggle").checked = Boolean(me.hideNotes);

    if (me.isPublic) {
      $("privacyCurrentHeading").textContent = "Profile is Public";
      $("privacyCurrentDesc").textContent =
        "Other explorers on Spy Satellite can view your explored places on their map.";
      $("matrixSpots").textContent = "Explored places & map pins: Visible to everyone";
      $("matrixNotes").textContent = me.hideNotes
        ? "Personal spot notes: Hidden from others"
        : "Personal spot notes: Visible to others";
      $("matrixProfile").textContent = "Display name & @handle: Visible in Explorers directory";
    } else {
      $("privacyCurrentHeading").textContent = "Profile is Private";
      $("privacyCurrentDesc").textContent =
        "Locked behind the Bell Shield. Nobody else can see your spots, notes, or count.";
      $("matrixSpots").textContent = "Explored places & map pins: Only you";
      $("matrixNotes").textContent = "Personal spot notes: Only you";
      $("matrixProfile").textContent = "Display name & @handle: Shown as Private Explorer";
    }
  }

  function openAccountOrAuth() {
    const me = window.SpyStore.getCurrentUser();
    if (!me) {
      openModal("authModal");
    } else {
      syncPrivacyModal();
      openModal("accountModal");
    }
  }

  /* ---------- Explorers / Connect View ---------- */
  function renderExplorers() {
    const me = window.SpyStore.getCurrentUser();
    const all = window.SpyStore.listExplorers(me ? me.id : null);
    const q = state.explorerQuery.trim().toLowerCase();

    const filtered = all.filter((u) => {
      if (state.explorerFilter === "connected" && !u.isConnected) return false;
      if (state.explorerFilter === "public" && !u.isPublic) return false;
      if (q) {
        return u.name.toLowerCase().includes(q) || u.handle.toLowerCase().includes(q);
      }
      return true;
    });

    const grid = $("explorersGrid");
    if (filtered.length === 0) {
      const msg =
        state.explorerFilter === "connected" && !me
          ? "Sign in first to connect with fellow explorers."
          : state.explorerFilter === "connected"
            ? "You haven't connected with anyone yet. Switch to All to discover explorers!"
            : "No explorers matched your search.";
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <img src="assets/privacy-bell.png" alt="">
          <h3>Nothing to show here</h3>
          <p>${escapeHtml(msg)}</p>
          ${!me ? `<button type="button" class="btn-primary btn-sm" id="promptLoginExplorers">Sign In</button>` : ""}
        </div>
      `;
      const btn = $("promptLoginExplorers");
      if (btn) btn.addEventListener("click", () => openModal("authModal"));
      return;
    }

    grid.innerHTML = filtered
      .map((u) => {
        const badgeClass = u.isPublic ? "badge-public" : "badge-private";
        const badgeText = u.isPublic ? "Public" : "Private";
        const statText = u.canViewLog
          ? `${u.spotCount} explored ${u.spotCount === 1 ? "place" : "places"} shared`
          : "Exploration log locked (Private)";
        const connectLabel = u.isConnected ? "Connected" : "Connect";
        const connectCls = u.isConnected ? "btn-connected" : "btn-primary";
        return `
          <article class="explorer-card">
            <div class="explorer-top">
              <div class="explorer-avatar" style="background:${escapeHtml(u.avatarColor)}">${escapeHtml(getInitial(u.name))}</div>
              <div class="explorer-info">
                <h3 class="explorer-name">${escapeHtml(u.name)}</h3>
                <span class="explorer-handle">@${escapeHtml(u.handle)}</span>
              </div>
              <span class="privacy-badge ${badgeClass}">${badgeText}</span>
            </div>
            <p class="explorer-bio">${escapeHtml(u.bio)}</p>
            <div class="explorer-preview-stat">${escapeHtml(statText)}</div>
            <div class="explorer-actions">
              <button type="button" class="${connectCls}" data-connect-id="${escapeHtml(u.id)}">${connectLabel}</button>
              <button type="button" class="btn-secondary" data-view-profile="${escapeHtml(u.id)}">View Map</button>
            </div>
          </article>
        `;
      })
      .join("");

    grid.querySelectorAll("[data-connect-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const current = window.SpyStore.getCurrentUser();
        if (!current) {
          showToast("Sign in to connect with other explorers.");
          openModal("authModal");
          return;
        }
        const res = window.SpyStore.toggleConnection(btn.dataset.connectId);
        if (res.ok) {
          showToast(res.connected ? "Explorer connected!" : "Disconnected.");
          renderExplorers();
        }
      });
    });

    grid.querySelectorAll("[data-view-profile]").forEach((btn) => {
      btn.addEventListener("click", () => openExplorerProfile(btn.dataset.viewProfile));
    });
  }

  function openExplorerProfile(targetUserId) {
    const me = window.SpyStore.getCurrentUser();
    const profile = window.SpyStore.getVisibleProfile(me ? me.id : null, targetUserId);
    if (!profile) return;

    const container = $("explorerModalContent");
    const badgeClass = profile.isPublic ? "badge-public" : "badge-private";
    const badgeText = profile.isPublic ? "Public Profile" : "Private Profile";

    if (!profile.canViewLog) {
      /* STRICT PRIVACY LOCK UI — zero spot names, coordinates, or counts rendered */
      container.innerHTML = `
        <div class="explorer-top">
          <div class="explorer-avatar" style="background:${escapeHtml(profile.avatarColor)}">${escapeHtml(getInitial(profile.name))}</div>
          <div class="explorer-info">
            <h2 class="modal-title" id="explorerModalName">${escapeHtml(profile.name)}</h2>
            <span class="explorer-handle">@${escapeHtml(profile.handle)}</span>
          </div>
          <span class="privacy-badge ${badgeClass}">${badgeText}</span>
        </div>
        <div class="private-lock-box">
          <img src="assets/privacy-bell.png" alt="Private Bell Shield">
          <h3>Spy Satellite Feed is Private</h3>
          <p>${escapeHtml(profile.name)} has set their profile to Private. Even connected explorers cannot view their explored places until they switch their profile to Public.</p>
        </div>
      `;
      openModal("explorerModal");
      return;
    }

    const spotsHtml =
      profile.spots.length === 0
        ? `<p class="modal-subtitle">No explored spots logged yet.</p>`
        : `<div class="profile-spot-list">
            ${profile.spots
              .map((s) => {
                const cfg = window.SPY_CATEGORIES[s.category] || window.SPY_CATEGORIES.sights;
                return `
                  <div class="profile-spot-item">
                    <div>
                      <span class="cat-badge cat-${escapeHtml(s.category)}" style="margin-bottom:4px">${escapeHtml(cfg.label)}</span>
                      <div style="font-weight:700;font-size:0.93rem">${escapeHtml(s.name)}</div>
                      <div style="font-size:0.8rem;color:#647c91">${escapeHtml(s.city)} · ${escapeHtml(formatDate(s.createdAt))}</div>
                      ${s.note ? `<div style="font-size:0.83rem;color:#415a70;margin-top:3px">"${escapeHtml(s.note)}"</div>` : ""}
                    </div>
                    <button type="button" class="link-btn" data-jump-city="${escapeHtml(s.city)}">Explore</button>
                  </div>
                `;
              })
              .join("")}
          </div>`;

    container.innerHTML = `
      <div class="explorer-top">
        <div class="explorer-avatar" style="background:${escapeHtml(profile.avatarColor)}">${escapeHtml(getInitial(profile.name))}</div>
        <div class="explorer-info">
          <h2 class="modal-title" id="explorerModalName">${escapeHtml(profile.name)}</h2>
          <span class="explorer-handle">@${escapeHtml(profile.handle)} · ${profile.spots.length} shared ${profile.spots.length === 1 ? "spot" : "spots"}</span>
        </div>
        <span class="privacy-badge ${badgeClass}">${badgeText}</span>
      </div>
      <p class="modal-subtitle" style="margin-top:10px">${escapeHtml(profile.bio)}</p>
      ${profile.spots.length > 0 ? `<div id="profileMiniMapHost" class="profile-mini-map"></div>` : ""}
      ${spotsHtml}
    `;

    openModal("explorerModal");

    container.querySelectorAll("[data-jump-city]").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeModal("explorerModal");
        switchView("explore");
        scanPlace(btn.dataset.jumpCity);
      });
    });

    if (profile.spots.length > 0 && typeof L !== "undefined") {
      setTimeout(() => {
        const host = $("profileMiniMapHost");
        if (!host) return;
        profileMiniMap = L.map(host, { zoomControl: true, scrollWheelZoom: false });
        L.tileLayer(
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
          { maxZoom: 18, attribution: "&copy; Esri" }
        ).addTo(profileMiniMap);

        const latlngs = [];
        for (const s of profile.spots) {
          L.marker([s.lat, s.lng], { icon: makePinIcon(s.category) })
            .addTo(profileMiniMap)
            .bindPopup(`<strong>${escapeHtml(s.name)}</strong><br>${escapeHtml(s.city)}`);
          latlngs.push([s.lat, s.lng]);
        }
        if (latlngs.length === 1) {
          profileMiniMap.setView(latlngs[0], 13);
        } else {
          profileMiniMap.fitBounds(latlngs, {
            paddingTopLeft: [46, 36],
            paddingBottomRight: [26, 26],
            maxZoom: 14
          });
        }
      }, 150);
    }
  }

  /* ---------- My Log View ---------- */
  function renderMyLog() {
    const me = window.SpyStore.getCurrentUser();
    const body = $("myLogBody");

    if (!me) {
      $("myLogSubtitle").textContent = "Sign in to record places you discover with your Spy Satellite.";
      body.innerHTML = `
        <div class="empty-state">
          <img src="assets/privacy-bell.png" alt="Privacy Bell Shield">
          <h3>Your Exploration Log is ready</h3>
          <p>Create an account (Private by default) or try a demo explorer to save favorite spots and share them only if you choose.</p>
          <button type="button" class="btn-primary" id="myLogSignInBtn">Sign In or Join</button>
        </div>
      `;
      $("myLogSignInBtn").addEventListener("click", () => openModal("authModal"));
      return;
    }

    $("myLogSubtitle").textContent = `Logged in as ${me.name} (@${me.handle}).`;

    const banner = `
      <div class="log-status-banner">
        <div class="log-banner-left">
          <img src="assets/privacy-bell.png" alt="" class="log-banner-bell">
          <div>
            <strong>${me.isPublic ? "Your log is Public" : "Your log is Private"}</strong>
            <div style="font-size:0.84rem;color:#647c91">
              ${me.isPublic
                ? "Other explorers on Spy Satellite can view these places."
                : "Only you can see these places. Others see a locked Bell Shield."}
            </div>
          </div>
        </div>
        <button type="button" class="btn-secondary btn-sm" id="bannerPrivacyBtn">Privacy Settings</button>
      </div>
    `;

    if (me.spots.length === 0) {
      body.innerHTML =
        banner +
        `
        <div class="empty-state">
          <img src="assets/spy-satellite-logo.png" alt="">
          <h3>No spots logged yet</h3>
          <p>Head to Explore and tap "+ Log Spot" on any place you want to remember.</p>
          <button type="button" class="btn-primary btn-sm" id="goExploreBtn">Launch Explore</button>
        </div>
      `;
      $("bannerPrivacyBtn").addEventListener("click", () => {
        syncPrivacyModal();
        openModal("accountModal");
      });
      $("goExploreBtn").addEventListener("click", () => switchView("explore"));
      return;
    }

    const cards = me.spots
      .map((s) => {
        const cfg = window.SPY_CATEGORIES[s.category] || window.SPY_CATEGORIES.sights;
        return `
          <article class="log-card">
            <div class="place-card-top">
              <span class="cat-badge cat-${escapeHtml(s.category)}">${escapeHtml(cfg.label)}</span>
              <span class="log-card-meta">${escapeHtml(formatDate(s.createdAt))}</span>
            </div>
            <h3 class="place-title">${escapeHtml(s.name)}</h3>
            <div class="log-card-meta">${escapeHtml(s.city)}</div>
            ${s.note ? `<p class="place-desc">"${escapeHtml(s.note)}"</p>` : ""}
            <div class="place-card-actions">
              <button type="button" class="link-btn" data-fly-spot="${escapeHtml(s.id)}">View on Map</button>
              <button type="button" class="log-mini-btn" data-del-spot="${escapeHtml(s.id)}">Remove</button>
            </div>
          </article>
        `;
      })
      .join("");

    body.innerHTML = banner + `<div class="log-grid">${cards}</div>`;

    $("bannerPrivacyBtn").addEventListener("click", () => {
      syncPrivacyModal();
      openModal("accountModal");
    });

    body.querySelectorAll("[data-fly-spot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const spot = me.spots.find((s) => s.id === btn.dataset.flySpot);
        if (!spot) return;
        switchView("explore");
        if (exploreMap) {
          exploreMap.flyTo([spot.lat, spot.lng], 15, { duration: 0.7 });
          L.popup()
            .setLatLng([spot.lat, spot.lng])
            .setContent(`<strong>${escapeHtml(spot.name)}</strong><br>${escapeHtml(spot.city)}`)
            .openOn(exploreMap);
        }
      });
    });

    body.querySelectorAll("[data-del-spot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SpyStore.deleteSpot(btn.dataset.delSpot);
        showToast("Spot removed from your log.");
        renderMyLog();
      });
    });
  }

  /* ---------- Log Spot Modal ---------- */
  function openLogSpotModal(prefillSpot = null) {
    const me = window.SpyStore.getCurrentUser();
    if (!me) {
      state.pendingSpotAction = true;
      showToast("Please sign in to save places to your log.");
      openModal("authModal");
      return;
    }

    $("spotPrivacyReminder").textContent = me.isPublic
      ? "Your profile is Public — other explorers will be able to see this spot."
      : "Your profile is Private — only you will be able to see this spot.";

    $("spotName").value = prefillSpot ? prefillSpot.name : "";
    $("spotCity").value = state.activePlace.name;
    $("spotCategory").value = prefillSpot ? prefillSpot.category : "sights";
    $("spotNote").value = "";
    $("spotLat").value = prefillSpot ? prefillSpot.lat : state.activePlace.lat;
    $("spotLng").value = prefillSpot ? prefillSpot.lng : state.activePlace.lng;
    openModal("spotModal");
  }

  /* ---------- Event Wiring ---------- */
  function bindEvents() {
    // Brand click -> Explore
    $("brandHome").addEventListener("click", (e) => {
      e.preventDefault();
      switchView("explore");
    });

    // Desktop & Mobile nav
    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    $("accountBtn").addEventListener("click", openAccountOrAuth);
    $("navAccountMobile").addEventListener("click", openAccountOrAuth);
    $("openPrivacyFromExplorers").addEventListener("click", openAccountOrAuth);

    // Search form
    $("searchForm").addEventListener("submit", (e) => {
      e.preventDefault();
      scanPlace($("placeInput").value, { animate: true });
    });

    // Geolocation button
    $("locateBtn").addEventListener("click", () => {
      if (!navigator.geolocation) {
        showToast("Geolocation is not supported on this device.");
        return;
      }
      showToast("Locating you with Spy Satellite...");
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          await scanPlace(
            {
              key: null,
              name: "Current Location",
              shortCity: "Nearby",
              country: "",
              lat,
              lng,
              lumaSlug: null,
              districtCity: null,
              zomatoSlug: null,
              bmsSlug: null
            },
            { animate: true }
          );
        },
        () => {
          showToast("Location access denied or unavailable. Try typing a city name.");
        },
        { timeout: 6000 }
      );
    });

    // Category filter chips
    document.querySelectorAll(".chip[data-category]").forEach((chip) => {
      chip.addEventListener("click", () => setCategory(chip.dataset.category));
    });

    // Quick jump city pills
    document.querySelectorAll(".quick-pill[data-place]").forEach((pill) => {
      pill.addEventListener("click", () => scanPlace(pill.dataset.place, { animate: true }));
    });

    // Map layer toggle
    document.querySelectorAll(".layer-btn").forEach((btn) => {
      btn.addEventListener("click", () => applyMapLayer(btn.dataset.layer));
    });

    // Log spot triggers
    $("addSpotFromExploreBtn").addEventListener("click", () => openLogSpotModal(null));
    $("addSpotFromLogBtn").addEventListener("click", () => openLogSpotModal(null));

    $("spotForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const spot = window.SpyStore.addSpot({
        name: $("spotName").value,
        city: $("spotCity").value,
        category: $("spotCategory").value,
        note: $("spotNote").value,
        lat: parseFloat($("spotLat").value) || state.activePlace.lat,
        lng: parseFloat($("spotLng").value) || state.activePlace.lng
      });
      if (spot) {
        closeModal("spotModal");
        showToast(`Saved "${spot.name}" to your log!`);
        if (state.activeView === "mylog") renderMyLog();
      }
    });

    // Explorers filters & search
    $("explorerSearchInput").addEventListener("input", (e) => {
      state.explorerQuery = e.target.value;
      renderExplorers();
    });
    document.querySelectorAll(".seg-btn[data-efilter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.explorerFilter = btn.dataset.efilter;
        document.querySelectorAll(".seg-btn[data-efilter]").forEach((b) => {
          b.classList.toggle("is-active", b === btn);
        });
        renderExplorers();
      });
    });

    // Auth modal tabs
    $("tabLogin").addEventListener("click", () => {
      $("tabLogin").classList.add("is-active");
      $("tabSignup").classList.remove("is-active");
      $("tabLogin").setAttribute("aria-selected", "true");
      $("tabSignup").setAttribute("aria-selected", "false");
      $("loginForm").hidden = false;
      $("signupForm").hidden = true;
      $("loginError").hidden = true;
    });

    $("tabSignup").addEventListener("click", () => {
      $("tabSignup").classList.add("is-active");
      $("tabLogin").classList.remove("is-active");
      $("tabSignup").setAttribute("aria-selected", "true");
      $("tabLogin").setAttribute("aria-selected", "false");
      $("signupForm").hidden = false;
      $("loginForm").hidden = true;
      $("signupError").hidden = true;
    });

    // Login submit
    $("loginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      $("loginError").hidden = true;
      const res = await window.SpyStore.login($("loginIdentifier").value, $("loginPassword").value);
      if (!res.ok) {
        $("loginError").textContent = res.error;
        $("loginError").hidden = false;
        return;
      }
      onAuthSuccess(`Welcome back, ${res.user.name.split(" ")[0]}!`);
    });

    // Signup submit
    $("signupForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      $("signupError").hidden = true;
      const privacyVal = document.querySelector('input[name="signupPrivacy"]:checked').value;
      const res = await window.SpyStore.signup({
        name: $("signupName").value,
        handle: $("signupHandle").value,
        password: $("signupPassword").value,
        isPublic: privacyVal === "public"
      });
      if (!res.ok) {
        $("signupError").textContent = res.error;
        $("signupError").hidden = false;
        return;
      }
      onAuthSuccess(
        `Account created! Profile set to ${res.user.isPublic ? "Public" : "Private"}.`
      );
    });

    // Quick Demo Login buttons
    document.querySelectorAll("[data-demo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = window.SpyStore.demoLogin(btn.dataset.demo);
        if (res.ok) {
          onAuthSuccess(`Signed in as ${res.user.name} (${res.user.isPublic ? "Public" : "Private"})`);
        }
      });
    });

    // Privacy Toggle with explicit confirmation when going Private -> Public
    $("privacyToggleBtn").addEventListener("click", () => {
      const me = window.SpyStore.getCurrentUser();
      if (!me) return;
      if (!me.isPublic) {
        openModal("confirmPublicModal");
      } else {
        window.SpyStore.updatePrivacy({ isPublic: false });
        syncPrivacyModal();
        syncHeaderAccount();
        if (state.activeView === "mylog") renderMyLog();
        showToast("Profile switched to Private. Your log is now locked.");
      }
    });

    $("confirmGoPublicBtn").addEventListener("click", () => {
      window.SpyStore.updatePrivacy({ isPublic: true });
      closeModal("confirmPublicModal");
      syncPrivacyModal();
      syncHeaderAccount();
      if (state.activeView === "mylog") renderMyLog();
      showToast("Profile is now Public. Others can view your logged spots.");
    });

    $("hideNotesToggle").addEventListener("change", (e) => {
      window.SpyStore.updatePrivacy({ hideNotes: e.target.checked });
      syncPrivacyModal();
      showToast(e.target.checked ? "Personal notes hidden from others." : "Personal notes visible when Public.");
    });

    $("clearLogBtn").addEventListener("click", () => {
      if (confirm("Remove all explored spots from your log? This cannot be undone.")) {
        window.SpyStore.clearMyLog();
        showToast("Exploration log cleared.");
        if (state.activeView === "mylog") renderMyLog();
      }
    });

    $("logoutBtn").addEventListener("click", () => {
      window.SpyStore.logout();
      closeModal("accountModal");
      syncHeaderAccount();
      if (state.activeView === "explorers") renderExplorers();
      if (state.activeView === "mylog") renderMyLog();
      showToast("Signed out.");
    });

    // Close modals via close buttons or backdrop click
    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.close));
    });
    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal(backdrop.id);
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop:not([hidden])").forEach((m) => closeModal(m.id));
      }
    });
  }

  function onAuthSuccess(message) {
    closeModal("authModal");
    syncHeaderAccount();
    showToast(message);
    if (state.activeView === "explorers") renderExplorers();
    if (state.activeView === "mylog") renderMyLog();
    if (state.pendingSpotAction) {
      state.pendingSpotAction = false;
      openLogSpotModal(null);
    }
  }

  /* ---------- Boot ---------- */
  async function boot() {
    await window.SpyStore.initStore();
    bindEvents();
    syncHeaderAccount();
    initExploreMap();
    await scanPlace({ key: "bengaluru", ...window.SPY_PRESET_PLACES.bengaluru }, { animate: false });
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
