/* Scroll-driven particle world and glass orbit */
(() => {
  const css = `
  @import url("https://fonts.googleapis.com/css2?family=VT323&display=swap");
  body{background:transparent;overflow-x:clip}body::before{display:none}
  #fx{position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
  .hero-wrap{background:transparent}.hero-wrap::before,.hero-wrap::after,.hero-copy::before{display:none}
  h1,.hero-copy h1,.section-head h2,.editorial-copy h2{font-family:VT323,monospace;font-weight:400;text-transform:uppercase;letter-spacing:0;line-height:.92}
  .hero-copy h1{font-size:clamp(4rem,8vw,7.6rem);background:none;color:#fff;text-shadow:-2px 0 #ff4f91aa,2px 0 #5fd8ffaa,0 0 34px #a66bff88}
  .section-head h2,.editorial-copy h2{font-size:clamp(2.8rem,5vw,4.6rem)}
  .site-header{position:fixed;inset:0 0 auto;background:none;border:0;backdrop-filter:none;-webkit-backdrop-filter:none}
  @media(max-width:960px){.site-header{background:linear-gradient(#050409 55%,transparent)}}
  .header-inner{width:calc(100% - 32px)}
  .header-nav{padding:6px 6px 6px 22px;border:1px solid #fff3;border-radius:99px;background:#0b0912aa;backdrop-filter:blur(16px);box-shadow:0 0 30px #a66bff44}
  .hero{min-height:100svh}
  .feature-row,.compare-section,.download-panel{background:linear-gradient(140deg,#ffffff1c,#a66bff14 45%,#0b091299);border-color:#ffffff38;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
  .orbit .features-section{height:420vh;width:100%;padding:0;border:0}
  .orbit .pin{position:sticky;top:0;height:100vh;overflow:hidden;perspective:1500px;display:flex;flex-direction:column;align-items:center;padding-top:96px}
  .orbit .section-spot-art{display:none}.orbit .section-head{text-align:center;margin:0}
  .orbit .feature-rows{display:block;position:relative;flex:1;width:360px;transform-style:preserve-3d}
  .orbit .feature-row{position:absolute;top:8%;left:0;width:360px;min-height:270px;box-shadow:inset 0 0 40px #ffffff14,0 0 60px #a66bff33}`;
  document.head.appendChild(Object.assign(document.createElement("style"), { textContent: css }));

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = Object.assign(document.createElement("canvas"), { id: "fx" });
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");

  const section = document.querySelector(".features-section");
  const cards = [...document.querySelectorAll(".feature-row")];
  const orbit = !still && section && innerWidth > 960 && innerHeight > 620;
  if (orbit) {
    const pin = document.createElement("div");
    pin.className = "pin";
    pin.append(...section.children);
    section.append(pin);
    section.classList.remove("container");
    document.documentElement.classList.add("orbit");
  }

  const dots = Array.from({ length: innerWidth < 700 ? 500 : 1400 }, (_, i) => ({
    y: Math.random(), a: Math.random() * 6.28, r: Math.random(), s: Math.random() * 2 + .4, strand: i % 3
  }));
  let w, h, mx = 0, scroll = scrollY;
  const size = () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight; if (still) requestAnimationFrame(draw); };
  addEventListener("resize", size);
  addEventListener("pointermove", (e) => { mx = e.clientX / w - .5; });

  function draw(t) {
    scroll += (scrollY - scroll) * .08;
    const p = scroll / Math.max(1, document.documentElement.scrollHeight - h);
    const hue = (400 - p * 140) % 360; // gold, then pink, then violet
    const g = ctx.createRadialGradient(w * (.7 + mx * .2), h * .45, 0, w * .5, h * .5, Math.max(w, h));
    g.addColorStop(0, `hsl(${hue} 60% 14%)`);
    g.addColorStop(1, "#050409");
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    for (const d of dots) {
      const y = (d.y + p * 2 + t * .000012) % 1;
      const a = d.strand ? y * 9 + d.strand * 3.14 + t * .0002 : d.a + t * .00006;
      const rad = d.strand ? w * .11 + d.r * 40 : d.r * w * .6;
      const z = Math.sin(a);
      ctx.fillStyle = `hsl(${hue + d.r * 40} 90% 68% / ${.25 + (z + 1) * .3})`;
      ctx.beginPath();
      ctx.arc(w * (.62 + mx * .08) + Math.cos(a) * rad, y * h, d.s * (1 + z * .5), 0, 6.29);
      ctx.fill();
    }
    if (orbit) {
      const box = section.getBoundingClientRect();
      const q = Math.min(1, Math.max(0, -box.top / (box.height - innerHeight)));
      cards.forEach((c, i) => {
        const deg = (i - q * (cards.length - 1)) * 60;
        const front = (Math.cos(deg * Math.PI / 180) + 1) / 2;
        c.style.transition = "none";
        c.style.opacity = .2 + front * .8;
        c.style.zIndex = Math.round(front * 10);
        c.style.transform = `translateZ(-430px) rotateY(${deg}deg) translateZ(430px) translateY(${(i - q * 5) * 34}px)`;
      });
    }
    if (!still) requestAnimationFrame(draw);
  }
  size();
  if (!still) requestAnimationFrame(draw);
})();
