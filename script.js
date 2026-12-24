/* ==========================================================================
   AURYZE — Interactive Experience & Motion Controller
   Zero dependencies, reduced-motion safe, accessible
   ========================================================================== */

(function () {
    "use strict";

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ----------------------------------------------------------------------
       1. Cinematic Preloader
       ---------------------------------------------------------------------- */
    const preloader = document.getElementById("preloader");
    function hidePreloader() {
        if (!preloader || preloader.classList.contains("is-hidden")) return;
        preloader.classList.add("is-hidden");
    }

    if (prefersReducedMotion) {
        hidePreloader();
    } else {
        window.addEventListener("load", () => {
            setTimeout(hidePreloader, 520);
        });
        // Hard fallback so the curtain never blocks the experience
        setTimeout(hidePreloader, 1600);
    }

    /* ----------------------------------------------------------------------
       2. Scroll Header State + Progress Bar + Parallax
       ---------------------------------------------------------------------- */
    const header = document.getElementById("site-header");
    const progressBar = document.getElementById("scroll-progress-bar");
    const parallaxNodes = Array.from(document.querySelectorAll("[data-parallax]"));

    let ticking = false;
    function updateScrollEffects() {
        const scrollY = window.scrollY || window.pageYOffset;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;

        if (header) {
            header.classList.toggle("is-scrolled", scrollY > 36);
        }

        if (progressBar && docHeight > 0) {
            const pct = Math.min(100, Math.max(0, (scrollY / docHeight) * 100));
            progressBar.style.width = `${pct.toFixed(2)}%`;
        }

        if (!prefersReducedMotion && parallaxNodes.length) {
            parallaxNodes.forEach((node) => {
                const factor = parseFloat(node.getAttribute("data-parallax")) || 0.12;
                const rect = node.parentElement.getBoundingClientRect();
                const offset = Math.max(-140, Math.min(140, -rect.top * factor));
                node.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
            });
        }

        ticking = false;
    }

    window.addEventListener(
        "scroll",
        () => {
            if (!ticking) {
                window.requestAnimationFrame(updateScrollEffects);
                ticking = true;
            }
        },
        { passive: true }
    );
    updateScrollEffects();

    /* ----------------------------------------------------------------------
       3. Subtle Desktop Gold Cursor Glow
       ---------------------------------------------------------------------- */
    const cursorGlow = document.getElementById("cursor-glow");
    if (cursorGlow && !prefersReducedMotion && window.matchMedia("(pointer: fine)").matches) {
        let glowX = window.innerWidth / 2;
        let glowY = window.innerHeight / 2;
        let targetX = glowX;
        let targetY = glowY;
        let glowVisible = false;

        window.addEventListener(
            "mousemove",
            (event) => {
                targetX = event.clientX;
                targetY = event.clientY;
                if (!glowVisible) {
                    glowVisible = true;
                    cursorGlow.style.opacity = "1";
                }
            },
            { passive: true }
        );

        document.addEventListener("mouseleave", () => {
            glowVisible = false;
            cursorGlow.style.opacity = "0";
        });

        function animateGlow() {
            glowX += (targetX - glowX) * 0.08;
            glowY += (targetY - glowY) * 0.08;
            cursorGlow.style.transform = `translate3d(${glowX}px, ${glowY}px, 0) translate(-50%, -50%)`;
            window.requestAnimationFrame(animateGlow);
        }
        window.requestAnimationFrame(animateGlow);
    }

    /* ----------------------------------------------------------------------
       4. Scroll-Triggered Reveals (IntersectionObserver)
       ---------------------------------------------------------------------- */
    const revealEls = document.querySelectorAll(".reveal");
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
        revealEls.forEach((el) => el.classList.add("is-visible"));
    } else {
        const revealObserver = new IntersectionObserver(
            (entries, observer) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        observer.unobserve(entry.target);
                    }
                });
            },
            {
                threshold: 0.14,
                rootMargin: "0px 0px -40px 0px",
            }
        );
        revealEls.forEach((el) => revealObserver.observe(el));
    }

    /* ----------------------------------------------------------------------
       5. Active Nav Link Highlighting
       ---------------------------------------------------------------------- */
    const navAnchors = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
    const observedSections = navAnchors
        .map((a) => document.querySelector(a.getAttribute("href")))
        .filter(Boolean);

    if ("IntersectionObserver" in window && observedSections.length) {
        const sectionObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const id = `#${entry.target.id}`;
                    navAnchors.forEach((a) => {
                        a.classList.toggle("is-active", a.getAttribute("href") === id);
                    });
                });
            },
            { rootMargin: "-42% 0px -48% 0px", threshold: 0 }
        );
        observedSections.forEach((sec) => sectionObserver.observe(sec));
    }

    /* ----------------------------------------------------------------------
       6. Mobile Drawer Navigation
       ---------------------------------------------------------------------- */
    const menuToggle = document.getElementById("menu-toggle");
    const mobileDrawer = document.getElementById("mobile-drawer");

    function setDrawerOpen(isOpen) {
        if (!menuToggle || !mobileDrawer) return;
        menuToggle.setAttribute("aria-expanded", String(isOpen));
        mobileDrawer.classList.toggle("is-open", isOpen);
        mobileDrawer.setAttribute("aria-hidden", String(!isOpen));
        document.body.classList.toggle("no-scroll", isOpen);
        if (isOpen) mobileDrawer.scrollTop = 0;
        document.querySelector("main").inert = isOpen;
    }

    if (menuToggle && mobileDrawer) {
        document.querySelector(".site-header .brand-mark").addEventListener("click", () => {
            if (mobileDrawer.classList.contains("is-open")) setDrawerOpen(false);
        });
        window.matchMedia("(max-width: 900px)").addEventListener("change", event => {
            if (!event.matches && mobileDrawer.classList.contains("is-open")) setDrawerOpen(false);
        });
        menuToggle.addEventListener("click", () => {
            const expanded = menuToggle.getAttribute("aria-expanded") === "true";
            setDrawerOpen(!expanded);
        });

        mobileDrawer.querySelectorAll("a, button").forEach((item) => {
            item.addEventListener("click", () => setDrawerOpen(false));
        });
    }

    /* ----------------------------------------------------------------------
       7. Section 04: 3D Body Studio Angle Switcher
       ---------------------------------------------------------------------- */
    const avatarStage = document.getElementById("photo-stage");
    const avatarCaption = document.getElementById("avatar-caption");
    const viewButtons = document.querySelectorAll(".view-btn");

    viewButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const view = btn.getAttribute("data-view");
            const label = btn.getAttribute("data-label");
            viewButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
            avatarStage.dataset.view = view;
            const photo = avatarStage.querySelector('img');
            photo.src = 'assets/images/' + view + '.webp';
            photo.alt = view === 'all' ? 'Model from the front, side and back' : 'Model from the ' + view;
            viewButtons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));

            if (avatarCaption && label) avatarCaption.textContent = label;
        });
    });

    /* ----------------------------------------------------------------------
       8. Section 05: Virtual Try-On Tabs + Before/After Slider
       ---------------------------------------------------------------------- */
    const tryonTabs = document.querySelectorAll(".tryon-tab");
    const tryonPanels = document.querySelectorAll(".tryon-panel");

    tryonTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            const target = tab.getAttribute("data-tab");
            tryonTabs.forEach((t) => {
                const active = t === tab;
                t.classList.toggle("is-active", active);
                t.setAttribute("aria-selected", String(active));
            });
            tryonPanels.forEach((panel) => {
                panel.classList.toggle("is-active", panel.id === `panel-${target}`);
            });
        });
    });

    const compareSlider = document.getElementById("compare-slider");
    const compareRange = document.getElementById("compare-range");

    if (compareSlider && compareRange) {
        const updateSplit = () => {
            compareSlider.style.setProperty("--split", `${compareRange.value}%`);
        };
        compareRange.addEventListener("input", updateSplit);
        updateSplit();
    }

    /* ----------------------------------------------------------------------
       9. Section 09: Interactive Quick Fit Estimator
       ---------------------------------------------------------------------- */
    const chestInput = document.getElementById("chest-input");
    const sizeBtn = document.getElementById("size-btn");
    const sizeResult = document.getElementById("size-result");
    const fitPrefButtons = document.querySelectorAll(".fit-pref-btn");
    let selectedFit = "regular";

    fitPrefButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            selectedFit = btn.getAttribute("data-fit") || "regular";
            fitPrefButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
            calculateSize();
        });
    });

    function calculateSize() {
        if (!chestInput || !sizeResult) return;
        const chest = Number(chestInput.value);

        if (!chest || chest < 60 || chest > 160) {
            sizeResult.innerHTML = `
                <p class="estimator-result__size" style="font-size: 1.25rem; color: #E08A7E;">Invalid Input</p>
                <p class="estimator-result__note">Enter a chest measurement between 60 and 160 cm.</p>
            `;
            return;
        }

        // Shift thresholds slightly based on preferred drape
        const offset = selectedFit === "slim" ? -2 : selectedFit === "relaxed" ? 3 : 0;
        const adj = chest + offset;

        let recommended = "XXL";
        if (adj < 86) recommended = "XS";
        else if (adj < 92) recommended = "S";
        else if (adj < 102) recommended = "M";
        else if (adj < 110) recommended = "L";
        else if (adj < 118) recommended = "XL";

        const fitLabel = selectedFit.charAt(0).toUpperCase() + selectedFit.slice(1);
        sizeResult.innerHTML = `
            <p class="estimator-result__size">Size ${recommended}</p>
            <p class="estimator-result__note">Estimated ${fitLabel} fit for ${chest} cm chest. General guide only—brand cuts vary.</p>
        `;
    }

    chestInput?.addEventListener("input", calculateSize); if (sizeBtn) sizeBtn.addEventListener("click", calculateSize);
    if (chestInput) {
        chestInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                calculateSize();
            }
        });
    }

    /* ----------------------------------------------------------------------
       10. FAQ Accordion
       ---------------------------------------------------------------------- */
    const faqItems = document.querySelectorAll(".faq-item");
    faqItems.forEach((item) => {
        const trigger = item.querySelector(".faq-trigger");
        if (!trigger) return;
        trigger.addEventListener("click", () => {
            const isOpen = item.classList.contains("is-open");
            faqItems.forEach((other) => {
                other.classList.remove("is-open");
                const otherBtn = other.querySelector(".faq-trigger");
                if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
            });
            if (!isOpen) {
                item.classList.add("is-open");
                trigger.setAttribute("aria-expanded", "true");
            }
        });
    });

    /* ----------------------------------------------------------------------
       11. Early Access Waitlist Modal & Form Validation
       ---------------------------------------------------------------------- */
    const waitlistModal = document.getElementById("waitlist-modal");
    const openWaitlistBtns = document.querySelectorAll("[data-open-waitlist]");
    const closeWaitlistBtns = document.querySelectorAll("[data-close-waitlist]");
    const contactForm = document.getElementById("contact-form");
    const formFeedback = document.getElementById("form-feedback");

    let returnFocus;
    function openModal(source) {
        returnFocus = source === 'mobile-drawer' ? menuToggle : document.activeElement;
        waitlistModal.querySelector('.modal__dialog').scrollTop = 0;
        if (!waitlistModal) return;
        waitlistModal.classList.add("is-open");
        waitlistModal.setAttribute("aria-hidden", "false");
        document.body.classList.add("no-scroll");
        if (source) {
            console.info(`[AURYZE CTA] Waitlist opened from: ${source}`);
        }
        waitlistModal.querySelector('.modal__close').focus({preventScroll:true});
    }

    function closeModal() {
        if (!waitlistModal) return;
        returnFocus?.focus({preventScroll:true});
        waitlistModal.classList.remove("is-open");
        waitlistModal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("no-scroll");
    }

    openWaitlistBtns.forEach((btn) => {
        btn.addEventListener("click", (event) => {
            event.preventDefault();
            openModal(btn.getAttribute("data-open-waitlist"));
        });
    });

    closeWaitlistBtns.forEach((btn) => {
        btn.addEventListener("click", closeModal);
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === 'Tab' && waitlistModal.classList.contains('is-open')) {
            const first = waitlistModal.querySelector('.modal__close');
            const last = contactForm.querySelector('[type=submit]');
            if ((event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) {
                event.preventDefault();
                (event.shiftKey ? last : first).focus();
            }
        }
        if (event.key === "Escape") {
            if (waitlistModal && waitlistModal.classList.contains("is-open")) {
                closeModal();
            }
            if (mobileDrawer && mobileDrawer.classList.contains("is-open")) {
                setDrawerOpen(false);
            }
        }
    });

    document.querySelector('[data-go-avatar]')?.addEventListener('click', () => {
        location.hash = 'avatar';
    });

    if (contactForm && formFeedback) {
        function showFeedback(message, state) {
            formFeedback.textContent = message;
            formFeedback.className = "form-feedback " + state;
            formFeedback.scrollIntoView({block: "nearest"});
        }
        contactForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const name = document.getElementById("name").value.trim();
            const email = document.getElementById("email").value.trim();
            const message = document.getElementById("message").value.trim();

            formFeedback.className = "form-feedback";

            if (name.length < 2) {
                showFeedback("Please enter your name (at least 2 characters).", "is-error");
                return;
            }

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                showFeedback("Please enter a valid email address.", "is-error");
                return;
            }

            if (message.length < 4) {
                showFeedback("Please share a short note about what you are looking forward to.", "is-error");
                return;
            }

            showFeedback("Thanks for your interest in AURYZE! This is a preview; no application was submitted.", "is-success");
        });
    }
})();

{
    const looks = document.querySelectorAll('.looks img');
    let current = 0;
    const labels = ['AI Virtual Fitting Room','3D Body Studio','VR Try-On Preview','Tailored Fit','Everyday Fit'];
    const colors = ['#6d391a','#a13516','#721633','#70503b','#43322b'];
    looks.forEach((img,i) => img.setAttribute('aria-hidden',String(i !== current)));
    document.querySelectorAll('.gallery button').forEach((button, index) => {
        button.addEventListener('click', () => {
            looks[current].classList.remove('selected');
            current = (current + (index ? 1 : -1) + looks.length) % looks.length;
            looks[current].classList.add('selected');
            looks.forEach((img,i) => img.setAttribute('aria-hidden',String(i !== current)));
            document.querySelector('.kicker').textContent = labels[current];
            document.querySelector('.cover').style.setProperty('--tone',colors[current]);
            document.querySelector('.gallery output').value = String(current + 1).padStart(2, '0');
            document.querySelector('.gallery').style.setProperty('--progress', (current + 1) * 100 / looks.length + '%');
        });
    });
}

const fitting=document.querySelector('#fitting');
const lazyStudio=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return;
    lazyStudio.disconnect();
    const script=document.createElement('script');
    const retry=document.querySelector('#retry');
    function failed(){
        document.querySelector('#studio-note').textContent='Studio unavailable. Check WebGL and your connection.';
        retry.hidden=false;
        retry.onclick=()=>location.reload();
    }
    script.src='assets/studio.min.js?v=fit4';
    script.onerror=failed;
    script.onload=()=>{try{Studio.mount(fitting)}catch(e){console.warn(e);failed()}};
    document.head.append(script);
},{rootMargin:'320px'});
lazyStudio.observe(fitting);
