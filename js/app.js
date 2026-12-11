/**
 * BAAHUBALI — DHEEVARA | Main Interactive Experience
 * Coordinates Splash Screen, Lenis Smooth Scroll, Framer Motion springs,
 * Hero Backdrop Parallax, Three.js 3D Butterfly Swarm, Ambient Flute &
 * Waterfall Audio, and Sketchfab Specimen / Gallery Modals.
 */
import { ButterflySwarm3D } from "./butterflies-3d.js";

(function () {
  "use strict";

  const Motion = window.Motion;

  // -----------------------------------------------------------------------
  // Smooth Splash Screen
  // -----------------------------------------------------------------------
  const brandSplash = document.getElementById("brandSplash");
  const splashInner = document.querySelector(".splash-inner");

  if (brandSplash) {
    if (Motion && typeof Motion.animate === "function" && splashInner) {
      Motion.animate(
        splashInner,
        { opacity: [0, 1], y: [18, 0], scale: [0.94, 1] },
        { type: "spring", stiffness: 200, damping: 24 }
      );
    }

    setTimeout(() => {
      brandSplash.style.pointerEvents = "none";
      if (Motion && typeof Motion.animate === "function") {
        const exitAnim = Motion.animate(
          brandSplash,
          { opacity: [1, 0], scale: [1, 1.03] },
          { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
        );
        if (exitAnim && exitAnim.finished) {
          exitAnim.finished.then(() => brandSplash.remove()).catch(() => brandSplash.remove());
        } else {
          setTimeout(() => brandSplash.remove(), 680);
        }
      } else {
        brandSplash.style.transition = "opacity 0.6s ease";
        brandSplash.style.opacity = "0";
        setTimeout(() => brandSplash.remove(), 620);
      }
    }, 1300);
  }

  // -----------------------------------------------------------------------
  // Lenis Inertial Smooth Scroll
  // -----------------------------------------------------------------------
  const lenis =
    typeof window.Lenis === "function"
      ? new window.Lenis({
          lerp: 0.08,
          smoothWheel: true,
          wheelMultiplier: 0.9,
          touchMultiplier: 1.35,
        })
      : null;

  if (lenis) {
    const raf = (time) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
    window.dheevaraLenis = lenis;
  }

  const smoothScrollTo = (targetEl) => {
    if (!targetEl) return;
    if (lenis) {
      const dur = targetEl.id === "journey" && window.scrollY < 160 ? 2.3 : 1.3;
      lenis.scrollTo(targetEl, { duration: dur });
    } else {
      targetEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  // -----------------------------------------------------------------------
  // Three.js 3D Butterfly Swarm + Single Lens-Zoom Guide Butterfly + Branch Parallax
  // -----------------------------------------------------------------------
  const butterflyCanvas = document.getElementById("butterflyCanvas");
  const guideButterflyCanvas = document.getElementById("guideButterflyCanvas");
  const heroSection = document.getElementById("hero");
  const heroStickyStage = document.getElementById("heroStickyStage");
  const heroScrollVeil = document.getElementById("heroScrollVeil");
  const heroRightCta = document.querySelector(".hero-right-cta");
  const chaseLoveBtn = document.getElementById("chaseLoveBtn");
  const scrollExploreCue = document.querySelector(".scroll-explore-cue");
  const journeyBand = document.getElementById("journey");
  const branchImg = document.getElementById("heroForegroundBranchImg");

  let swarm = null;
  if (butterflyCanvas) {
    try {
      swarm = new ButterflySwarm3D(butterflyCanvas, {
        guideCanvas: guideButterflyCanvas,
        mode: "swirl",
        count: 109,
      });
      window.dheevaraSwarm = swarm;
    } catch (_err) {
      // WebGL unavailable fallback: backdrop still displays cleanly
    }
  }

  chaseLoveBtn?.addEventListener("click", () => {
    unlockVideoSound();
    swarm?.triggerWanderFlight(36);
    setTimeout(() => {
      smoothScrollTo(journeyBand);
    }, 340);
  });

  // Unified rAF loop: close foreground branch parallax + single macro butterfly scroll pull
  if (branchImg || swarm) {
    let targetBx = 0;
    let targetBy = 0;
    let curBx = 0;
    let curBy = 0;
    let smoothPull = 0;

    window.addEventListener("pointermove", (e) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = (e.clientX / w - 0.5) * 2;
      const ny = (e.clientY / h - 0.5) * 2;
      targetBx = -nx * 24;
      targetBy = -ny * 14;
    });

    const clamp01 = (v) => Math.max(0, Math.min(1, v));

    const tickSceneMotion = () => {
      const sy = window.scrollY || 0;
      const vh = window.innerHeight || 900;

      // Foreground branch mouse + scroll depth offset
      if (branchImg) {
        const scrollShift = Math.min(sy, vh) * -0.055;
        curBx += (targetBx - curBx) * 0.08;
        curBy += (targetBy + scrollShift - curBy) * 0.08;
        branchImg.style.setProperty("--br-x", `${curBx.toFixed(2)}px`);
        branchImg.style.setProperty("--br-y", `${curBy.toFixed(2)}px`);
      }

      // Scroll transition between pinned hero & #journey pulled up by macro camera butterfly
      const heroTravel = Math.max(
        (heroSection?.offsetHeight || vh * 1.65) - 48,
        vh * 0.75
      );
      const rawP = clamp01(sy / heroTravel);
      smoothPull += (rawP - smoothPull) * 0.14;

      if (swarm) {
        swarm.setScrollProgress(rawP);
      }

      if (heroScrollVeil) {
        heroScrollVeil.style.opacity = Math.min(0.68, smoothPull * 0.75).toFixed(3);
      }
      if (heroRightCta && smoothPull > 0.015) {
        heroRightCta.style.opacity = Math.max(0, 1 - smoothPull * 2.4).toFixed(3);
      } else if (heroRightCta && smoothPull <= 0.015 && heroRightCta.style.opacity) {
        heroRightCta.style.opacity = "";
      }
      if (scrollExploreCue) {
        scrollExploreCue.style.opacity = Math.max(0, 1 - smoothPull * 3.2).toFixed(3);
      }

      requestAnimationFrame(tickSceneMotion);
    };
    requestAnimationFrame(tickSceneMotion);
  }

  // Pause WebGL render loop when hero is scrolled out of view
  if (swarm && heroSection && "IntersectionObserver" in window) {
    const heroObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            swarm.resume();
          } else {
            swarm.pause();
          }
        });
      },
      { threshold: 0.05 }
    );
    heroObs.observe(heroSection);
  }

  // -----------------------------------------------------------------------
  // Instant Local Video Cache + Auto Sound From Hero Section 1
  // -----------------------------------------------------------------------
  const storyStages = Array.from(document.querySelectorAll(".story-stage"));
  const storyVideos = storyStages.map((el) => el.querySelector(".story-fullscreen-video")).filter(Boolean);
  const replayFinaleBtn = document.getElementById("replayFinaleBtn");
  const audioToggleBtn = document.getElementById("audioToggleBtn");
  const heroThemeAudio = document.getElementById("heroThemeAudio");

  let soundEnabled = true;
  let activeVideo = null;

  if (heroThemeAudio) {
    heroThemeAudio.volume = 0.55;
  }

  const syncAllAudioUI = () => {
    audioToggleBtn?.classList.toggle("is-muted", !soundEnabled);
    storyStages.forEach((stage) => {
      const video = stage.querySelector(".story-fullscreen-video");
      const muteBtn = stage.querySelector(".story-mute-btn");
      const playBtn = stage.querySelector(".story-play-btn");
      if (!video) return;
      video.muted = !soundEnabled;
      if (muteBtn) {
        muteBtn.classList.toggle("is-unmuted", soundEnabled);
        muteBtn.textContent = soundEnabled ? "Song Audio On" : "Enable Song Audio";
      }
      if (playBtn) {
        playBtn.textContent = video.paused ? "Play" : "Pause";
      }
    });

    if (heroThemeAudio) {
      if (soundEnabled && !activeVideo) {
        if (heroThemeAudio.paused) {
          heroThemeAudio.play().catch(() => {});
        }
      } else if (!heroThemeAudio.paused) {
        heroThemeAudio.pause();
      }
    }
  };

  function unlockVideoSound() {
    soundEnabled = true;
    syncAllAudioUI();
  }

  // Try starting hero audio right away on load, with seamless automatic unlock on any first interaction
  const attemptAutoAudioStart = () => {
    syncAllAudioUI();
    if (heroThemeAudio && soundEnabled && !activeVideo) {
      heroThemeAudio.play().catch(() => {
        const armFirstGesture = () => {
          if (soundEnabled) syncAllAudioUI();
        };
        for (const ev of ["pointerdown", "click", "touchstart", "keydown"]) {
          window.addEventListener(ev, armFirstGesture, { once: true, capture: true });
        }
      });
    }
  };
  attemptAutoAudioStart();

  // Background pre-buffer all 3 local videos directly into RAM blob cache for 0ms render on scroll
  const warmLocalVideos = async () => {
    for (const v of storyVideos) {
      const orig = v.getAttribute("src");
      if (!orig) continue;
      try {
        const res = await fetch(orig);
        if (!res.ok) continue;
        const blobUrl = URL.createObjectURL(await res.blob());
        if (v.paused && v.currentTime === 0) {
          v.src = blobUrl;
          v.load();
        } else {
          v.dataset.cachedBlobUrl = blobUrl;
        }
      } catch (_err) {}
    }
  };
  setTimeout(warmLocalVideos, 300);

  audioToggleBtn?.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    syncAllAudioUI();
  });

  const playChapterVideo = (targetVideo) => {
    activeVideo = targetVideo;
    storyVideos.forEach((v) => {
      if (v !== targetVideo && !v.paused) v.pause();
    });
    if (targetVideo) {
      if (heroThemeAudio && !heroThemeAudio.paused) heroThemeAudio.pause();
      targetVideo.muted = !soundEnabled;
      targetVideo.play().catch(() => {
        targetVideo.muted = true;
        targetVideo.play().catch(() => {});
      });
    }
    syncAllAudioUI();
  };

  storyStages.forEach((stage) => {
    const video = stage.querySelector(".story-fullscreen-video");
    const playBtn = stage.querySelector(".story-play-btn");
    const muteBtn = stage.querySelector(".story-mute-btn");
    const track = stage.querySelector(".story-edge-track");
    const fill = stage.querySelector(".story-progress-fill");
    if (!video) return;

    video.addEventListener("timeupdate", () => {
      if (!fill || !video.duration) return;
      fill.style.width = `${((video.currentTime / video.duration) * 100).toFixed(1)}%`;
    });

    video.addEventListener("play", syncAllAudioUI);
    video.addEventListener("pause", syncAllAudioUI);

    if (video.id === "storyVideo3" && replayFinaleBtn) {
      video.addEventListener("ended", () => {
        replayFinaleBtn.hidden = false;
        syncAllAudioUI();
      });
      replayFinaleBtn.addEventListener("click", () => {
        replayFinaleBtn.hidden = true;
        video.currentTime = 0;
        unlockVideoSound();
        playChapterVideo(video);
      });
    }

    playBtn?.addEventListener("click", () => {
      if (video.paused) {
        unlockVideoSound();
        if (video.ended) video.currentTime = 0;
        playChapterVideo(video);
      } else {
        video.pause();
        syncAllAudioUI();
      }
    });

    muteBtn?.addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      if (soundEnabled && video.paused) playChapterVideo(video);
      syncAllAudioUI();
    });

    track?.addEventListener("click", (e) => {
      if (!video.duration) return;
      const r = track.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      video.currentTime = ratio * video.duration;
      if (video.paused) {
        unlockVideoSound();
        playChapterVideo(video);
      }
    });
  });

  if (storyStages.length && "IntersectionObserver" in window) {
    const vidObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target.querySelector(".story-fullscreen-video");
          if (!video) return;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
            if (!video.ended) playChapterVideo(video);
          } else if (!entry.isIntersecting || entry.intersectionRatio < 0.25) {
            if (!video.paused) video.pause();
            if (activeVideo === video) {
              activeVideo = null;
              syncAllAudioUI();
            }
          }
        });
      },
      { threshold: [0.2, 0.45, 0.7] }
    );
    storyStages.forEach((s) => vidObs.observe(s));
  }

  // Smooth fade entrance on caption HUD when full-bleed chapter enters view
  if (Motion && typeof Motion.animate === "function" && typeof Motion.inView === "function") {
    Motion.inView(".story-hud", (el) => {
      Motion.animate(
        el,
        { opacity: [0, 1], y: [22, 0] },
        { type: "spring", stiffness: 200, damping: 24 }
      );
    });
  }

  // -----------------------------------------------------------------------
  // Navbar Scroll State & Smooth Anchor Navigation
  // -----------------------------------------------------------------------
  const siteHeader = document.getElementById("siteHeader");
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const sections = ["journey", "making", "gallery", "duo"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const onScroll = () => {
    if (siteHeader) {
      siteHeader.classList.toggle("is-scrolled", window.scrollY > 40);
    }
    const mid = window.innerHeight * 0.42;
    let activeId = "";
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      if (r.top <= mid && r.bottom >= mid) {
        activeId = s.id;
        break;
      }
    }
    navLinks.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === `#${activeId}`));
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        smoothScrollTo(target);
      }
    });
  });

  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileDrawer = document.getElementById("mobileDrawer");
  if (mobileMenuBtn && mobileDrawer) {
    mobileMenuBtn.addEventListener("click", () => {
      const hidden = mobileDrawer.hasAttribute("hidden");
      mobileDrawer.toggleAttribute("hidden", !hidden);
      mobileMenuBtn.setAttribute("aria-expanded", String(hidden));
    });
    mobileDrawer.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        mobileDrawer.setAttribute("hidden", "");
        mobileMenuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  // -----------------------------------------------------------------------
  // Modals: Sketchfab 3D Butterfly Specimen & Gallery Plates
  // -----------------------------------------------------------------------
  const modalBackdrop = document.getElementById("modalBackdrop");
  const modalBody = document.getElementById("modalBody");
  const modalCloseBtn = document.getElementById("modalCloseBtn");

  const openModal = (html) => {
    if (!modalBackdrop || !modalBody) return;
    modalBody.innerHTML = html;
    modalBackdrop.removeAttribute("hidden");
    document.body.style.overflow = "hidden";
    if (lenis) lenis.stop();
  };

  const closeModal = () => {
    if (!modalBackdrop) return;
    modalBackdrop.setAttribute("hidden", "");
    modalBody.innerHTML = "";
    document.body.style.overflow = "";
    if (lenis) lenis.start();
  };

  modalCloseBtn?.addEventListener("click", closeModal);
  modalBackdrop?.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  const openSketchfabSpecimen = () => {
    openModal(`
      <span class="gold-eyebrow">INTERACTIVE 3D SPECIMEN</span>
      <h2 id="modalTitle" class="section-title" style="font-size:1.7rem;margin-bottom:14px;">Animated Morpho Butterfly</h2>
      <div class="sketchfab-embed-wrapper">
        <iframe
          title="Animated Butterfly"
          frameborder="0"
          allowfullscreen
          mozallowfullscreen="true"
          webkitallowfullscreen="true"
          allow="autoplay; fullscreen; xr-spatial-tracking"
          xr-spatial-tracking
          execution-while-out-of-viewport
          execution-while-not-rendered
          web-share
          src="https://sketchfab.com/models/d4fbcbaab845402999f30c5aa75851e6/embed?autospin=1&autostart=1&preload=1&transparent=1"
        ></iframe>
        <p style="font-size:12px;margin:10px 0 0;color:#b8c7d9;">
          <a href="https://sketchfab.com/3d-models/animated-butterfly-d4fbcbaab845402999f30c5aa75851e6" target="_blank" rel="nofollow" style="color:#38bdf8;font-weight:700;">Animated Butterfly</a>
          by <a href="https://sketchfab.com/leorehman333" target="_blank" rel="nofollow" style="color:#f6e7c1;font-weight:700;">Artistic_side</a> on Sketchfab
        </p>
      </div>
    `);
  };

  document.getElementById("openSketchfabBtn2")?.addEventListener("click", openSketchfabSpecimen);
})();
