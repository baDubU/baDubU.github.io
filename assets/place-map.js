// Place maps (B-03, 2026-11-24): one map component in place of the owner's old Google Maps frames
// (maps.google.com/maps?…&output=embed, an undocumented form Google can switch off at any time).
// The build writes <span class="place-map" data-lat data-lon data-z data-view> with the frame's own point and zoom;
// this script draws it with the site's own copy of Leaflet (assets/vendor/leaflet-1.9.4), only when the map comes
// near the screen. Satellite photos (Esri World Imagery) as the owner's frames showed them, or the street map
// (OpenStreetMap); a switch on the map changes between them. Without JavaScript it keeps its two buttons.
(function () {
  var maps = document.querySelectorAll('.place-map[data-lat]');
  if (!maps.length) return;
  var BASE = '/assets/vendor/leaflet-1.9.4/';
  var loading = null;

  function loadLeaflet() {
    if (window.L) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise(function (ok, fail) {
      var css = document.createElement('link');
      css.rel = 'stylesheet'; css.href = BASE + 'leaflet.css';
      document.head.appendChild(css);
      var js = document.createElement('script');
      js.src = BASE + 'leaflet.js'; js.onload = ok; js.onerror = fail;
      document.head.appendChild(js);
    });
    return loading;
  }

  function draw(fig) {
    if (fig.dataset.drawn) return;
    fig.dataset.drawn = '1';
    var lat = parseFloat(fig.dataset.lat), lon = parseFloat(fig.dataset.lon);
    var clat = parseFloat(fig.dataset.clat || fig.dataset.lat), clon = parseFloat(fig.dataset.clon || fig.dataset.lon);
    var z = Math.max(3, Math.min(19, parseInt(fig.dataset.z || '16', 10) || 16));
    if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
    var box = fig.querySelector('.place-map-box');
    loadLeaflet().then(function () {
      L.Icon.Default.imagePath = BASE + 'images/';
      var satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19, attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics'
      });
      var labels = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19
      });
      var street = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '&copy; OpenStreetMap contributors'
      });
      var hybrid = L.layerGroup([satellite, labels]);
      var map = L.map(box, {
        scrollWheelZoom: false,               // the page scrolls past the map; zoom with the buttons or two fingers
        dragging: !L.Browser.mobile,
        layers: [fig.dataset.view === 'map' ? street : hybrid]
      }).setView([clat, clon], z);
      L.control.layers({ 'Satellite': hybrid, 'Map': street }, null, { collapsed: false }).addTo(map);
      var stops = null;
      try { stops = fig.dataset.stops ? JSON.parse(fig.dataset.stops) : null; } catch (e) { stops = null; }
      if (stops && stops.length) {
        // A route (B-132): every stop a pin with its letter, as in the owner's list under the map; its name on hover
        // or tap; the map fitted round them all
        var bounds = [];
        stops.forEach(function (s) {
          var letter = String(s[2]).split('.')[0];
          L.marker([s[0], s[1]], {
            title: s[2], alt: s[2], keyboard: true,
            icon: L.divIcon({ className: 'place-map-stop', html: letter.replace(/ and /, '/'), iconSize: [30, 30], iconAnchor: [15, 15] })
          }).bindTooltip(s[2]).addTo(map);
          bounds.push([s[0], s[1]]);
        });
        map.fitBounds(bounds, { padding: [24, 24] });
      } else {
        L.marker([lat, lon], { title: fig.dataset.label || 'GPS location', alt: fig.dataset.label || 'GPS location' }).addTo(map);
      }
      box.classList.add('ready');
    }).catch(function () {
      box.textContent = 'The map could not load. Use the buttons below.';
      box.classList.add('failed');
    });
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { io.unobserve(e.target); draw(e.target); }
      });
    }, { rootMargin: '400px 0px' });
    maps.forEach(function (f) { io.observe(f); });
  } else {
    maps.forEach(draw);
  }
})();
