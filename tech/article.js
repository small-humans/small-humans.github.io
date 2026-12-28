/* Articles de /tech/ : bouton clair / sombre et lien de retour vers le lieu de la gare d'où l'on vient.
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

  accorder(); retours();
  document.querySelector('.barre')?.append(bouton);
  addEventListener('pageshow', e => { if (e.persisted) { accorder(); retours(); } });   // page ressortie de la mémoire du navigateur
})();
