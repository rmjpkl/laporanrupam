// Service Worker E-LAPOR
// Naikkan angka versi setiap kali ada perubahan file agar cache diperbarui.
const CACHE_VERSION = "v2";
const CACHE_NAME = "e-lapor-" + CACHE_VERSION;

const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.png",
  "./icon.svg",
  "./kalkulator.html",
  "./maintenance.html",
  "./assets/logo.png",
  "./assets/pembangunan.jpg",
  "./generateLaporan/index.html",
  "./jadwal/index.html",
  "./pencarianKamar/pencarianKamar.html",
  "./pencarianKamar/mapenaling.html",
  "./pencarianKamar/updatePenghuni.html",
  "./shiftPagi/menuShiftPagi.html",
  "./shiftPagi/astekapamPagi.html",
  "./shiftPagi/giatApelTampingDanSantri.html",
  "./shiftPagi/inventaris.html",
  "./shiftPagi/kontrolblokhunian.html",
  "./shiftPagi/kunjungan.html",
  "./shiftPagi/laporangeneral.html",
  "./shiftPagi/menyanikanlagukebangsaan.html",
  "./shiftPagi/pembagianMakanPagi.html",
  "./shiftPagi/pembagianMakanSiang.html",
  "./shiftPagi/penggeledahanPagi.html",
  "./shiftPagi/pintuSamping.html",
  "./shiftPagi/senamPagiWBP.html",
  "./shiftPagi/shalatDuhur.html",
  "./shiftPagi/trollingBandgang.html",
  "./shiftSiang/menuShiftSiang.html",
  "./shiftSiang/astekpamSiang.html",
  "./shiftSiang/inventaris.html",
  "./shiftSiang/kontrolblokhunian.html",
  "./shiftSiang/laporangeneral.html",
  "./shiftSiang/memasukanlansia.html",
  "./shiftSiang/pembagianMakanSore.html",
  "./shiftSiang/penggeledahan.html",
  "./shiftSiang/pintuSamping.html",
  "./shiftSiang/shalatAshar.html",
  "./shiftSiang/shalatIsya.html",
  "./shiftSiang/shalatMaghrib.html",
  "./shiftSiang/trollingBandgang.html",
  "./shiftMalam/menuShiftMalam.html",
  "./shiftMalam/astekpamMalam.html",
  "./shiftMalam/inventaris.html",
  "./shiftMalam/kontrolblokhunian.html",
  "./shiftMalam/laporangeneral.html",
  "./shiftMalam/laporankehadiranpejabat.html",
  "./shiftMalam/memasukanlansia.html",
  "./shiftMalam/penggeledahan.html",
  "./shiftMalam/shalatIsya.html",
  "./shiftMalam/shalatSubuh.html",
  "./shiftMalam/trollingBandgang.html",
];

// Pustaka eksternal yang dipakai dashboard, disimpan agar tampilan tetap utuh saat offline.
const CDN_PRECACHE = [
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.4/css/all.min.css",
  "https://stackpath.bootstrapcdn.com/bootstrap/4.3.1/css/bootstrap.min.css",
  "https://fonts.googleapis.com/css2?family=Russo+One&family=Inter:wght@400;600&display=swap",
  "https://code.jquery.com/jquery-3.3.1.slim.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/popper.js/1.14.7/umd/popper.min.js",
  "https://stackpath.bootstrapcdn.com/bootstrap/4.3.1/js/bootstrap.min.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // File lokal: satu file gagal tidak menggagalkan seluruh instalasi.
      await Promise.all(
        PRECACHE.map((url) =>
          cache.add(url).catch((err) => console.warn("Gagal cache:", url, err))
        )
      );
      // File CDN: mode no-cors agar tetap bisa disimpan.
      await Promise.all(
        CDN_PRECACHE.map((url) =>
          fetch(url, { mode: "no-cors" })
            .then((res) => cache.put(url, res))
            .catch(() => {})
        )
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("e-lapor-") && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  // Halaman HTML: coba jaringan dulu (agar update langsung terlihat), cadangan dari cache.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() =>
          caches
            .match(req, { ignoreSearch: true })
            .then((hit) => hit || caches.match("./index.html"))
        )
    );
    return;
  }

  // Data Google Sheets: utamakan jaringan agar data selalu terbaru, cache hanya untuk offline.
  if (url.hostname === "docs.google.com") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && (res.ok || res.type === "opaque")) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Aset lain (gambar, CSS, JS, font): tampilkan dari cache, perbarui di latar belakang.
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && (res.ok || res.type === "opaque")) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
