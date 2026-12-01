(() => {
    const widget = document.getElementById('portfolio-mascot');
    const launcher = document.getElementById('mascotLauncher');
    const artwork = document.getElementById('mascotArtwork');
    const greeting = document.getElementById('mascotGreeting');
    const svgRoot = document.getElementById('aathi-mascot-svg');
    if (!widget || !launcher || !artwork || !greeting || !svgRoot) return;

    const gsap = window.gsap;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pupils = [svgRoot.querySelector('#pupil-left'), svgRoot.querySelector('#pupil-right')];
    const eyelids = [svgRoot.querySelector('#eyelid-left'), svgRoot.querySelector('#eyelid-right')];
    const wavePivot = svgRoot.querySelector('#wave-pivot');
    const waveLines = svgRoot.querySelector('#wave-lines');

    let idleTween = null;
    let waveTimeline = null;
    let greetingTween = null;
    let blinkTimer = 0;
    let greetingTimer = 0;
    let lastPointerMove = Date.now();
    let pageHidden = document.hidden;

    if (wavePivot) {
        wavePivot.style.transformBox = 'view-box';
        wavePivot.style.transformOrigin = '70px 177px';
    }
    widget.classList.toggle('has-gsap', Boolean(gsap));

    function startIdle() {
        if (pageHidden || reducedMotion.matches) return;
        if (gsap) {
            idleTween?.kill();
            idleTween = gsap.to(artwork, {
                y: -4, scale: 1.012, duration: 2.4,
                repeat: -1, yoyo: true, ease: 'sine.inOut'
            });
        } else artwork.classList.add('is-floating');
    }

    function wave() {
        if (!wavePivot || pageHidden || reducedMotion.matches) return;
        if (gsap) {
            waveTimeline?.kill();
            gsap.killTweensOf(wavePivot);
            waveTimeline = gsap.timeline({ onComplete: startIdle });
            waveTimeline
                .to(wavePivot, { rotation: -8, svgOrigin: '70 177', duration: 0.18, ease: 'sine.inOut' })
                .to(wavePivot, { rotation: 8, svgOrigin: '70 177', duration: 0.2, repeat: 4, yoyo: true, ease: 'sine.inOut' })
                .to(wavePivot, { rotation: 0, svgOrigin: '70 177', duration: 0.22, ease: 'sine.inOut' });
            if (waveLines) {
                waveTimeline.fromTo(waveLines,
                    { autoAlpha: 0.35, scale: 0.85, transformOrigin: '50% 50%' },
                    { autoAlpha: 1, scale: 1.08, duration: 0.28, repeat: 5, yoyo: true, ease: 'sine.inOut' }, 0);
            }
            return;
        }
        wavePivot.animate(
            [{ transform: 'rotate(-8deg)' }, { transform: 'rotate(8deg)' }],
            { duration: 420, iterations: 5, direction: 'alternate', easing: 'ease-in-out' }
        );
        if (waveLines) waveLines.animate(
            [{ opacity: 0.35, transform: 'scale(.85)' }, { opacity: 1, transform: 'scale(1.08)' }],
            { duration: 560, iterations: 5, direction: 'alternate', easing: 'ease-in-out' }
        );
    }

    function showGreeting(message = 'Hello! Welcome to my portfolio!') {
        window.clearTimeout(greetingTimer);
        greeting.textContent = message;
        greeting.hidden = false;
        widget.classList.add('is-greeting');
        if (gsap && !reducedMotion.matches) {
            greetingTween?.kill();
            greetingTween = gsap.fromTo(greeting,
                { autoAlpha: 0, y: 9, scale: 0.96 },
                { autoAlpha: 1, y: 0, scale: 1, duration: 0.36, ease: 'power2.out' });
        } else greeting.classList.add('is-visible');
        wave();

        greetingTimer = window.setTimeout(() => {
            const hide = () => {
                greeting.hidden = true;
                greeting.classList.remove('is-visible');
                widget.classList.remove('is-greeting');
            };
            if (gsap && !reducedMotion.matches) {
                greetingTween?.kill();
                greetingTween = gsap.to(greeting, {
                    autoAlpha: 0, y: 5, duration: 0.22, ease: 'power1.in', onComplete: hide
                });
            } else hide();
        }, 4200);
    }

    function blink() {
        if (pageHidden) return;
        if (gsap && !reducedMotion.matches) {
            const timeline = gsap.timeline({ onComplete: scheduleBlink });
            timeline.to(pupils, { scaleY: 0.06, duration: 0.075, transformOrigin: '50% 50%', ease: 'power1.in' }, 0)
                .to(eyelids, { opacity: 1, duration: 0.07 }, 0)
                .to(pupils, { scaleY: 1, duration: 0.12, ease: 'power1.out' }, 0.11)
                .to(eyelids, { opacity: 0, duration: 0.1 }, 0.11);
        } else {
            widget.classList.add('is-blinking');
            window.setTimeout(() => {
                widget.classList.remove('is-blinking');
                scheduleBlink();
            }, 170);
        }
    }

    function scheduleBlink(delay) {
        window.clearTimeout(blinkTimer);
        if (pageHidden) return;
        const stillFor = Date.now() - lastPointerMove;
        const wait = delay ?? (stillFor < 1400 ? 1400 - stillFor + 250 : 2100 + Math.random() * 2300);
        blinkTimer = window.setTimeout(() => {
            if (Date.now() - lastPointerMove < 1400) scheduleBlink();
            else blink();
        }, wait);
    }

    function followPointer(event) {
        if (event.pointerType && event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
        const rect = launcher.getBoundingClientRect();
        const centerX = rect.left + rect.width * 0.53;
        const centerY = rect.top + rect.height * 0.39;
        const nx = Math.max(-1, Math.min(1, (event.clientX - centerX) / Math.max(rect.width * 0.62, 1)));
        const ny = Math.max(-1, Math.min(1, (event.clientY - centerY) / Math.max(rect.height * 0.62, 1)));
        lastPointerMove = Date.now();
        scheduleBlink();

        if (reducedMotion.matches) return;
        const x = nx * 6;
        const y = ny * 3.8;
        if (gsap) gsap.to(pupils, { x, y, duration: 0.16, ease: 'power2.out', overwrite: 'auto' });
        else pupils.forEach(pupil => pupil.setAttribute('transform', `translate(${x} ${y})`));
    }

    launcher.addEventListener('click', () => showGreeting('Hello! Nice to see you!'));
    window.addEventListener('pointermove', followPointer, { passive: true });
    window.addEventListener('pointerleave', () => scheduleBlink(450));
    document.addEventListener('visibilitychange', () => {
        pageHidden = document.hidden;
        if (pageHidden) {
            idleTween?.pause();
            waveTimeline?.pause();
            window.clearTimeout(blinkTimer);
        } else {
            idleTween?.resume();
            waveTimeline?.resume();
            scheduleBlink(900);
        }
    });
    window.addEventListener('pagehide', () => {
        window.clearTimeout(blinkTimer);
        window.clearTimeout(greetingTimer);
        idleTween?.kill();
        waveTimeline?.kill();
        greetingTween?.kill();
    }, { once: true });

    startIdle();
    scheduleBlink(2000);
    window.setTimeout(() => showGreeting(), 800);
})();
