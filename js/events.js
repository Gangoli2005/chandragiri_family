/**
 * Chandragiri Family (చంద్రగిరి కుటుంబం) — Editable Hero Celebration Events
 *
 * Easily add, edit, or remove family celebrations right in the array below!
 *
 * Fields for each entry:
 *   - name:          Celebrant / Couple / Festival name
 *   - eventType:     "birthday" | "anniversary" | "ceremony" | "festival"
 *   - date:          "MM-DD" format (repeats automatically every year!)
 *   - photoUrl:      Photo path (e.g. "assets/family-founders.jpg") or full image URL
 *   - customMessage: Warm message displayed inside the hero banner
 *   - familyId:      (Optional) Matches a family section ID to highlight their card:
 *                    "kalyani-seenu" | "radha-balaji" | "kanaka-subramanyam" |
 *                    "nandini-anandh" | "kumari-ashok" | "venky-kalavathi" | "all-together"
 */
window.CF_EVENTS = [
  // Dec 30 — Special Day
  {
    name: "Chandragiri Family Special Day",
    eventType: "ceremony",
    date: "12-30",
    photoUrl: "assets/family-founders.jpg",
    customMessage: "Celebrating love, unity, and every precious memory of the Chandragiri Family!",
    familyId: "all-together",
  },
  // Sample 1 — Birthday
  {
    name: "Gangoli",
    eventType: "birthday",
    date: "01-11",
    photoUrl: "assets/family-founders.jpg",
    customMessage: "Wishing you endless joy, bright success, and wonderful memories all year long!",
    familyId: "all-together",
  },
  // Sample 2 — Wedding Anniversary
  {
    name: "Radha & Balaji",
    eventType: "anniversary",
    date: "03-03",
    photoUrl: "assets/cover-radha-balaji.jpg",
    customMessage: "Celebrating another beautiful year of love, laughter, and togetherness!",
    familyId: "radha-balaji",
  },
  // Sample 3 — Family Ceremony
  {
    name: "Chandragiri Family Gathering",
    eventType: "ceremony",
    date: "05-25",
    photoUrl: "assets/cover-all-together.jpg",
    customMessage: "Sending heartfelt blessings and warmth to every branch of our family today!",
    familyId: "all-together",
  },
  // Sample 4 — Festival
  {
    name: "Sankranti",
    eventType: "festival",
    date: "01-15",
    photoUrl: "assets/hero-banner.jpg",
    customMessage: "May this harvest festival fill every home with happiness, health, and prosperity!",
    familyId: "all-together",
  },
];
