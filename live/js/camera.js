// Zuri System · 📷 one camera for every photo button · v1 · 2026-12-16 (app v2.84)
// Jerry (16 Dec): ask permission, open the camera, take the picture, then "Keep it" or "Take another".
// The camera opens INSIDE Zuri: on older Android phones, leaving for the camera app can make the phone reload Zuri and the
// picture is lost. The phone's own camera app and "my photos" stay as other ways in.
// Z.takePhoto({ title, library, max, quality }) → a small JPEG Blob when they tap Keep it, or null if they cancel.
(function () {
  const Z = window.Z;
  let open = false;

  // Phone photos are 3–8 MB. 1280 px is plenty to see a house or a cable and goes through on weak signal.
  function shrink(src, w, h, max, quality) {
    const k = Math.min(1, max / Math.max(w, h));
    const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
    cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
    return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('Could not read the photo'))), 'image/jpeg', quality));
  }
  function shrinkFile(file, max, quality) {
    return new Promise((ok, no) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => shrink(img, img.naturalWidth, img.naturalHeight, max, quality).then(ok, no).finally(() => URL.revokeObjectURL(url));
      img.onerror = () => { URL.revokeObjectURL(url); no(new Error('Could not read the photo')); };
      img.src = url;
    });
  }

  function helpSteps() {
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua)) return ['Open the iPhone <b>Settings</b>.', 'Tap <b>Apps</b>, then <b>Safari</b> (or just <b>Safari</b>).', 'Tap <b>Camera</b>, then <b>Ask</b> or <b>Allow</b>.', 'Come back to Zuri, close it and open it again.'];
    if (/Android/.test(ua)) return ['Open <b>Chrome</b> and tap <b>⋮</b> at the top right.', 'Tap <b>Settings</b>, then <b>Site settings</b>, then <b>Camera</b>.', 'Tap <b>' + Z.esc(location.hostname) + '</b> under Blocked, then <b>Allow</b>.', 'Still no? Phone <b>Settings</b> → <b>Apps</b> → <b>Chrome</b> → <b>Permissions</b> → <b>Camera</b> → <b>Allow</b>.', 'Come back to Zuri and tap <b>Try again</b>.'];
    return ['Click the camera or lock sign next to the web address.', 'Set <b>Camera</b> to <b>Allow</b>.', 'Tap <b>Try again</b>.'];
  }

  Z.takePhoto = (opts = {}) => {
    if (open) return Promise.resolve(null);
    open = true;
    const max = opts.max || 1280, quality = opts.quality || 0.75;
    return new Promise((done) => {
      let stream = null, turn = 0, blob = null, url = '', fromPhotos = false, closed = false;
      const ov = document.createElement('div');
      ov.id = 'zcam'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
      ov.style.cssText = 'position:fixed;inset:0;z-index:9800;background:#111;color:#fff;display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)';
      const big = 'display:block;width:100%;min-height:56px;font:inherit;font-size:18px;font-weight:800;border-radius:12px;margin-top:8px;cursor:pointer;';
      const main = big + 'border:0;background:var(--brand,#0F6E5C);color:#fff;';
      const quiet = big + 'border:2px solid #777;background:transparent;color:#fff;min-height:48px;font-size:16px;font-weight:700;';
      ov.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;flex:none">
          <b style="font-size:16px">${Z.esc(opts.title || 'Take a photo')}</b>
          <button type="button" id="zc-x" style="min-height:44px;font:inherit;font-weight:700;background:transparent;color:#fff;border:2px solid #777;border-radius:10px;padding:0 14px">✕ Cancel</button></div>
        <div id="zc-mid" style="flex:1;min-height:0;position:relative;overflow:auto;display:flex;align-items:center;justify-content:center"></div>
        <div id="zc-btns" style="flex:none;padding:4px 14px 14px"></div>
        <input type="file" accept="image/*" capture="environment" id="zc-app" hidden><input type="file" accept="image/*" id="zc-lib" hidden>`;
      document.body.appendChild(ov);
      const $ = (s) => ov.querySelector(s), mid = $('#zc-mid'), btns = $('#zc-btns'), appIn = $('#zc-app'), libIn = $('#zc-lib');
      const fill = (el) => { el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain'; mid.appendChild(el); };
      const words = (html) => { mid.innerHTML = `<div style="padding:8px 22px;text-align:left;font-size:17px;line-height:1.45;margin:auto;max-width:460px">${html}</div>`; };
      const buttons = (list) => { btns.innerHTML = ''; list.forEach(([id, label, style, fn]) => { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.textContent = label; b.style.cssText = style; b.onclick = fn; btns.appendChild(b); }); };
      const stop = () => { turn++; if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; };

      // The phone's Back button closes the camera, not the screen underneath.
      const onBack = () => finish(null, true);
      try { history.pushState({ zcam: 1 }, ''); } catch (e) {}
      addEventListener('popstate', onBack);
      addEventListener('hashchange', onBack);
      const onHide = () => { if (closed || blob || !$('#zc-video')) return; if (document.hidden) stop(); else live(); };
      document.addEventListener('visibilitychange', onHide);
      function finish(result, wentBack) {
        if (closed) return; closed = true;
        stop(); if (url) URL.revokeObjectURL(url);
        removeEventListener('popstate', onBack); removeEventListener('hashchange', onBack); document.removeEventListener('visibilitychange', onHide);
        ov.remove();
        const end = () => { open = false; done(result); };
        // wait for our history step to be undone, so a caller that moves to another screen is not pulled back
        if (wentBack || !(history.state && history.state.zcam)) return end();
        let t = 0; const after = () => { clearTimeout(t); removeEventListener('popstate', after); end(); };
        addEventListener('popstate', after); t = setTimeout(after, 600); history.back();
      }
      $('#zc-x').onclick = () => finish(null);

      const otherWays = () => [['zc-phone', "📱 Use the phone's camera app", quiet, () => appIn.click()], ['zc-photos', '🖼️ Choose from my photos', quiet, () => libIn.click()]];
      function trouble(kind) {
        stop();
        if (kind === 'blocked') words(`<p style="font-weight:800;font-size:20px;margin-top:0">The camera is turned off for Zuri</p><ol style="padding-left:22px">${helpSteps().map((s) => `<li style="margin-bottom:6px">${s}</li>`).join('')}</ol><p style="color:#bbb">Or use one of the buttons below. They still work.</p>`);
        else words(`<p style="font-weight:800;font-size:20px;margin-top:0">${kind === 'busy' ? 'Another app is using the camera' : "The camera did not open"}</p><p>${kind === 'busy' ? 'Close the other camera app, then tap Try again.' : 'Tap Try again, or use one of the other buttons.'}</p>`);
        buttons([['zc-retry', '↻ Try again', main, live], ...otherWays()]);
      }

      async function live() {
        stop(); blob = null; fromPhotos = false;
        const my = turn;
        if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) {
          words('<p style="font-weight:800;font-size:20px;margin-top:0">Take or choose a photo</p><p>Tap a button below.</p>');
          return buttons([['zc-phone', '📷 Open the camera', main, () => appIn.click()], ['zc-photos', '🖼️ Choose from my photos', quiet, () => libIn.click()]]);
        }
        words('<p style="font-weight:800;font-size:20px;margin-top:0">Opening the camera…</p><p>If your phone asks to use the camera, tap <b>Allow</b>.</p>');
        buttons(otherWays());
        let s;
        const ask = (video) => navigator.mediaDevices.getUserMedia({ audio: false, video });
        try {
          try { s = await ask({ facingMode: { ideal: 'environment' }, width: { ideal: 1600 }, height: { ideal: 1200 } }); }
          // Some older phones refuse the "ideal" picture size or the back-camera hint: try again with the plainest request before giving up.
          catch (e1) { if (/NotAllowed|Security|PermissionDenied|NotReadable|TrackStart/.test(e1.name)) throw e1; s = await ask(true); }
        }
        catch (e) { if (my === turn && !closed) trouble(/NotAllowed|Security|PermissionDenied/.test(e.name) ? 'blocked' : /NotReadable|TrackStart/.test(e.name) ? 'busy' : 'other'); return; }
        if (my !== turn || closed) { s.getTracks().forEach((t) => t.stop()); return; }
        stream = s;
        const v = document.createElement('video');
        v.id = 'zc-video'; v.muted = true; v.autoplay = true; v.setAttribute('playsinline', ''); v.srcObject = s;
        mid.innerHTML = ''; fill(v);
        const p = v.play(); if (p && p.catch) p.catch(() => {});
        buttons([['zc-snap', '📷 Take the picture', main, snap], ['zc-photos', '🖼️ Choose from my photos', quiet, () => libIn.click()]]);
        const shutter = $('#zc-snap'); shutter.disabled = true; shutter.style.opacity = '.5';
        const ready = () => { if (my !== turn) return; if (v.videoWidth) { shutter.disabled = false; shutter.style.opacity = '1'; } else setTimeout(ready, 150); };
        ready();
        setTimeout(() => { if (my === turn && !closed && !v.videoWidth) trouble('other'); }, 9000);
      }

      async function snap() {
        const v = $('#zc-video'); if (!v || !v.videoWidth) return;
        $('#zc-snap').disabled = true;
        try { const b = await shrink(v, v.videoWidth, v.videoHeight, max, quality); if (!closed) review(b, false); }
        catch (e) { trouble('other'); }
      }

      function review(b, chosen) {
        stop(); blob = b; fromPhotos = chosen;
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(b);
        const img = document.createElement('img'); img.id = 'zc-shot'; img.alt = 'Your picture'; img.src = url;
        mid.innerHTML = ''; fill(img);
        buttons([['zc-keep', '✅ Keep it', main, () => finish(blob)],
          ['zc-again', fromPhotos ? '🖼️ Choose another' : '🔁 Take another', quiet, () => (fromPhotos ? libIn.click() : live())]]);
      }

      const picked = (chosen) => async (e) => {
        const file = e.target.files[0]; e.target.value = ''; if (!file) return;
        stop(); words('<p>Getting your picture ready…</p>'); buttons([]);
        try { const b = await shrinkFile(file, max, quality); if (!closed) review(b, chosen); }
        catch (err) { if (closed) return; words('<p style="font-weight:800;font-size:20px;margin-top:0">That picture could not be opened</p><p>Take it again, or choose another one.</p>'); buttons([['zc-retry', '📷 Take a picture', main, live], ...otherWays()]); }
      };
      appIn.onchange = picked(false);
      libIn.onchange = picked(true);

      if (opts.library) {
        // straight to "my photos"; if they back out of it, these buttons are waiting
        words('<p style="font-weight:800;font-size:20px;margin-top:0">Choose a photo</p>');
        buttons([['zc-photos', '🖼️ Open my photos', main, () => libIn.click()], ['zc-live', '📷 Take a picture instead', quiet, live]]);
        libIn.click();
      } else live();
    });
  };
})();
