/**
 * Chandragiri Family (చంద్రగిరి కుటుంబం) — Birthdays, Festivals & Occasions Calendar
 *
 * Add dates below! Whenever today's date (IST / India time) matches any entry,
 * a full-width celebration banner automatically appears at the very top of the website
 * for the entire day.
 *
 * Format:
 *   - Repeat EVERY year: omit `year` (e.g. { month: 1, day: 15, nameTe: "...", nameEn: "..." })
 *   - Specific year only (for moving lunar festivals): add `year: 2027`
 *
 * Tip: Preview any date live by opening the website with ?testDate=YYYY-MM-DD
 */
window.CF_CELEBRATIONS = {
  // 🎂 Family Birthdays (month: 1-12, day: 1-31)
  birthdays: [
    // Example:
    // { month: 5, day: 14, nameTe: "వెంకీ", nameEn: "Venky" },
  ],

  // 🪔 Festivals (add `year` for lunar-calendar festivals whose date changes every year)
  festivals: [
    // Example:
    // { month: 1, day: 14, nameTe: "భోగి", nameEn: "Bhogi" },
    // { month: 1, day: 15, nameTe: "మకర సంక్రాంతి", nameEn: "Makar Sankranti" },
    // { month: 3, day: 19, year: 2026, nameTe: "ఉగాది", nameEn: "Ugadi" },
  ],

  // 🎉 Family Occasions & Anniversaries
  occasions: [
    // Example:
    // { month: 2, day: 18, nameTe: "కల్యాణి - శీను పెళ్లి రోజు", nameEn: "Kalyani & Seenu Wedding Anniversary" },
  ],
};
