/* OUTIL D'ESSAI : choix des couleurs par Thomas. À retirer à l'ouverture du site (ESSAI_COULEURS dans page.py). */
(() => {
  const STYLES = {"terre-cuite": {"nom": "Terre cuite (actuel)", "tons": ["#2B1712", "#A2452B", "#E9C9B6", "#F3EAE0"]}, "noir-gris": {"nom": "Noir et gris", "tons": ["#17171A", "#3B3B40", "#CDCDD2", "#EFEFF0"]}, "ivoire-laiton": {"nom": "Ivoire et laiton", "tons": ["#241A11", "#8C5A14", "#EBCB93", "#F6F1E5"]}, "bordeaux-poudre": {"nom": "Bordeaux et poudre", "tons": ["#2A1015", "#7B2036", "#E8C4C4", "#F6ECEA"]}, "grege-bronze": {"nom": "Grège et bronze", "tons": ["#2B2621", "#7A5236", "#DCC6AF", "#EFEAE2"]}, "beton-orange": {"nom": "Béton et orange brûlé", "tons": ["#242322", "#B0420F", "#F2B48F", "#F1F0EE"]}};
  const html = document.documentElement, BASE = 'terre-cuite';
  const el = (n, t, c) => { const x = document.createElement(n); if (t) x.textContent = t; if (c) x.className = c; return x; };
  const pastille = k => { const i = el('i'); i.setAttribute('aria-hidden', 'true'); STYLES[k].tons.forEach(c => { const b = el('b'); b.style.background = c; i.append(b); }); return i; };
  let actuel = STYLES[html.dataset.style] ? html.dataset.style : BASE;

  const boite = el('div'), ouvrir = el('button', 'Couleurs'), panneau = el('div', '', 'choisir'), haut = el('div', '', 'haut'), fermer = el('button', 'Fermer', 'fermer'), choix = el('fieldset');
  boite.id = 'couleurs'; ouvrir.type = fermer.type = 'button'; panneau.hidden = true;
  boite.setAttribute('role', 'region'); boite.setAttribute('aria-label', 'Choix des couleurs');
  const maj = () => { const i = ouvrir.querySelector('i'); if (i) i.remove(); ouvrir.prepend(pastille(actuel)); };
  const appliquer = k => {
    actuel = k; html.dataset.style = k; maj();
    try { localStorage.setItem('style-essai', k); } catch {}
    const u = new URL(location.href); if (u.searchParams.has('style')) { u.searchParams.delete('style'); history.replaceState(history.state, '', u); }
  };
  Object.entries(STYLES).forEach(([k, s]) => {
    const l = el('label'), r = el('input'); r.type = 'radio'; r.name = 'style-essai'; r.value = k; r.checked = k === actuel;
    r.addEventListener('change', () => appliquer(k)); l.append(r, pastille(k), el('span', s.nom)); choix.append(l);
  });
  choix.prepend(el('legend', 'Style de couleurs'));
  haut.append(el('p', 'Choisir les couleurs', 'nom-outil'), fermer);
  panneau.append(haut, el('p', 'Aperçu pour Thomas. Ce bouton sera retiré à l’ouverture du site.', 'mot'), choix);
  const montrer = o => { panneau.hidden = !o; ouvrir.hidden = o; if (o) choix.querySelector(':checked').focus(); else ouvrir.focus(); };
  ouvrir.addEventListener('click', () => montrer(true)); fermer.addEventListener('click', () => montrer(false));
  panneau.addEventListener('keydown', e => { if (e.key === 'Escape') montrer(false); });
  boite.append(ouvrir, panneau); maj(); document.body.append(boite);
})();
