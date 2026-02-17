import { vertexShader, fragmentShader } from "./shader.js";

// Free, no-bundler ESM imports:
import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";
import Lenis from "https://cdn.jsdelivr.net/npm/@studio-freight/lenis@1.0.42/dist/lenis.mjs";

// GSAP is loaded as a global via script tags
const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;

gsap.registerPlugin(ScrollTrigger);

// -------- Lenis smooth scroll --------
const lenis = new Lenis({
  smoothWheel: true,
  smoothTouch: false,
});

function raf(time) {
  lenis.raf(time);
  ScrollTrigger.update();
  requestAnimationFrame(raf);
}
requestAnimationFrame(raf);

// -------- WebGL Shader setup --------
const CONFIG = {
  color: "#ebf5df",
  spread: 0.5,
  speed: 1.0, // keep progress in 0..1
};

const canvas = document.querySelector(".hero-canvas");
const hero = document.querySelector(".hero");

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

const renderer = new THREE.WebGLRenderer({
  canvas,
  alpha: true,
  antialias: false,
  powerPreference: "high-performance",
});

function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16) / 255,
        g: parseInt(result[2], 16) / 255,
        b: parseInt(result[3], 16) / 255,
      }
    : { r: 0.92, g: 0.96, b: 0.87 };
}

const geometry = new THREE.PlaneGeometry(2, 2);
const rgb = hexToRgb(CONFIG.color);

const material = new THREE.ShaderMaterial({
  vertexShader,
  fragmentShader,
  uniforms: {
    uProgress: { value: 0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uColor: { value: new THREE.Vector3(rgb.r, rgb.g, rgb.b) },
    uSpread: { value: CONFIG.spread },
  },
  transparent: true,
});

const mesh = new THREE.Mesh(geometry, material);
scene.add(mesh);

function resize() {
  const width = hero.offsetWidth;
  const height = hero.offsetHeight;

  renderer.setSize(width, height, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  material.uniforms.uResolution.value.set(width, height);
}
resize();
window.addEventListener("resize", resize);

let uProgress = 0;

function animate() {
  material.uniforms.uProgress.value = uProgress;
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();

// -------- Scroll-driven progress (LOCAL to hero) --------
function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

lenis.on("scroll", ({ scroll }) => {
  const heroTop = hero.offsetTop;
  const heroHeight = hero.offsetHeight;
  const windowHeight = window.innerHeight;

  const maxScroll = Math.max(1, heroHeight - windowHeight);
  const localScroll = scroll - heroTop; // progress starts when hero starts

  uProgress = clamp01((localScroll / maxScroll) * CONFIG.speed);
});

// -------- Free word-split (replaces SplitText) --------
function splitWords(el) {
  const text = (el.textContent || "").trim();
  const parts = text.split(/\s+/).filter(Boolean);

  el.textContent = "";
  parts.forEach((word, idx) => {
    const span = document.createElement("span");
    span.className = "word";
    span.textContent = word;
    el.appendChild(span);
    if (idx !== parts.length - 1) el.appendChild(document.createTextNode(" "));
  });

  return Array.from(el.querySelectorAll(".word"));
}

const heroH2 = document.querySelector(".reveal-words");
const words = splitWords(heroH2);

gsap.set(words, { opacity: 0 });

ScrollTrigger.create({
  trigger: ".hero-content",
  start: "top 25%",
  end: "bottom 100%",
  onUpdate: (self) => {
    const progress = self.progress;
    const total = words.length;

    const visibleCount = Math.floor(progress * total);

    for (let i = 0; i < total; i++) {
      const targetOpacity = i <= visibleCount ? 1 : 0;
      gsap.to(words[i], { opacity: targetOpacity, duration: 0.12, overwrite: true });
    }
  },
});


(() => {
  const section = document.querySelector(".usage");
  if (!section) return;

  // ВАЖНО: не unobserve — чтобы при обратном скролле пряталось обратно
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          section.classList.add("is-inview");
        } else {
          section.classList.remove("is-inview");
        }
      }
    },
    {
      threshold: 0.28, // чуть больше, чтобы плавнее триггерилось
    }
  );

  io.observe(section);
})();


// -------- Scroll reveal for Products / About / Contact --------
(() => {
  const targets = [".cats", ".aboutt", ".contact-section"];
  const els = targets.map((s) => document.querySelector(s)).filter(Boolean);
  if (!els.length) return;

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) e.target.classList.add("is-inview");
        else e.target.classList.remove("is-inview");
      }
    },
    { threshold: 0.22 }
  );

  els.forEach((el) => io.observe(el));
})();


(() => {
  const items = [
    {
      id: "lacto",
      title: "LactoBoost",
      sub: "(пищеварение, микрофлора)",
      img: "lacto.png",
      desc:
        "Комплекс для поддержки пищеварения и микрофлоры. Улучшает усвоение корма и помогает стабилизировать работу рубца.",
      benefits: ["Лучшее усвоение корма", "Стабилизация pH", "Снижение риска ацидоза"],
      how: "Смешивать с кормом 1 раз в день. Курс 30 дней, затем повтор по необходимости."
    },
    {
    id: "milk",
    title: "MilkRise",
    sub: "(лактация, продуктивность)",
    img: "mol.png",
    desc:
      "Комплекс для поддержки лактации и продуктивности. Помогает эффективнее использовать питательные вещества и улучшает показатели молока.",
    benefits: ["Рост надоев", "Жирность и белок", "Поддержка энергии"],
    how: "Применять в начале и в пик лактации. Курс 30 дней, далее — по рекомендации."
  },
    {
      id: "immuno",
      title: "ImmunoCare",
      sub: "(иммунитет, восстановление)",
      img: "imun.png",
      desc:
        "Формула поддержки иммунитета в переходные периоды (отел, смена рациона, стресс).",
      benefits: ["Поддержка иммунитета", "Восстановление после отела", "Снижение рисков воспалений"],
      how: "Курс 20–30 дней в периоды нагрузки. Дозировку подбирают по весу."
    },
    {
      id: "mineral",
      title: "MineralPro",
      sub: "(минералы, обмен веществ)",
      img: "mineral.png",
      desc:
        "Сбалансированный минеральный комплекс для обмена веществ, шерсти и копыт.",
      benefits: ["Крепкие копыта", "Блестящая шерсть", "Поддержка обмена веществ"],
      how: "Добавлять в рацион ежедневно. Минимальный курс — 30 дней."
    }
  ];

  const grid = document.getElementById("catsGrid");

  const modal = document.getElementById("cmodal");
  const mTitle = document.getElementById("cmodalTitle");
  const mSub = document.getElementById("cmodalSub");
  const mDesc = document.getElementById("cmodalDesc");
  const mList = document.getElementById("cmodalList");
  const mHow = document.getElementById("cmodalHow");
  const mImg = document.getElementById("cmodalImg");

  let lastFocus = null;

  function cardTpl(x) {
    return `
      <article class="catcard">
        <div class="catcard__imgWrap">
          <img class="catcard__img" src="${x.img}" alt="${x.title}">
        </div>

        <div class="catcard__body">
          <h3 class="catcard__name">${x.title}</h3>
          <p class="catcard__sub">${x.sub}</p>
        </div>

        <button class="catcard__go" type="button" aria-label="Подробнее" data-open="${x.id}">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M7 17L17 7" stroke="#111" stroke-width="2.2" stroke-linecap="round"/>
            <path d="M9 7h8v8" stroke="#111" stroke-width="2.2" stroke-linecap="round"/>
          </svg>
        </button>
      </article>
    `;
  }

  function render() {
    grid.innerHTML = items.map(cardTpl).join("");
  }

  function openModal(id) {
    const x = items.find(i => i.id === id);
    if (!x) return;

    lastFocus = document.activeElement;

    mTitle.textContent = x.title;
    mSub.textContent = x.sub;
    mDesc.textContent = x.desc;
    mHow.textContent = x.how;
    mImg.src = x.img;
    mImg.alt = x.title;
    mList.innerHTML = x.benefits.map(b => `<li>${b}</li>`).join("");

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    const closeBtn = modal.querySelector(".cmodal__close");
    closeBtn && closeBtn.focus();
  }

  function closeModal() {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";

    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  document.addEventListener("click", (e) => {
    const open = e.target.closest("[data-open]");
    if (open) return openModal(open.getAttribute("data-open"));

    const close = e.target.closest("[data-close]");
    if (close) return closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal();
  });

  render();
})();
