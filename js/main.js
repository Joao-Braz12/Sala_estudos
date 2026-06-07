/* =========================================================
   NÚMEROS & LETRAS — main.js (vanilla, no dependencies)
   ========================================================= */
(function () {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Sticky header shadow ---------- */
  const header = $("[data-header]");
  const onScroll = () => header.classList.toggle("is-stuck", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Mobile navigation ---------- */
  const nav = $("#main-nav");
  const toggle = $("[data-nav-toggle]");
  const closeBtn = $("[data-nav-close]");

  const openNav = () => {
    nav.classList.add("is-open");
    document.body.classList.add("nav-open");
    toggle.setAttribute("aria-expanded", "true");
  };
  const closeNav = () => {
    nav.classList.remove("is-open");
    document.body.classList.remove("nav-open");
    toggle.setAttribute("aria-expanded", "false");
  };
  toggle.addEventListener("click", () =>
    nav.classList.contains("is-open") ? closeNav() : openNav()
  );
  closeBtn && closeBtn.addEventListener("click", closeNav);
  $$("#main-nav a").forEach((a) => a.addEventListener("click", closeNav));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeNav();
  });
  // close when clicking the dimmed backdrop
  document.addEventListener("click", (e) => {
    if (
      document.body.classList.contains("nav-open") &&
      !nav.contains(e.target) &&
      !toggle.contains(e.target)
    )
      closeNav();
  });

  /* ---------- Scroll reveal ---------- */
  const revealEls = $$("[data-reveal]");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  } else {
    const io = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  }

  /* ---------- Stat count-up ---------- */
  const counters = $$("[data-count]");
  const animateCount = (el) => {
    const target = parseInt(el.dataset.count, 10) || 0;
    const suffix = el.dataset.suffix || "";
    if (reduceMotion) {
      el.textContent = target + suffix;
      return;
    }
    const dur = 1600;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (counters.length) {
    if (!("IntersectionObserver" in window)) {
      counters.forEach(animateCount);
    } else {
      const cio = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animateCount(entry.target);
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.6 }
      );
      counters.forEach((c) => cio.observe(c));
    }
  }

  /* ---------- Testimonials slider ---------- */
  const slider = $("[data-slider]");
  if (slider) {
    const track = $("[data-slider-track]", slider);
    const slides = $$(".quote", track);
    const dotsWrap = $("[data-slider-dots]", slider);
    let index = 0;
    let timer;

    slides.forEach((_, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("aria-label", "Ir para testemunho " + (i + 1));
      dot.addEventListener("click", () => go(i, true));
      dotsWrap.appendChild(dot);
    });
    const dots = $$("button", dotsWrap);

    function go(i, user) {
      index = (i + slides.length) % slides.length;
      track.style.transform = "translateX(-" + index * 100 + "%)";
      dots.forEach((d, di) => d.classList.toggle("is-active", di === index));
      if (user) restart();
    }
    const next = () => go(index + 1);
    const prev = () => go(index - 1);

    $("[data-slider-next]", slider).addEventListener("click", () => go(index + 1, true));
    $("[data-slider-prev]", slider).addEventListener("click", () => go(index - 1, true));

    function start() {
      if (reduceMotion) return;
      timer = setInterval(next, 6000);
    }
    function restart() {
      clearInterval(timer);
      start();
    }
    slider.addEventListener("mouseenter", () => clearInterval(timer));
    slider.addEventListener("mouseleave", start);

    // basic touch swipe
    let x0 = null;
    track.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
    track.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) (dx < 0 ? next : prev)(), restart();
      x0 = null;
    });

    go(0);
    start();
  }

  /* ---------- FAQ: single-open accordion ---------- */
  const faqItems = $$(".faq-item");
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (item.open) faqItems.forEach((o) => o !== item && (o.open = false));
    });
  });

  /* ---------- Lazy-load Google Map iframe ---------- */
  const mapFrame = $(".map-wrap iframe[data-src]");
  if (mapFrame) {
    const src = mapFrame.dataset.src;
    const valid = src && src.indexOf("[[") === -1;
    if (valid && "IntersectionObserver" in window) {
      const mio = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              mapFrame.src = src;
              const ph = $("[data-map-ph]");
              if (ph) ph.remove();
              obs.disconnect();
            }
          });
        },
        { rootMargin: "200px" }
      );
      mio.observe(mapFrame);
    }
  }

  /* ---------- Contact form validation + submit ---------- */
  const form = $("[data-form]");
  if (form) {
    const status = $("[data-form-status]");
    const setError = (field, msg) => {
      const small = field.parentElement.querySelector("[data-error]");
      field.setAttribute("aria-invalid", msg ? "true" : "false");
      if (small) small.textContent = msg || "";
      return !msg;
    };
    const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

    const validate = () => {
      let ok = true;
      const nome = form.nome,
        email = form.email,
        msg = form.mensagem,
        rgpd = form.rgpd;
      ok = setError(nome, nome.value.trim() ? "" : "Indique o seu nome.") && ok;
      ok =
        setError(email, !email.value.trim() ? "Indique o seu email." : !isEmail(email.value) ? "Email inválido." : "") && ok;
      ok = setError(msg, msg.value.trim() ? "" : "Escreva uma mensagem.") && ok;
      if (!rgpd.checked) {
        ok = false;
        if (status) {
          status.textContent = "É necessário autorizar o contacto.";
          status.className = "form-status err";
        }
      }
      return ok;
    };

    ["nome", "email", "mensagem"].forEach((n) => {
      form[n].addEventListener("input", () => setError(form[n], ""));
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      status.textContent = "";
      status.className = "form-status";
      if (!validate()) return;

      const action = form.getAttribute("action") || "";
      const configured = action && action.indexOf("[[") === -1;

      const btn = $("[data-submit]", form);
      const original = btn.textContent;
      btn.disabled = true;
      btn.textContent = "A enviar…";

      // If no backend endpoint is configured yet, show a friendly demo confirmation.
      if (!configured) {
        setTimeout(() => {
          status.textContent =
            "✓ Formulário validado. Configure o endpoint (Formspree) para receber as mensagens.";
          status.className = "form-status ok";
          form.reset();
          btn.disabled = false;
          btn.textContent = original;
        }, 600);
        return;
      }

      try {
        const res = await fetch(action, {
          method: "POST",
          body: new FormData(form),
          headers: { Accept: "application/json" },
        });
        if (res.ok) {
          status.textContent = "✓ Pedido enviado! Entramos em contacto muito em breve.";
          status.className = "form-status ok";
          form.reset();
        } else {
          throw new Error("bad response");
        }
      } catch (err) {
        status.textContent = "Ocorreu um erro. Tente novamente ou contacte-nos por WhatsApp.";
        status.className = "form-status err";
      } finally {
        btn.disabled = false;
        btn.textContent = original;
      }
    });
  }

  /* ---------- Footer year ---------- */
  const yearEl = $("[data-year]");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
