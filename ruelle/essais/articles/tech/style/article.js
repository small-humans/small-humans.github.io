/* L'HEURE DE LA RUELLE, reprise par les articles.
   Ordre : ?heure=soir dans l'adresse (la ruelle le donne), sinon la dernière heure vue pendant la visite, sinon l'heure qu'il est chez le visiteur.
   LE TON DE LA PAGE : claire à l'aube et au jour, sombre le soir et la nuit. Le bouton soleil / lune change la page seule, jamais l'image du haut.
   Le choix du lecteur est gardé pour ses prochaines lectures ; s'il revient au ton de l'heure, la page suit de nouveau l'heure.
   Sans ce fichier, les articles restent lisibles : ils prennent les couleurs du soir. Pour ôter le bouton : BOUTON = false. */
(function () {
  var BOUTON = true, H = { aube: 330, jour: 510, soir: 1050, nuit: 1290 };          // mêmes bornes que la ruelle : 5 h 30, 8 h 30, 17 h 30, 21 h 30
  var page = document.documentElement, choisie = new URLSearchParams(location.search).get('heure');
  function garde(h) { try { sessionStorage.setItem('ruelle-heure', h); } catch (e) {} }
  if (choisie in H) garde(choisie); else { try { choisie = sessionStorage.getItem('ruelle-heure'); } catch (e) {} if (!(choisie in H)) choisie = ''; }
  var d = new Date(), m = d.getHours() * 60 + d.getMinutes(), noms = Object.keys(H);
  page.setAttribute('data-heure', choisie || noms.filter(function (h) { return m >= H[h]; }).pop() || 'nuit');     // avant l'affichage : jamais d'éclair d'une autre couleur
  var auto = /aube|jour/.test(page.dataset.heure) ? 'clair' : 'obscur', voulu = ''; if (BOUTON) try { voulu = localStorage.getItem('articles-ton'); } catch (e) {}
  page.setAttribute('data-ton', /^(clair|obscur)$/.test(voulu) ? voulu : auto);

  addEventListener('DOMContentLoaded', function () {
    /* le retour garde l'heure choisie et rouvre la liste de la boutique */
    var retour = document.querySelector('main > p:first-child a, .haut > p:first-child a, #retour'), vers = retour && retour.getAttribute('href');
    function dis() { if (retour && /^(\.\.\/)+$/.test(vers) && retour.textContent.indexOf('Tech') >= 0) retour.setAttribute('href', vers + (choisie ? '?heure=' + choisie : '') + (page.dataset.lieu ? '#' + page.dataset.lieu : '')); }
    dis();

    /* le bouton clair / obscur : un soleil, un curseur, une lune */
    if (BOUTON) {
      var b = document.createElement('button'), dessin = function (d) { return '<svg viewBox="0 0 7 7" aria-hidden="true"><path d="' + d + '"/></svg>'; };
      b.id = 'ton'; b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-label', 'Page sombre');
      b.innerHTML = dessin('M3 0h1v1h-1zM1 1h1v1h-1zM5 1h1v1h-1zM2 2h3v3h-3zM0 3h1v1h-1zM6 3h1v1h-1zM1 5h1v1h-1zM5 5h1v1h-1zM3 6h1v1h-1z') + '<i></i>' + dessin('M2 0h2v1h-1v1h-1zM1 1h2v4h-2zM0 2h1v3h-1zM3 4h1v1h3v1h-1v1h-4v-1h-1v-1h2z');
      var montre = function () { var o = page.dataset.ton === 'obscur'; b.setAttribute('aria-checked', o); b.title = o ? 'Passer en page claire' : 'Passer en page sombre'; };
      b.onclick = function () { var t = page.dataset.ton === 'obscur' ? 'clair' : 'obscur'; page.setAttribute('data-ton', t); montre(); try { if (t === auto) localStorage.removeItem('articles-ton'); else localStorage.setItem('articles-ton', t); } catch (e) {} };
      montre(); document.body.appendChild(b);
    }

    /* ponctuation française : « : ; ? ! », les guillemets et les grands nombres ne sont plus coupés en fin de ligne.
       Seulement à l'affichage : le fichier de l'article ne change pas, le code non plus. */
    function colle(r) {
      var w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT), t, x;
      while ((t = w.nextNode())) if (!t.parentNode.closest('pre, code, script, style')) {
        x = t.data.replace(/^(\d+\.) (?=\S)/, t.parentNode.nodeName === 'H2' ? '$1\u00a0' : '$1 ').replace(/ ([:;?!»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0'); if (x !== t.data) t.data = x;
      }
    }
    /* schémas : un texte plus long que sa case est réduit juste ce qu'il faut pour y tenir */
    document.querySelectorAll('main > svg').forEach(function (s) { if (s.viewBox.baseVal.width > 600) { var g = document.createElement('div'); g.className = 'glisse'; s.replaceWith(g); g.appendChild(s); } });      // les plus larges glissent sous le doigt, au téléphone
    function ajuste() {
      document.querySelectorAll('main svg, aside svg').forEach(function (s) {
        var cases = [].map.call(s.querySelectorAll('rect'), function (r) { return r.getBoundingClientRect(); }), tout = s.getBoundingClientRect(); if (!tout.width) return;
        s.querySelectorAll('text').forEach(function (t) {
          t.style.fontSize = t.style.transform = ''; var b = t.getBoundingClientRect(), y = (b.top + b.bottom) / 2, milieu = getComputedStyle(t).textAnchor === 'middle', x = milieu ? (b.left + b.right) / 2 : b.left + 1, un = tout.width / s.viewBox.baseVal.width;
          var c = cases.filter(function (r) { return x > r.left && x < r.right && y > r.top && y < r.bottom && r.height > b.height; }).sort(function (p, q) { return p.width - q.width; })[0];
          if (!c) { var sort = b.left < tout.left ? tout.left - b.left : b.right > tout.right ? tout.right - b.right : 0; if (sort) t.style.transform = 'translateX(' + (sort / un).toFixed(1) + 'px)'; return; }       // hors de toute case : on le ramène dans le dessin
          var place = (milieu ? 2 * Math.min(x - c.left, c.right - x) : c.right - b.left) - (milieu ? 10 : 5) * un;
          if (b.width > place) t.style.fontSize = (parseFloat(getComputedStyle(t).fontSize) * place / b.width).toFixed(2) + 'px';
        });
      });
      var a = document.getElementById('arbre'); if (a && !a.scrollLeft) a.scrollLeft = (a.scrollWidth - a.clientWidth) / 2;
    }
    colle(document.body); document.fonts.ready.then(ajuste); var bientot;
    new MutationObserver(function (l) { l.forEach(function (c) { c.addedNodes.forEach(function (e) { if (e.nodeType === 1) colle(e); }); }); clearTimeout(bientot); bientot = setTimeout(ajuste, 60); }).observe(document.body, { childList: true, subtree: true });
  });
})();
