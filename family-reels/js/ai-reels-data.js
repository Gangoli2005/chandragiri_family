/**
 * Family reels — 20 Curated Animated AI Showcase Reels
 * Uses verified shared `/assets/` photos with distinct looping GPU motion effects,
 * festive overlays, Telugu + English captions & one-tap "Use Template" remix links.
 */
(function () {
  "use strict";
  const now = Date.now();
  const H = 3600000;
  window.FR_AI_REELS = [
    { id: "tpl-ai-01", kind: "template-card", isAi: true, motion: "beat", badge: "AI Beat Sync", cover: "/assets/hero-banner.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "✨ AI Golden Courtyard Lights — Festive Telugu reel with beat-synced shimmer!", likes: 48, styleId: "festival", track: "festival", tplName: "Golden Courtyard AI", slots: [1.5, 2.0, 1.5, 2.0], createdAt: now - H * 2 },
    { id: "tpl-ai-02", kind: "template-card", isAi: true, motion: "zoom", badge: "AI Portrait", cover: "/assets/cards/bday-1-royal-blue-gold.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "🎂 Royal Blue & Gold Birthday AI Reel — tap Use Template with your photos!", likes: 62, styleId: "birthday", track: "birthday", tplName: "Royal Blue Birthday AI", slots: [1.5, 2.0, 2.0, 2.5], createdAt: now - H * 4 },
    { id: "tpl-ai-03", kind: "template-card", isAi: true, motion: "drift", badge: "AI Petals", cover: "/assets/cover-radha-balaji.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "💍 Forever Together — AI Rose-Gold Wedding & Anniversary motion card!", likes: 54, styleId: "wedding", track: "wedding", tplName: "Rose Gold Wedding AI", slots: [2.0, 2.0, 2.0, 2.5], createdAt: now - H * 6 },
    { id: "tpl-ai-04", kind: "template-card", isAi: true, motion: "pan", badge: "AI Cinema", cover: "/assets/cover-all-together.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "👨‍👩‍👧‍👦 Together Always — AI Wide-Pan Family Reunion cinematic showcase!", likes: 89, styleId: "memories", track: "memories", tplName: "Family Reunion AI", slots: [2.0, 2.5, 2.0, 2.5], createdAt: now - H * 8 },
    { id: "tpl-ai-05", kind: "template-card", isAi: true, motion: "glow", badge: "AI Glow", cover: "/assets/cards/bday-2-rose-pink-gold.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "🌸 Blush Botanical AI Birthday — warm golden bokeh & soft floating shimmer!", likes: 41, styleId: "birthday", track: "birthday", tplName: "Blush Botanical AI", slots: [1.5, 1.8, 1.8, 2.2], createdAt: now - H * 10 },
    { id: "tpl-ai-06", kind: "template-card", isAi: true, motion: "tilt", badge: "AI 3D Tilt", cover: "/assets/cover-kalyani-seenu.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "🌟 Kalyani & Seenu Branch Spotlight — AI 3D parallax memory frame!", likes: 37, styleId: "memories", track: "memories", tplName: "3D Parallax Memory AI", slots: [1.8, 2.0, 1.8, 2.2], createdAt: now - H * 12 },
    { id: "tpl-ai-07", kind: "template-card", isAi: true, motion: "float", badge: "AI Festive", cover: "/assets/cards/card-festival.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "🪔 Sankranti & Diwali AI Glow — glowing brass diyas & marigold vibes!", likes: 73, styleId: "festival", track: "festival", tplName: "Sankranti Glow AI", slots: [1.5, 2.0, 1.5, 2.0], createdAt: now - H * 14 },
    { id: "tpl-ai-08", kind: "template-card", isAi: true, motion: "beat", badge: "AI Drop", cover: "/assets/cards/bday-3-emerald-gold.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "💎 Emerald & Gold Beat-Drop — high-energy birthday velocity punch reel!", likes: 59, styleId: "birthday", track: "birthday", tplName: "Emerald Velocity AI", slots: [1.2, 1.5, 1.5, 2.0], createdAt: now - H * 16 },
    { id: "tpl-ai-09", kind: "template-card", isAi: true, motion: "zoom", badge: "AI Heritage", cover: "/assets/family-founders.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "🙏 Elders Blessings Tribute — timeless golden ken-burns AI portrait!", likes: 96, styleId: "wedding", track: "carnatic", tplName: "Elders Tribute AI", slots: [2.5, 2.5, 2.5, 3.0], createdAt: now - H * 18 },
    { id: "tpl-ai-10", kind: "template-card", isAi: true, motion: "drift", badge: "AI Pastel", cover: "/assets/cards/bday-4-purple-lavender.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "💜 Lavender Dream AI — soft aesthetic slow-motion sparkle transitions!", likes: 44, styleId: "memories", track: "memories", tplName: "Lavender Dream AI", slots: [1.8, 2.0, 2.0, 2.4], createdAt: now - H * 20 },
    { id: "tpl-ai-11", kind: "template-card", isAi: true, motion: "pan", badge: "AI Love", cover: "/assets/cards/card-anniversary.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "💖 Golden Anniversary AI — romantic soft-pan couple spotlight reel!", likes: 67, styleId: "wedding", track: "wedding", tplName: "Golden Anniversary AI", slots: [2.0, 2.0, 2.2, 2.6], createdAt: now - H * 22 },
    { id: "tpl-ai-12", kind: "template-card", isAi: true, motion: "glow", badge: "AI Marigold", cover: "/assets/cards/bday-5-marigold-festive.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "🌼 Marigold Sparkle AI — bright festive celebration reel in Telugu style!", likes: 52, styleId: "festival", track: "festival", tplName: "Marigold Sparkle AI", slots: [1.5, 1.8, 1.8, 2.0], createdAt: now - H * 24 },
    { id: "tpl-ai-13", kind: "template-card", isAi: true, motion: "tilt", badge: "AI Family", cover: "/assets/cover-kanaka-subramanyam.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "🌿 Warm Tradition AI — Kanaka & Subramanyam branch memory showcase!", likes: 38, styleId: "memories", track: "carnatic", tplName: "Warm Tradition AI", slots: [2.0, 2.0, 2.0, 2.4], createdAt: now - H * 26 },
    { id: "tpl-ai-14", kind: "template-card", isAi: true, motion: "float", badge: "AI Moment", cover: "/assets/cover-venky-kalavathi.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "☀️ Sunshine Smiles AI — cheerful floating frame family celebration reel!", likes: 46, styleId: "memories", track: "memories", tplName: "Sunshine Smiles AI", slots: [1.8, 1.8, 2.0, 2.2], createdAt: now - H * 28 },
    { id: "tpl-ai-15", kind: "template-card", isAi: true, motion: "beat", badge: "AI Pulse", cover: "/assets/cover-nandini-anandh.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "🎶 Beat-Pulse Highlights AI — vibrant rhythm zoom synced with music!", likes: 49, styleId: "memories", track: "festival", tplName: "Beat Pulse AI", slots: [1.4, 1.4, 1.8, 2.0], createdAt: now - H * 30 },
    { id: "tpl-ai-16", kind: "template-card", isAi: true, motion: "zoom", badge: "AI Joy", cover: "/assets/cover-kumari-ashok.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "🎉 Joyful Days AI — Kumari & Ashok family golden spotlight reel!", likes: 57, styleId: "memories", track: "birthday", tplName: "Joyful Days AI", slots: [1.8, 2.0, 2.0, 2.4], createdAt: now - H * 32 },
    { id: "tpl-ai-17", kind: "template-card", isAi: true, motion: "drift", badge: "AI Wish", cover: "/assets/cards/card-birthday.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "🥳 Confetti Burst AI Birthday — joyful balloons & warm champagne glow!", likes: 64, styleId: "birthday", track: "birthday", tplName: "Confetti Burst AI", slots: [1.5, 1.8, 2.0, 2.2], createdAt: now - H * 34 },
    { id: "tpl-ai-18", kind: "template-card", isAi: true, motion: "pan", badge: "AI Story", cover: "/assets/cards/card-welcome.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "🪷 Welcome Home AI — serene golden lotus celebration story reel!", likes: 43, styleId: "festival", track: "carnatic", tplName: "Welcome Lotus AI", slots: [2.0, 2.0, 2.0, 2.5], createdAt: now - H * 36 },
    { id: "tpl-ai-19", kind: "template-card", isAi: true, motion: "glow", badge: "AI Film", cover: "/assets/hero-banner.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "📽️ Vintage Cinema AI — warm golden film grain & smooth slow pan!", likes: 71, styleId: "memories", track: "memories", tplName: "Vintage Cinema AI", slots: [2.0, 2.2, 2.2, 2.5], createdAt: now - H * 38 },
    { id: "tpl-ai-20", kind: "template-card", isAi: true, motion: "beat", badge: "AI Grand", cover: "/assets/cover-all-together.jpg", creatorName: "Family AI Studio", creatorUsername: "familyai", caption: "🏆 Grand Finale AI Montage — showcase every smiling face on the beat!", likes: 108, styleId: "festival", track: "festival", tplName: "Grand Finale AI", slots: [1.5, 1.5, 1.8, 2.2], createdAt: now - H * 40 },
  ].map((x) => ({
    id: x.id,
    kind: x.kind,
    isAi: true,
    aiMotion: x.motion,
    aiBadge: x.badge,
    cover: x.cover,
    creatorName: x.creatorName,
    creatorUsername: x.creatorUsername,
    caption: x.caption,
    likes: x.likes,
    likedBy: [],
    comments: [],
    createdAt: x.createdAt,
    template: {
      name: x.tplName,
      creatorName: x.creatorName,
      musicTrackId: x.track,
      musicName: `${x.tplName} Beat`,
      styleId: x.styleId,
      slots: x.slots,
    },
  }));
})();
