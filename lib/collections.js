"use strict";

const COLLECTIONS = [
  {
    slug: "cartes-de-visite",
    rule: { title: /^cartes? de visite/ },
    q: "visite",
    h: "Cartes de visite modifiables en PSD",
    title: "Cartes de visite à personnaliser en PSD",
    lead: "Des cartes de visite prêtes à imprimer : changez le nom, le titre et les coordonnées, exportez en PDF et envoyez à l’imprimeur.",
    body: [
      "Chaque modèle présente le recto et le verso de la carte sur une table, avec ombres réalistes, en PSD à calques. Le nom, la fonction, le téléphone, l’e-mail et le site sont des calques de texte séparés : vous modifiez uniquement ce qui change.",
      "Les modèles existent en plusieurs palettes (nuit et or, papier et rouge) pour s’adapter à un freelance, une boutique, un restaurant ou une agence. Ouvrez le fichier dans un éditeur compatible PSD, remplacez le texte, puis exportez en PDF haute définition."
    ],
    faq: [
      ["Quel format de carte de visite proposez-vous ?", "Les cartes sont dessinées au ratio 85×55 mm, le format le plus courant en imprimerie."],
      ["Puis-je modifier le texte et les couleurs ?", "Oui. Tous les textes sont des calques modifiables et les couleurs se changent depuis les calques de fond et de formes."],
      ["Puis-je imprimer la carte pour un client ?", "Oui, l’usage est libre pour des projets personnels et commerciaux. Seule la revente du fichier tel quel est interdite."]
    ]
  },
  {
    slug: "annonces-et-flyers",
    rule: { title: /^(annonce|flyer)/ },
    q: "annonce",
    h: "Annonces et flyers prêts à modifier",
    title: "Annonces, flyers et publicités à personnaliser",
    lead: "Promotion, recrutement, ouverture, événement : des annonces où il suffit de remplacer le titre, la date et le contact.",
    body: [
      "Ces modèles sont pensés pour les commerçants, les associations, les églises, les écoles et les entrepreneurs qui doivent publier vite. Le titre, le prix, la date, le lieu et le numéro de téléphone sont des calques indépendants.",
      "Les formats couvrent l’impression (A5, A4) et les réseaux sociaux (carré, story). Exportez en PNG pour WhatsApp et Facebook, ou en PDF pour l’imprimeur."
    ],
    faq: [
      ["Comment modifier le texte d’une annonce ?", "Ouvrez le PSD, double-cliquez sur le calque de texte concerné et tapez votre message. Le reste de la mise en page ne bouge pas."],
      ["Ces annonces conviennent-elles à WhatsApp et Facebook ?", "Oui. Exportez le fichier en PNG ou en JPG depuis votre logiciel pour le partager en ligne."]
    ]
  },
  {
    slug: "affiches-modernes",
    rule: { title: /^affiche/ },
    q: "affiche",
    h: "Affiches modernes en PSD",
    title: "Affiches modernes et professionnelles à télécharger",
    lead: "Affiches d’événement, de formation, de concert ou de promotion, à calques, au format A3 et A4.",
    body: [
      "Les affiches utilisent de grands titres, des aplats nets et des compositions actuelles. Chaque élément (titre, visuel, informations pratiques, pied de page) est sur son propre calque.",
      "Elles sont livrées en haute définition, avec des textes convertis en tracés pour que l’affichage soit identique sur tous les ordinateurs."
    ],
    faq: [
      ["Quels formats d’affiches sont disponibles ?", "Les affiches sont au ratio A (1240×1754 px) et s’impriment en A4, A3 ou plus grand sans perte visible."],
      ["Les polices sont-elles à installer ?", "Non. Les textes d’origine sont intégrés aux calques, vous pouvez les remplacer par la police de votre choix."]
    ]
  },
  {
    slug: "icones-psd",
    rule: { category: "Icônes & UI" },
    q: "icône",
    h: "Icônes PSD sans fond",
    title: "Icônes individuelles en PSD, fond transparent",
    lead: "Chaque icône est un fichier à part, sans arrière-plan, à recolorer et à redimensionner.",
    body: [
      "Les icônes sont regroupées par thème : commerce, réseaux sociaux, travail, interface et vie quotidienne. Chacune se télécharge seule, en 512×512 px, sur fond transparent.",
      "Le trait est un tracé net : vous changez la couleur et l’épaisseur sans perdre en qualité. Idéal pour une application, un site, une présentation ou une boutique."
    ],
    faq: [
      ["Les icônes ont-elles un fond ?", "Non, le fond est transparent. Vous les placez sur n’importe quelle couleur ou image."],
      ["Puis-je changer la couleur d’une icône ?", "Oui, le trait est un calque vectoriel que vous recolorez en un clic."]
    ]
  },
  {
    slug: "miniatures-youtube",
    rule: { title: /^miniature youtube/ },
    q: "youtube",
    h: "Miniatures YouTube modifiables",
    title: "Miniatures YouTube à personnaliser en PSD",
    lead: "Des miniatures 1280×720 au grand titre lisible, pour attirer le clic.",
    body: [
      "Le titre, le personnage et les accents graphiques sont séparés en calques. Remplacez le texte et ajoutez votre propre photo pour obtenir une miniature unique en quelques minutes."
    ],
    faq: [["Quelle taille doit avoir une miniature YouTube ?", "1280×720 pixels, en 16:9, c’est la taille recommandée et celle de ces modèles."]]
  },
  {
    slug: "certificats-et-diplomes",
    rule: { title: /^certificat/ },
    q: "certificat",
    h: "Certificats et diplômes à compléter",
    title: "Modèles de certificats et de diplômes",
    lead: "Certificats de formation, attestations et diplômes prêts à remplir et à imprimer.",
    body: [
      "Utilisez ces modèles pour une formation, un atelier, un concours ou une remise de prix. Le nom du bénéficiaire, l’intitulé, la date et la signature sont des calques modifiables."
    ],
    faq: [["Puis-je ajouter mon logo ?", "Oui, placez votre logo sur un nouveau calque dans l’emplacement prévu en haut du document."]]
  },
  {
    slug: "bannieres-et-couvertures",
    rule: { title: /^(couverture facebook|banniere linkedin)/ },
    q: "couverture",
    h: "Bannières et couvertures de réseaux sociaux",
    title: "Couvertures Facebook et bannières LinkedIn",
    lead: "Couvertures et bannières aux bonnes dimensions, pour une page ou un profil qui fait professionnel.",
    body: [
      "Ces modèles respectent les dimensions actuelles des plateformes et laissent la place nécessaire à la photo de profil. Changez le nom, la fonction et les services en éditant les calques de texte."
    ],
    faq: [["Quelles sont les dimensions d’une couverture Facebook ?", "Les modèles font 1640×624 px, adaptés à l’affichage sur ordinateur et sur mobile."]]
  },
  {
    slug: "menus-et-documents",
    rule: { title: /^menu/ },
    q: "menu",
    h: "Menus de restaurant en PSD",
    title: "Menus de restaurant à personnaliser",
    lead: "Menus A4 sur deux colonnes, avec rubriques, prix et descriptions, prêts à imprimer.",
    body: [
      "Remplacez le nom de l’établissement, les plats et les prix : chaque colonne est un calque de texte modifiable. La mise en page reste équilibrée même si vous ajoutez ou retirez une ligne."
    ],
    faq: [["Puis-je changer les prix et les plats ?", "Oui. Les noms, descriptions et prix sont des calques de texte modifiables dans un éditeur compatible PSD."]]
  },
  {
    slug: "branding-et-logos",
    rule: { category: "Logos & Branding", title: /^(planche de marque|etiquette)/ },
    q: "branding",
    h: "Branding, logos et planches de marque",
    title: "Modèles de branding et d’identité visuelle",
    lead: "Planches de marque, monogrammes et éléments d’identité à adapter pour un projet ou un client.",
    body: [
      "Présentez une identité visuelle complète sur une seule planche : logo, palette de couleurs, typographies et applications. Remplacez les éléments par ceux de votre marque."
    ],
    faq: [["À quoi sert une planche de marque ?", "Elle regroupe les règles visuelles d’une marque pour que tous les supports restent cohérents."]]
  },
  {
    slug: "cv-modernes",
    rule: { title: /^cv/ },
    h: "Modèles de CV en PSD",
    title: "Modèles de CV à personnaliser",
    lead: "Des CV sur une page, avec en-tête, expériences et compétences, prêts à remplir avec vos informations.",
    body: [
      "Chaque CV contient des textes d’exemple fictifs à remplacer par les vôtres. Les rubriques sont organisées en calques séparés pour que la mise en page reste propre.",
      "Plusieurs structures sont proposées : classique, bandeau, chronologie et premier emploi."
    ],
    faq: [["Les informations affichées sont-elles réelles ?", "Non. Les noms, postes et coordonnées sont des exemples fictifs à remplacer."]]
  },
  {
    slug: "evenements-et-ceremonies",
    rule: { title: /^(affiche (anniversaire|bapteme|ceremonie|soiree|festival)|invitation|carte de voeux|carte cadeau)/ },
    h: "Affiches et cartes pour événements et cérémonies",
    title: "Événements, cérémonies et invitations",
    lead: "Anniversaire, baptême, mariage, remise de diplômes, gala ou festival : des supports prêts à personnaliser.",
    body: [
      "Remplacez le nom, la date, le lieu et le contact : ces informations sont des calques de texte distincts. Les affiches sont au format portrait, les cartes et invitations se préparent pour l’impression.",
      "Les textes d’exemple sont fictifs et doivent être remplacés avant diffusion."
    ],
    faq: [["Puis-je imprimer l’invitation ?", "Oui, exportez le fichier modifié en PDF ou en image depuis votre éditeur."]]
  },
  {
    slug: "etiquettes-produits",
    rule: { title: /^etiquette/ },
    h: "Étiquettes de produits et de bouteilles",
    title: "Étiquettes à personnaliser",
    lead: "Étiquettes de bouteille, rondes ou de produit, avec nom, détails et mentions à adapter.",
    body: [
      "Chaque étiquette est un PSD à calques : fond, motifs, nom du produit et mentions sont séparés.",
      "Vérifiez les mentions légales obligatoires de votre produit avant l’impression."
    ],
    faq: [["Les mentions légales sont-elles incluses ?", "Non. Les textes sont des exemples : ajoutez les mentions exigées pour votre produit."]]
  },
  {
    slug: "anniversaires-mariages-celebrations",
    code: "A",
    rule: { collectionSlug: "anniversaires-mariages-celebrations" },
    q: "anniversaire",
    h: "Anniversaires, mariages et célébrations",
    title: "Anniversaires, mariages, dot, baptêmes et galas (PSD)",
    lead: "15 compositions festives et élégantes avec emplacement photo, date, lieu et contact RSVP. Export vrai PSD multicalques.",
    body: [
      "Anniversaires luxe, héritage wax, mariages, dot, fiançailles, baptêmes, fête des mères et des pères, soirées gala : chaque création sépare le fond, le portrait, les ornements, les titres et les coordonnées dans des dossiers Photoshop propres.",
      "Tous les textes affichés sont des champs d’exemple modifiables directement dans GratLab Studio ou dans Photoshop/Photopea."
    ],
    faq: [
      ["Puis-je remplacer facilement la photo du couple ou de la personne ?", "Oui. Chaque modèle comporte un emplacement portrait dédié dans le dossier 03_IMAGES_PRINCIPALES."],
      ["Le fichier téléchargé est-il un vrai PSD à calques ?", "Oui, au format binaire Photoshop (8BPS) avec dossiers et calques de texte modifiables."]
    ]
  },
  {
    slug: "deces-hommages-funerailles",
    code: "B",
    rule: { collectionSlug: "deces-hommages-funerailles" },
    q: "deces",
    h: "Décès, hommages et funérailles",
    title: "Faire-part de décès, veillées, obsèques et hommages (PSD)",
    lead: "8 modèles sobres et respectueux avec médaillon portrait, programme des obsèques et contacts familiaux.",
    body: [
      "Pensés pour accompagner les familles et les agences avec dignité : faire-part, avis d’obsèques, hommage In Memoriam, veillée de prière, messe souvenir, inhumation, carte de remerciements et couverture de livret."
    ],
    faq: [
      ["Puis-je adapter les horaires et le programme des obsèques ?", "Oui, chaque bloc de texte (veillée, levée du corps, inhumation, contacts) est un calque séparé modifiable."]
    ]
  },
  {
    slug: "eglises-communications-religieuses",
    code: "C",
    rule: { collectionSlug: "eglises-communications-religieuses" },
    q: "eglise",
    h: "Églises et communications religieuses",
    title: "Affiches de culte, croisades, conférences et veillées (PSD)",
    lead: "12 créations lumineuses et hiérarchisées pour cultes, croisades, veillées, concerts gospel, jeûnes et séminaires.",
    body: [
      "Chaque affiche met en valeur le thème, les horaires, les orateurs et le lieu de rassemblement avec des rayons lumineux, cadres et zones photo dédiées."
    ],
    faq: [
      ["Convient-il aux groupes WhatsApp et à l’affichage papier ?", "Oui, exportez en PNG haute définition pour WhatsApp/Facebook ou en PDF/PSD pour l’impression."]
    ]
  },
  {
    slug: "musique-concerts-soirees",
    code: "D",
    rule: { collectionSlug: "musique-concerts-soirees" },
    q: "concert",
    h: "Musique, concerts et soirées",
    title: "Flyers de concerts, soirées DJ, festivals et sorties (PSD)",
    lead: "12 directions artistiques urbaines et spectaculaires avec effets lumineux, typographies expressives et billetterie.",
    body: [
      "Concerts live, soirées DJ, showcases urbains, festivals afro, sorties de singles, pochettes d’album, soirées blanches, pool parties et billets VIP : des compositions d’impact à personnaliser vite."
    ],
    faq: [
      ["Puis-je changer les tarifs et l’infoline billetterie ?", "Oui, le bandeau billetterie et les coordonnées sont regroupés dans des calques distincts."]
    ]
  },
  {
    slug: "boutiques-commerces-promotions",
    code: "E",
    rule: { collectionSlug: "boutiques-commerces-promotions" },
    q: "promo",
    h: "Boutiques, commerces et promotions",
    title: "Promos boutique, soldes, arrivages, prix FCFA et WhatsApp (PSD)",
    lead: "15 supports commerciaux percutants avec champs prix en FCFA et bouton WhatsApp personnalisables.",
    body: [
      "Promos flash, soldes, arrivages, Black Friday, téléphones, mode, sneakers, maroquinerie, cosmétiques, électroménager et livraison express. Aucun prix ni numéro réel n’est inventé : remplacez simplement les champs entre crochets."
    ],
    faq: [
      ["Les prix en FCFA sont-ils modifiables ?", "Oui, chaque montant et numéro WhatsApp est un champ d’exemple ([XX XXX FCFA], [+229 XX XX XX XX]) modifiable en un clic."]
    ]
  },
  {
    slug: "restauration-alimentation",
    code: "F",
    rule: { collectionSlug: "restauration-alimentation" },
    q: "restaurant",
    h: "Restauration et alimentation",
    title: "Menus maquis, fast-food, pâtisserie, jus et livraison (PSD)",
    lead: "10 compositions gourmandes pour restaurants, maquis, grillades, traiteurs, pâtisseries et livraisons midi.",
    body: [
      "Mettez en valeur vos plats avec un cadre assiette circulaire, une hiérarchie prix lisible en FCFA et un appel à commande WhatsApp clair."
    ],
    faq: [
      ["Puis-je modifier la liste des plats et les prix ?", "Oui, tous les intitulés et montants sont des calques de texte indépendants."]
    ]
  },
  {
    slug: "beaute-mode-prestations",
    code: "G",
    rule: { collectionSlug: "beaute-mode-prestations" },
    q: "beaute",
    h: "Beauté, mode et prestations",
    title: "Coiffure, tresses, maquillage, couture wax et barbier (PSD)",
    lead: "12 modèles éditoriaux et luxueux pour salons, instituts, stylistes wax, photographes et décorateurs.",
    body: [
      "Arches éditoriales, palettes poudrées ou or & noir, motifs wax et grilles tarifaires prêtes à personnaliser."
    ],
    faq: [
      ["Puis-je créer une grille de tarifs avec mes propres prix ?", "Oui, le modèle Catalogue de tarifs inclut des lignes modifiables en FCFA."]
    ]
  },
  {
    slug: "immobilier-transport-services",
    code: "H",
    rule: { collectionSlug: "immobilier-transport-services" },
    q: "immobilier",
    h: "Immobilier, transport et services locaux",
    title: "Parcelles, locations, BTP, voyage et services techniques (PSD)",
    lead: "10 flyers structurés et crédibles pour agences immobilières, BTP, garages, transporteurs et artisans.",
    body: [
      "Conçus pour inspirer confiance immédiatement : parcelles, locations, construction, location de voitures, colis express, billetterie, garage, électricité/plomberie et nettoyage."
    ],
    faq: [
      ["Les annonces conviennent-elles aux groupes locaux et à l’impression ?", "Oui, chaque modèle fonctionne en publication numérique comme en impression A5/A4."]
    ]
  },
  {
    slug: "education-formation-associations",
    code: "I",
    rule: { collectionSlug: "education-formation-associations" },
    q: "formation",
    h: "Éducation, formation et associations",
    title: "Formations, ateliers, écoles, bourses et séminaires (PSD)",
    lead: "10 maquettes claires et institutionnelles pour centres de formation, écoles, universités, ONG et clubs.",
    body: [
      "Présentez vos dates, filières, frais d’inscription et contacts avec une lisibilité irréprochable sur mobile et papier."
    ],
    faq: [
      ["Puis-je ajouter le logo de mon école ou ONG ?", "Oui, un emplacement dédié est prévu dans le dossier 09_LOGOS."]
    ]
  },
  {
    slug: "reseaux-sociaux-createurs",
    code: "J",
    rule: { collectionSlug: "reseaux-sociaux-createurs" },
    q: "story",
    h: "Réseaux sociaux et créateurs",
    title: "Stories, statuts WhatsApp, carrousels, miniatures YouTube (PSD)",
    lead: "12 formats optimisés pour Instagram, TikTok, Facebook, YouTube, LinkedIn et WhatsApp Statut.",
    body: [
      "Respecte les dimensions recommandées de chaque plateforme : 1080×1920, 1080×1350, 1080×1080, 1280×720, 1640×624 et 1920×1080."
    ],
    faq: [
      ["Les dimensions sont-elles exactes pour YouTube et Facebook ?", "Oui : miniatures YouTube en 1280×720 et couvertures Facebook en 1640×624."]
    ]
  },
  {
    slug: "imprimerie-documents-professionnels",
    code: "K",
    rule: { collectionSlug: "imprimerie-documents-professionnels" },
    q: "facture",
    h: "Imprimerie et documents professionnels",
    title: "Cartes de visite, factures, devis, certificats et roll-ups (PSD)",
    lead: "12 gabarits imprimables entièrement personnalisables (modèles non officiels/non certifiés).",
    body: [
      "Cartes de visite, en-tête de lettre A4, facture, devis, reçu, attestation, certificat, badge staff, dépliant, roll-up 85×200 cm et bâche publicitaire grand format."
    ],
    faq: [
      ["Les factures et certificats sont-ils des documents officiels certifiés ?", "Non. Ce sont des gabarits graphiques personnalisables : ajoutez vos mentions légales et numéros officiels avant usage."]
    ]
  },
  {
    slug: "textile-packaging-publicite",
    code: "L",
    rule: { collectionSlug: "textile-packaging-publicite" },
    q: "tshirt",
    h: "Textile, packaging et publicité",
    title: "Maquettes t-shirts, casquettes, sacs, étiquettes et boîtes (PSD)",
    lead: "7 supports prêts à personnaliser pour sérigraphie, broderie, goodies et emballages produits.",
    body: [
      "Silhouettes vectorielles de t-shirt, polo, casquette, tote bag, mug, étiquette bouteille et boîte packaging 3D avec zone d’impression clairement délimitée."
    ],
    faq: [
      ["La zone d’impression est-elle indiquée sur chaque support ?", "Oui, un repère pointillé délimite l’emplacement recommandé du logo ou visuel."]
    ]
  },
  {
    slug: "mockups-psd",
    rule: { category: "Mockups" },
    h: "Mockups de présentation en PSD",
    title: "Mockups téléphone, ordinateur et print",
    lead: "Maquettes pour présenter un site, une application ou un support imprimé.",
    body: [
      "Chaque mockup est un PSD à calques où l’écran ou le visuel se remplace.",
      "Les ombres et les surfaces sont séparées pour garder un rendu réaliste."
    ],
    faq: [["Comment remplacer l’écran ?", "Ouvrez le calque de l’écran, collez votre visuel puis exportez."]]
  }
];
const BY_SLUG = Object.fromEntries(COLLECTIONS.map((c) => [c.slug, c]));

const HOME_FAQ = [
  ["Les visuels sont-ils vraiment gratuits ?", "Oui. Vous pouvez les utiliser pour des projets personnels et commerciaux, sans inscription et sans crédit à acheter."],
  ["Que contient un fichier PSD ?", "Un PSD à calques garde chaque texte, forme et image séparés dans des dossiers (00_GUIDES à 10_COORDONNEES). Vous pouvez l’ouvrir dans Photoshop ou Photopea et modifier uniquement ce que vous voulez."],
  ["Puis-je revendre les fichiers ?", "Non, la revente des fichiers tels quels n’est pas autorisée. Vous pouvez en revanche livrer un travail personnalisé à un client."],
  ["Comment rechercher un visuel ?", "Tapez un mot (anniversaire, décès, église, maquis, facture, concert) dans la barre de recherche, ou parcourez les 12 collections par thème."]
];

const norm = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/œ/g, "oe").replace(/’/g, "'");
function belongs(c, a) {
  const r = c.rule;
  if (r.collectionSlug) return a.collectionSlug === r.collectionSlug;
  if (r.category && a.category !== r.category) return false;
  if (r.title && !r.title.test(norm(a.title))) return false;
  return true;
}
module.exports = { COLLECTIONS, BY_SLUG, HOME_FAQ, belongs };
