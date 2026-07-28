/* ==================================================================
   DHIRAJ NANDE — THE JOURNEY
   script.js — smooth scroll, parallax engine, character, and every
   scene-specific behavior. Organized top-to-bottom to match the
   order sections appear on the page.
================================================================== */
(() => {
  'use strict';

  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IS_NARROW = () => window.innerWidth < 768;

  /* ================================================================
     0. LOADER
  ================================================================= */
  window.addEventListener('load', () => {
    const loader = document.getElementById('loader');
    setTimeout(() => loader.classList.add('is-hidden'), 500);
  });

  /* ================================================================
     1. LENIS SMOOTH SCROLL + GSAP / SCROLLTRIGGER WIRING
  ================================================================= */
  gsap.registerPlugin(ScrollTrigger);

  // Mobile browsers resize the viewport (address bar show/hide) on nearly
  // every scroll tick; without this, ScrollTrigger treats that as a resize
  // and re-measures constantly, causing visible jank/jumps on phones.
  ScrollTrigger.config({ ignoreMobileResize: true });

  const lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    // Route touch scrolling through Lenis too (not just wheel). With this
    // off, touch scroll used raw native scroll events, which on mobile
    // read as jumpy/paged against this site's heavy scrubbed parallax —
    // syncing touch to the same eased rAF loop as desktop fixes that.
    syncTouch: true,
    syncTouchLerp: 0.075,
    touchInertiaMultiplier: 35,
  });

  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  /* ================================================================
     2. SCROLL PROGRESS BAR
  ================================================================= */
  const progressBar = document.getElementById('scrollProgress');
  ScrollTrigger.create({
    trigger: document.body,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => { progressBar.style.width = `${self.progress * 100}%`; },
  });

  /* ================================================================
     3. AUDIO MANAGER — subtle SFX & ambient loop.
     Files are placeholders (assets/audio/*). Missing files fail
     silently so the experience never breaks without them.
  ================================================================= */
  const audioEls = {
    ambient: document.getElementById('sfxAmbient'),
    footstep: document.getElementById('sfxFootstep'),
    typing: document.getElementById('sfxTyping'),
    hover: document.getElementById('sfxHover'),
    deploy: document.getElementById('sfxDeploy'),
  };
  let soundOn = false;

  function playSfx(name, { volume = 0.4 } = {}) {
    if (!soundOn) return;
    const el = audioEls[name];
    if (!el) return;
    try {
      el.volume = volume;
      el.currentTime = 0;
      el.play().catch(() => {});
    } catch (e) { /* asset missing — ignore */ }
  }

  const soundToggle = document.getElementById('soundToggle');
  const soundLabel = soundToggle.querySelector('.sound-toggle__label');
  soundToggle.addEventListener('click', () => {
    soundOn = !soundOn;
    soundToggle.setAttribute('aria-pressed', String(soundOn));
    soundLabel.textContent = soundOn ? 'Sound on' : 'Sound off';
    if (soundOn) {
      audioEls.ambient.volume = 0.18;
      audioEls.ambient.play().catch(() => {});
    } else {
      audioEls.ambient.pause();
    }
  });

  document.querySelectorAll('.btn, .skill-tile, .tech-card').forEach((el) => {
    el.addEventListener('mouseenter', () => playSfx('hover', { volume: 0.2 }));
  });

  /* ================================================================
     4. CHARACTER — clone the template into every .character-slot,
     tag with mood + scale, and give it a subtle looping walk/idle
     cycle that plays only while its scene is on screen.
  ================================================================= */
  const charTemplate = document.getElementById('characterTemplate');

  document.querySelectorAll('.character-slot').forEach((slot, i) => {
    const node = charTemplate.content.cloneNode(true);
    slot.appendChild(node);
    const charEl = slot.querySelector('.character');
    const scale = parseFloat(slot.dataset.scale || '0.8');
    charEl.style.setProperty('--char-scale', scale);

    if (REDUCED_MOTION) return;

    const isSitting = slot.classList.contains('character-slot--sit');
    const cloak = charEl.querySelector('.char__cloak');
    const armL = charEl.querySelector('.char__arm-l');
    const armR = charEl.querySelector('.char__arm-r');
    const head = charEl.querySelector('.char__head-group');
    const shadow = charEl.querySelector('.char__shadow');

    const tl = gsap.timeline({ repeat: -1, yoyo: true, paused: true, defaults: { ease: 'sine.inOut', duration: isSitting ? 1.8 : 0.55 } });
    if (isSitting) {
      tl.to(head, { y: 2, rotate: 1.5, transformOrigin: 'center' }, 0)
        .to(cloak, { scaleY: 0.985, transformOrigin: 'bottom center' }, 0);
    } else {
      tl.to(cloak, { skewX: 2.4, rotate: 1.2, transformOrigin: 'bottom center' }, 0)
        .to(armL, { rotate: 16 }, 0)
        .to(armR, { rotate: -16 }, 0)
        .to(head, { y: -2 }, 0)
        .to(shadow, { scaleX: 0.9, opacity: 0.7 }, 0);
    }

    const scene = slot.closest('.scene');
    ScrollTrigger.create({
      trigger: scene,
      start: 'top bottom',
      end: 'bottom top',
      onEnter: () => tl.play(),
      onEnterBack: () => tl.play(),
      onLeave: () => tl.pause(),
      onLeaveBack: () => tl.pause(),
    });
  });

  /* ================================================================
     5. GENERIC SCENE ENGINE
     For every tall .scene, drive its parallax layers + [data-reveal-at]
     children from a single scrubbed ScrollTrigger tied to that
     scene's own scroll distance. This is what makes "new scenes can
     be added easily" — markup + data attributes is all that's needed.
  ================================================================= */
  document.querySelectorAll('.scene').forEach((scene) => {
    const layers = scene.querySelectorAll('.layer[data-speed], .set-piece[data-speed], .road-sign[data-speed]');
    const revealEls = scene.querySelectorAll('[data-reveal-at]');
    const mobileFactor = IS_NARROW() ? 0.55 : 1;

    ScrollTrigger.create({
      trigger: scene,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.6,
      onUpdate: (self) => {
        const p = self.progress;

        layers.forEach((layer) => {
          const speed = parseFloat(layer.dataset.speed) * mobileFactor;
          const y = -(p * 140 * speed);
          const x = Math.sin(p * Math.PI) * 14 * speed;
          layer.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        });

        revealEls.forEach((el) => {
          const at = parseFloat(el.dataset.revealAt || '0');
          el.classList.toggle('is-visible', p >= at);
        });

        if (scene.id === 'scene-education') {
          const capAt = parseFloat(scene.dataset.capAt || '0.6');
          const cap = scene.querySelector('.char__cap');
          if (cap) cap.classList.toggle('is-visible', p >= capAt);
        }
      },
    });
  });

  /* ================================================================
     6. HERO TYPEWRITER
  ================================================================= */
  const typewriterEl = document.getElementById('heroTypewriter');
  const roles = (typewriterEl.dataset.roles || '').split(',').map((s) => s.trim());
  let twStarted = false;

  function runTypewriter() {
    if (twStarted) return;
    twStarted = true;
    let roleIndex = 0;

    function typeRole() {
      const word = roles[roleIndex % roles.length];
      let i = 0;
      const typeInterval = setInterval(() => {
        typewriterEl.textContent = word.slice(0, i + 1);
        if (soundOn && i % 2 === 0) playSfx('typing', { volume: 0.12 });
        i++;
        if (i === word.length) {
          clearInterval(typeInterval);
          setTimeout(eraseRole, 1400);
        }
      }, 65);
    }

    function eraseRole() {
      const word = typewriterEl.textContent;
      let i = word.length;
      const eraseInterval = setInterval(() => {
        typewriterEl.textContent = word.slice(0, i - 1);
        i--;
        if (i === 0) {
          clearInterval(eraseInterval);
          roleIndex++;
          setTimeout(typeRole, 300);
        }
      }, 35);
    }

    typeRole();
  }

  ScrollTrigger.create({
    trigger: '#scene-hero',
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => { if (self.progress >= 0.55) runTypewriter(); },
  });

  /* ================================================================
     7. PANEL SCENES — gentle reveal-on-enter for non-"walk" content
  ================================================================= */
  document.querySelectorAll('.scene--panel .panel-content').forEach((panel) => {
    const children = panel.children;
    gsap.from(children, {
      opacity: 0,
      y: 30,
      duration: 0.9,
      ease: 'power2.out',
      stagger: 0.12,
      scrollTrigger: {
        trigger: panel,
        start: 'top 78%',
        toggleActions: 'play none none reverse',
      },
    });
  });

  /* ================================================================
     8. SKILLS — holographic grid + hover/focus detail panel
  ================================================================= */
  const SKILLS = [
    { name: 'AWS', years: '5+ yrs', desc: 'Core cloud platform across every role — EC2, VPC, S3, RDS, EKS, IAM, Lambda, Route 53, and more.' },
    { name: 'Azure', years: '3+ yrs', desc: 'Multi-cloud infrastructure for enterprise workloads — VMs, VNet, Key Vault, Blob Storage.' },
    { name: 'Terraform', years: '5+ yrs', desc: 'Infrastructure as code since day one — reusable modules, state management, multi-environment provisioning.' },
    { name: 'Ansible', years: '5+ yrs', desc: 'Configuration management and automated server provisioning across Dev, QA, and Production.' },
    { name: 'Docker', years: '3+ yrs', desc: 'Containerizing services with Docker, Compose, and Swarm for consistent deployments.' },
    { name: 'Kubernetes', years: '3+ yrs', desc: 'Orchestrating containerized workloads, with Helm for packaging and release management.' },
    { name: 'Helm', years: 'Working knowledge', desc: 'Packaging and deploying applications on Kubernetes.' },
    { name: 'Linux', years: '5+ yrs', desc: 'Day-to-day systems administration, scripting, and performance tuning across every environment.' },
    { name: 'Windows', years: '5+ yrs', desc: 'Server administration and automation alongside Linux in mixed environments.' },
    { name: 'GitHub Actions', years: '2+ yrs', desc: 'CI/CD pipelines from commit to production with automated build and deploy gates.' },
    { name: 'Jenkins', years: 'Working knowledge', desc: 'Pipeline-based CI/CD alongside GitLab CI for build and release automation.' },
    { name: 'Azure DevOps', years: 'Working knowledge', desc: 'Boards, repos, and pipelines for enterprise delivery workflows.' },
    { name: 'AWS CodePipeline', years: 'Working knowledge', desc: 'Native AWS CI/CD orchestration for build and deploy.' },
    { name: 'Bitbucket Pipelines', years: 'Working knowledge', desc: 'Git-integrated CI/CD for build and release workflows.' },
    { name: 'Python', years: '3+ yrs', desc: 'Automation scripting and tooling to cut manual operational effort.' },
    { name: 'PowerShell', years: '5+ yrs', desc: 'Windows automation — system configuration, user management, and log analysis.' },
    { name: 'Shell Scripting', years: '5+ yrs', desc: 'Automation glue across Linux environments and deployment pipelines.' },
    { name: 'Prometheus', years: '3+ yrs', desc: 'Metrics collection and alerting for production observability.' },
    { name: 'Grafana', years: '3+ yrs', desc: 'Dashboards that turn raw metrics into operational decisions.' },
    { name: 'ELK', years: '3+ yrs', desc: 'Elasticsearch, Logstash & Kibana for centralized logging pipelines.' },
    { name: 'Splunk', years: '3+ yrs', desc: 'Centralized log search and enterprise-grade analysis.' },
    { name: 'Datadog', years: 'Working knowledge', desc: 'Observability and infrastructure monitoring across cloud environments.' },
    { name: 'CloudWatch', years: '5+ yrs', desc: 'Native AWS monitoring, alarms, and log insights.' },
    { name: 'SonarQube', years: 'Working knowledge', desc: 'Static code analysis as part of DevSecOps quality gates.' },
    { name: 'AWS CloudFormation', years: 'Working knowledge', desc: 'Native AWS infrastructure as code alongside Terraform.' },
    { name: 'Packer', years: 'Working knowledge', desc: 'Building Packer AMIs with Terraform and Ansible to standardize provisioning.' },

    // DevSecOps
    { name: 'Secrets Management', years: '3+ yrs', desc: 'AWS Secrets Manager and Azure Key Vault to keep credentials out of code and pipelines.' },
    { name: 'IAM & Access Control', years: '5+ yrs', desc: 'Least-privilege identity and access management across AWS and Azure.' },
    { name: 'Network Security', years: '3+ yrs', desc: 'Secure network architecture — VPCs, subnets, route tables, NAT gateways, security groups, public/private segmentation.' },
    { name: 'Security Scanning', years: 'Working knowledge', desc: 'Vulnerability and static analysis scanning built into DevSecOps CI/CD gates.' },

    // Currently learning — kept visually distinct, not counted as established experience
    { name: 'MLOps', years: 'Currently learning', desc: 'Exploring AI-ready infrastructure and Kubernetes-based deployment patterns for ML workloads.', learning: true },
    { name: 'AI Infrastructure', years: 'Currently learning', desc: 'Growing into AI infrastructure tooling as platform engineering shifts toward AI-ready systems.', learning: true },
  ];

  const skillsGrid = document.getElementById('skillsGrid');
  const skillDetail = document.getElementById('skillDetail');

  SKILLS.forEach((skill) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = skill.learning ? 'skill-tile skill-tile--learning' : 'skill-tile';
    tile.textContent = skill.name;
    tile.setAttribute('aria-describedby', 'skillDetail');
    if (skill.learning) {
      const badge = document.createElement('span');
      badge.className = 'skill-tile__badge';
      badge.textContent = 'Learning';
      tile.appendChild(badge);
    }
    const show = () => {
      const nameLine = skill.learning
        ? `${skill.name} <span class="skill-detail__tag">Currently learning</span>`
        : skill.name;
      const metaLine = skill.learning
        ? ''
        : `<p class="skill-detail__meta">${skill.years.includes('yrs') ? `${skill.years} experience` : skill.years}</p>`;
      skillDetail.innerHTML = `
        <p class="skill-detail__name">${nameLine}</p>
        ${metaLine}
        <p class="skill-detail__desc">${skill.desc}</p>`;
    };
    tile.addEventListener('mouseenter', show);
    tile.addEventListener('focus', show);
    tile.addEventListener('mouseleave', () => {
      skillDetail.innerHTML = `<p class="skill-detail__hint">Hover or focus a technology to see details.</p>`;
    });
    skillsGrid.appendChild(tile);
  });

  /* ================================================================
     9. ACHIEVEMENTS — animated counters, trigger once on view
  ================================================================= */
  document.querySelectorAll('.counter-value[data-target]').forEach((el) => {
    const target = parseInt(el.dataset.target, 10);
    const suffix = el.dataset.suffix || '';
    const counter = { val: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        gsap.to(counter, {
          val: target,
          duration: 1.8,
          ease: 'power2.out',
          onUpdate: () => { el.textContent = Math.floor(counter.val) + suffix; },
        });
      },
    });
  });

  /* ================================================================
     10. ABOUT — starfield generation (two instances)
  ================================================================= */
  function paintStars(container, count) {
    if (!container) return;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const star = document.createElement('span');
      star.className = 'star';
      star.style.left = `${Math.random() * 100}%`;
      star.style.top = `${Math.random() * 70}%`;
      star.style.animationDelay = `${(Math.random() * 3).toFixed(2)}s`;
      frag.appendChild(star);
    }
    container.appendChild(frag);
  }
  paintStars(document.getElementById('starField'), 70);
  paintStars(document.getElementById('starFieldResume'), 50);

  /* ================================================================
     11. RESUME — unfold paper + reveal backpack once scene is entered
  ================================================================= */
  ScrollTrigger.create({
    trigger: '#scene-resume',
    start: 'top top',
    end: 'bottom bottom',
    scrub: 0.6,
    onUpdate: (self) => {
      const p = self.progress;
      document.querySelector('#scene-resume .resume-paper')?.classList.toggle('is-open', p >= 0.2);
      document.querySelector('#scene-resume .char__backpack')?.classList.toggle('is-visible', p >= 0.12);
    },
  });

  ScrollTrigger.create({
    trigger: '#scene-finale',
    start: 'top top',
    end: 'center center',
    onEnter: () => document.querySelector('#scene-finale .char__backpack')?.classList.add('is-visible'),
  });

  /* ================================================================
     12. RESUME / FINALE LINK PLACEHOLDERS
     LinkedIn & GitHub URLs were not provided — guard clicks instead
     of guessing a destination. Replace data-placeholder-link hrefs
     with real profile URLs when ready.
  ================================================================= */
  document.querySelectorAll('[data-placeholder-link]').forEach((link) => {
    link.addEventListener('click', (e) => {
      if (link.getAttribute('href') === '#') {
        e.preventDefault();
        skillDetailNoop();
        console.info(`[portfolio] Add your ${link.dataset.placeholderLink} URL to index.html (data-placeholder-link="${link.dataset.placeholderLink}").`);
      }
    });
  });
  function skillDetailNoop() {} // kept tiny/local — avoids leaking a global

  /* ================================================================
     13. FINALE — press Enter, deploy, fireworks
  ================================================================= */
  const deployButton = document.getElementById('deployButton');
  const serverTower = document.getElementById('serverTower');
  const finaleTitle = document.getElementById('finaleTitle');
  const finaleSub = document.querySelector('.finale-sub');
  const finaleContact = document.getElementById('finaleContact');
  const canvas = document.getElementById('fireworksCanvas');
  const ctx = canvas.getContext('2d');
  let deployed = false;

  function resizeCanvas() {
    canvas.width = canvas.offsetWidth * devicePixelRatio;
    canvas.height = canvas.offsetHeight * devicePixelRatio;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function burstFireworks() {
    const particles = [];
    const colors = ['#8fb4ff', '#ffcf8a', '#a58bff', '#7fd4ff', '#ff9d6c'];
    const bursts = REDUCED_MOTION ? 2 : 5;

    for (let b = 0; b < bursts; b++) {
      const cx = (0.2 + Math.random() * 0.6) * canvas.width;
      const cy = (0.15 + Math.random() * 0.35) * canvas.height;
      const count = 34;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count;
        const speed = (2 + Math.random() * 3) * devicePixelRatio;
        particles.push({
          x: cx, y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          color: colors[(b + i) % colors.length],
          delay: b * 18,
        });
      }
    }

    let frame = 0;
    const maxFrames = 130;
    function tick() {
      frame++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        if (frame < p.delay) return;
        p.x += p.vx; p.y += p.vy; p.vy += 0.04 * devicePixelRatio; p.life -= 0.012;
        if (p.life <= 0) return;
        ctx.globalAlpha = Math.max(p.life, 0);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2 * devicePixelRatio, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      if (frame < maxFrames) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    tick();
  }

  function runDeploySequence() {
    if (deployed) return;
    deployed = true;
    playSfx('deploy', { volume: 0.5 });

    serverTower.classList.add('is-active');
    document.getElementById('finaleSky').style.transition = 'filter 1.2s ease';
    document.getElementById('finaleSky').style.filter = 'brightness(1.35) saturate(1.2)';

    gsap.timeline()
      .to(deployButton, { scale: 0.9, duration: 0.15, ease: 'power1.in' })
      .to(deployButton, { scale: 1, duration: 0.3, ease: 'back.out(3)' })
      .call(() => burstFireworks())
      .call(() => finaleTitle.classList.add('is-visible'), null, '+=0.1')
      .call(() => finaleSub.classList.add('is-visible'), null, '+=0.2')
      .call(() => finaleContact.classList.add('is-visible'), null, '+=0.3')
      .call(() => burstFireworks(), null, '+=1.4');
  }

  deployButton.addEventListener('click', runDeploySequence);

  ScrollTrigger.create({
    trigger: '#scene-finale',
    start: 'center center',
    onEnter: () => { if (!deployed) deployButton.classList.add('pulse-hint'); },
  });

  /* ================================================================
     14. REFRESH — after fonts/images settle and on resize
  ================================================================= */
  window.addEventListener('DOMContentLoaded', () => ScrollTrigger.refresh());
  let resizeTimer;
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    // Only refresh on a real layout change (width, i.e. rotation/resize).
    // Mobile browsers fire 'resize' when the address bar shows/hides too —
    // that's a height-only change and must NOT trigger a refresh, or every
    // scroll tick near the top of the page re-measures the whole page.
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => ScrollTrigger.refresh(), 250);
  });
})();
