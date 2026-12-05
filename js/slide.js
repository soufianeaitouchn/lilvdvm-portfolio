/* -----------------------------------------------------------------------------
   Moving between pages: the page being left blurs and fades to black, and the
   next one comes up out of the blur, while the row of links holds still in
   the middle.

   The pages are separate documents, so the way out is played here and the
   next page is told how it was arrived at, so it plays the way in.
----------------------------------------------------------------------------- */

(function () {
  "use strict";

  /* Whether each page's links sit in the middle (all of them do now). */
  var PAGES = {
    index: { mid: true },
    works: { mid: true },
    infos: { mid: true },
    contact: { mid: true },
    gallery: { mid: true }
  };

  var BLUR_OUT = 600; // matches the dissolve in the stylesheet

  function pageOf(path) {
    var m = path.match(/\/(index|works|infos|contact|gallery)\.html$/);
    if (m) return m[1];
    return /\/$/.test(path) ? "index" : null; // the site root serves the home page
  }

  var here = pageOf(location.pathname);
  if (!here) return;

  var root = document.documentElement;
  var busy = false;

  document.addEventListener("click", function (event) {
    if (event.defaultPrevented || event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    var link = event.target.closest("a[href]");
    if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;

    var url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;
    var target = pageOf(url.pathname);
    if (!target) return;

    /* The page already open: nothing to go to, so no reload and no black
       fade - just back to the top if it has been scrolled. */
    if (target === here && !url.hash) {
      event.preventDefault();
      if (window.scrollY > 0) {
        if (window.lenis) window.lenis.scrollTo(0);
        else window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }
    if (target === here) return;

    if (busy) {
      event.preventDefault();
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    event.preventDefault();
    busy = true;
    if (window.lenis) window.lenis.stop();

    /* Every move between pages is the same dissolve: the page goes soft and
       fades to black, and the next one comes up out of the blur (its head
       script reads the flag and adds arrive-blur). The row of links stays
       sharp throughout. A page with a farewell of its own plays it first -
       Works sends its cards away one by one - and the blur begins once they
       have all gone; Infos holds its film on the frame it was showing. */
    var before = { wait: 0 };
    window.dispatchEvent(new CustomEvent("slide:leave", { detail: before }));
    var blurAt = Math.max(before.wait || 0, 0);
    var blur = function () {
      root.classList.add("is-blurring");
      setTimeout(dissolve, BLUR_OUT + 120);
    };
    var dissolve = function () {
      if (dissolve.done) return;
      dissolve.done = true;
      try {
        sessionStorage.setItem("lilvdvm:arrive", JSON.stringify({
          how: "slide", mid: PAGES[here].mid, blur: true, time: Date.now()
        }));
      } catch (e) {}
      location.href = link.href;
    };
    var page = document.querySelector("main");
    if (page) page.addEventListener("transitionend", function (e) {
      if (e.target === page && e.propertyName === "opacity") dissolve();
    });
    if (blurAt) setTimeout(blur, blurAt);
    else blur();
  });

  /* Coming back to a page out of the back/forward cache, it is exactly as it
     was left: mid-departure. Put it back. */
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    busy = false;
    root.classList.remove("is-sliding", "slide-nav-swap", "is-blurring", "is-fading");
    var stale = document.querySelectorAll(".slide-next");
    for (var i = 0; i < stale.length; i++) stale[i].remove();
    if (window.lenis) window.lenis.start();
  });
})();
