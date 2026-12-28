(() => {
  "use strict";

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

  // Hydrate latest release details from latest.json
  let activeDownloadUrl =
    document.querySelector("[data-download-link]")?.getAttribute("href") || "";

  fetch("./latest.json", { cache: "no-store" })
    .then((res) => (res.ok ? res.json() : null))
    .then((meta) => {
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
    })
    .catch(() => {
      // Static HTML defaults remain intact if offline.
    });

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
    if (event.key === "Escape" && qrModal && !qrModal.hidden) closeQr();
  });
})();
