/* Articles de /tech/ : bouton clair / sombre, retour vers le lieu de la gare d'où l'on vient, sommaire, flèche « remonter en haut », articles suivants.
   Le ton est déjà posé sur <html data-ton> par le petit script en tête de page, avant le premier affichage. */
(() => {
  const racine = document.documentElement, CLE = 'articles.ton', clair = matchMedia('(prefers-color-scheme:light)');
  const garde = () => { try { const t = localStorage.getItem(CLE); return t === 'clair' || t === 'sombre' ? t : null; } catch { return null; } };
  const SOLEIL = '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7"/>';
  const LUNE = '<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z"/>';

  const bouton = document.createElement('button');
  bouton.type = 'button'; bouton.className = 'ton';
  function poser(ton) {
    racine.dataset.ton = ton;
    const vers = ton === 'clair' ? 'sombre' : 'clair';                       // le bouton nomme le ton qu'il donnera
    bouton.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${vers === 'clair' ? SOLEIL : LUNE}</svg><span>${vers === 'clair' ? 'Clair' : 'Sombre'}</span>`;
    bouton.setAttribute('aria-label', vers === 'clair' ? 'Clair : passer au ton clair' : 'Sombre : passer au ton sombre');
  }
  const accorder = () => poser(garde() || (clair.matches ? 'clair' : 'sombre'));
  bouton.addEventListener('click', () => {
    const ton = racine.dataset.ton === 'clair' ? 'sombre' : 'clair';
    try { localStorage.setItem(CLE, ton); } catch { /* navigation privée : le choix vaut pour cette page */ }
    poser(ton);
  });
  clair.addEventListener('change', accorder);                                // sans choix gardé, on suit l'appareil
  addEventListener('storage', e => { if (e.key === CLE || e.key === null) accorder(); });

  /* venu de la scène de la gare ? sinon, pas de fondu : la page où l'on retourne (la liste du téléphone) ne le connaît pas */
  let deLaGare = false; try { const d = new URL(document.referrer); deLaGare = d.origin === location.origin && d.pathname === '/tech/'; } catch { /* arrivé directement */ }
  if (!deLaGare) document.head.append(Object.assign(document.createElement('style'), { textContent: '@view-transition { navigation: none; }' }));

  /* « ruelle.lieu » = {id, nom}, écrit par la gare au clic ; absent ou illisible : retour à la liste */
  function retours() {
    let lieu = null;
    try { lieu = JSON.parse(sessionStorage.getItem('ruelle.lieu')); } catch { /* illisible */ }
    const vrai = lieu && typeof lieu.id === 'string' && lieu.id && typeof lieu.nom === 'string' && lieu.nom.trim();
    document.querySelectorAll('a.retour').forEach(a => {
      a.textContent = '← ' + (vrai ? lieu.nom.trim() : 'Tech & IA');
      a.href = '/tech/' + (vrai ? '#' + encodeURIComponent(lieu.id) : '');
      /* venu de la gare dans cet onglet : « ← Lieu » fait le même chemin que le retour du navigateur (l'heure choisie, la place dans la liste, un historique qui ne s'allonge pas) */
      a.onclick = e => {
        if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || history.length < 2) return;
        if (deLaGare) { e.preventDefault(); history.back(); }
      };
    });
  }

  /* arbre des versions plus large que son cadre (porte) : on l'ouvre sur sa racine, au milieu */
  const arbre = document.getElementById('arbre');
  if (arbre) new MutationObserver(() => { arbre.scrollLeft = (arbre.scrollWidth - arbre.clientWidth) / 2; }).observe(arbre, { childList: true });

  /* typographie : le signe double et le guillemet ne passent plus seuls à la ligne (les espaces deviennent insécables à l'affichage, les mots et le code ne bougent pas) */
  function insecables(noeud) {
    const w = document.createTreeWalker(noeud, NodeFilter.SHOW_TEXT);
    for (let n = noeud.nodeType === 3 ? noeud : w.nextNode(); n; n = w.nextNode()) {
      if (!n.parentElement || n.parentElement.closest('pre,code,script,style,svg')) continue;
      const t = n.data.replace(/ (?=[:;?!»%](?![\w=]))/g, '\u00a0').replace(/« /g, '«\u00a0');
      if (t !== n.data) n.data = t;
    }
  }
  insecables(document.body);
  new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(insecables))).observe(document.body, { childList: true, subtree: true });

  /* ---- Repères de lecture : tout part des <h2> de la page ---- */
  const barre = document.querySelector('.barre'), corps = document.querySelector('main'), titre = document.querySelector('h1');
  const LIEUX = { tutos: 'Tutos', veille: 'Veille', chantiers: 'Chantiers', methode: 'Méthode' };
  const cree = (balise, props = {}, ...enfants) => { const n = Object.assign(document.createElement(balise), props); n.append(...enfants); return n; };
  const calme = matchMedia('(prefers-reduced-motion:reduce)');
  /* un saut court glisse, un long saute : vingt écrans qui défilent ne servent à rien */
  const aller = y => scrollTo({ top: y, behavior: calme.matches || Math.abs(scrollY - y) > 3 * innerHeight ? 'instant' : 'smooth' });

  function entete() {
    const date = document.querySelector('.date'), lieu = LIEUX[racine.dataset.lieu];
    if (!date || document.body.dataset.sujet) return;
    const t = date.firstChild;                                               // une date écrite 2026-12-29 se lit « 29 décembre 2026 »
    if (t?.nodeType === 3) t.data = t.data.replace(/^(\d{4})-(\d\d)-(\d\d)/, (_, a, m, j) => new Date(+a, m - 1, +j).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }));
    let mots = 0;                                                            // les replis (notices, scripts) ne comptent pas dans la lecture
    const w = document.createTreeWalker(corps, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (!n.parentElement.closest('details,script,style,pre,svg,noscript')) mots += (n.data.match(/[\p{L}\d]+/gu) || []).length;
    if (lieu) date.prepend(cree('span', { className: 'lieu', textContent: lieu }), ' · ');
    date.append(' · ' + Math.max(1, Math.round(mots / 220)) + ' min de lecture');
  }

  function sommaire() {
    const T = [...corps.querySelectorAll('h2,h3')].filter(h => !h.closest('details,aside,.card,.suite,.fiche')), pris = new Set([...document.querySelectorAll('[id]')].map(n => n.id));
    if (T.filter(h => h.tagName === 'H2').length < 3) return null;
    for (const h of T) if (!h.id) {
      const base = h.textContent.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'partie';
      let id = base; for (let k = 2; pris.has(id); k++) id = base + '-' + k;
      pris.add(h.id = id);
    }
    const liste = () => cree('ol', { className: 'plan' }, ...T.map(h => cree('li', { className: h.tagName === 'H3' ? 'sous' : '' }, cree('a', { href: '#' + h.id, textContent: h.textContent }))));
    const marge = cree('nav', { className: 'marge' }, liste()); marge.setAttribute('aria-label', 'Sommaire');
    const ferme = cree('button', { type: 'button', textContent: '×' }); ferme.setAttribute('aria-label', 'Fermer le sommaire');
    const feuille = cree('dialog', { className: 'feuille' }, cree('header', {}, cree('span', { textContent: 'Sommaire' }), ferme), liste()); feuille.setAttribute('aria-label', 'Sommaire');
    const som = cree('button', { type: 'button', className: 'som', innerHTML: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5h16M4 12h11M4 17.5h14"/></svg><span>Sommaire</span>' });
    som.setAttribute('aria-haspopup', 'dialog');
    som.onclick = () => { feuille.showModal(); feuille.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' }); };
    ferme.onclick = () => feuille.close();
    feuille.onclick = e => { if (e.target === feuille || e.target.closest('a')) feuille.close(); };   // toucher à côté ferme aussi
    for (const zone of [marge, feuille]) zone.addEventListener('click', e => {
      const a = e.target.closest('a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); const h = document.getElementById(a.hash.slice(1));
      history.replaceState(history.state, '', a.hash);                       // l'adresse se partage, mais « précédent » ramène toujours à la gare
      h.tabIndex = -1; h.focus({ preventScroll: true }); aller(scrollY + h.getBoundingClientRect().top - 76);
    });
    const ici = cree('span', { className: 'ici' }); ici.setAttribute('aria-hidden', 'true');
    barre.append(ici, som); barre.after(marge); document.body.append(feuille);   // la marge suit la barre : même ordre au clavier
    if (location.hash) { let h = null; try { h = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { /* adresse abîmée */ } if (h && T.includes(h)) h.scrollIntoView(); }

    const encore = () => marge.classList.toggle('reste', marge.scrollHeight - marge.clientHeight - marge.scrollTop > 4);
    marge.addEventListener('scroll', encore, { passive: true });
    let dernier;
    return () => {
      let k = -1; T.forEach((h, i) => { if (h.getBoundingClientRect().top < innerHeight * .3) k = i; });
      const m = marge.getBoundingClientRect();                               // la marge n'est libre que si aucun bloc large ne passe dessous
      racine.classList.toggle('rail', innerWidth >= 1400 && titre.getBoundingClientRect().top < m.top &&
        ![...corps.children, corps].some(n => { const r = n.getBoundingClientRect(); return n !== titre && r.width && r.left < m.right + 6 && r.bottom > m.top - 12 && r.top < m.bottom + 12 && n.offsetParent; }));
      encore();
      if (k === dernier) return; dernier = k;
      let chef = k; while (chef > 0 && T[chef].tagName === 'H3') chef--;
      ici.textContent = k < 0 ? titre.textContent : T[chef].textContent;
      for (const z of [marge, feuille]) z.querySelectorAll('li').forEach((li, i) => {
        let p = i; while (p > 0 && T[p].tagName === 'H3') p--;
        li.classList.toggle('ouvert', p === chef);
        if (i === k) li.firstChild.setAttribute('aria-current', 'location'); else li.firstChild.removeAttribute('aria-current');
      });
      const a = marge.querySelector('[aria-current]'); if (a) marge.scrollTop = a.offsetTop - marge.clientHeight / 2;
    };
  }

  function fleche() {
    const b = cree('button', { type: 'button', className: 'haut-page', innerHTML: '<svg viewBox="0 0 46 46" aria-hidden="true"><circle class="rond" cx="23" cy="23" r="21.5"/><circle class="part" cx="23" cy="23" r="21.5" pathLength="100" stroke-dasharray="0 100"/><path class="fl" d="M23 31V16M16.5 22 23 15.5 29.5 22"/></svg>' });
    b.setAttribute('aria-label', 'Remonter en haut de la page'); b.title = 'Remonter en haut';
    b.onclick = () => { titre.tabIndex = -1; titre.focus({ preventScroll: true }); aller(0); };
    document.body.append(b);
    const part = b.querySelector('.part');
    return () => {
      const total = racine.scrollHeight - innerHeight;
      racine.classList.toggle('loin', scrollY > 1.5 * innerHeight); racine.classList.toggle('bout', scrollY > total - innerHeight * .6);
      part.setAttribute('stroke-dasharray', `${total > 0 ? Math.min(100, 100 * scrollY / total).toFixed(1) : 0} 100`);
    };
  }

  function suivants() {
    const fin = document.querySelector('p.fin'); if (!fin) return;
    fetch('/tech/articles.json').then(r => r.json()).then(L => {
      const autres = L.filter(a => '/tech/' + a.lien !== location.pathname.replace(/index\.html$/, '')), mien = racine.dataset.lieu;
      /* la même boutique d'abord, en commençant par les voisins de date ; sinon les plus récents */
      const moi = L.findIndex(a => !autres.includes(a)), loin = new Map(L.map((a, i) => [a, Math.abs(i - moi)]));
      autres.sort((a, b) => (b.lieu === mien) - (a.lieu === mien) || (a.lieu === mien ? loin.get(a) - loin.get(b) : b.date.localeCompare(a.date)));
      if (!autres.length) return;
      const s = cree('section', { className: 'suite' }, cree('h2', { textContent: 'À lire ensuite' }), ...autres.slice(0, 2).map(a => {
        const n = cree('a', { href: '/tech/' + a.lien }, cree('small', { textContent: LIEUX[a.lieu] || 'Tech & IA' }), cree('b', { textContent: a.titre }), cree('span', { textContent: a.resume }));
        if (a.lieu) n.dataset.lieu = a.lieu; return n;
      }));
      fin.before(s);
    }).catch(() => { /* sans la liste, le lien de retour suffit */ });
  }

  /* tableau, schéma ou code qui continue à droite : son bord s'estompe */
  function bords() {
    const B = [...document.querySelectorAll('.tw,.sch,.planche,main pre')], juge = b => b.classList.toggle('reste', b.scrollWidth - b.clientWidth - b.scrollLeft > 4);
    const o = new ResizeObserver(l => l.forEach(e => juge(e.target)));
    for (const b of B) { o.observe(b); b.addEventListener('scroll', () => juge(b), { passive: true }); }
  }

  accorder(); retours();
  if (corps && titre && barre) {
    entete(); suivants(); bords();
    const suivre = [sommaire(), fleche()].filter(Boolean);
    let avant = scrollY, prevu = false, arret;
    const regarde = () => {
      prevu = false; suivre.forEach(f => f());
      racine.classList.toggle('lit', titre.getBoundingClientRect().bottom < 56);
      if (Math.abs(scrollY - avant) > 6) { racine.classList.toggle('descend', scrollY > avant && scrollY > 300); avant = scrollY; }
    };
    const demande = () => {
      racine.classList.remove('pose'); clearTimeout(arret); arret = setTimeout(() => racine.classList.add('pose'), 600); if (!prevu) { prevu = true; requestAnimationFrame(regarde); } };
    addEventListener('scroll', demande, { passive: true }); addEventListener('resize', demande);
    new ResizeObserver(demande).observe(document.body); regarde();
  }
  barre?.append(bouton);
  addEventListener('pageshow', e => { if (e.persisted) { accorder(); retours(); } });   // page ressortie de la mémoire du navigateur
})();
