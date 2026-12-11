import './styles.css';
import { site, whatsappLink } from './site-config.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------
   Coordonnées centralisées
   ------------------------------------------------------------------ */
document.querySelectorAll('[data-email]').forEach((el) => {
  el.textContent = site.email;
  el.setAttribute('href', `mailto:${site.email}`);
});

document.querySelectorAll('[data-wa-link]').forEach((el) => {
  const href = whatsappLink();
  el.setAttribute('href', href);
  if (href.startsWith('http')) {
    el.setAttribute('target', '_blank');
    el.setAttribute('rel', 'noopener');
  }
});

const contactForm = document.getElementById('contact-form');
if (contactForm && site.formEndpoint) contactForm.dataset.endpoint = site.formEndpoint;

const header = document.getElementById('header');
const menu = document.getElementById('mobile-menu');
const menuToggle = document.getElementById('menu-toggle');
const marker = document.getElementById('section-marker');
const pill = document.getElementById('marker-pill');
const pillNum = pill?.querySelector('.marker-pill__num');
const pillLabel = pill?.querySelector('.marker-pill__label');
const sections = [...document.querySelectorAll('main section[data-section]')];

/* ------------------------------------------------------------------
   En-tête + repère de section
   ------------------------------------------------------------------ */
let currentId = '';

function onScroll() {
  if (header) header.classList.toggle('is-scrolled', window.scrollY > 48);

  if (!sections.length) return;
  const probe = window.innerHeight * 0.4;
  let active = sections[0];
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= probe) active = section;
  }
  if (!active) return;

  const atBottom =
    window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 60;
  pill?.classList.toggle('is-visible', window.scrollY > 260 && !atBottom);

  const id = active.id;
  if (id === currentId) return;
  currentId = id;

  const isDark = active.classList.contains('section--dark') || active.classList.contains('hero');

  if (marker) {
    marker.classList.toggle('is-on-dark', isDark);
    marker.querySelectorAll('[data-marker]').forEach((link) => {
      const on = link.getAttribute('href') === `#${id}`;
      link.classList.toggle('is-active', on);
      if (on) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  if (pill && pillNum && pillLabel) {
    const index = sections.indexOf(active);
    pillNum.textContent = String(index + 1).padStart(2, '0');
    pillLabel.textContent = active.dataset.section || '';
  }
}

let scrollQueued = false;
window.addEventListener(
  'scroll',
  () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      onScroll();
    });
  },
  { passive: true }
);
onScroll();

/* ------------------------------------------------------------------
   Menu mobile plein écran
   ------------------------------------------------------------------ */
let lastFocused = null;

function openMenu() {
  if (!menu) return;
  lastFocused = document.activeElement;
  menu.hidden = false;
  document.documentElement.classList.add('is-locked');
  menuToggle?.setAttribute('aria-expanded', 'true');
  menuToggle?.setAttribute('aria-label', 'Fermer le menu');
  requestAnimationFrame(() => menu.classList.add('is-open'));
  menu.querySelector('a, button')?.focus({ preventScroll: true });
}

function closeMenu() {
  if (!menu || menu.hidden) return;
  menu.classList.remove('is-open');
  document.documentElement.classList.remove('is-locked');
  menuToggle?.setAttribute('aria-expanded', 'false');
  menuToggle?.setAttribute('aria-label', 'Ouvrir le menu');
  window.setTimeout(() => {
    menu.hidden = true;
  }, reduceMotion ? 0 : 340);
  if (lastFocused instanceof HTMLElement) lastFocused.focus({ preventScroll: true });
}

menuToggle?.addEventListener('click', () => {
  if (!menu) return;
  menu.hidden ? openMenu() : closeMenu();
});
menu?.querySelectorAll('[data-menu-close], a').forEach((el) => {
  el.addEventListener('click', closeMenu);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeMenu();
});

/* ------------------------------------------------------------------
   Bandeau de phrases (accueil)
   ------------------------------------------------------------------ */
const rotator = document.getElementById('rotator');
if (rotator) {
  const items = [...rotator.querySelectorAll('.rotator__item')];
  if (items.length > 1 && !reduceMotion) {
    let index = 0;
    setInterval(() => {
      items[index].classList.remove('is-active');
      items[index].setAttribute('aria-hidden', 'true');
      index = (index + 1) % items.length;
      items[index].classList.add('is-active');
      items[index].removeAttribute('aria-hidden');
    }, 3800);
  }
}

/* ------------------------------------------------------------------
   Curseur orange (ordinateur uniquement)
   ------------------------------------------------------------------ */
(function cursor() {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const el = document.getElementById('cursor');
  if (!fine || !el || reduceMotion) return;
  document.documentElement.classList.add('has-cursor');
  const dot = el.querySelector('.cursor__dot');
  const ring = el.querySelector('.cursor__ring');
  if (!dot || !ring) return;

  let x = -100;
  let y = -100;
  let rx = -100;
  let ry = -100;
  let visible = false;

  const render = () => {
    rx += (x - rx) * 0.18;
    ry += (y - ry) * 0.18;
    dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    requestAnimationFrame(render);
  };
  requestAnimationFrame(render);

  window.addEventListener('pointermove', (event) => {
    x = event.clientX;
    y = event.clientY;
    if (!visible) {
      visible = true;
      el.classList.remove('is-hidden');
    }
    const target = event.target;
    const interactive =
      target instanceof Element &&
      target.closest('a, button, .member, .node, .hero-tag, summary, .wa-float');
    el.classList.toggle('is-active', Boolean(interactive));
    const inField =
      target instanceof Element && target.closest('input, textarea, select');
    el.classList.toggle('is-hidden', Boolean(inField));
  });
  document.addEventListener('pointerleave', () => {
    visible = false;
    el.classList.add('is-hidden');
  });
})();

/* ------------------------------------------------------------------
   Repère « publics » : ligne active au centre de l'écran
   ------------------------------------------------------------------ */
const audiences = [...document.querySelectorAll('[data-audience]')];
if (audiences.length) {
  const audienceObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          audiences.forEach((li) => li.classList.remove('is-active'));
          entry.target.classList.add('is-active');
        }
      });
    },
    { rootMargin: '-45% 0px -45% 0px', threshold: 0 }
  );
  audiences.forEach((li) => audienceObserver.observe(li));
  audiences[0].classList.add('is-active');
}

/* ------------------------------------------------------------------
   Schéma des services : clic, clavier, défilement automatique
   ------------------------------------------------------------------ */
(function services() {
  const schema = document.getElementById('schema');
  const panelRoot = document.getElementById('service-panel');
  if (!schema || !panelRoot) return;

  const nodes = [...schema.querySelectorAll('.node')];
  const panels = [...panelRoot.querySelectorAll('.panel')];
  let current = 0;
  let timer = null;
  let stopped = false;

  const select = (index, focusPanel = false) => {
    current = index;
    nodes.forEach((node, i) => {
      const on = i === index;
      node.classList.toggle('is-active', on);
      node.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    panels.forEach((panel, i) => {
      const on = i === index;
      panel.classList.toggle('is-active', on);
      panel.hidden = !on;
    });
    if (focusPanel) {
      const panel = panels[index];
      panel.setAttribute('tabindex', '-1');
      panel.focus({ preventScroll: true });
    }
  };

  const stopAuto = () => {
    stopped = true;
    if (timer) window.clearInterval(timer);
    timer = null;
  };

  const startAuto = () => {
    if (reduceMotion || stopped || timer) return;
    timer = window.setInterval(() => select((current + 1) % nodes.length), 5200);
  };

  nodes.forEach((node, i) => {
    node.addEventListener('click', () => {
      stopAuto();
      select(i);
    });
    node.addEventListener('focus', () => {
      if (stopped) return;
      select(i);
    });
  });

  const section = document.getElementById('services');
  if (section && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) startAuto();
        });
      },
      { threshold: 0.25 }
    );
    observer.observe(section);
  }
})();

/* ------------------------------------------------------------------
   Filtre de projet depuis les boutons « Parler de ce projet »
   ------------------------------------------------------------------ */
document.querySelectorAll('[data-project-link]').forEach((link) => {
  link.addEventListener('click', () => {
    const value = link.dataset.project;
    const select = document.getElementById('f-type');
    if (!select || !value) return;
    const option = [...select.options].find((opt) => opt.value === value || opt.text === value);
    if (option) {
      select.value = option.value || option.text;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
});

/* ------------------------------------------------------------------
   Formulaire de contact
   ------------------------------------------------------------------ */
(function form() {
  const formEl = document.querySelector('form.form');
  if (!formEl) return;
  const status = document.getElementById('form-status');
  const submit = document.getElementById('submit-btn');
  const fields = [...formEl.querySelectorAll('input[required], textarea[required], select[required]')];

  const setStatus = (message, kind) => {
    if (!status) return;
    status.textContent = message;
    status.className = `form__status is-on is-${kind}`;
  };

  const clearError = (input) => {
    const field = input.closest('.field');
    field?.classList.remove('has-error');
    input.removeAttribute('aria-invalid');
  };

  const showError = (input, message) => {
    const field = input.closest('.field');
    field?.classList.add('has-error');
    input.setAttribute('aria-invalid', 'true');
    const error = field?.querySelector('[data-error]');
    if (error && message) error.textContent = message;
  };

  fields.forEach((input) => {
    input.addEventListener('input', () => clearError(input));
    input.addEventListener('change', () => clearError(input));
  });

  const validators = {
    name: (v) => (v.trim().length >= 2 ? '' : 'Indiquez votre nom.'),
    email: (v) => (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim()) ? '' : 'Entrez une adresse e-mail valide.'),
    phone: (v) => (!v.trim() || v.replace(/[^\d]/g, '').length >= 8 ? '' : 'Entrez un numéro complet.'),
    projectType: (v) => (v ? '' : 'Choisissez un type de projet.'),
    message: (v) => (v.trim().length >= 20 ? '' : 'Décrivez votre projet en 20 caractères au minimum.'),
    consent: (v, input) => (input.checked ? '' : 'Votre accord est nécessaire pour vous répondre.'),
  };

  const validate = () => {
    let firstInvalid = null;
    fields.forEach((input) => {
      const rule = validators[input.name];
      if (!rule) return;
      const message = rule(input.value, input);
      if (message) {
        showError(input, message);
        if (!firstInvalid) firstInvalid = input;
      }
    });
    if (firstInvalid) firstInvalid.focus({ preventScroll: false });
    return !firstInvalid;
  };

  formEl.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!validate()) {
      setStatus('Vérifiez les champs indiqués, puis renvoyez la demande.', 'error');
      return;
    }
    const honeypot = formEl.querySelector('input[name="website"]');
    if (honeypot && honeypot.value) return;

    const data = Object.fromEntries(new FormData(formEl).entries());
    delete data.website;
    const endpoint = formEl.dataset.endpoint;

    if (submit) {
      submit.disabled = true;
      submit.querySelector('span').textContent = 'Envoi en cours…';
    }

    if (endpoint) {
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Envoi refusé');
        formEl.reset();
        setStatus('Merci. Votre demande est bien reçue : nous revenons vers vous par e-mail ou sur WhatsApp.', 'ok');
      } catch (error) {
        setStatus(
          "L'envoi n'a pas abouti. Réessayez, ou écrivez-nous directement sur WhatsApp.",
          'error'
        );
      } finally {
        if (submit) {
          submit.disabled = false;
          submit.querySelector('span').textContent = 'Envoyer la demande';
        }
      }
      return;
    }

    const lines = [
      `Nom : ${data.name || ''}`,
      `Organisation : ${data.organisation || '—'}`,
      `E-mail : ${data.email || ''}`,
      `Téléphone : ${data.phone || '—'}`,
      `Type de projet : ${data.projectType || ''}`,
      `Budget indicatif : ${data.budget || 'Non précisé'}`,
      '',
      'Projet :',
      data.message || '',
    ];
    window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(
      `Demande de projet — ${data.name || ''}`
    )}&body=${encodeURIComponent(lines.join('\n'))}`;
    setStatus(
      'Votre messagerie s’ouvre avec le message prêt à envoyer. Si rien ne s’ouvre, utilisez le bouton WhatsApp.',
      'info'
    );
    if (submit) {
      submit.disabled = false;
      submit.querySelector('span').textContent = 'Envoyer la demande';
    }
  });
})();

/* ------------------------------------------------------------------
   Animations (chargées en second, jamais bloquantes)
   ------------------------------------------------------------------ */
async function animations() {
  let gsap;
  let ScrollTrigger;
  try {
    ({ default: gsap } = await import('gsap'));
    ({ ScrollTrigger } = await import('gsap/ScrollTrigger'));
  } catch (error) {
    return; // Sans GSAP, le site reste complet et lisible.
  }
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  if (reduceMotion) {
    gsap.set('.devise__chevrons path', { strokeDashoffset: 0 });
    return;
  }

  /* — Entrée du hero — */
  const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  heroTl
    .from('.hero__inner .eyebrow', { y: 16, autoAlpha: 0, duration: 0.8 }, 0.1)
    .from('.hero__line > span', { yPercent: 112, duration: 1.15, stagger: 0.09, ease: 'power4.out' }, 0.15)
    .from('.hero__rotator', { y: 14, autoAlpha: 0, duration: 0.8 }, 0.62)
    .from('.hero__promise', { y: 16, autoAlpha: 0, duration: 0.9 }, 0.7)
    .from('.hero__actions .btn', { y: 16, autoAlpha: 0, duration: 0.7, stagger: 0.08 }, 0.78)
    .from('.hero-tag', { y: 26, autoAlpha: 0, duration: 0.9, stagger: 0.07 }, 0.84)
    .from('.hero__foot', { autoAlpha: 0, duration: 0.8 }, 1.05);

  /* — Apparitions au défilement, réversibles — */
  gsap.utils.toArray('[data-reveal]').forEach((el) => {
    gsap.from(el, {
      y: 34,
      autoAlpha: 0,
      duration: 0.9,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' },
    });
  });

  /* — Chevrons de la devise — */
  gsap.to('.devise__chevrons path', {
    strokeDashoffset: 0,
    duration: 1.2,
    stagger: 0.18,
    ease: 'power2.inOut',
    scrollTrigger: { trigger: '.devise', start: 'top 82%', toggleActions: 'play none none reverse' },
  });

  /* — Fil de circuit des cinq axes — */
  gsap.fromTo(
    '.axes-line__pulse',
    { strokeDashoffset: 1200 },
    {
      strokeDashoffset: -100,
      ease: 'none',
      scrollTrigger: { trigger: '.axes-line', start: 'top 90%', end: 'bottom 40%', scrub: 0.6 },
    }
  );

  /* — Humain et technologie : les deux mondes se rejoignent — */
  if (document.querySelector('#humain-visual')) {
    const meeting = {
      trigger: '#humain-visual',
      start: 'top 88%',
      end: 'center 58%',
      scrub: 0.8,
    };
    gsap.fromTo('.meet__side--left', { x: -46 }, { x: 0, ease: 'none', scrollTrigger: meeting });
    gsap.fromTo('.meet__side--right', { x: 46 }, { x: 0, ease: 'none', scrollTrigger: meeting });
    gsap.fromTo(
      '.meet__rule, .meet__node',
      { opacity: 0 },
      { opacity: 1, ease: 'none', scrollTrigger: { ...meeting, end: 'center 66%' } }
    );
  }

  /* — Méthode : la ligne orange se remplit — */
  const fill = document.getElementById('method-fill');
  if (fill) {
    gsap.fromTo(
      fill,
      { height: '0%' },
      {
        height: '100%',
        ease: 'none',
        scrollTrigger: { trigger: '#method', start: 'top 72%', end: 'bottom 78%', scrub: 0.5 },
      }
    );
  }

  /* — Démonstration ordinateur — */
  const desktopDemo = document.querySelector('.demo--desktop');
  if (desktopDemo) {
    const steps = [...desktopDemo.querySelectorAll('[data-step]')];
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: desktopDemo,
        start: 'top 72%',
        end: 'bottom 68%',
        scrub: 0.7,
      },
    });
    gsap.set('[data-extract], [data-quote]', { autoAlpha: 0, y: 12 });
    tl.to('[data-extract]', { autoAlpha: 1, y: 0, duration: 1 }, 0.6).to(
      '[data-quote]',
      { autoAlpha: 1, y: 0, duration: 1 },
      1.6
    );

    ScrollTrigger.create({
      trigger: desktopDemo,
      start: 'top 72%',
      end: 'bottom 68%',
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        steps.forEach((step, i) => step.classList.toggle('is-on', p > 0.08 + i * 0.25));
      },
    });
  }

  /* — Démonstration téléphone : l'épargne progresse — */
  const phoneDemo = document.querySelector('.demo--phone');
  if (phoneDemo) {
    const counter = { value: 124000 };
    const savings = phoneDemo.querySelector('[data-savings]');
    const bar = phoneDemo.querySelector('[data-bar]');
    const pct = phoneDemo.querySelector('[data-pct]');
    const toast = phoneDemo.querySelector('[data-toast]');
    const steps = [...phoneDemo.querySelectorAll('[data-step]')];

    ScrollTrigger.create({
      trigger: phoneDemo,
      start: 'top 72%',
      end: 'bottom 66%',
      scrub: 0.6,
      onUpdate: (self) => {
        const p = self.progress;
        counter.value = Math.round(124000 + (200000 - 124000) * p);
        if (savings) savings.textContent = counter.value.toLocaleString('fr-FR').replace(/\u202f/g, ' ');
        const percent = Math.round(62 + 38 * p);
        if (bar) bar.style.width = `${percent}%`;
        if (pct) pct.textContent = `${percent} %`;
        if (toast) toast.style.transform = p > 0.86 ? 'translateY(0)' : 'translateY(140%)';
        steps.forEach((step, i) => step.classList.toggle('is-on', p > 0.05 + i * 0.26));
      },
    });
  }

  /* — Parallaxe douce des étiquettes 3D — */
  const hero = document.querySelector('.hero');
  const tags = [...document.querySelectorAll('.hero-tag')];
  if (hero && tags.length && window.matchMedia('(hover: hover)').matches) {
    hero.addEventListener('pointermove', (event) => {
      const rect = hero.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      tags.forEach((tag, i) => {
        const depth = (i % 2 === 0 ? 1 : -1) * (1.1 + i * 0.25);
        gsap.to(tag, {
          rotateY: px * 7 * depth,
          rotateX: -py * 6 * depth,
          x: px * depth * 4,
          y: py * depth * 3,
          duration: 0.9,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      });
    });
    hero.addEventListener('pointerleave', () => {
      gsap.to(tags, { rotateX: 0, rotateY: 0, x: 0, y: 0, duration: 1, ease: 'power3.out' });
    });
  }

  ScrollTrigger.refresh();
}

animations();

/* ------------------------------------------------------------------
   Champ de chevrons 3D — chargé après le contenu, à la demande
   ------------------------------------------------------------------ */
if (!reduceMotion) {
  const start = () => {
    const canvasHost = document.getElementById('chevron-canvas');
    if (!canvasHost) return;
    import('./chevrons.js')
      .then(({ initChevronField }) => initChevronField(canvasHost))
      .catch(() => {
        /* La 3D est un supplément : le hero reste complet sans elle. */
      });
  };
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(start, { timeout: 2200 });
  } else {
    window.setTimeout(start, 900);
  }
}
