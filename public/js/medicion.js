/* Medición de visitas con Google Analytics 4 + aviso de cookies.
   Para activarla solo pega tu ID de medición (empieza con "G-") en GA_ID.
   Mientras GA_ID esté vacío no se carga nada ni aparece el aviso. */
(function () {
  var GA_ID = ""; // Ej. "G-AB12CD34EF"
  var CLAVE = "marealik-cookies"; // "si" | "no"

  // Cualquier parte del sitio puede llamar medir("evento", {datos}); si no hay permiso, no hace nada.
  window.medir = function (evento, datos) {
    if (window.gtag && leer() === "si") window.gtag("event", evento, datos || {});
  };
  if (!GA_ID) return;

  function leer() { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } }
  function guardar(v) { try { localStorage.setItem(CLAVE, v); } catch (e) {} }

  function cargar() {
    if (window.gtag) return;
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA_ID, { anonymize_ip: true });
  }

  function aviso() {
    var css = document.createElement("style");
    css.textContent =
      ".cookies-aviso{position:fixed;left:16px;bottom:16px;z-index:9999;max-width:380px;padding:16px 18px;border-radius:14px;" +
      "background:rgba(6,16,36,.96);border:1px solid rgba(110,193,255,.25);color:#E8F1FF;font:14px/1.5 Inter,system-ui,sans-serif;" +
      "box-shadow:0 18px 50px rgba(0,0,0,.45)}" +
      ".cookies-aviso p{margin:0 0 12px}.cookies-aviso a{color:#6EC1FF}" +
      ".cookies-aviso div{display:flex;gap:8px;flex-wrap:wrap}" +
      ".cookies-aviso button{font:600 14px Inter,system-ui,sans-serif;border-radius:999px;padding:9px 16px;cursor:pointer;border:1px solid rgba(232,241,255,.3);background:transparent;color:#E8F1FF}" +
      ".cookies-aviso button.si{background:#00D1C1;border-color:#00D1C1;color:#04122B}" +
      ".cookies-aviso button:focus-visible{outline:2px solid #6EC1FF;outline-offset:2px}" +
      "@media(max-width:600px){.cookies-aviso{left:12px;right:12px;bottom:12px;max-width:none}}";
    document.head.appendChild(css);
    var caja = document.createElement("div");
    caja.className = "cookies-aviso";
    caja.setAttribute("role", "dialog");
    caja.setAttribute("aria-label", "Aviso de cookies");
    caja.innerHTML =
      '<p>Usamos cookies de Google Analytics para saber cuántas personas visitan la página y qué secciones les sirven. ' +
      'No vendemos tus datos. <a href="/aviso-de-privacidad.html#cookies">Más información</a></p>' +
      '<div><button class="si" type="button">Aceptar</button><button class="no" type="button">Solo las necesarias</button></div>';
    document.body.appendChild(caja);
    caja.querySelector(".si").onclick = function () { guardar("si"); caja.remove(); cargar(); };
    caja.querySelector(".no").onclick = function () { guardar("no"); caja.remove(); };
  }

  var v = leer();
  if (v === "si") cargar();
  else if (v !== "no") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", aviso);
    else aviso();
  }
  // Para cambiar de opinión desde el aviso de privacidad
  window.cambiarCookies = function () { try { localStorage.removeItem(CLAVE); } catch (e) {} location.reload(); };
})();
