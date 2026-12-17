(() => {
  const regles = {
    nom: v => /\p{L}/u.test(v) ? '' : 'Indiquez votre nom.',
    ville: v => /[\p{L}\d]/u.test(v) ? '' : 'Indiquez la ville ou le code postal.',
    email: v => !v.trim() || /^[^\s@,;]+@[^\s@,;.]+(\.[^\s@,;.]+)+$/.test(v.trim()) ? '' : 'Vérifiez l’adresse. Exemple : nom@exemple.fr',
    tel: v => {
      if (!v.trim()) return 'Indiquez votre numéro de téléphone.';
      const n = (v.trim().startsWith('+') ? '+' : '') + v.replace(/\D/g, ''), fr = n.replace(/^(?:\+33|0033|33)0?(?=[1-9]\d{8}$)/, '0');
      return !/\p{L}/u.test(v) && (/^0[1-9]\d{8}$/.test(fr) || /^(?:\+|00)(?!33)[1-9]\d{7,14}$/.test(n)) ? '' : 'Vérifiez le numéro : 10 chiffres, ou l’indicatif du pays avec un +.';
    },
  };
  const verifier = c => {
    const m = regles[c.dataset.regle](c.value);
    document.getElementById('e-' + c.id).textContent = m;
    c.setAttribute('aria-invalid', String(!!m));
    return !m;
  };
  document.querySelectorAll('form').forEach(f => {
    const aVerifier = [...f.querySelectorAll('[data-regle]')];
    aVerifier.forEach(c => {
      c.addEventListener('blur', () => { if (c.value.trim()) verifier(c); });
      c.addEventListener('input', () => { if (c.getAttribute('aria-invalid') === 'true') verifier(c); });
    });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const faux = aVerifier.filter(c => !verifier(c));
      if (faux.length) { faux[0].focus({ preventScroll: true }); faux[0].closest('.champ').scrollIntoView({ block: 'center' }); return; }
      const lignes = new Map();
      [...f.elements].forEach(c => {
        if (!c.dataset.nom || (/checkbox|radio/.test(c.type) && !c.checked) || !c.value.trim()) return;
        lignes.set(c.dataset.nom, [lignes.get(c.dataset.nom), c.value.trim()].filter(Boolean).join(', '));
      });
      const el = (n, t) => { const x = document.createElement(n); if (t) x.textContent = t; return x; };
      const fini = el('div'), titre = el('h2', 'Le formulaire fonctionne'), dl = el('dl'), b = el('button', 'Refaire un essai');
      fini.className = 'fini'; titre.tabIndex = -1; b.type = 'button'; b.className = 'btn vide';
      lignes.forEach((v, k) => { const d = el('div'); d.append(el('dt', k), el('dd', v)); dl.append(d); });
      b.addEventListener('click', () => { fini.remove(); f.hidden = false; f.reset(); aVerifier[0].focus(); });
      fini.append(titre, el('p', 'Ce site est une ébauche : rien n’a été envoyé. Voici ce que Thomas recevra.'), dl, b);
      f.hidden = true; f.after(fini); titre.focus({ preventScroll: true }); titre.scrollIntoView({ block: 'start' });
    });
    f.querySelectorAll('button').forEach(b => { b.disabled = false; });
  });
  // contact.html?travaux=... coche la bonne case
  const cle = new URLSearchParams(location.search).get('travaux');
  document.querySelectorAll('[data-cle]').forEach(c => { if (c.dataset.cle === cle) c.checked = true; });
  document.querySelectorAll('header details').forEach(d => {
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && d.open) { d.open = false; d.querySelector('summary').focus(); } });
    d.addEventListener('focusout', e => { if (e.relatedTarget && !d.contains(e.relatedTarget)) d.open = false; });
    document.addEventListener('click', e => { if (!d.contains(e.target)) d.open = false; });
  });
})();
