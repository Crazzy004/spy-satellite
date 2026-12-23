/* =========================================================
   Spy Satellite — Seed Data, City Presets & Category Config
   ========================================================= */

window.SPY_CATEGORIES = {
  events: { label: "Events", color: "#e53935", short: "E" },
  restaurants: { label: "Restaurants", color: "#f08c00", short: "R" },
  games: { label: "Games & Fun", color: "#0ca678", short: "G" },
  sights: { label: "Sights", color: "#0077b6", short: "S" }
};

/* Popular cities for instant jump, offline geocoding fallback, and Luma/District slugs */
window.SPY_PRESET_PLACES = {
  bengaluru: {
    name: "Bengaluru, India",
    shortCity: "Bengaluru",
    country: "India",
    lat: 12.9716,
    lng: 77.5946,
    lumaSlug: "bengaluru",
    districtCity: "bengaluru",
    zomatoSlug: "bangalore",
    bmsSlug: "bengaluru"
  },
  mumbai: {
    name: "Mumbai, India",
    shortCity: "Mumbai",
    country: "India",
    lat: 19.076,
    lng: 72.8777,
    lumaSlug: "mumbai",
    districtCity: "mumbai",
    zomatoSlug: "mumbai",
    bmsSlug: "mumbai"
  },
  delhi: {
    name: "New Delhi, India",
    shortCity: "New Delhi",
    country: "India",
    lat: 28.6139,
    lng: 77.209,
    lumaSlug: "delhi",
    districtCity: "delhi",
    zomatoSlug: "ncr",
    bmsSlug: "national-capital-region-ncr"
  },
  hyderabad: {
    name: "Hyderabad, India",
    shortCity: "Hyderabad",
    country: "India",
    lat: 17.385,
    lng: 78.4867,
    lumaSlug: "hyderabad",
    districtCity: "hyderabad",
    zomatoSlug: "hyderabad",
    bmsSlug: "hyderabad"
  },
  chennai: {
    name: "Chennai, India",
    shortCity: "Chennai",
    country: "India",
    lat: 13.0827,
    lng: 80.2707,
    lumaSlug: "chennai",
    districtCity: "chennai",
    zomatoSlug: "chennai",
    bmsSlug: "chennai"
  },
  pune: {
    name: "Pune, India",
    shortCity: "Pune",
    country: "India",
    lat: 18.5204,
    lng: 73.8567,
    lumaSlug: "pune",
    districtCity: "pune",
    zomatoSlug: "pune",
    bmsSlug: "pune"
  },
  tokyo: {
    name: "Tokyo, Japan",
    shortCity: "Tokyo",
    country: "Japan",
    lat: 35.6762,
    lng: 139.6503,
    lumaSlug: "tokyo",
    districtCity: null,
    zomatoSlug: null,
    bmsSlug: null
  },
  london: {
    name: "London, UK",
    shortCity: "London",
    country: "United Kingdom",
    lat: 51.5072,
    lng: -0.1276,
    lumaSlug: "london",
    districtCity: null,
    zomatoSlug: null,
    bmsSlug: null
  },
  paris: {
    name: "Paris, France",
    shortCity: "Paris",
    country: "France",
    lat: 48.8566,
    lng: 2.3522,
    lumaSlug: "paris",
    districtCity: null,
    zomatoSlug: null,
    bmsSlug: null
  },
  "new york": {
    name: "New York, USA",
    shortCity: "New York",
    country: "United States",
    lat: 40.7128,
    lng: -74.006,
    lumaSlug: "nyc",
    districtCity: null,
    zomatoSlug: null,
    bmsSlug: null
  }
};

/* Curated local highlights per preset city (guaranteed instant richness + honest source badges) */
window.SPY_CURATED_SPOTS = {
  bengaluru: [
    {
      id: "blr-ev-1",
      name: "Live Indie Gigs & Standup — Bengaluru",
      category: "events",
      description: "Browse concerts, comedy nights, and weekend pop-ups around Indiranagar and Koramangala.",
      lat: 12.9719,
      lng: 77.6412,
      source: "District",
      externalUrl: "https://www.district.in/events/",
      actionLabel: "Open District"
    },
    {
      id: "blr-ev-2",
      name: "Builder & Design Meetups — Bengaluru",
      category: "events",
      description: "Discover tonight's community mixers, hackathons, and rooftop talks on Luma.",
      lat: 12.9352,
      lng: 77.6245,
      source: "Luma",
      externalUrl: "https://lu.ma/bengaluru",
      actionLabel: "Open Luma"
    },
    {
      id: "blr-fd-1",
      name: "Vidyarthi Bhavan (Classic Dosa)",
      category: "restaurants",
      description: "Iconic 1943 Basavanagudi spot loved for crispy benne masala dosa and filter coffee.",
      lat: 12.9451,
      lng: 77.5715,
      source: "Sample Highlight",
      externalUrl: "https://www.google.com/maps/search/?api=1&query=Vidyarthi+Bhavan+Bengaluru",
      actionLabel: "Directions"
    },
    {
      id: "blr-fd-2",
      name: "Third Wave Coffee — Indiranagar",
      category: "restaurants",
      description: "Relaxed specialty coffee spot great for planning your next neighborhood exploration.",
      lat: 12.9784,
      lng: 77.6408,
      source: "Sample Highlight",
      externalUrl: "https://www.google.com/maps/search/?api=1&query=Third+Wave+Coffee+Indiranagar+Bengaluru",
      actionLabel: "Directions"
    },
    {
      id: "blr-gm-1",
      name: "Amoeba Bowling & Arcade — Church Street",
      category: "games",
      description: "Classic bowling lanes, air hockey, and arcade cabinets right in the heart of MG Road.",
      lat: 12.9752,
      lng: 77.6048,
      source: "Sample Highlight",
      externalUrl: "https://www.google.com/maps/search/?api=1&query=Amoeba+Church+Street+Bengaluru",
      actionLabel: "Directions"
    },
    {
      id: "blr-gm-2",
      name: "Play Arena — Sarjapur Road",
      category: "games",
      description: "Go-karting, laser tag, trampoline zones, and outdoor turf games for groups.",
      lat: 12.9056,
      lng: 77.6746,
      source: "Sample Highlight",
      externalUrl: "https://www.google.com/maps/search/?api=1&query=Play+Arena+Bengaluru",
      actionLabel: "Directions"
    },
    {
      id: "blr-st-1",
      name: "Cubbon Park Morning Walk",
      category: "sights",
      description: "300 acres of shaded bamboo groves, red library architecture, and weekend cyclists.",
      lat: 12.9763,
      lng: 77.5929,
      source: "Sample Highlight",
      externalUrl: "https://www.google.com/maps/search/?api=1&query=Cubbon+Park+Bengaluru",
      actionLabel: "Directions"
    }
  ],
  mumbai: [
    {
      id: "mum-ev-1",
      name: "Live Shows & Nightlife — Mumbai",
      category: "events",
      description: "Check concerts, comedy clubs, and weekend festivals across Bandra and Lower Parel.",
      lat: 19.0596,
      lng: 72.8295,
      source: "District",
      externalUrl: "https://www.district.in/events/",
      actionLabel: "Open District"
    },
    {
      id: "mum-ev-2",
      name: "Community & Creative Events — Mumbai",
      category: "events",
      description: "Find workshops, film nights, and founder meetups happening around Mumbai.",
      lat: 18.9977,
      lng: 72.8295,
      source: "Luma",
      externalUrl: "https://lu.ma/mumbai",
      actionLabel: "Open Luma"
    },
    {
      id: "mum-fd-1",
      name: "Britannia & Co. — Ballard Estate",
      category: "restaurants",
      description: "Historic Irani cafe famous for berry pulao and timeless old-Mumbai charm.",
      lat: 18.9348,
      lng: 72.8404,
      source: "Sample Highlight",
      externalUrl: "https://www.google.com/maps/search/?api=1&query=Britannia+%26+Co.+Mumbai",
      actionLabel: "Directions"
    },
    {
      id: "mum-gm-1",
      name: "Smaaash Gaming & VR — Lower Parel",
      category: "games",
      description: "Cricket simulators, bowling alleys, VR arenas, and arcade action.",
      lat: 19.0005,
      lng: 72.8266,
      source: "Sample Highlight",
      externalUrl: "https://www.google.com/maps/search/?api=1&query=Smaaash+Lower+Parel+Mumbai",
      actionLabel: "Directions"
    },
    {
      id: "mum-st-1",
      name: "Marine Drive Promenade",
      category: "sights",
      description: "Iconic sea-facing curve perfect for breezy sunset walks along the Arabian Sea.",
      lat: 18.9432,
      lng: 72.8235,
      source: "Sample Highlight",
      externalUrl: "https://www.google.com/maps/search/?api=1&query=Marine+Drive+Mumbai",
      actionLabel: "Directions"
    }
  ],
  tokyo: [
    {
      id: "tyo-ev-1",
      name: "Pop-ups, Tech & Art Meetups — Tokyo",
      category: "events",
      description: "Explore creative showcases, coffee chats, and indie events around Shibuya and Roppongi.",
      lat: 35.6595,
      lng: 139.7004,
      source: "Luma",
      externalUrl: "https://lu.ma/tokyo",
      actionLabel: "Open Luma"
    },
    {
      id: "tyo-fd-1",
      name: "Ichiran Shibuya (Solo Ramen Booths)",
      category: "restaurants",
      description: "Classic late-night tonkotsu ramen in cozy individual wooden booths.",
      lat: 35.6611,
      lng: 139.701,
      source: "Sample Highlight",
      externalUrl: "https://www.google.com/maps/search/?api=1&query=Ichiran+Shibuya+Tokyo",
      actionLabel: "Directions"
    },
    {
      id: "tyo-gm-1",
      name: "GiGO Akihabara Arcade",
      category: "games",
      description: "Multi-floor retro games, claw machines, and rhythm cabinets in Electric Town.",
      lat: 35.6987,
      lng: 139.7712,
      source: "Sample Highlight",
      externalUrl: "https://www.google.com/maps/search/?api=1&query=GiGO+Akihabara+Tokyo",
      actionLabel: "Directions"
    },
    {
      id: "tyo-st-1",
      name: "Fujiko·F·Fujio Museum (Nearby Kawasaki)",
      category: "sights",
      description: "A joyful tribute to Doraemon's creator filled with original manga art and gadgets.",
      lat: 35.61,
      lng: 139.5734,
      source: "Sample Highlight",
      externalUrl: "https://www.google.com/maps/search/?api=1&query=Fujiko+F+Fujio+Museum+Kawasaki",
      actionLabel: "Directions"
    }
  ],
  london: [
    {
      id: "ldn-ev-1",
      name: "Live Events & Mixers — London",
      category: "events",
      description: "Discover talks, supper clubs, and weekend markets on Luma across Soho and Shoreditch.",
      lat: 51.5245,
      lng: -0.0785,
      source: "Luma",
      externalUrl: "https://lu.ma/london",
      actionLabel: "Open Luma"
    },
    {
      id: "ldn-fd-1",
      name: "Borough Market",
      category: "restaurants",
      description: "Vibrant historic food market packed with fresh bakes, street eats, and coffee.",
      lat: 51.5055,
      lng: -0.091,
      source: "Sample Highlight",
      externalUrl: "https://www.google.com/maps/search/?api=1&query=Borough+Market+London",
      actionLabel: "Directions"
    },
    {
      id: "ldn-gm-1",
      name: "NQ64 Arcade Bar — Soho",
      category: "games",
      description: "Neon retro arcade packed with classic consoles and pinball machines.",
      lat: 51.5133,
      lng: -0.1353,
      source: "Sample Highlight",
      externalUrl: "https://www.google.com/maps/search/?api=1&query=NQ64+Soho+London",
      actionLabel: "Directions"
    },
    {
      id: "ldn-st-1",
      name: "Sky Garden Lookout",
      category: "sights",
      description: "Panoramic hilltop view over the Thames framed by indoor tropical greenery.",
      lat: 51.5112,
      lng: -0.0835,
      source: "Sample Highlight",
      externalUrl: "https://www.google.com/maps/search/?api=1&query=Sky+Garden+London",
      actionLabel: "Directions"
    }
  ]
};

/* Seeded Doraemon-themed explorer accounts.
   Demo password for all seeded users: "dora22" */
window.SPY_DEMO_USERS = [
  {
    id: "u_nobita",
    name: "Nobita Nobi",
    handle: "nobita",
    email: "nobita@dora.app",
    avatarColor: "#009FE3",
    bio: "Always scouting quiet parks for afternoon naps and fun arcade spots with Doraemon.",
    isPublic: true,
    hideNotes: false,
    connections: ["u_shizuka", "u_suneo", "u_dekisugi"],
    spots: [
      {
        id: "sp_nob_1",
        name: "Cubbon Park Bamboo Grove",
        city: "Bengaluru, India",
        category: "sights",
        note: "Best shady bench near the library for a peaceful break.",
        lat: 12.9763,
        lng: 77.5929,
        createdAt: "2026-12-20T10:15:00Z"
      },
      {
        id: "sp_nob_2",
        name: "Amoeba Arcade",
        city: "Bengaluru, India",
        category: "games",
        note: "Finally beat Gian's high score on air hockey!",
        lat: 12.9752,
        lng: 77.6048,
        createdAt: "2026-12-21T16:40:00Z"
      }
    ]
  },
  {
    id: "u_shizuka",
    name: "Shizuka Minamoto",
    handle: "shizuka",
    email: "shizuka@dora.app",
    avatarColor: "#EC407A",
    bio: "Collecting cozy cafes, weekend music recitals, and sunny walking trails.",
    isPublic: true,
    hideNotes: false,
    connections: ["u_nobita", "u_dekisugi"],
    spots: [
      {
        id: "sp_shi_1",
        name: "Third Wave Coffee — Indiranagar",
        city: "Bengaluru, India",
        category: "restaurants",
        note: "Warm lighting and great pour-over coffee on a rainy evening.",
        lat: 12.9784,
        lng: 77.6408,
        createdAt: "2026-12-19T14:20:00Z"
      },
      {
        id: "sp_shi_2",
        name: "Borough Market Bakery Row",
        city: "London, UK",
        category: "restaurants",
        note: "Fresh pastries worth arriving early for.",
        lat: 51.5055,
        lng: -0.091,
        createdAt: "2026-12-12T09:05:00Z"
      }
    ]
  },
  {
    id: "u_suneo",
    name: "Suneo Honekawa",
    handle: "suneo",
    email: "suneo@dora.app",
    avatarColor: "#F59E0B",
    bio: "Secret VIP travel spots only. Keeping my satellite log private for now!",
    isPublic: false,
    hideNotes: true,
    connections: ["u_nobita", "u_gian"],
    spots: [
      {
        id: "sp_sun_1",
        name: "Secret Rooftop Ramen Club",
        city: "Tokyo, Japan",
        category: "restaurants",
        note: "Invitation only — nobody else knows this pin exists!",
        lat: 35.6595,
        lng: 139.7004,
        createdAt: "2026-12-22T19:00:00Z"
      }
    ]
  },
  {
    id: "u_gian",
    name: "Takeshi \"Gian\" Goda",
    handle: "gian",
    email: "gian@dora.app",
    avatarColor: "#E53935",
    bio: "Hunting for live concert venues, big meals, and outdoor turf games!",
    isPublic: true,
    hideNotes: false,
    connections: ["u_suneo"],
    spots: [
      {
        id: "sp_gia_1",
        name: "Marine Drive Sunset Jam",
        city: "Mumbai, India",
        category: "events",
        note: "Huge open crowd — great acoustics by the water!",
        lat: 18.9432,
        lng: 72.8235,
        createdAt: "2026-12-18T18:10:00Z"
      },
      {
        id: "sp_gia_2",
        name: "Play Arena Turf",
        city: "Bengaluru, India",
        category: "games",
        note: "Epic weekend match with the whole squad.",
        lat: 12.9056,
        lng: 77.6746,
        createdAt: "2026-12-15T15:30:00Z"
      }
    ]
  },
  {
    id: "u_dekisugi",
    name: "Hidetoshi Dekisugi",
    handle: "dekisugi",
    email: "dekisugi@dora.app",
    avatarColor: "#0CA678",
    bio: "Mapping science museums, builder meetups, and historic neighborhoods.",
    isPublic: true,
    hideNotes: false,
    connections: ["u_nobita", "u_shizuka"],
    spots: [
      {
        id: "sp_dek_1",
        name: "Fujiko·F·Fujio Museum",
        city: "Tokyo, Japan",
        category: "sights",
        note: "Incredible original sketches and peaceful rooftop garden.",
        lat: 35.61,
        lng: 139.5734,
        createdAt: "2026-12-17T11:00:00Z"
      }
    ]
  }
];
