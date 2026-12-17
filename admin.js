(() => {
  const R = window.Realisations, $ = id => document.getElementById(id);
  const el = (n, t, c) => { const x = document.createElement(n); if (t) x.textContent = t; if (c) x.className = c; return x; };
  const PHOTOS = ['avant', 'apres'], TEXTES = ['categorie', 'titre', 'ville', 'texte'];
  let fiche = null, depart = '', tours = 0;

  $('demo').hidden = $('a-mdp').hidden = $('exemple').hidden = !R.demo;
  let minuteur;
  const dire = t => { clearTimeout(minuteur); $('message').textContent = t; minuteur = setTimeout(() => { $('message').textContent = ''; }, 5000); };
  const probleme = e => { if (e.code === 'mdp') voir('connexion'); dire(e.message || 'L’action n’a pas abouti. Réessayez.'); };
  const voir = v => {
    ['connexion', 'liste', 'fiche'].forEach(n => { $('v-' + n).hidden = n !== v; });
    $('sortir').hidden = v === 'connexion';
    scrollTo(0, 0);
    const h = v === 'connexion' ? $('mdp') : $('v-' + v).querySelector('h1');
    h.focus({ preventScroll: true });
  };
  const confirmer = (titre, texte, oui) => new Promise(ok => {
    const d = $('confirmer');
    $('t-conf').textContent = titre; $('x-conf').textContent = texte; $('b-oui').textContent = oui;
    d.returnValue = 'non'; d.addEventListener('close', () => ok(d.returnValue === 'oui'), { once: true }); d.showModal();
  });
  const err = (id, t) => { $('e-' + id).textContent = t; const c = $(id) || $('p-' + id); if (c) c.setAttribute('aria-invalid', String(!!t)); };

  // ----- Connexion
  $('f-connexion').addEventListener('submit', async e => {
    e.preventDefault(); err('mdp', '');
    try { await R.connexion($('mdp').value); $('mdp').value = ''; await lister(); voir('liste'); } catch (x) { err('mdp', x.message); $('mdp').focus(); }
  });
  $('sortir').addEventListener('click', async () => {
    if (!await quitterFiche()) return;
    try { await R.deconnexion(); voir('connexion'); } catch (e) { probleme(e); }
  });

  // Session terminée pendant une saisie : le mot de passe est redemandé par-dessus la fiche
  const reconnecter = () => new Promise(ok => {
    const d = $('reconnexion'); let bon = false;
    $('mdp2').value = ''; err('mdp2', '');
    $('f-rec').onsubmit = async e => { e.preventDefault(); err('mdp2', ''); try { await R.connexion($('mdp2').value); bon = true; d.close(); } catch (x) { err('mdp2', x.message); $('mdp2').focus(); } };
    $('plus-tard').onclick = () => d.close();
    d.addEventListener('close', () => ok(bon), { once: true }); d.showModal();
  });

  // ----- Liste
  const lister = async () => {
    const tout = await R.liste({ toutes: true });
    $('vide').hidden = !!tout.length;
    $('liste').replaceChildren(...tout.map((r, i) => {
      const li = el('li', '', r.visible ? '' : 'masquee'), im = new Image(), d = el('div'), g = el('div', '', 'gestes');
      li.dataset.id = r.id; im.src = R.url(r.apres); im.alt = '';
      d.append(el('h2', r.titre), el('p', [R.categories[r.categorie], r.ville].filter(Boolean).join(', ')), el('span', r.visible ? 'En ligne' : 'Masquée', 'etat'));
      const geste = (t, f, off) => { const b = el('button', t, 'lien'); b.type = 'button'; b.disabled = !!off; b.dataset.geste = t; b.setAttribute('aria-label', `${t} : ${r.titre}`); b.addEventListener('click', () => f().catch(probleme)); g.append(b); };
      const refaire = async (message, t) => {
        await lister(); dire(message);
        const boutons = [...document.querySelectorAll(`#liste [data-id="${r.id}"] button`)], b = boutons.find(x => x.dataset.geste === t && !x.disabled) || boutons[0];
        (b || $('ajouter')).focus();
      };
      const deplacer = pas => async () => { const ids = tout.map(x => x.id); ids.splice(i + pas, 0, ids.splice(i, 1)[0]); await R.ordonner(ids); await refaire('Ordre modifié.', pas < 0 ? 'Monter' : 'Descendre'); };
      geste('Modifier', async () => ouvrir(r));
      geste(r.visible ? 'Masquer' : 'Remettre en ligne', async () => { await R.enregistrer({ ...r, visible: !r.visible }); await refaire(r.visible ? 'Réalisation masquée.' : 'Réalisation en ligne.', r.visible ? 'Remettre en ligne' : 'Masquer'); });
      geste('Monter', deplacer(-1), !i);
      geste('Descendre', deplacer(1), i === tout.length - 1);
      geste('Supprimer', async () => {
        if (!await confirmer(`Supprimer « ${r.titre} » ?`, 'Les photos et le texte seront effacés. Pour les retirer du site sans les perdre, choisissez plutôt Masquer.', 'Supprimer')) return;
        await R.supprimer(r.id); await lister(); dire('Réalisation supprimée.'); $('ajouter').focus();
      });
      li.append(im, d, g); return li;
    }));
  };
  $('exemple').addEventListener('click', () => R.enregistrer({ categorie: 'peinture-interieure', titre: 'Exemple : pièce repeinte', ville: 'Belleville-sur-Saône', texte: 'Ceci est un exemple, avec des images de synthèse. Supprimez-le quand vous voulez.', avant: 'assets/exemple-avant.webp', apres: 'assets/exemple-apres.webp', visible: true, accord: true }).then(lister).then(() => { dire('Exemple ajouté.'); $('ajouter').focus(); }).catch(probleme));

  // ----- Fiche
  const lire = () => ({ ...fiche, ...Object.fromEntries(TEXTES.map(k => [k, $(k).value.trim()])), accord: $('accord').checked });
  const empreinte = () => { const f = lire(); return JSON.stringify([TEXTES.map(k => f[k]), f.accord, PHOTOS.map(k => (f[k] instanceof Blob ? R.url(f[k]) : f[k] || ''))]); };
  const apercu = () => {
    const f = lire();
    PHOTOS.forEach(k => {
      const b = document.querySelector(`[data-photo=${k}]`), p = f[k];
      b.classList.toggle('pleine', !!p); b.querySelector('label').style.backgroundImage = p ? `url("${R.url(p)}")` : ''; b.querySelector('button').hidden = !p;
    });
    $('inverser').hidden = !(f.avant && f.apres);
    $('apercu').replaceChildren(f.apres ? R.carte({ ...f, titre: f.titre || 'Titre', ville: f.ville || 'Ville' }) : el('p', 'Ajoutez la photo après pour voir le résultat.'));
  };
  const ouvrir = r => {
    fiche = r ? { ...r } : { visible: true }; tours++; $('message').textContent = '';
    $('publier').textContent = r ? 'Enregistrer' : 'Publier'; $('masquee').hidden = !!r;
    TEXTES.forEach(k => { $(k).value = fiche[k] || ''; }); $('accord').checked = !!fiche.accord;
    PHOTOS.forEach(k => { $('p-' + k).value = ''; document.querySelector(`[data-photo=${k}]`).classList.remove('travail'); document.querySelector(`[data-photo=${k}] .consigne`).textContent = 'Prendre ou choisir une photo'; });
    [...PHOTOS, 'categorie', 'titre', 'ville', 'accord', 'fiche'].forEach(k => err(k, ''));
    $('t-fiche').textContent = r ? 'Modifier la réalisation' : 'Ajouter une réalisation';
    apercu(); depart = empreinte(); voir('fiche'); history.pushState({ fiche: 1 }, '');
  };
  const fermer = () => { fiche = null; tours++; if (history.state && history.state.fiche) history.back(); };
  const quitterFiche = async () => {
    if (!fiche) return true;
    if (empreinte() !== depart && !await confirmer('Quitter sans enregistrer ?', 'Vos changements sur cette réalisation seront perdus.', 'Quitter')) return false;
    fermer(); return true;
  };
  $('ajouter').addEventListener('click', () => ouvrir());
  $('retour').addEventListener('click', async () => { if (await quitterFiche()) { voir('liste'); $('ajouter').focus(); } });
  // bouton Précédent du téléphone : revient à la liste
  addEventListener('popstate', async () => { if (!fiche) return; if (await quitterFiche()) { voir('liste'); $('ajouter').focus(); } else history.pushState({ fiche: 1 }, ''); });
  addEventListener('beforeunload', e => { if (fiche && empreinte() !== depart) e.preventDefault(); });

  // Photo réduite à 1600 px et réenregistrée : le fichier est léger, sans position GPS
  const alleger = async f => {
    if (f.size > 4e7) throw Error('Cette photo dépasse 40 Mo. Choisissez-en une plus légère.');
    let b; try { b = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { throw Error('Cette photo n’a pas pu être lue. Essayez une photo JPEG ou PNG.'); }
    const k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = el('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close();
    const en = t => new Promise(ok => c.toBlob(ok, t, .82)), w = await en('image/webp');
    const s = w && w.type === 'image/webp' ? w : await en('image/jpeg');
    if (!s) throw Error('Cette photo n’a pas pu être préparée. Réessayez.');
    return s;
  };
  let enCours = 0;
  const attente = n => { enCours += n; $('publier').disabled = $('masquee').disabled = enCours > 0; };
  PHOTOS.forEach(k => {
    const bloc = document.querySelector(`[data-photo=${k}]`), consigne = bloc.querySelector('.consigne');
    $('p-' + k).addEventListener('change', async e => {
      const f = e.target.files[0], tour = tours; if (!f) return;
      e.target.value = ''; err(k, ''); bloc.classList.add('travail'); consigne.textContent = 'Préparation de la photo'; attente(1);
      try { const p = await alleger(f); if (tour === tours) { fiche[k] = p; apercu(); } } catch (x) { if (tour === tours) err(k, x.message); }
      attente(-1); bloc.classList.remove('travail'); consigne.textContent = 'Prendre ou choisir une photo';
    });
    bloc.querySelector('button').addEventListener('click', () => { fiche[k] = null; apercu(); $('p-' + k).focus(); });
  });
  $('inverser').addEventListener('click', () => { [fiche.avant, fiche.apres] = [fiche.apres, fiche.avant]; apercu(); });

  const controles = {
    apres: f => f.apres ? '' : 'Ajoutez la photo après.', categorie: f => f.categorie ? '' : 'Choisissez la prestation.',
    titre: f => f.titre ? '' : 'Donnez un titre court.', ville: f => f.ville ? '' : 'Indiquez la ville.',
    accord: f => f.accord ? '' : 'Demandez l’accord du client avant d’enregistrer ses photos.',
  };
  $('f-fiche').addEventListener('input', e => { const k = e.target.id; if (controles[k] && $('e-' + k).textContent) err(k, controles[k](lire())); if (e.target.type !== 'file') apercu(); });
  const enregistrer = async visible => {
    const f = { ...lire(), visible }, faux = Object.keys(controles).filter(k => { const t = controles[k](f); err(k, t); return t; });
    err('fiche', '');
    if (faux.length) { const c = $(faux[0]) || $('p-' + faux[0]); c.focus({ preventScroll: true }); c.closest('.champ,.photo').scrollIntoView({ block: 'center' }); return; }
    attente(1);
    try {
      try { await R.enregistrer(f); } catch (x) { if (x.code !== 'mdp' || !await reconnecter()) throw x; await R.enregistrer(f); }
      fermer(); await lister(); voir('liste'); dire(f.id ? 'Modifications enregistrées.' : visible ? 'Réalisation publiée.' : 'Réalisation enregistrée, masquée.');
    } catch (x) { if (fiche) err('fiche', x.message || 'L’enregistrement n’a pas abouti. Réessayez.'); else probleme(x); }
    attente(-1);
  };
  $('f-fiche').addEventListener('submit', e => { e.preventDefault(); enregistrer(fiche.id ? !!fiche.visible : true); });
  $('masquee').addEventListener('click', () => enregistrer(false));

  R.session().then(async ok => { if (ok) await lister(); voir(ok ? 'liste' : 'connexion'); }).catch(e => { voir('connexion'); probleme(e); });
})();
