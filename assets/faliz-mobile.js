(() => {
  const touchState = window.__falizMobileInput = { move: { x: 0, y: 0 }, held: new Set(), lookX: 0, lookY: 0 };
  const coarsePointer = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  document.documentElement.classList.toggle('faliz-touch', coarsePointer);
  const tip = document.createElement('div');
  tip.id = 'faliz-mobile-tip';
  tip.textContent = 'Best on phone in landscape · use Fullscreen for an immersive view';
  document.body.append(tip);

  const fullscreen = document.createElement('button');
  fullscreen.id = 'faliz-fullscreen';
  fullscreen.type = 'button';
  fullscreen.textContent = '⛶ FULLSCREEN';
  fullscreen.setAttribute('aria-label', 'Enter full screen for recommended mobile play');
  document.body.append(fullscreen);

  const controls = document.createElement('div');
  controls.id = 'faliz-mobile-controls';
  controls.setAttribute('aria-label', 'Touch controls');
  controls.innerHTML = `
    <div class="fm-top">
      <div class="fm-tools">
        <button class="fm-btn" type="button" data-action="pause" aria-label="Pause game">Ⅱ PAUSE</button>
      </div>
      <div class="fm-tools">
        <button class="fm-btn" type="button" data-action="reload" aria-label="Reload">RELOAD</button>
        <button class="fm-btn" type="button" data-action="grenade" aria-label="Throw grenade">GREN</button>
      </div>
    </div>
    <div class="fm-stick" role="slider" aria-label="Move player" aria-valuemin="-1" aria-valuemax="1"><div class="fm-thumb"></div></div>
    <div class="fm-aim-hint">DRAG TO AIM</div>
    <div class="fm-actions">
      <button class="fm-btn" type="button" data-action="ads" aria-label="Aim down sights">AIM</button>
      <button class="fm-btn" type="button" data-action="jump" aria-label="Jump">JUMP</button>
      <button class="fm-btn" type="button" data-action="fire" aria-label="Fire">FIRE</button>
      <button class="fm-btn" type="button" data-action="sprint" aria-label="Sprint">RUN</button>
      <button class="fm-btn" type="button" data-action="slide" aria-label="Slide">SLIDE</button>
      <button class="fm-btn" type="button" data-action="overdrive" aria-label="Overdrive">OVERDRIVE</button>
    </div>`;
  document.body.append(controls);

  const requestFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        const request = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
        if (!request) throw new Error('Fullscreen is not available in this browser. Use the browser menu and choose Add to Home screen for an app-like view.');
        await request.call(document.documentElement);
        try { await screen.orientation?.lock?.('landscape'); } catch (_) {}
      }
    } catch (error) {
      tip.textContent = error?.message || 'Use your browser menu to open this game full screen.';
      tip.style.display = 'block';
      setTimeout(() => { tip.style.display = ''; }, 4500);
    }
  };
  fullscreen.addEventListener('click', requestFullscreen);
  document.addEventListener('click', (event) => {
    if (!coarsePointer || document.body.dataset.screen !== 'title') return;
    const button = event.target.closest?.('.btn');
    if (button && /FALIZ SHOOTING|DEATHMATCH/i.test(button.innerText || '')) requestFullscreen();
  }, true);
  document.addEventListener('fullscreenchange', () => {
    fullscreen.textContent = document.fullscreenElement ? '⛶ EXIT FULLSCREEN' : '⛶ FULLSCREEN';
    fullscreen.setAttribute('aria-label', document.fullscreenElement ? 'Exit full screen' : 'Enter full screen for recommended mobile play');
  });

  const input = () => window.__falizGameInput;
  const clearHeld = () => {
    touchState.held.clear();
    controls.querySelectorAll('.fm-btn.active').forEach(button => button.classList.remove('active'));
    touchState.move.x = touchState.move.y = touchState.lookX = touchState.lookY = 0;
    stickId = null; lookPointer = null;
    const thumb = controls.querySelector('.fm-thumb');
    thumb.style.transform = 'translate(0,0)';
  };
  const syncMode = () => {
    if (document.body.dataset.screen !== 'hud') clearHeld();
  };
  new MutationObserver(syncMode).observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });

  const stick = controls.querySelector('.fm-stick');
  const thumb = controls.querySelector('.fm-thumb');
  let stickId = null;
  const setStick = (event) => {
    const rect = stick.getBoundingClientRect();
    const radius = rect.width * .34;
    let dx = event.clientX - (rect.left + rect.width / 2);
    let dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy);
    if (length > radius) { dx *= radius / length; dy *= radius / length; }
    touchState.move.x = dx / radius;
    touchState.move.y = -dy / radius;
    thumb.style.transform = `translate(${dx}px,${dy}px)`;
  };
  stick.addEventListener('pointerdown', event => {
    event.preventDefault(); event.stopPropagation(); stickId = event.pointerId;
    stick.setPointerCapture(event.pointerId); setStick(event);
  });
  stick.addEventListener('pointermove', event => { if (event.pointerId === stickId) { event.preventDefault(); setStick(event); } });
  const releaseStick = event => {
    if (event.pointerId !== stickId) return;
    stickId = null; touchState.move.x = touchState.move.y = 0; thumb.style.transform = 'translate(0,0)';
  };
  stick.addEventListener('pointerup', releaseStick);
  stick.addEventListener('pointercancel', releaseStick);

  controls.querySelectorAll('[data-action]').forEach(button => {
    const action = button.dataset.action;
    const down = event => {
      event.preventDefault(); event.stopPropagation();
      button.classList.add('active');
      touchState.held.add(action);
      input()?.debugPress(action);
      try { button.setPointerCapture(event.pointerId); } catch (_) {}
    };
    const up = event => {
      event.preventDefault(); event.stopPropagation();
      button.classList.remove('active'); touchState.held.delete(action);
    };
    button.addEventListener('pointerdown', down);
    button.addEventListener('pointerup', up);
    button.addEventListener('pointercancel', up);
    button.addEventListener('lostpointercapture', up);
  });

  let lookPointer = null, prevX = 0, prevY = 0;
  const isControl = target => target instanceof Element && !!target.closest('#faliz-mobile-controls, #faliz-fullscreen, #faliz-credits, .screen:not(.screen-hud)');
  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || document.body.dataset.screen !== 'hud' || isControl(event.target)) return;
    if (event.clientX < innerWidth * .40) return;
    lookPointer = event.pointerId; prevX = event.clientX; prevY = event.clientY;
  }, { passive: true });
  document.addEventListener('pointermove', event => {
    if (event.pointerId !== lookPointer) return;
    const dx = event.clientX - prevX, dy = event.clientY - prevY;
    prevX = event.clientX; prevY = event.clientY;
    touchState.lookX += dx * .0032;
    touchState.lookY += dy * .0032;
  }, { passive: true });
  const stopLook = event => { if (event.pointerId === lookPointer) lookPointer = null; };
  document.addEventListener('pointerup', stopLook, { passive: true });
  document.addEventListener('pointercancel', stopLook, { passive: true });
  window.addEventListener('blur', clearHeld);
})();
