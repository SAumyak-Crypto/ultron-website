/* =====================================
   ULTRON FUTURE ROADMAP
   SCROLL REVEAL & PROGRESS ANIMATION
===================================== */

"use strict";

document.addEventListener("DOMContentLoaded", () => {

    /* SELECT ELEMENTS */

    const timeline = document.querySelector(
        ".timeline"
    );

    const timelineItems = document.querySelectorAll(
        ".timeline-item"
    );

    const progressBar = document.getElementById(
        "timeline-progress"
    );

    if (!timeline || !progressBar || !timelineItems.length) {
        return;
    }

    /* REDUCED MOTION SETTING */

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    /* =====================================
       SCROLL REVEAL ANIMATION
    ===================================== */

    let revealObserver = null;

    function showAllCards() {

        timelineItems.forEach((item) => {

            item.classList.add("visible");

        });

    }

    function initializeReveal() {

        if (revealObserver) {

            revealObserver.disconnect();
            revealObserver = null;

        }

        if (
            reducedMotion.matches ||
            !("IntersectionObserver" in window)
        ) {

            document.body.classList.remove(
                "reveal-enabled"
            );

            showAllCards();

            return;

        }

        revealObserver = new IntersectionObserver(

            (entries, observer) => {

                entries.forEach((entry) => {

                    if (entry.isIntersecting) {

                        entry.target.classList.add(
                            "visible"
                        );

                        observer.unobserve(
                            entry.target
                        );

                    }

                });

            },

            {
                threshold: 0.08,
                rootMargin: "0px 0px -30px 0px"
            }

        );

        document.body.classList.add(
            "reveal-enabled"
        );

        timelineItems.forEach((item) => {

            revealObserver.observe(item);

        });

    }

    /* =====================================
       TIMELINE PROGRESS
    ===================================== */

    function updateTimelineProgress() {

        const timelineRect =
            timeline.getBoundingClientRect();

        const windowHeight = window.innerHeight;

        const timelineHeight = timelineRect.height;

        if (timelineHeight <= 0) {
            return;
        }

        const scrollPosition =
            windowHeight * 0.60 - timelineRect.top;

        const progress = Math.min(
            1,
            Math.max(
                0,
                scrollPosition / timelineHeight
            )
        );

        progressBar.style.transform =
            `scaleY(${progress})`;

    }

    /* =====================================
       ACTIVE TIMELINE PHASE
    ===================================== */

    function updateActivePhase() {

        const screenCenter =
            window.innerHeight * 0.55;

        let closestItem = null;

        let closestDistance = Infinity;

        timelineItems.forEach((item) => {

            const rect =
                item.getBoundingClientRect();

            const itemCenter =
                rect.top + rect.height / 2;

            const distance = Math.abs(
                screenCenter - itemCenter
            );

            const isVisible =
                rect.bottom > 0 &&
                rect.top < window.innerHeight;

            if (
                isVisible &&
                distance < closestDistance
            ) {

                closestDistance = distance;

                closestItem = item;

            }

        });

        timelineItems.forEach((item) => {

            item.classList.toggle(
                "active-phase",
                item === closestItem
            );

        });

    }

    /* =====================================
       SMOOTH SCROLL PERFORMANCE
    ===================================== */

    let ticking = false;

    function updateRoadmap() {

        updateTimelineProgress();

        updateActivePhase();

        ticking = false;

    }

    function requestRoadmapUpdate() {

        if (!ticking) {

            ticking = true;

            window.requestAnimationFrame(
                updateRoadmap
            );

        }

    }

    /* =====================================
       EVENT LISTENERS
    ===================================== */

    window.addEventListener(
        "scroll",
        requestRoadmapUpdate,
        { passive: true }
    );

    window.addEventListener(
        "resize",
        requestRoadmapUpdate
    );

    window.addEventListener(
        "load",
        requestRoadmapUpdate
    );

    window.addEventListener(
        "pageshow",
        requestRoadmapUpdate
    );

    /* MOTION PREFERENCE CHANGE */

    if (
        typeof reducedMotion.addEventListener
        === "function"
    ) {

        reducedMotion.addEventListener(
            "change",
            initializeReveal
        );

    }

    /* INITIALIZE ROADMAP */

    initializeReveal();

    updateRoadmap();

});