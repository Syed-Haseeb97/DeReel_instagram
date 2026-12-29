(() => {
  "use strict";

  const PUBLIC_REPO_API =
    "https://api.github.com/repos/Syed-Haseeb97/DeReel_instagram";
  const PUBLIC_RELEASE_API = `${PUBLIC_REPO_API}/releases/latest`;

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
    try {
      const localRes = await fetch("./latest.json", { cache: "no-store" });
      if (localRes.ok) applyReleaseMetadata(await localRes.json());
    } catch {
      // Static HTML defaults remain intact if offline.
    }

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

  async function syncStarCount() {
    const countEl = document.getElementById("gh-star-count");
    if (!countEl) return;
    try {
      const res = await fetch(PUBLIC_REPO_API, {
        headers: { Accept: "application/vnd.github+json" },
      });
      if (!res.ok) return;
      const repo = await res.json();
      const stars = Number(repo?.stargazers_count);
      if (Number.isFinite(stars) && stars > 0) {
        countEl.textContent = stars.toLocaleString();
        countEl.hidden = false;
      }
    } catch {
      // Leave count badge hidden if offline or rate-limited.
    }
  }

  syncLatestRelease();
  syncStarCount();

  // Progressive section reveals; content remains visible if observers are unavailable.
  if (!(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches || false) && "IntersectionObserver" in window) {
    document.documentElement.classList.add("reveal-ready");
    const revealTargets = document.querySelectorAll(
      ".editorial-band, .section-head, .feature-row, .compare-col, .install-steps li, .download-panel"
    );
    revealTargets.forEach((element, index) => {
      element.classList.add("reveal");
      if (element.classList.contains("feature-row")) {
        element.style.transitionDelay = `${(index % 2) * 90}ms`;
      }
    });
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
    revealTargets.forEach((element) => revealObserver.observe(element));
  }

  // Inline hero launch video controls + GPU/battery-friendly visibility pause
  const heroVideo = document.getElementById("hero-film-video");
  const playBtn = document.getElementById("film-toggle-play");
  const muteBtn = document.getElementById("film-toggle-mute");
  const muteLabel = document.getElementById("film-mute-label");
  const progressBar = document.getElementById("film-progress-bar");
  const iconPlay = playBtn?.querySelector(".icon-play");
  const iconPause = playBtn?.querySelector(".icon-pause");
  const iconMuted = muteBtn?.querySelector(".icon-muted");
  const iconUnmuted = muteBtn?.querySelector(".icon-unmuted");

  const prefersReducedMotion =
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches || false;
  let userPaused = prefersReducedMotion;
  let hasUnmutedOnce = false;
  let videoInView = true;

  function updateVideoUi() {
    if (!heroVideo) return;
    const paused = heroVideo.paused;
    if (iconPlay && iconPause) {
      iconPlay.toggleAttribute("hidden", !paused);
      iconPause.toggleAttribute("hidden", paused);
    }
    playBtn?.setAttribute("aria-label", paused ? "Play video" : "Pause video");

    const muted = heroVideo.muted;
    if (iconMuted && iconUnmuted) {
      iconMuted.toggleAttribute("hidden", !muted);
      iconUnmuted.toggleAttribute("hidden", muted);
    }
    muteBtn?.setAttribute("aria-pressed", String(muted));
    muteBtn?.setAttribute(
      "aria-label",
      muted ? "Unmute launch video" : "Mute launch video"
    );
    if (muteLabel) muteLabel.textContent = muted ? "Sound on" : "Mute";
  }

  function syncHeroPlayback() {
    if (!heroVideo) return;
    if (!userPaused && videoInView && !document.hidden) {
      heroVideo.play?.().catch(() => {});
    } else {
      heroVideo.pause?.();
    }
    updateVideoUi();
  }

  function togglePlay() {
    if (!heroVideo) return;
    if (heroVideo.paused) {
      userPaused = false;
      heroVideo.play?.().catch(() => {});
    } else {
      userPaused = true;
      heroVideo.pause?.();
    }
    updateVideoUi();
  }

  function toggleMute() {
    if (!heroVideo) return;
    if (heroVideo.muted) {
      heroVideo.muted = false;
      if (!hasUnmutedOnce) {
        heroVideo.currentTime = 0;
        hasUnmutedOnce = true;
      }
      userPaused = false;
      heroVideo.play?.().catch(() => {});
    } else {
      heroVideo.muted = true;
    }
    updateVideoUi();
  }

  if (heroVideo) {
    if (prefersReducedMotion) {
      heroVideo.removeAttribute("autoplay");
      heroVideo.pause?.();
    }
    updateVideoUi();

    heroVideo.addEventListener("click", toggleMute);
    heroVideo.addEventListener("play", updateVideoUi);
    heroVideo.addEventListener("pause", updateVideoUi);
    heroVideo.addEventListener("timeupdate", () => {
      if (!progressBar || !Number.isFinite(heroVideo.duration) || heroVideo.duration <= 0) {
        return;
      }
      const pct = Math.min(100, (heroVideo.currentTime / heroVideo.duration) * 100);
      progressBar.style.width = `${pct.toFixed(1)}%`;
    });

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          videoInView = entries.some((entry) => entry.isIntersecting);
          syncHeroPlayback();
        },
        { threshold: 0.08 }
      );
      io.observe(heroVideo);
    }
    document.addEventListener("visibilitychange", syncHeroPlayback);
  }

  playBtn?.addEventListener("click", togglePlay);
  muteBtn?.addEventListener("click", toggleMute);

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

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && qrModal && !qrModal.hidden) {
      closeQr();
    }
  });
})();

document.head.appendChild(Object.assign(document.createElement("script"), { src: "./fx.js" }));
