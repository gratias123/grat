"use strict";
window.GL_RES = {
  colors: [
    ["Or luxe", "#D4AF37"],
    ["Noir encre", "#0B0D11"],
    ["Blanc pur", "#FFFFFF"],
    ["Bleu Studio", "#1455FF"],
    ["Rouge promo", "#DC2626"],
    ["Vert WhatsApp", "#16A34A"],
    ["Terracotta", "#C2410C"],
    ["Bordeaux", "#7F1D1D"]
  ],

  // Clean, high-craft vector elements ready to recolor & export as transparent PNG (1200px) or SVG
  vectors: [
    // --- BADGES & SCEAUX ---
    {
      id: "seal-premium",
      cat: "Badges & sceaux",
      name: "Sceau étoilé premium",
      svg: '<path d="M50 6l7.5 8.2 11-1.7 3.8 10.5 10.5 3.8-1.7 11L89.3 45l-5.2 9.8 5.2 9.8-8.2 7.2 1.7 11-10.5 3.8-3.8 10.5-11-1.7L50 103.6l-7.5-8.2-11 1.7-3.8-10.5-10.5-3.8 1.7-11L10.7 64.6l5.2-9.8-5.2-9.8 8.2-7.2-1.7-11 10.5-3.8 3.8-10.5 11 1.7L50 6Z" fill="CURRENT" transform="translate(0,-4.8) scale(1)"/><circle cx="50" cy="50" r="28" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="2.5"/><path d="M50 32l4.7 9.6 10.6 1.5-7.6 7.5 1.8 10.5L50 56.1l-9.5 5 1.8-10.5-7.6-7.5 10.6-1.5L50 32Z" fill="rgba(255,255,255,0.88)"/>'
    },
    {
      id: "badge-promo",
      cat: "Badges & sceaux",
      name: "Étoile promo flash",
      svg: '<path d="M50 4l9.2 14.5 17-3.8-2.5 17L91 40l-12.6 11.4L84 68l-17.2 1.2L60.2 85 50 72.5 39.8 85l-6.6-15.8L16 68l5.6-16.6L9 40l17.3-8.3-2.5-17 17 3.8L50 4Z" fill="CURRENT"/><circle cx="50" cy="48" r="23" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2.5" stroke-dasharray="4 3"/>'
    },
    {
      id: "badge-laurel",
      cat: "Badges & sceaux",
      name: "Couronne de laurier",
      svg: '<g fill="CURRENT"><path d="M50 86c-12-2-23-9-30-20-7-11-9-25-5-38l4 1c-3 12-1 24 5 34 6 10 16 16 26 18v5Z" opacity="0.5"/><path d="M50 86c12-2 23-9 30-20 7-11 9-25 5-38l-4 1c3 12 1 24-5 34-6 10-16 16-26 18v5Z" opacity="0.5"/><ellipse cx="18" cy="36" rx="8" ry="3.8" transform="rotate(28 18 36)"/><ellipse cx="29" cy="32" rx="7.5" ry="3.5" transform="rotate(-38 29 32)"/><ellipse cx="15" cy="49" rx="8.2" ry="3.8" transform="rotate(10 15 49)"/><ellipse cx="26" cy="47" rx="7.8" ry="3.6" transform="rotate(-24 26 47)"/><ellipse cx="17" cy="62" rx="8.2" ry="3.8" transform="rotate(-18 17 62)"/><ellipse cx="28" cy="60" rx="7.8" ry="3.6" transform="rotate(-48 28 60)"/><ellipse cx="25" cy="74" rx="8.2" ry="3.8" transform="rotate(-38 25 74)"/><ellipse cx="36" cy="70" rx="7.8" ry="3.6" transform="rotate(-68 36 70)"/><ellipse cx="24" cy="24" rx="7.5" ry="3.4" transform="rotate(52 24 24)"/><ellipse cx="35" cy="22" rx="7.2" ry="3.3" transform="rotate(-12 35 22)"/><ellipse cx="82" cy="36" rx="8" ry="3.8" transform="rotate(-28 82 36)"/><ellipse cx="71" cy="32" rx="7.5" ry="3.5" transform="rotate(38 71 32)"/><ellipse cx="85" cy="49" rx="8.2" ry="3.8" transform="rotate(-10 85 49)"/><ellipse cx="74" cy="47" rx="7.8" ry="3.6" transform="rotate(24 74 47)"/><ellipse cx="83" cy="62" rx="8.2" ry="3.8" transform="rotate(18 83 62)"/><ellipse cx="72" cy="60" rx="7.8" ry="3.6" transform="rotate(48 72 60)"/><ellipse cx="75" cy="74" rx="8.2" ry="3.8" transform="rotate(38 75 74)"/><ellipse cx="64" cy="70" rx="7.8" ry="3.6" transform="rotate(68 64 70)"/><ellipse cx="76" cy="24" rx="7.5" ry="3.4" transform="rotate(-52 76 24)"/><ellipse cx="65" cy="22" rx="7.2" ry="3.3" transform="rotate(12 65 22)"/><circle cx="50" cy="83" r="4.5"/><path d="M46 86l-5 8 5-2 4 3v-9h-4Zm8 0 5 8-5-2-4 3v-9h4Z"/></g>'
    },
    {
      id: "badge-ribbon",
      cat: "Badges & sceaux",
      name: "Bandeau ruban titre",
      svg: '<path d="M4 34h16v34H4l10-17L4 34Zm92 0H80v34h16L86 51l10-17Z" fill="CURRENT" opacity="0.72"/><rect x="16" y="24" width="68" height="36" rx="4" fill="CURRENT"/><path d="M20 29h60M20 55h60" stroke="rgba(255,255,255,0.45)" stroke-width="1.8" stroke-dasharray="4 3"/><path d="M16 60l4 8v-8h-4Zm68 0-4 8v-8h4Z" fill="CURRENT" opacity="0.45"/>'
    },
    {
      id: "badge-shield",
      cat: "Badges & sceaux",
      name: "Écusson garantie",
      svg: '<path d="M50 8 16 21v28c0 21.5 14.5 36.2 34 43 19.5-6.8 34-21.5 34-43V21L50 8Z" fill="CURRENT"/><path d="M50 16 24 26.2V49c0 16.2 10.6 27.6 26 33.4C65.4 76.6 76 65.2 76 49V26.2L50 16Z" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="2.5"/><path d="m37 49 9 9 18-19" fill="none" stroke="rgba(255,255,255,0.92)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    {
      id: "badge-tag",
      cat: "Badges & sceaux",
      name: "Étiquette prix choc",
      svg: '<path d="M12 52 50 14h34v34L46 86 12 52Z" fill="CURRENT"/><circle cx="71" cy="27" r="5.5" fill="rgba(255,255,255,0.88)"/><path d="M31 53 47 37M38 60l16-16" stroke="rgba(255,255,255,0.55)" stroke-width="3" stroke-linecap="round"/>'
    },
    {
      id: "badge-crown",
      cat: "Badges & sceaux",
      name: "Couronne royale",
      svg: '<path d="M10 74 16 30l20 18 14-28 14 28 20-18 6 44H10Z" fill="CURRENT"/><rect x="12" y="79" width="76" height="8" rx="4" fill="CURRENT"/><circle cx="16" cy="25" r="5" fill="CURRENT"/><circle cx="50" cy="15" r="5.5" fill="CURRENT"/><circle cx="84" cy="25" r="5" fill="CURRENT"/>'
    },
    {
      id: "badge-stamp-ring",
      cat: "Badges & sceaux",
      name: "Double cercle tampon",
      svg: '<circle cx="50" cy="50" r="42" fill="none" stroke="CURRENT" stroke-width="5"/><circle cx="50" cy="50" r="34" fill="none" stroke="CURRENT" stroke-width="2" stroke-dasharray="5 4"/><circle cx="50" cy="50" r="24" fill="none" stroke="CURRENT" stroke-width="2.5"/><path d="M22 50h56" stroke="CURRENT" stroke-width="2" stroke-dasharray="2 4"/>'
    },

    // --- ICÔNES CONTACT & RÉSEAUX ---
    {
      id: "ico-whatsapp",
      cat: "Icônes contact & réseaux",
      name: "WhatsApp",
      svg: '<path d="M50 10C28 10 10 27.6 10 49.4c0 7.6 2.2 14.9 6.3 21.1L12 90l20.2-5.3A40.1 40.1 0 0 0 50 88.8c22 0 40-17.6 40-39.4S72 10 50 10Z" fill="none" stroke="CURRENT" stroke-width="6.5" stroke-linejoin="round"/><path d="M38 34c-2 0-4 2-4.6 4.4-.8 3.2.2 9.4 6.8 16.2 6.8 6.8 13.6 9.6 17.4 9.6 3.4 0 6.6-2.4 7.4-5.2.4-1.4-.4-2.8-1.6-3.4l-7.2-3.4c-1.2-.6-2.6-.2-3.4.8l-2.6 3.2c-4.4-2.2-8.2-5.8-10.6-10.2l2.8-2.8c1-1 1.2-2.4.6-3.6l-3-6.6c-.6-1.2-1.2-2-2.6-2Z" fill="CURRENT"/>'
    },
    {
      id: "ico-phone",
      cat: "Icônes contact & réseaux",
      name: "Téléphone",
      svg: '<path d="M24 14h16l6 18-10 8c5.5 11.4 14.6 20.5 26 26l8-10 18 6v16c0 5-4 9-9 9C39.2 87 13 60.8 13 23c0-5 4-9 9-9Z" fill="none" stroke="CURRENT" stroke-width="6.5" stroke-linejoin="round"/>'
    },
    {
      id: "ico-location",
      cat: "Icônes contact & réseaux",
      name: "Localisation / Adresse",
      svg: '<path d="M50 8C31.2 8 16 23 16 41.5 16 64 50 92 50 92s34-28 34-50.5C84 23 68.8 8 50 8Z" fill="none" stroke="CURRENT" stroke-width="6.5" stroke-linejoin="round"/><circle cx="50" cy="41" r="12" fill="CURRENT"/>'
    },
    {
      id: "ico-clock",
      cat: "Icônes contact & réseaux",
      name: "Horaires / Date",
      svg: '<circle cx="50" cy="50" r="38" fill="none" stroke="CURRENT" stroke-width="6.5"/><path d="M50 26v26l18 10" fill="none" stroke="CURRENT" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    {
      id: "ico-mail",
      cat: "Icônes contact & réseaux",
      name: "E-mail",
      svg: '<rect x="10" y="22" width="80" height="56" rx="8" fill="none" stroke="CURRENT" stroke-width="6.5"/><path d="m14 27 36 27 36-27" fill="none" stroke="CURRENT" stroke-width="6.5" stroke-linejoin="round"/>'
    },
    {
      id: "ico-delivery",
      cat: "Icônes contact & réseaux",
      name: "Livraison rapide",
      svg: '<path d="M10 28h48v40H10V28Zm48 12h18l14 14v14H58V40Z" fill="none" stroke="CURRENT" stroke-width="6" stroke-linejoin="round"/><circle cx="28" cy="72" r="9" fill="CURRENT"/><circle cx="74" cy="72" r="9" fill="CURRENT"/>'
    },
    {
      id: "ico-instagram",
      cat: "Icônes contact & réseaux",
      name: "Instagram",
      svg: '<rect x="12" y="12" width="76" height="76" rx="22" fill="none" stroke="CURRENT" stroke-width="6.5"/><circle cx="50" cy="50" r="18" fill="none" stroke="CURRENT" stroke-width="6.5"/><circle cx="72" cy="28" r="5.5" fill="CURRENT"/>'
    },
    {
      id: "ico-facebook",
      cat: "Icônes contact & réseaux",
      name: "Facebook",
      svg: '<circle cx="50" cy="50" r="40" fill="none" stroke="CURRENT" stroke-width="6.5"/><path d="M58 29h-6c-6 0-10 4-10 10v9h-8v9h8v24h10V57h9l1.5-9H52v-7c0-2 1.2-3 3.2-3H58v-9Z" fill="CURRENT"/>'
    },
    {
      id: "ico-tiktok",
      cat: "Icônes contact & réseaux",
      name: "TikTok",
      svg: '<path d="M58 14v46a16 16 0 1 1-11-15.2v10a6.5 6.5 0 1 0 1 3.6V14h10c1 9.4 7.6 16.5 17 17.5v10C67 40.8 61.5 37.5 58 33" fill="none" stroke="CURRENT" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    {
      id: "ico-globe",
      cat: "Icônes contact & réseaux",
      name: "Site web",
      svg: '<circle cx="50" cy="50" r="38" fill="none" stroke="CURRENT" stroke-width="6"/><ellipse cx="50" cy="50" rx="17" ry="38" fill="none" stroke="CURRENT" stroke-width="5"/><path d="M14 50h72M18 32h64M18 68h64" fill="none" stroke="CURRENT" stroke-width="4.5"/>'
    },
    {
      id: "ico-calendar",
      cat: "Icônes contact & réseaux",
      name: "Calendrier",
      svg: '<rect x="12" y="20" width="76" height="66" rx="8" fill="none" stroke="CURRENT" stroke-width="6"/><path d="M12 38h76M32 10v16M68 10v16" fill="none" stroke="CURRENT" stroke-width="6" stroke-linecap="round"/><rect x="26" y="50" width="12" height="12" rx="2" fill="CURRENT"/><rect x="44" y="50" width="12" height="12" rx="2" fill="CURRENT"/><rect x="62" y="50" width="12" height="12" rx="2" fill="CURRENT"/>'
    },
    {
      id: "ico-cart",
      cat: "Icônes contact & réseaux",
      name: "Boutique / Panier",
      svg: '<path d="M10 18h14l10 46h42l10-32H28" fill="none" stroke="CURRENT" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="38" cy="79" r="7" fill="CURRENT"/><circle cx="72" cy="79" r="7" fill="CURRENT"/>'
    },

    // --- ORNEMENTS & CADRES ---
    {
      id: "orn-divider",
      cat: "Ornements & cadres",
      name: "Filet séparateur royal",
      svg: '<g fill="CURRENT" stroke="CURRENT"><path d="M6 50h34M60 50h34" stroke-width="3" stroke-linecap="round"/><path d="M50 38 61 50 50 62 39 50Z"/><circle cx="22" cy="50" r="3"/><circle cx="78" cy="50" r="3"/></g>'
    },
    {
      id: "orn-corner",
      cat: "Ornements & cadres",
      name: "Coin ornemental luxe",
      svg: '<path d="M14 86V28C14 20 20 14 28 14h58M24 86V34c0-5.5 4.5-10 10-10h52" fill="none" stroke="CURRENT" stroke-width="4" stroke-linecap="round"/><path d="M14 14 34 34M22 14l4 4M14 22l4 4" stroke="CURRENT" stroke-width="3.5" stroke-linecap="round"/><circle cx="34" cy="34" r="5" fill="CURRENT"/>'
    },
    {
      id: "orn-arch",
      cat: "Ornements & cadres",
      name: "Cadre arche mariage",
      svg: '<path d="M18 90V44C18 26.3 32.3 12 50 12s32 14.3 32 32v46H18Z" fill="none" stroke="CURRENT" stroke-width="4"/><path d="M25 84V44c0-13.8 11.2-25 25-25s25 11.2 25 25v40H25Z" fill="none" stroke="CURRENT" stroke-width="2" stroke-dasharray="4 3"/>'
    },
    {
      id: "orn-frame-double",
      cat: "Ornements & cadres",
      name: "Cadre double filet",
      svg: '<rect x="10" y="10" width="80" height="80" rx="4" fill="none" stroke="CURRENT" stroke-width="3.5"/><rect x="18" y="18" width="64" height="64" rx="2" fill="none" stroke="CURRENT" stroke-width="1.8"/><path d="M10 26h16M74 26h16M10 74h16M74 74h16" stroke="CURRENT" stroke-width="3"/>'
    },
    {
      id: "orn-dove",
      cat: "Ornements & cadres",
      name: "Colombe paix & hommage",
      svg: '<path d="M14 64c16 2 28-8 38-24-12 2-22-4-28-14 10 2 20 0 28-8-2 10 2 18 10 22 6-12 18-16 28-12-8 4-14 10-16 18 8 2 12 6 16 12-10-2-18 2-26 10-14 14-36 14-50-4Z" fill="CURRENT"/><path d="M68 38c6-4 12-4 16 0" fill="none" stroke="CURRENT" stroke-width="2.5" stroke-linecap="round"/>'
    },
    {
      id: "orn-cross",
      cat: "Ornements & cadres",
      name: "Croix élégante",
      svg: '<path d="M44 10h12v24h24v12H56v44H44V46H20V34h24V10Z" fill="CURRENT"/><path d="M41 7h18M41 93h18M17 31v18M83 31v18" stroke="CURRENT" stroke-width="3" stroke-linecap="round"/>'
    },
    {
      id: "orn-floral-branch",
      cat: "Ornements & cadres",
      name: "Rameau feuillage fin",
      svg: '<path d="M16 84C34 62 56 38 84 16" fill="none" stroke="CURRENT" stroke-width="3.2" stroke-linecap="round"/><g fill="CURRENT"><ellipse cx="32" cy="54" rx="10" ry="4.5" transform="rotate(-35 32 54)"/><ellipse cx="48" cy="36" rx="9" ry="4" transform="rotate(-35 48 36)"/><ellipse cx="66" cy="22" rx="8" ry="3.5" transform="rotate(-35 66 22)"/><ellipse cx="48" cy="68" rx="10" ry="4.5" transform="rotate(-10 48 68)"/><ellipse cx="66" cy="50" rx="9" ry="4" transform="rotate(-10 66 50)"/><ellipse cx="78" cy="34" rx="7" ry="3.2" transform="rotate(-10 78 34)"/></g>'
    },
    {
      id: "orn-burst",
      cat: "Ornements & cadres",
      name: "Rayons soleil (Sunburst)",
      svg: '<g fill="CURRENT"><path d="M50 50 42 4h16L50 50ZM50 50 78 12l12 10L50 50ZM50 50l46-8v16L50 50ZM50 50l38 28-10 12L50 50ZM50 50l8 46H42l8-46ZM50 50 22 88 10 78 50 50ZM50 50 4 58V42l46 8ZM50 50 12 22 22 10 50 50Z" opacity="0.9"/><circle cx="50" cy="50" r="10"/></g>'
    },

    // --- FORMES & EFFETS GRAPHIQUES ---
    {
      id: "fx-brush",
      cat: "Formes & effets",
      name: "Coup de pinceau titre",
      svg: '<path d="M8 38c14-6 42-10 72-8 6 0 12 3 14 7-3 4-7 6-14 8 6 2 10 4 12 9-4 6-16 11-36 12-22 1-42-2-50-7 4-4 7-7 4-10-4-4-5-8 2-11Z" fill="CURRENT"/>'
    },
    {
      id: "fx-splash",
      cat: "Formes & effets",
      name: "Éclaboussure organique",
      svg: '<path d="M50 14c12 0 16 11 26 11 8 0 14 8 11 17-3 8 6 15 3 26-3 12-16 15-26 12-8-2-15 8-26 5-12-3-16-14-14-24 2-8-10-14-7-25 3-11 14-12 21-13 5 0 7-9 12-9Z" fill="CURRENT"/><circle cx="84" cy="20" r="5" fill="CURRENT"/><circle cx="16" cy="78" r="6" fill="CURRENT"/><circle cx="82" cy="84" r="3.5" fill="CURRENT"/>'
    },
    {
      id: "fx-sparkle4",
      cat: "Formes & effets",
      name: "Éclat étoile 4 branches",
      svg: '<path d="M50 4c4 26 20 42 46 46-26 4-42 20-46 46-4-26-20-42-46-46 26-4 42-20 46-46Z" fill="CURRENT"/>'
    },
    {
      id: "fx-wave",
      cat: "Formes & effets",
      name: "Vague séparation moderne",
      svg: '<path d="M0 54c18-16 32-16 50 0s32 16 50 0v36H0V54Z" fill="CURRENT"/>'
    },
    {
      id: "fx-halftone",
      cat: "Formes & effets",
      name: "Trame de points (Halftone)",
      svg: '<g fill="CURRENT">' +
        [14, 32, 50, 68, 86].flatMap((y, r) =>
          [14, 32, 50, 68, 86].map((x, c) => {
            const rad = Math.max(1.5, 6.2 - Math.abs(r - 2) * 0.8 - c * 0.55);
            return `<circle cx="${x}" cy="${y}" r="${rad.toFixed(1)}"/>`;
          })
        ).join("") +
        "</g>"
    },
    {
      id: "fx-arrow",
      cat: "Formes & effets",
      name: "Flèche call-to-action",
      svg: '<path d="M12 52h64m0 0L52 28m24 24L52 76" fill="none" stroke="CURRENT" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    {
      id: "fx-check-circle",
      cat: "Formes & effets",
      name: "Validation cochée",
      svg: '<circle cx="50" cy="50" r="40" fill="CURRENT"/><path d="m31 51 13 13 26-27" fill="none" stroke="rgba(255,255,255,0.95)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    {
      id: "fx-stars5",
      cat: "Formes & effets",
      name: "5 étoiles avis clients",
      svg: '<g fill="CURRENT">' +
        [10, 30, 50, 70, 90].map((cx) => `<path d="M${cx} 40l2.4 5 5.6.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.6-.8L${cx} 40Z"/>`).join("") +
        "</g>"
    }
  ],

  palettes: [
    { name: "Luxe Noir & Or", use: "Gala, anniversaire VIP, bijouterie, immobilier", colors: ["#0B0A08", "#1C1915", "#D4AF37", "#F5D76E", "#FAF8F5"] },
    { name: "Terre & Wax", use: "Mode africaine, culture, artisanat, festivals", colors: ["#3B1D0E", "#C2410C", "#EAB308", "#0F766E", "#FDF6EC"] },
    { name: "Maquis & Épices", use: "Restaurant, traiteur, grillades, livraison", colors: ["#180A08", "#B91C1C", "#F59E0B", "#16A34A", "#FFFBF2"] },
    { name: "Gala & Champagne", use: "Soirée chic, mariage, invitation prestige", colors: ["#1E1B24", "#7C2D12", "#D6B27A", "#F3E8D8", "#FFFFFF"] },
    { name: "Beauté Sauge", use: "Cosmétique, spa, coiffure, soins naturels", colors: ["#1C2B26", "#4D7C6B", "#A7C4B5", "#E9D8C8", "#FAF9F6"] },
    { name: "Gospel & Lumière", use: "Église, concert louange, conférence foi", colors: ["#110C29", "#4C1D95", "#D97706", "#FBBF24", "#F8FAFC"] },
    { name: "Tech & Formation", use: "Écoles, bootcamps, séminaires, startups", colors: ["#0B0D11", "#1455FF", "#38BDF8", "#E2E8F0", "#FFFFFF"] },
    { name: "Mariage Ivoire", use: "Faire-part, dot, réception, menu table", colors: ["#3E3427", "#A3824A", "#D4C2A1", "#F5EFE4", "#FFFEFA"] },
    { name: "Hommage Sobre", use: "Célébration de vie, mémoire, remerciements", colors: ["#111827", "#374151", "#C5A059", "#E5E7EB", "#F9FAFB"] },
    { name: "Fête Tropicale", use: "Pool party, jus frais, été, événement jeune", colors: ["#064E3B", "#0EA5E9", "#FACC15", "#F97316", "#F0FDFA"] },
    { name: "Boulangerie Chaude", use: "Pâtisserie, café, salon de thé, brunch", colors: ["#2C1A12", "#8B4513", "#D97706", "#FDE68A", "#FFFDF7"] },
    { name: "Éditorial Marine", use: "Entreprise, cabinet, rapport, B2B", colors: ["#0F172A", "#1E3A8A", "#64748B", "#CBD5E1", "#F8FAFC"] }
  ],

  fonts: [
    {
      name: "DM Serif Display",
      role: "Titres éditoriaux, mariages, luxe, gastronomie",
      sample: "Éclat & Élégance à Cotonou",
      css: "'DM Serif Display', Georgia, serif",
      weights: [
        ["Normal (400)", "/studio/fonts/dm-serif-display-400.ttf"],
        ["Italique (400)", "/studio/fonts/dm-serif-display-400-italic.ttf"]
      ]
    },
    {
      name: "Bebas Neue",
      role: "Affiches chocs, concerts, promos flash, sport",
      sample: "GRANDE SOIRÉE LIVE — 19H",
      css: "'Bebas Neue', sans-serif",
      weights: [["Normal (400)", "/studio/fonts/bebas-neue-400.ttf"]]
    },
    {
      name: "Bricolage Grotesque",
      role: "Identités modernes, startups, restaurants tendance",
      sample: "Saveurs d’Afrique de l’Ouest",
      css: "'Bricolage Grotesque', sans-serif",
      weights: [
        ["Normal (400)", "/studio/fonts/bricolage-grotesque-400.ttf"],
        ["Demi-gras (600)", "/studio/fonts/bricolage-grotesque-600.ttf"],
        ["Extra-gras (800)", "/studio/fonts/bricolage-grotesque-800.ttf"]
      ]
    },
    {
      name: "Syne",
      role: "Mode, événements artistiques, couvertures audacieuses",
      sample: "Festival Culturel 2026",
      css: "'Syne', sans-serif",
      weights: [
        ["Normal (400)", "/studio/fonts/syne-400.ttf"],
        ["Gras (700)", "/studio/fonts/syne-700.ttf"],
        ["Extra-gras (800)", "/studio/fonts/syne-800.ttf"]
      ]
    },
    {
      name: "Space Grotesk",
      role: "Tech, formation digitale, tableaux et sous-titres",
      sample: "Formation Design & Marketing",
      css: "'Space Grotesk', sans-serif",
      weights: [
        ["Normal (400)", "/studio/fonts/space-grotesk-400.ttf"],
        ["Moyen (500)", "/studio/fonts/space-grotesk-500.ttf"],
        ["Gras (700)", "/studio/fonts/space-grotesk-700.ttf"]
      ]
    },
    {
      name: "DM Sans",
      role: "Textes courants, coordonnées, menus, fiches produits",
      sample: "Infos & réservations : +229 XX XX XX XX",
      css: "'DM Sans', sans-serif",
      weights: [
        ["Normal (400)", "/studio/fonts/dm-sans-400.ttf"],
        ["Italique (500)", "/studio/fonts/dm-sans-500-italic.ttf"],
        ["Gras (700)", "/studio/fonts/dm-sans-700.ttf"]
      ]
    }
  ],

  formats: [
    { name: "Publication verticale", use: "Instagram, Facebook, WhatsApp", w: 1080, h: 1350, ratio: "4:5" },
    { name: "Statut WhatsApp / Story", use: "WhatsApp, Instagram, TikTok", w: 1080, h: 1920, ratio: "9:16" },
    { name: "Post carré universel", use: "Flux réseaux & carrousels", w: 1080, h: 1080, ratio: "1:1" },
    { name: "Miniature YouTube / Bannière", use: "YouTube, présentations, web", w: 1280, h: 720, ratio: "16:9" },
    { name: "Affiche A4 (impression)", use: "Imprimerie, flyers, programmes", w: 1240, h: 1754, ratio: "A4" },
    { name: "Flyer A5 (impression)", use: "Distribution événementielle", w: 874, h: 1240, ratio: "A5" },
    { name: "Grande affiche A3", use: "Vitrine, église, concert", w: 1754, h: 2480, ratio: "A3" },
    { name: "Carte de visite", use: "85 × 55 mm · 300 dpi", w: 1004, h: 650, ratio: "85×55" },
    { name: "Bannière LinkedIn / Facebook", use: "Couverture de page pro", w: 1584, h: 396, ratio: "4:1" }
  ]
};
