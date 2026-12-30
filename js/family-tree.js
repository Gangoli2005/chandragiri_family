/**
 * Chandragiri Family — Roll Call Directory & Interactive Generational Family Tree
 * Preserves 100% of existing family names, branches, birthdays, anniversaries
 * & remembrance entries directly from js/data.js and js/celebrations.js!
 */
(function () {
  "use strict";

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function buildGenealogyBranches() {
    const elders = [
      {
        id: "elder-gunasundaramma",
        group: "elders",
        nameTe: "గుణసుందరమ్మ",
        nameEn: "Gunasundaramma",
        role: "Grandmother • Co-Founder",
        photo: "assets/family-founders.jpg",
        dateLabel: "Family Elder",
        familyId: "all-together",
        note: "Source of warmth, traditions, and endless blessings for every generation.",
      },
      {
        id: "elder-manikyam",
        group: "elders",
        isRootCenter: true,
        nameTe: "మాణిక్యం బాయుడు",
        nameEn: "Manikam Boyudu",
        role: "Grandfather • Family Founder",
        photo: "assets/family-founders.jpg",
        dateLabel: "In Memory: Oct 30",
        month: 10,
        day: 30,
        remembrance: true,
        familyId: "all-together",
        note: "Beloved patriarch and root of the entire Chandragiri Family.",
      },
      {
        id: "elder-gowramma",
        group: "elders",
        nameTe: "గౌరమ్మ",
        nameEn: "Gowramma",
        role: "Grandmother • Co-Founder",
        photo: "assets/family-founders.jpg",
        dateLabel: "Family Elder",
        familyId: "all-together",
        note: "Guiding light whose love keeps our entire family united.",
      },
    ];

    const branches = [
      {
        id: "kalyani-seenu",
        title: "Branch 1",
        annivLabel: "Anniv: Nov 19",
        annivMonth: 11,
        annivDay: 19,
        parents: [
          {
            id: "person-kalyani",
            group: "couples",
            familyId: "kalyani-seenu",
            nameTe: "కళ్యాణి",
            nameEn: "Kalyani",
            role: "Branch 1 • Wife / Mother",
            dateLabel: "Anniv: Nov 19",
            month: 11,
            day: 19,
            note: "Loving heart of the Kalyani & Seenu family.",
          },
          {
            id: "person-seenu",
            group: "couples",
            familyId: "kalyani-seenu",
            nameTe: "శీను",
            nameEn: "Seenu",
            role: "Branch 1 • Husband / Father",
            dateLabel: "Anniv: Nov 19",
            month: 11,
            day: 19,
            note: "Warm pillar of the Kalyani & Seenu family.",
          },
        ],
        children: [
          {
            id: "bday-12-Jayashankar",
            group: "kids",
            familyId: "kalyani-seenu",
            nameTe: "జయశంకర్",
            nameEn: "Jayashankar",
            role: "Son • Kalyani & Seenu",
            dateLabel: "🎂 Oct 20",
            month: 10,
            day: 20,
            note: "Celebrating Jayashankar's birthday every year on Oct 20!",
          },
          {
            id: "bday-16-Ramcharan",
            group: "kids",
            familyId: "kalyani-seenu",
            nameTe: "రామ్చరణ్",
            nameEn: "Ramcharan",
            role: "Son • Kalyani & Seenu",
            dateLabel: "🎂 Nov 14",
            month: 11,
            day: 14,
            note: "Celebrating Ramcharan's birthday every year on Nov 14!",
          },
        ],
      },
      {
        id: "radha-balaji",
        title: "Branch 2",
        annivLabel: "Anniv: Mar 3",
        annivMonth: 3,
        annivDay: 3,
        parents: [
          {
            id: "bday-0-Radhamma",
            group: "couples",
            familyId: "radha-balaji",
            nameTe: "రాధమ్మ",
            nameEn: "Radhamma / Radha",
            role: "Branch 2 • Wife / Mother",
            dateLabel: "🎂 Jan 1 • Anniv Mar 3",
            month: 1,
            day: 1,
            note: "Celebrating Radhamma's birthday on Jan 1 & anniversary on Mar 3!",
          },
          {
            id: "bday-6-Balaji",
            group: "couples",
            familyId: "radha-balaji",
            nameTe: "బాలాజీ",
            nameEn: "Balaji",
            role: "Branch 2 • Husband / Father",
            dateLabel: "🎂 May 15 • Anniv Mar 3",
            month: 5,
            day: 15,
            note: "Celebrating Balaji's birthday on May 15 & anniversary on Mar 3!",
          },
        ],
        children: [
          {
            id: "bday-1-Divyasree",
            group: "kids",
            familyId: "radha-balaji",
            nameTe: "దివ్యశ్రీ",
            nameEn: "Divyasree",
            role: "Daughter • Radha & Balaji",
            dateLabel: "🎂 Jan 8",
            month: 1,
            day: 8,
            note: "Celebrating Divyasree's birthday every year on Jan 8!",
          },
          {
            id: "bday-3-Gangoli",
            group: "kids",
            familyId: "radha-balaji",
            nameTe: "గంగోళి",
            nameEn: "Gangoli",
            role: "Son • Radha & Balaji",
            dateLabel: "🎂 Jan 11",
            month: 1,
            day: 11,
            note: "Celebrating Gangoli's birthday every year on Jan 11!",
          },
        ],
      },
      {
        id: "kanaka-subramanyam",
        title: "Branch 3",
        annivLabel: "Family Branch",
        parents: [
          {
            id: "person-kanaka",
            group: "couples",
            familyId: "kanaka-subramanyam",
            nameTe: "కనక",
            nameEn: "Kanaka",
            role: "Branch 3 • Wife / Mother",
            dateLabel: "Family Member",
            note: "Grace and warmth of the Kanaka & Subramanyam family.",
          },
          {
            id: "person-subramanyam",
            group: "couples",
            familyId: "kanaka-subramanyam",
            nameTe: "సుబ్రహ్మణ్యం",
            nameEn: "Subramanyam",
            role: "Branch 3 • Husband / Father",
            dateLabel: "Family Member",
            note: "Strength and blessings of the Kanaka & Subramanyam family.",
          },
        ],
        children: [
          {
            id: "bday-17-Yashwanth",
            group: "kids",
            familyId: "kanaka-subramanyam",
            nameTe: "యశ్వంత్",
            nameEn: "Yaswanth",
            role: "Son • Kanaka & Subramanyam",
            dateLabel: "🎂 Dec 23",
            month: 12,
            day: 23,
            note: "Celebrating Yaswanth's birthday every year on Dec 23!",
          },
          {
            id: "bday-4-Rakshitha",
            group: "kids",
            familyId: "kanaka-subramanyam",
            nameTe: "రక్షిత",
            nameEn: "Rakshitha",
            role: "Daughter • Kanaka & Subramanyam",
            dateLabel: "🎂 Jan 24",
            month: 1,
            day: 24,
            note: "Celebrating Rakshitha's birthday every year on Jan 24!",
          },
        ],
      },
      {
        id: "venky-kalavathi",
        title: "Branch 4",
        annivLabel: "Anniv: Oct 22",
        annivMonth: 10,
        annivDay: 22,
        parents: [
          {
            id: "bday-9-Venkatesh",
            group: "couples",
            familyId: "venky-kalavathi",
            nameTe: "వెంకటేష్",
            nameEn: "Venkatesh",
            role: "Branch 4 • Husband / Father",
            dateLabel: "🎂 Jun 14 • Anniv Oct 22",
            month: 6,
            day: 14,
            note: "Celebrating Venkatesh's birthday on Jun 14 & anniversary on Oct 22!",
          },
          {
            id: "bday-14-Kalavathi",
            group: "couples",
            familyId: "venky-kalavathi",
            nameTe: "కళావతి",
            nameEn: "Kalavathi",
            role: "Branch 4 • Wife / Mother",
            dateLabel: "🎂 Oct 29 • Anniv Oct 22",
            month: 10,
            day: 29,
            note: "Celebrating Kalavathi's birthday on Oct 29 & anniversary on Oct 22!",
          },
        ],
        children: [
          {
            id: "bday-11-Puneeth",
            group: "kids",
            familyId: "venky-kalavathi",
            nameTe: "పునీత్",
            nameEn: "Puneeth",
            role: "Son • Venkatesh & Kalavathi",
            dateLabel: "🎂 Aug 13",
            month: 8,
            day: 13,
            note: "Celebrating Puneeth's birthday every year on Aug 13!",
          },
          {
            id: "bday-5-Mahi",
            group: "kids",
            familyId: "venky-kalavathi",
            nameTe: "మహి",
            nameEn: "Mahi",
            role: "Child • Venkatesh & Kalavathi",
            dateLabel: "🎂 Feb 6",
            month: 2,
            day: 6,
            note: "Celebrating Mahi's birthday every year on Feb 6!",
          },
        ],
      },
      {
        id: "nandini-anandh",
        title: "Branch 5",
        annivLabel: "Anniv: May 31",
        annivMonth: 5,
        annivDay: 31,
        parents: [
          {
            id: "person-nandhini",
            group: "couples",
            familyId: "nandini-anandh",
            nameTe: "నందిని",
            nameEn: "Nandhini",
            role: "Branch 5 • Wife / Mother",
            dateLabel: "Anniv: May 31",
            month: 5,
            day: 31,
            note: "Loving heart of the Nandhini & Anandh family.",
          },
          {
            id: "person-anandh",
            group: "couples",
            familyId: "nandini-anandh",
            nameTe: "ఆనంద్",
            nameEn: "Anandh",
            role: "Branch 5 • Husband / Father",
            dateLabel: "Anniv: May 31",
            month: 5,
            day: 31,
            note: "Joyful pillar of the Nandhini & Anandh family.",
          },
        ],
        children: [
          {
            id: "bday-10-Dhanush",
            group: "kids",
            familyId: "nandini-anandh",
            nameTe: "ధనుష్",
            nameEn: "Dhanush",
            role: "Son • Nandhini & Anandh",
            dateLabel: "🎂 Jun 24",
            month: 6,
            day: 24,
            note: "Celebrating Dhanush's birthday every year on Jun 24!",
          },
          {
            id: "bday-2-Madhav",
            group: "kids",
            familyId: "nandini-anandh",
            nameTe: "మాధవ్",
            nameEn: "Madhav",
            role: "Son • Nandhini & Anandh",
            dateLabel: "🎂 Jan 9",
            month: 1,
            day: 9,
            note: "Celebrating Madhav's birthday every year on Jan 9!",
          },
        ],
      },
      {
        id: "kumari-ashok",
        title: "Branch 6",
        annivLabel: "Anniv: Jul 15",
        annivMonth: 7,
        annivDay: 15,
        parents: [
          {
            id: "bday-7-Kumari",
            group: "couples",
            familyId: "kumari-ashok",
            nameTe: "కుమారి",
            nameEn: "Kumari",
            role: "Branch 6 • Wife / Mother",
            dateLabel: "🎂 May 19 • Anniv Jul 15",
            month: 5,
            day: 19,
            note: "Celebrating Kumari's birthday on May 19 & anniversary on Jul 15!",
          },
          {
            id: "bday-15-Ashok",
            group: "couples",
            familyId: "kumari-ashok",
            nameTe: "అశోక్",
            nameEn: "Ashok",
            role: "Branch 6 • Husband / Father",
            dateLabel: "🎂 Nov 14 • Anniv Jul 15",
            month: 11,
            day: 14,
            note: "Celebrating Ashok's birthday on Nov 14 & anniversary on Jul 15!",
          },
        ],
        children: [
          {
            id: "bday-8-Yuvan",
            group: "kids",
            familyId: "kumari-ashok",
            nameTe: "యువన్",
            nameEn: "Yuvan",
            role: "Son • Kumari & Ashok",
            dateLabel: "🎂 May 27",
            month: 5,
            day: 27,
            note: "Celebrating Yuvan's birthday every year on May 27!",
          },
          {
            id: "bday-13-Kowshal",
            group: "kids",
            familyId: "kumari-ashok",
            nameTe: "కౌశల్",
            nameEn: "Koushal",
            role: "Son • Kumari & Ashok",
            dateLabel: "🎂 Oct 22",
            month: 10,
            day: 22,
            note: "Celebrating Koushal's birthday every year on Oct 22!",
          },
        ],
      },
    ];

    const allIndividuals = [
      ...elders,
      ...branches.flatMap((b) => [...b.parents, ...b.children]),
    ];

    return { elders, branches, allIndividuals };
  }

  function daysUntil(month, day) {
    if (!month || !day) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let next = new Date(now.getFullYear(), month - 1, day);
    if (next < today) next = new Date(now.getFullYear() + 1, month - 1, day);
    return Math.round((next - today) / (1000 * 60 * 60 * 24));
  }

  function initials(name) {
    return String(name || "CF")
      .split(/[\s&-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("");
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getMemberPhoto(m) {
    if (window.CF_MEMBER_PHOTOS) {
      return window.CF_MEMBER_PHOTOS.getPhoto(m.id, m.photo || "");
    }
    return m.photo || "";
  }

  function shortRoleTag(m) {
    if (m.remembrance) return "🕯️ Elder • Memory";
    if (m.group === "elders") return "🙏 Elder";
    if (m.group === "couples") return "💍 Couple";
    return m.dateLabel || "🎂 Youth";
  }

  function compactCardHtml(m) {
    const pic = getMemberPhoto(m);
    const cls = m.remembrance
      ? "cf-mini-card is-rem"
      : m.group === "elders"
      ? "cf-mini-card is-elder"
      : m.group === "couples"
      ? "cf-mini-card is-couple"
      : "cf-mini-card";

    return `
      <article class="${cls}" data-member-id="${escapeHtml(m.id)}" tabindex="0" role="button">
        <span class="cf-mini-avatar-wrap" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo">
          ${
            pic
              ? `<img class="cf-mini-avatar" src="${escapeHtml(pic)}" alt="${escapeHtml(m.nameEn)}" loading="lazy" />`
              : `<span class="cf-mini-avatar cf-mini-initials">${escapeHtml(initials(m.nameEn))}</span>`
          }
          <button type="button" class="cf-mini-cam" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" aria-label="Upload photo for ${escapeHtml(m.nameEn)}" title="Add / Change Photo">📷</button>
        </span>
        <div class="cf-mini-info">
          <strong class="cf-mini-te">${escapeHtml(m.nameTe)}</strong>
          <span class="cf-mini-en">${escapeHtml(m.nameEn)}</span>
          <span class="cf-mini-tag">${escapeHtml(shortRoleTag(m))}</span>
        </div>
      </article>`;
  }

  function renderRollCall(data) {
    const el = document.getElementById("familyRollCall");
    if (!el) return;

    el.innerHTML = `
      <div class="cf-rollcall-group">
        <div class="cf-rollcall-label">🙏 Elders (${data.elders.length})</div>
        <div class="cf-mini-grid">${data.elders.map(compactCardHtml).join("")}</div>
      </div>
      <div class="cf-rollcall-group">
        <div class="cf-rollcall-label">💍 Couples &amp; Branches (${data.couples.length})</div>
        <div class="cf-mini-grid">${data.couples.map(compactCardHtml).join("")}</div>
      </div>
      <div class="cf-rollcall-group">
        <div class="cf-rollcall-label">🎂 All Family Members (${data.kids.length})</div>
        <div class="cf-mini-grid">${data.kids.map(compactCardHtml).join("")}</div>
      </div>
    `;
  }

  function cardHtml(m) {
    return compactCardHtml(m);
  }

  function renderHomeHighlights(data) {
    const box = document.getElementById("familyHighlightsStrip");
    if (!box) return;

    const nextBday = data.kids
      .map((m) => ({ ...m, d: daysUntil(m.month, m.day) }))
      .sort((a, b) => a.d - b.d)[0];

    // Also keep the spotlight Elder card highlighting Manikam Boyudu (index 1 in elders array)
    const elderSpot = data.elders.find((e) => e.isRootCenter) || data.elders[0];

    const nextCouple = data.couples
      .filter((m) => m.month && m.day)
      .map((m) => ({ ...m, d: daysUntil(m.month, m.day) }))
      .sort((a, b) => a.d - b.d)[0] || data.couples[0];

    const spotCard = (m, theme, badgeText, actionHtml) => {
      if (!m) return "";
      const pic = getMemberPhoto(m);
      return `
        <article class="cf-spot-card cf-spot-card--${theme}" data-member-id="${escapeHtml(m.id)}" tabindex="0" role="button">
          <span class="cf-spot-avatar-wrap" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo">
            ${
              pic
                ? `<img class="cf-spot-avatar" src="${escapeHtml(pic)}" alt="${escapeHtml(m.nameEn)}" loading="lazy" />`
                : `<span class="cf-spot-avatar cf-spot-initials">${escapeHtml(initials(m.nameEn))}</span>`
            }
            <button type="button" class="cf-mini-cam cf-spot-cam" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo">📷</button>
          </span>
          <div class="cf-spot-info">
            <span class="cf-spot-badge">${escapeHtml(badgeText)}</span>
            <h4>${escapeHtml(m.nameTe)}</h4>
            <span class="cf-spot-en">${escapeHtml(m.nameEn)}</span>
            ${actionHtml}
          </div>
        </article>`;
    };

    box.innerHTML = `
      <div class="cf-spot-row">
        ${
          nextBday
            ? spotCard(
                nextBday,
                "birthday",
                nextBday.d === 0 ? "🎂 Birthday Today!" : `🎂 Next Birthday • In ${nextBday.d}d`,
                `<button type="button" class="cf-spot-link" data-send-wish="${escapeHtml(nextBday.id)}">💬 Send Wish →</button>`
              )
            : ""
        }
        ${
          elderSpot
            ? spotCard(
                elderSpot,
                "elder",
                "🙏 Elders & Founders",
                `<a class="cf-spot-link" href="#familyTreeSection" onclick="event.stopPropagation();">View Family →</a>`
              )
            : ""
        }
        ${
          nextCouple
            ? spotCard(
                nextCouple,
                "couple",
                nextCouple.d === 0 ? "💍 Anniversary Today!" : `💍 ${nextCouple.dateLabel}`,
                `<button type="button" class="cf-spot-link" data-send-wish="${escapeHtml(nextCouple.id)}">💬 Send Wish →</button>`
              )
            : ""
        }
      </div>
    `;
  }

  function treeNodeHtml(m, sizeCls = "") {
    const pic = getMemberPhoto(m);
    const nodeCls = [
      "cf-gt-node",
      sizeCls,
      m.remembrance ? "is-rem" : "",
      m.group === "elders" ? "is-elder" : "",
      m.group === "couples" ? "is-parent" : "",
    ]
      .filter(Boolean)
      .join(" ");

    return `
      <div class="${nodeCls}" data-member-id="${escapeHtml(m.id)}" tabindex="0" role="button" aria-label="${escapeHtml(m.nameEn)}">
        <span class="cf-gt-circle-wrap" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo">
          ${
            pic
              ? `<img class="cf-gt-circle" src="${escapeHtml(pic)}" alt="${escapeHtml(m.nameEn)}" loading="lazy" />`
              : `<span class="cf-gt-circle cf-gt-initials">${escapeHtml(initials(m.nameEn))}</span>`
          }
          <button type="button" class="cf-gt-cam" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" aria-label="Add or change photo for ${escapeHtml(m.nameEn)}" title="Add / Change Photo">📷</button>
        </span>
        <strong class="cf-gt-te">${escapeHtml(m.nameTe)}</strong>
        <span class="cf-gt-en">${escapeHtml(m.nameEn)}</span>
      </div>`;
  }

  function branchTreeHtml(b) {
    const [p1, p2] = b.parents;
    const [c1, c2] = b.children;
    return `
      <div class="cf-gt-branch">
        <div class="cf-gt-branch-stem" aria-hidden="true"></div>
        <div class="cf-gt-branch-card">
          <div class="cf-gt-couple-row">
            ${treeNodeHtml(p1, "is-couple-node")}
            <div class="cf-gt-marriage-t" aria-hidden="true">
              <span class="cf-gt-marriage-bar"></span>
              <span class="cf-gt-marriage-drop"></span>
            </div>
            ${treeNodeHtml(p2, "is-couple-node")}
          </div>
          <div class="cf-gt-children-row">
            <div class="cf-gt-child-slot">${treeNodeHtml(c1, "is-child-node")}</div>
            <div class="cf-gt-child-slot">${treeNodeHtml(c2, "is-child-node")}</div>
          </div>
        </div>
      </div>`;
  }

  function renderAppFamilyCards(treeData) {
    let wrap = document.getElementById("cfAppFamilyCards");
    const treeSection = document.getElementById("familyTreeSection");
    if (!treeSection) return;
    if (!wrap) {
      wrap = document.createElement("section");
      wrap.id = "cfAppFamilyCards";
      wrap.className = "cf-app-fam-section";
      wrap.setAttribute("aria-label", "Family Members by Generation");
      treeSection.insertAdjacentElement("afterend", wrap);
    }

    const eldersHtml = treeData.elders
      .map((m) => {
        const pic = getMemberPhoto(m);
        return `
        <article class="cf-af-elder-card" data-member-id="${escapeHtml(m.id)}">
          <span class="cf-mini-avatar-wrap" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}">
            ${
              pic
                ? `<img class="cf-af-elder-pic" src="${escapeHtml(pic)}" alt="${escapeHtml(m.nameEn)}" loading="lazy" />`
                : `<span class="cf-af-elder-pic cf-gt-initials">${escapeHtml(initials(m.nameEn))}</span>`
            }
            <button type="button" class="cf-gt-cam" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}">📷</button>
          </span>
          <div class="cf-af-elder-info">
            <span class="cf-af-badge">${m.remembrance ? "🕯️ In Loving Memory" : "🙏 Family Blessing"}</span>
            <h4>${escapeHtml(m.nameTe)}</h4>
            <p>${escapeHtml(m.nameEn)}</p>
          </div>
        </article>`;
      })
      .join("");

    const couplesHtml = treeData.branches
      .map((b) => {
        const [p1, p2] = b.parents;
        const pic1 = getMemberPhoto(p1);
        const pic2 = getMemberPhoto(p2);
        return `
        <article class="cf-af-couple-card">
          <div class="cf-af-duo-row">
            <span class="cf-af-duo-person" data-member-id="${escapeHtml(p1.id)}">
              ${pic1 ? `<img class="cf-af-duo-pic" src="${escapeHtml(pic1)}" alt="${escapeHtml(p1.nameEn)}" loading="lazy" />` : `<span class="cf-af-duo-pic cf-gt-initials">${escapeHtml(initials(p1.nameEn))}</span>`}
              <small>${escapeHtml(p1.nameTe)}</small>
            </span>
            <span class="cf-af-heart" aria-hidden="true">❤️</span>
            <span class="cf-af-duo-person" data-member-id="${escapeHtml(p2.id)}">
              ${pic2 ? `<img class="cf-af-duo-pic" src="${escapeHtml(pic2)}" alt="${escapeHtml(p2.nameEn)}" loading="lazy" />` : `<span class="cf-af-duo-pic cf-gt-initials">${escapeHtml(initials(p2.nameEn))}</span>`}
              <small>${escapeHtml(p2.nameTe)}</small>
            </span>
          </div>
          <div class="cf-af-couple-title">${escapeHtml(p1.nameEn)} &amp; ${escapeHtml(p2.nameEn)}</div>
          <div class="cf-af-kids-pills">
            ${b.children
              .map(
                (c) => `<button type="button" class="cf-af-kid-pill" data-member-id="${escapeHtml(c.id)}">${escapeHtml(c.nameTe)} (${escapeHtml(c.nameEn)})</button>`
              )
              .join("")}
          </div>
        </article>`;
      })
      .join("");

    const kidsHtml = treeData.branches
      .flatMap((b) => b.children)
      .map((c, i) => {
        const pic = getMemberPhoto(c);
        const accentCls = i % 2 === 0 ? "is-emerald" : "is-coral";
        return `
        <article class="cf-af-kid-tile">
          <div class="cf-af-kid-photo-wrap" data-member-id="${escapeHtml(c.id)}">
            ${pic ? `<img class="cf-af-kid-photo" src="${escapeHtml(pic)}" alt="${escapeHtml(c.nameEn)}" loading="lazy" />` : `<div class="cf-af-kid-photo cf-af-kid-initials">${escapeHtml(initials(c.nameEn))}</div>`}
            <button type="button" class="cf-gt-cam" data-upload-member="${escapeHtml(c.id)}" data-upload-name="${escapeHtml(c.nameEn)}">📷</button>
          </div>
          <span class="cf-af-kid-tag ${accentCls}">${escapeHtml(c.dateLabel)}</span>
          <h4>${escapeHtml(c.nameTe)}</h4>
          <span class="cf-af-kid-en">${escapeHtml(c.nameEn)}</span>
          <div class="cf-af-kid-btns">
            <button type="button" class="cf-af-btn" data-member-id="${escapeHtml(c.id)}">View</button>
            <button type="button" class="cf-af-btn cf-af-btn--wish" data-send-wish="${escapeHtml(c.id)}">Wish</button>
          </div>
        </article>`;
      })
      .join("");

    wrap.innerHTML = `
      <div class="cf-af-block">
        <h3 class="cf-af-heading">🙏 Royal Elders &amp; Founders</h3>
        <div class="cf-af-elders-list">${eldersHtml}</div>
      </div>
      <div class="cf-af-block">
        <h3 class="cf-af-heading">💍 Our 6 Family Couples</h3>
        <div class="cf-af-couples-list">${couplesHtml}</div>
      </div>
      <div class="cf-af-block">
        <h3 class="cf-af-heading">🎂 Children &amp; Youth</h3>
        <div class="cf-af-kids-grid">${kidsHtml}</div>
      </div>
    `;
  }

  function initTree() {
    const treeData = buildGenealogyBranches();
    const data = {
      elders: treeData.elders,
      couples: treeData.branches.flatMap((b) => b.parents),
      kids: treeData.branches.flatMap((b) => b.children),
      all: treeData.allIndividuals,
      branches: treeData.branches,
    };

    renderHomeHighlights(data);
    renderRollCall(data);
    renderAppFamilyCards(treeData);

    const treeContainer = document.getElementById("familyTreeContainer");
    const searchInput = document.getElementById("familyTreeSearch");
    const modal = document.getElementById("memberDetailModal");
    if (!treeContainer) return;

    let activeFilter = "all";
    let fullTreeMode = false;
    let treeZoom = 1;

    function renderTree() {
      const q = ((searchInput && searchInput.value) || "").trim().toLowerCase();
      const match = (m) => {
        if (!q) return true;
        return `${m.nameTe} ${m.nameEn} ${m.role} ${m.dateLabel}`.toLowerCase().includes(q);
      };

      // Default "All" view with no search -> Classic Connected 3-Generation Genealogy Tree!
      if (activeFilter === "all" && !q) {
        const rootHtml = `
          <div class="cf-gt-root-wrap">
            <h3 class="cf-gt-diagram-title">FAMILY TREE</h3>
            <span class="cf-gt-diagram-sub">చంద్రగిరి కుటుంబం</span>
            <div class="cf-gt-elders-row">
              ${treeNodeHtml(data.elders[0], "is-elder-node")}
              <div class="cf-gt-elder-link" aria-hidden="true"></div>
              ${treeNodeHtml(data.elders[1], "is-root-center")}
              <div class="cf-gt-elder-link" aria-hidden="true"></div>
              ${treeNodeHtml(data.elders[2], "is-elder-node")}
            </div>
            <div class="cf-gt-trunk" aria-hidden="true"></div>
          </div>`;

        const controlsHtml = `
          <div class="cf-gt-toolbar">
            <button type="button" class="cf-gt-tool-btn ${fullTreeMode ? "active" : ""}" id="cfToggleFullTreeBtn">
              ${fullTreeMode ? "📐 Fit to Screen" : "🔍 View Full Tree"}
            </button>
            ${
              fullTreeMode
                ? `<div class="cf-gt-zoom-group">
                    <button type="button" class="cf-gt-zoom-btn" id="cfZoomOutBtn" aria-label="Zoom out">−</button>
                    <span id="cfZoomLabel">${Math.round(treeZoom * 100)}%</span>
                    <button type="button" class="cf-gt-zoom-btn" id="cfZoomInBtn" aria-label="Zoom in">+</button>
                    <button type="button" class="cf-gt-zoom-btn" id="cfZoomResetBtn" title="Fit to Screen" aria-label="Reset zoom">↺</button>
                  </div>`
                : ""
            }
          </div>`;

        const branchesHtml = `
          <div class="cf-gt-branches-wrap ${fullTreeMode ? "is-panoramic" : "is-grid"}">
            <div class="cf-gt-branches-bar" aria-hidden="true"></div>
            <div class="cf-gt-branches-inner" style="${fullTreeMode ? `transform:scale(${treeZoom});transform-origin:top center;` : ""}">
              ${data.branches.map(branchTreeHtml).join("")}
            </div>
          </div>`;

        treeContainer.innerHTML = controlsHtml + `<div class="cf-gt-scroll ${fullTreeMode ? "is-panoramic" : ""}">${rootHtml}${branchesHtml}</div>`;

        const toggleBtn = document.getElementById("cfToggleFullTreeBtn");
        if (toggleBtn) {
          toggleBtn.addEventListener("click", () => {
            fullTreeMode = !fullTreeMode;
            treeZoom = fullTreeMode && window.innerWidth < 900 ? 0.68 : 1;
            renderTree();
          });
        }
        const zOut = document.getElementById("cfZoomOutBtn");
        const zIn = document.getElementById("cfZoomInBtn");
        const zReset = document.getElementById("cfZoomResetBtn");
        if (zOut) zOut.addEventListener("click", () => { treeZoom = Math.max(0.45, Number((treeZoom - 0.12).toFixed(2))); renderTree(); });
        if (zIn) zIn.addEventListener("click", () => { treeZoom = Math.min(1.25, Number((treeZoom + 0.12).toFixed(2))); renderTree(); });
        if (zReset) zReset.addEventListener("click", () => { fullTreeMode = false; treeZoom = 1; renderTree(); });
        return;
      }

      if (activeFilter === "upcoming") {
        const up = data.all
          .filter((m) => m.month && m.day && !m.remembrance && match(m))
          .map((m) => ({ ...m, d: daysUntil(m.month, m.day) }))
          .sort((a, b) => a.d - b.d);
        treeContainer.innerHTML = up.length
          ? `<div class="cf-mini-grid">${up.map(cardHtml).join("")}</div>`
          : `<p style="text-align:center;color:#64748b;">No matching upcoming birthdays or anniversaries.</p>`;
        return;
      }

      const showE = activeFilter === "all" || activeFilter === "elders";
      const showC = activeFilter === "all" || activeFilter === "couples";
      const showK = activeFilter === "all" || activeFilter === "kids";

      const eList = showE ? data.elders.filter(match) : [];
      const cList = showC ? data.couples.filter(match) : [];
      const kList = showK ? data.kids.filter(match) : [];

      let html = "";
      if (eList.length) {
        html += `<div class="cf-gen-tier"><span class="cf-gen-tier-label">🙏 Elders / Grandparents</span><div class="cf-mini-grid">${eList.map(cardHtml).join("")}</div></div>`;
      }
      if (cList.length) {
        html += `<div class="cf-gen-tier"><span class="cf-gen-tier-label">💍 Parents / Couples</span><div class="cf-mini-grid">${cList.map(cardHtml).join("")}</div></div>`;
      }
      if (kList.length) {
        html += `<div class="cf-gen-tier"><span class="cf-gen-tier-label">🎂 Children &amp; Youth (${kList.length})</span><div class="cf-mini-grid">${kList.map(cardHtml).join("")}</div></div>`;
      }
      treeContainer.innerHTML = html || `<p style="text-align:center;color:#64748b;">No family members found matching "${escapeHtml(q)}".</p>`;
    }

    function openMemberModal(id) {
      const m = data.all.find((x) => x.id === id);
      if (!m || !modal) return;
      const days = m.month && m.day ? daysUntil(m.month, m.day) : null;
      const cdText = m.remembrance
        ? `🕯️ In Loving Memory — ${MONTHS[m.month - 1]} ${m.day}`
        : days === 0
        ? "🎉 Today is the Special Day!"
        : days !== null
        ? `⏳ In ${days} day(s) — ${m.dateLabel}`
        : m.dateLabel;

      document.getElementById("memberModalBody").innerHTML = `
        <span class="cf-avatar-editable" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo" style="margin:0 auto 10px;">
          ${
            getMemberPhoto(m)
              ? `<img class="cf-member-photo" style="width:98px;height:98px;display:block;" src="${escapeHtml(getMemberPhoto(m))}" alt="${escapeHtml(m.nameEn)}" />`
              : `<div class="cf-member-initials" style="width:98px;height:98px;font-size:1.8rem;">${escapeHtml(initials(m.nameEn))}</div>`
          }
          <button type="button" class="cf-cam-badge" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo">📷</button>
        </span>
        <h3 style="margin:0;color:#1e293b;font-family:'Noto Sans Telugu','Poppins',sans-serif;">${escapeHtml(m.nameTe)}</h3>
        <p style="margin:2px 0 6px;color:#7c2d12;font-weight:700;">${escapeHtml(m.nameEn)}</p>
        <p style="margin:0;font-size:0.84rem;color:#64748b;">${escapeHtml(m.role)}</p>
        <div class="cf-mm-countdown">${escapeHtml(cdText)}</div>
        ${m.note ? `<p style="margin:0 0 16px;font-size:0.86rem;color:#475569;">${escapeHtml(m.note)}</p>` : ""}
        <div class="cf-mm-actions">
          ${
            m.remembrance
              ? ""
              : `<button type="button" class="btn btn-gold btn-sm" id="mmSendWishBtn">💬 WhatsApp / SMS Wish</button>
                 <a class="btn btn-outline btn-sm" href="cards.html">🎉 Greeting Card</a>`
          }
          <button type="button" class="btn btn-primary btn-sm" id="mmOpenPhotosBtn" data-fam="${escapeHtml(m.familyId || "all-together")}">📸 View Photos</button>
        </div>
      `;
      modal.hidden = false;

      const wb = document.getElementById("mmSendWishBtn");
      if (wb) {
        wb.addEventListener("click", () => {
          if (window.CF_WISH_SENDER) {
            window.CF_WISH_SENDER.open({
              memberId: m.id,
              name: m.nameEn,
              nameTe: m.nameTe,
              type: m.group === "couples" ? "anniversary" : m.group === "kids" ? "birthday" : "custom",
            });
          } else {
            window.location.href = "cards.html";
          }
        });
      }

      const pb = document.getElementById("mmOpenPhotosBtn");
      if (pb) {
        pb.addEventListener("click", () => {
          modal.hidden = true;
          const famId = pb.getAttribute("data-fam");
          const btn = document.querySelector(`[data-open-family="${famId}"]`);
          if (btn) btn.click();
        });
      }
    }

    document.addEventListener("click", (e) => {
      const uploadTrigger = e.target.closest("[data-upload-member]");
      if (uploadTrigger && window.CF_MEMBER_PHOTOS) {
        e.stopPropagation();
        e.preventDefault();
        window.CF_MEMBER_PHOTOS.openPhotoUploader(
          uploadTrigger.getAttribute("data-upload-member"),
          uploadTrigger.getAttribute("data-upload-name")
        );
        return;
      }
      const wishBtn = e.target.closest("[data-send-wish]");
      if (wishBtn) {
        e.stopPropagation();
        const m = data.all.find((x) => x.id === wishBtn.getAttribute("data-send-wish"));
        if (m && window.CF_WISH_SENDER) {
          window.CF_WISH_SENDER.open({
            memberId: m.id,
            name: m.nameEn,
            nameTe: m.nameTe,
            type: m.group === "couples" ? "anniversary" : m.group === "kids" ? "birthday" : "custom",
          });
        } else {
          window.location.href = "cards.html";
        }
        return;
      }
      const quickPhotos = e.target.closest("[data-quick-photos]");
      if (quickPhotos) {
        e.stopPropagation();
        const famId = quickPhotos.getAttribute("data-quick-photos");
        const btn = document.querySelector(`[data-open-family="${famId}"]`);
        if (btn) btn.click();
        return;
      }
      if (e.target.closest(".cf-mc-btn")) return;
      const target = e.target.closest("[data-member-id]");
      if (target) {
        openMemberModal(target.getAttribute("data-member-id"));
        return;
      }
      const fp = e.target.closest(".cf-fpill");
      if (fp) {
        activeFilter = fp.getAttribute("data-tfilter");
        document.querySelectorAll(".cf-fpill").forEach((b) => b.classList.toggle("active", b === fp));
        renderTree();
      }
    });

    if (searchInput) searchInput.addEventListener("input", renderTree);
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal || e.target.closest("#closeMemberModalBtn")) {
          modal.hidden = true;
        }
      });
    }

    // Shared mobile menu toggle
    document.querySelectorAll("[data-cf-menu-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nav = document.getElementById(btn.getAttribute("data-cf-menu-toggle"));
        if (nav) nav.classList.toggle("is-open");
      });
    });

    // Add Owner Backup / Export Family Photos Helper at bottom of Family Section
    if (!document.getElementById("cfPhotoBackupBar")) {
      const bar = document.createElement("div");
      bar.id = "cfPhotoBackupBar";
      bar.className = "cf-photo-backup-bar";
      bar.innerHTML = `
        <div>
          <strong>☁️ Cross-Device Family Portrait Sync &amp; Backup</strong>
          <small id="cfPortraitSyncStatus">Checking cloud sync...</small>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" id="cfSyncNowBtn">☁️ Sync Now</button>
          <button type="button" class="btn btn-gold btn-sm" id="cfExportPhotosBtn">💾 Export Photos (.json)</button>
          <input type="file" id="cfImportPhotosInput" accept="application/json,.json" hidden />
          <button type="button" class="btn btn-outline btn-sm" id="cfImportPhotosBtn">📂 Import Backup</button>
        </div>
      `;
      treeContainer.parentNode.appendChild(bar);
      bar.querySelector("#cfSyncNowBtn").addEventListener("click", () => {
        if (window.CF_MEMBER_PHOTOS) window.CF_MEMBER_PHOTOS.syncWithCloud(false);
      });
      bar.querySelector("#cfExportPhotosBtn").addEventListener("click", () => {
        if (window.CF_MEMBER_PHOTOS) window.CF_MEMBER_PHOTOS.exportJson();
      });
      bar.querySelector("#cfImportPhotosBtn").addEventListener("click", () => {
        bar.querySelector("#cfImportPhotosInput").click();
      });
      bar.querySelector("#cfImportPhotosInput").addEventListener("change", (ev) => {
        const f = ev.target.files && ev.target.files[0];
        ev.target.value = "";
        if (f && window.CF_MEMBER_PHOTOS) window.CF_MEMBER_PHOTOS.importJsonFile(f);
      });
    }

    // Re-render ALL views immediately when ANY member uploads/changes/removes their photo!
    if (window.CF_MEMBER_PHOTOS) {
      window.CF_MEMBER_PHOTOS.onChange(() => {
        renderHomeHighlights(data);
        renderRollCall(data);
        renderAppFamilyCards(treeData);
        renderTree();
      });
    }

    renderTree();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTree);
  } else {
    initTree();
  }
})();
