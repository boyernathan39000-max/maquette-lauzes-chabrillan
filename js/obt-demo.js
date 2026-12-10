/* Les Lauzes de Chabrillan : données de démonstration pour le panneau de réservation OBT.
 *
 * Le panneau est le vrai script de l'application (obt-gestion.com/blocks/obt-booking.js). Le gîte n'a pas de compte
 * dans l'application : ce fichier répond à sa place, dans le navigateur, pour une adresse factice (DEMO_API). Rien n'est
 * lu dans l'application, rien n'y est écrit ; la demande finale n'est envoyée nulle part.
 *
 * Un seul logement : la maison entière. HYPOTHÈSES DE DÉMONSTRATION, à remplacer avec le propriétaire : la capacité (10
 * personnes, chiffre de l'annonce Airbnb, car son site annonce 12 à 16 et les deux ne concordent pas), le séjour
 * minimum (2 nuits) et le prix d'exemple (aucun prix de son site n'est repris : ses tarifs sont des images). Les dates
 * prises sont des exemples.
 */
(function () {
  "use strict";
  var DEMO_API = "https://demo-lauzes.obt.invalid";
  var DEMO_ENVOI = "https://demo-lauzes.obt.invalid/envoi";

  var JOUR = 86400000;
  var iso = function (d) { return d.toISOString().slice(0, 10); };
  var date = function (s) { return new Date(s + "T00:00:00Z"); };
  var auj = new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()));
  var an = auj.getUTCFullYear();
  var plus = function (n) { return iso(new Date(auj.getTime() + n * JOUR)); };

  var IMG = "assets/img/";
  var NUIT_EXEMPLE = 45000; // centimes, prix d'exemple pour la démonstration
  var LOGEMENTS = [
    { id: "lauzes", name: "Les Lauzes de Chabrillan", kind: "gite", capacity: 10, minNights: 2, contains: [], nuit: NUIT_EXEMPLE, image: IMG + "hero-piscine.jpg",
      note: "L'ancien prieuré en entier : piscine biologique, sauna, billard, 12 hectares sans vis-à-vis" },
  ];
  var byId = function (id) { return LOGEMENTS.filter(function (l) { return l.id === id; })[0]; };

  // Dates prises : un exemple (le calendrier du propriétaire les remplacera à la mise en service)
  var PRIS = { lauzes: [{ start: plus(9), end: plus(12) }] };
  [an, an + 1].forEach(function (a) { PRIS.lauzes.push({ start: a + "-08-01", end: a + "-08-15" }); });
  function occupe(id) { return PRIS[id]; }

  var OPTIONS = [];

  var CONDITIONS = [
    { id: "horaires", title: "Départ", body: "Le départ se fait avant 10 h." },
    { id: "regles", title: "Animaux", body: "Les animaux sont acceptés." },
  ];
  var QUESTIONS = [
    { id: "heure", label: "À quelle heure pensez-vous arriver ?" },
    { id: "evenement", label: "Venez-vous pour fêter un événement ?" },
  ];

  var nuits = function (a, b) { return Math.round((date(b) - date(a)) / JOUR); };
  var chevauche = function (a, b, r) { return a < r.end && r.start < b; };
  var libre = function (l, a, b) { return !occupe(l.id).some(function (r) { return chevauche(a, b, r); }); };

  // prix de chaque nuit : 7 nuits d'une même période font exactement le prix de la semaine
  function prixNuits(l, a, b) {
    var t = [];
    for (var i = 0; i < nuits(a, b); i++) {
      t.push({ date: iso(new Date(date(a).getTime() + i * JOUR)), priceCents: l.nuit });
    }
    return t;
  }
  var somme = function (t) { return t.reduce(function (s, x) { return s + x.priceCents; }, 0); };

  function planning() {
    return { hidden: false, today: iso(auj), privacyUrl: null, questions: QUESTIONS, conditions: CONDITIONS, options: OPTIONS,
      logements: LOGEMENTS.map(function (l) {
        return { id: l.id, name: l.name, kind: l.kind, capacity: l.capacity, note: l.note, image: new URL(l.image, location.href).href,
          minNights: l.minNights, minStays: [], contains: l.contains, occupied: occupe(l.id) };
      }) };
  }

  function disponibilites(p) {
    var a = p.get("start"), b = p.get("end"), g = +p.get("guests") || 1, n = nuits(a, b);
    return { hidden: false, nights: n, guests: g, logements: LOGEMENTS.map(function (l) {
      var ok = libre(l, a, b), assez = n >= l.minNights;
      return { id: l.id, name: l.name, kind: l.kind, capacity: l.capacity, note: l.note, image: new URL(l.image, location.href).href,
        fits: g <= l.capacity, minNights: l.minNights, available: ok && assez,
        reason: !ok ? "occupe" : !assez ? "nuits_minimum" : g > l.capacity ? "places" : null,
        accommodationCents: ok && assez ? somme(prixNuits(l, a, b)) : null };
    }) };
  }

  function devis(p) {
    var ids = (p.get("logement") || "").split(",").filter(Boolean), a = p.get("start"), b = p.get("end");
    var g = +p.get("guests") || 1, enfants = +p.get("children") || 0, n = nuits(a, b);
    var choisis = ids.map(byId).filter(Boolean);
    var dispo = choisis.length > 0 && choisis.every(function (l) { return libre(l, a, b) && n >= l.minNights; });
    var places = choisis.reduce(function (s, l) { return s + l.capacity; }, 0);
    var lignes = [], nuitees = {};
    choisis.forEach(function (l) {
      var t = prixNuits(l, a, b);
      t.forEach(function (x) { nuitees[x.date] = (nuitees[x.date] || 0) + x.priceCents; });
      lignes.push({ id: l.id, name: l.name, accommodationCents: somme(t) });
    });
    var hebergement = lignes.reduce(function (s, x) { return s + x.accommodationCents; }, 0);
    return { hidden: false, available: dispo && g <= places, nights: n, guests: g, children: enfants, minNights: 1, capacity: places,
      nightly: Object.keys(nuitees).sort().map(function (d) { return { date: d, priceCents: nuitees[d] }; }),
      lines: lignes, accommodationCents: hebergement, extras: [], totalCents: hebergement };
  }

  var repondre = function (corps) {
    return Promise.resolve(new Response(JSON.stringify(corps), { status: 200, headers: { "Content-Type": "application/json" } }));
  };
  var vraiFetch = window.fetch.bind(window);
  window.fetch = function (entree, init) {
    var url = typeof entree === "string" ? entree : entree && entree.url;
    if (!url || url.indexOf(DEMO_API) !== 0) return vraiFetch(entree, init);
    var u = new URL(url);
    if (url.indexOf(DEMO_ENVOI) === 0 || /\/requests$/.test(u.pathname)) return repondre({ success: true, demo: true });
    if (/\/image\//.test(u.pathname)) return vraiFetch(entree, init);
    if (/\/planning$/.test(u.pathname)) return repondre(planning());
    if (/\/availability$/.test(u.pathname)) return repondre(disponibilites(u.searchParams));
    if (/\/quote$/.test(u.pathname)) return repondre(devis(u.searchParams));
    return Promise.resolve(new Response("{}", { status: 404 }));
  };

  // Un avis dans le panneau, entre l'en-tête et le corps : les dates prises et les prix sont des exemples et la
  // demande ne part nulle part. Le vrai script n'est pas touché, on ajoute seulement une ligne à côté de lui.
  var AVIS_DEMO = "Démonstration : dates prises et prix d'exemple. Aucune demande n'est envoyée.";
  var poserAvis = function () {
    var panneau = document.querySelector(".obt-bk-panel");
    if (!panneau || panneau.querySelector(".demo-avis")) return;
    var corps = panneau.querySelector(".obt-bk-body");
    if (!corps) return;
    var ligne = document.createElement("p");
    ligne.className = "demo-avis";
    ligne.setAttribute("role", "note");
    ligne.textContent = AVIS_DEMO;
    ligne.style.cssText = "margin:0;padding:10px 24px;background:#efe3d2;color:#29211b;font-size:13px;line-height:1.4;" +
      "border-top:1px solid rgba(41,33,27,.12);border-bottom:1px solid rgba(41,33,27,.12);";
    panneau.insertBefore(ligne, corps);
  };
  var guetter = function () {
    if (!window.MutationObserver || !document.body) return;
    new MutationObserver(poserAvis).observe(document.body, { childList: true, subtree: true });
  };
  if (document.body) guetter(); else document.addEventListener("DOMContentLoaded", guetter);
})();
