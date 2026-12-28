(() => {
  "use strict";

  const PUBLIC_RELEASE_API =
    "https://api.github.com/repos/Syed-Haseeb97/DeReel_instagram/releases/latest";

  const tabButtons = document.querySelectorAll(".tab-btn");
  const screens = document.querySelectorAll(".app-screen");

  function showScreen(name) {
    screens.forEach((screen) => {
      screen.hidden = screen.dataset.screen !== name;
    });
    const tabKey = name === "locked-reel" ? "dms" : name;
    tabButtons.forEach((btn) => {
      const active = btn.dataset.tab === tabKey;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => showScreen(btn.dataset.tab));
  });

  document.querySelectorAll("[data-jump-screen]").forEach((el) => {
    el.addEventListener("click", () => showScreen(el.dataset.jumpScreen));
  });

  // Locked Reel interactive joke
  const trySwipeBtn = document.getElementById("try-swipe-btn");
  const reelCard = document.getElementById("reel-demo-card");
  const lockToast = document.getElementById("reel-lock-toast");
  const quips = [
    "Locked to this reel. Nice try.",
    "Nope. Still just Maya's clip.",
    "No rabbit hole behind this door.",
  ];
  let swipeAttempts = 0;

  if (trySwipeBtn && reelCard && lockToast) {
    trySwipeBtn.addEventListener("click", () => {
      reelCard.classList.remove("nudge");
      void reelCard.offsetWidth;
      reelCard.classList.add("nudge");
      lockToast.textContent = quips[swipeAttempts % quips.length];
      swipeAttempts += 1;
    });
  }

  // Hydrate all version labels, APK size, date, SHA-256, links, and QR target.
  let activeDownloadUrl =
    document.querySelector("[data-download-link]")?.getAttribute("href") || "";

  function formatMegabytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "";
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function extractSha256(asset, releaseBody) {
    const digest = typeof asset?.digest === "string" ? asset.digest : "";
    if (digest.toLowerCase().startsWith("sha256:")) {
      const hex = digest.slice(7).trim();
      if (/^[a-fA-F0-9]{64}$/.test(hex)) return hex.toLowerCase();
    }
    const body = typeof releaseBody === "string" ? releaseBody : "";
    const match = body.match(/sha-?256[:\s`]+([a-fA-F0-9]{64})/i);
    return match ? match[1].toLowerCase() : "";
  }

  function applyReleaseMetadata(meta) {
    if (!meta || !meta.downloadUrl) return;
    activeDownloadUrl = meta.downloadUrl;
    document.querySelectorAll("[data-download-link]").forEach((a) => {
      a.setAttribute("href", meta.downloadUrl);
    });
    if (meta.releaseUrl) {
      document.querySelectorAll("[data-release-link]").forEach((a) => {
        a.setAttribute("href", meta.releaseUrl);
      });
    }
    if (meta.tag) {
      document.querySelectorAll("[data-version-label]").forEach((el) => {
        el.textContent = meta.tag;
      });
    }
    if (meta.apkName) {
      document.querySelectorAll("[data-apk-name]").forEach((el) => {
        el.textContent = meta.apkName;
      });
    }
    if (meta.sizeLabel) {
      document.querySelectorAll("[data-size-label]").forEach((el) => {
        el.textContent = meta.sizeLabel;
      });
    }
    if (meta.minAndroid) {
      document.querySelectorAll("[data-min-android]").forEach((el) => {
        el.textContent = meta.minAndroid;
      });
    }
    if (meta.publishedAt) {
      document.querySelectorAll("[data-date-label]").forEach((el) => {
        el.textContent = meta.publishedAt;
      });
    }
    if (meta.sha256) {
      document.querySelectorAll("[data-sha256]").forEach((el) => {
        el.textContent = meta.sha256;
      });
    }
  }

  async function syncLatestRelease() {
    // 1. Apply bundled latest.json immediately for instant paint.
    try {
      const localRes = await fetch("./latest.json", { cache: "no-store" });
      if (localRes.ok) applyReleaseMetadata(await localRes.json());
    } catch {
      // Static HTML defaults remain intact if offline.
    }

    // 2. Fetch live GitHub Releases so any newly published v* tag updates every
    //    version badge, file size, date, checksum, download link, and QR code
    //    automatically — with zero website rebuild or redeploy required.
    try {
      const ghRes = await fetch(PUBLIC_RELEASE_API, {
        headers: { Accept: "application/vnd.github+json" },
        cache: "no-store",
      });
      if (!ghRes.ok) return;
      const release = await ghRes.json();
      const assets = Array.isArray(release.assets) ? release.assets : [];
      const apkAsset = assets.find(
        (a) =>
          typeof a?.name === "string" &&
          a.name.toLowerCase().endsWith(".apk") &&
          typeof a?.browser_download_url === "string" &&
          a.browser_download_url.startsWith("https://")
      );
      if (!apkAsset || !release.tag_name) return;

      applyReleaseMetadata({
        tag: release.tag_name,
        apkName: apkAsset.name,
        downloadUrl: apkAsset.browser_download_url,
        releaseUrl: release.html_url || "",
        sizeLabel: formatMegabytes(Number(apkAsset.size)),
        publishedAt: typeof release.published_at === "string"
          ? release.published_at.slice(0, 10)
          : "",
        sha256: extractSha256(apkAsset, release.body),
      });
    } catch {
      // Keep latest.json / static defaults if GitHub API is unreachable.
    }
  }

  syncLatestRelease();

  // Copy SHA-256 checksum
  const copyBtn = document.getElementById("copy-sha-btn");
  const shaEl = document.getElementById("sha256-value");
  if (copyBtn && shaEl) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(shaEl.textContent.trim());
        copyBtn.textContent = "Copied";
        setTimeout(() => {
          copyBtn.textContent = "Copy";
        }, 1600);
      } catch {
        copyBtn.textContent = "Select manually";
      }
    });
  }

  // QR modal
  const qrModal = document.getElementById("qr-modal");
  const openQrBtn = document.getElementById("open-qr-btn");
  const closeQrBtn = document.getElementById("close-qr-btn");
  const qrBackdrop = document.getElementById("qr-backdrop");
  const qrImage = document.getElementById("qr-image");

  function openQr() {
    if (!qrModal || !qrImage) return;
    const encoded = encodeURIComponent(activeDownloadUrl);
    qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=4&data=${encoded}`;
    qrModal.hidden = false;
    closeQrBtn?.focus();
  }

  function closeQr() {
    if (!qrModal) return;
    qrModal.hidden = true;
    openQrBtn?.focus();
  }

  openQrBtn?.addEventListener("click", openQr);
  closeQrBtn?.addEventListener("click", closeQr);
  qrBackdrop?.addEventListener("click", closeQr);

  // Launch film cinema modal
  const filmModal = document.getElementById("film-modal");
  const openFilmBtn = document.getElementById("open-film-btn");
  const closeFilmBtn = document.getElementById("close-film-btn");
  const filmBackdrop = document.getElementById("film-backdrop");
  const filmVideo = document.getElementById("film-video");

  // Pause ambient hero video when scrolled offscreen, tab hidden, or cinema modal open
  // so CPU/GPU decode drops to zero while reading the rest of the page.
  const heroBgVideo = document.querySelector(".hero-bg-video");
  let heroInView = true;

  function syncHeroVideoPlayback() {
    if (!heroBgVideo) return;
    const modalOpen = Boolean(filmModal && !filmModal.hidden);
    if (heroInView && !document.hidden && !modalOpen) {
      heroBgVideo.play?.().catch(() => {});
    } else {
      heroBgVideo.pause?.();
    }
  }

  if (heroBgVideo && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        heroInView = entries.some((entry) => entry.isIntersecting);
        syncHeroVideoPlayback();
      },
      { threshold: 0.05 }
    );
    io.observe(heroBgVideo);
  }
  document.addEventListener("visibilitychange", syncHeroVideoPlayback);

  function openFilm() {
    if (!filmModal) return;
    filmModal.hidden = false;
    syncHeroVideoPlayback();
    closeFilmBtn?.focus();
    filmVideo?.play?.().catch(() => {});
  }

  function closeFilm() {
    if (!filmModal) return;
    filmVideo?.pause?.();
    filmModal.hidden = true;
    syncHeroVideoPlayback();
    openFilmBtn?.focus();
  }

  openFilmBtn?.addEventListener("click", openFilm);
  closeFilmBtn?.addEventListener("click", closeFilm);
  filmBackdrop?.addEventListener("click", closeFilm);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (qrModal && !qrModal.hidden) closeQr();
      if (filmModal && !filmModal.hidden) closeFilm();
    }
  });
})();
