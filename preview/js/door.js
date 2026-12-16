// Zuri System · 🚪 Door sale: one walk-through at the door, one big "next" button on each screen · v2 · 2026-12-15 (app v2.83)
// Jerry (15 Dec): most selling is door to door; the salesperson should not have to know which button to press; standard
// prices filled in, with leeway to change them and a note to the sales manager; a lowest price set by the sales manager;
// most customers pay on installation, some right away.
// v2: an equipment kit per package (Zuri provides / they provide), tap-to-answer house questions, photos, a check page
//   before sending (missing things in red, sending still allowed), and "Not yet" to come back another day.
//   At or above the lowest price → priced on the spot (stage to_install); the sales manager is told if it isn't standard.
//   Below it → saved without a price (stage to_price); the sales manager decides. No money is taken.
// Built on what sales.js uses: a lead customer, a finished 'survey' job with the visit note, price in custom.sales.
// Zuri only writes a door payment down. It moves no money.   #door
(function () {
  const Z = window.Z;
  const FEE = 2500; // the same starting figure the price form in sales.js uses, until the sales manager saves one
  const STEPS = [['who', 'Who'], ['pack', 'Package'], ['kit', 'Kit'], ['house', 'House'], ['pay', 'Pay'], ['check', 'Check']];
  const AT = { offer: 'pay', detail: 'kit', photos: 'house', notyet: 'check', done: 'check' };
  const KIT = [{ name: 'Router', price: null }, { name: 'Connection cables', price: null }, { name: 'Fiber to the house', price: null }];
  const PEOPLE = [['1-2', 5], ['3-5', 10], ['6 or more', 20]]; // a starting guess, to be set by someone who knows
  const BUILDINGS = ['Home', 'Business', 'Flats', 'School'];
  const WHY = ['Another company is cheaper', 'More than one connection', 'Other'];
  const KEY = 'door_draft';
  let D = null, PK = [], SETUP = {};
  const blank = () => ({ step: 'who', name: '', phone: '', area: Z.area || ((Z.ref.areas || [])[0] || {}).code || 'A', landmark: '', pack: '', speed: '', custom: '', change: false, fee: '', monthly: '', lasts: '', why: '', note: '', phone2: '', people: '', theirs: {}, cable: '', cableCost: '', other: '', otherCost: '', building: '', tenure: '', ownerOk: '', power: '', spot: '', photoHouse: '', photoCable: '', time: '', whyNot: '', laterNote: '', laterDate: Z.ymd(new Date(Date.now() + 14 * 864e5)), extra: '', lat: null, lng: null, when: 'install', amount: '', ref: '', day: Z.ymd(new Date(Date.now() + 2 * 864e5)) });
  const keep = () => Z.set(KEY, D);
  const n = (v) => Z.num(v);
  const speedOf = (s) => parseFloat(String(s)) || 0;

  // ---------- the price being offered, against the standard and the lowest ----------
  function offer() {
    const stdFee = n(SETUP.fee) ?? FEE;
    const custom = D.pack === 'else';
    const p = custom ? null : PK.find((x) => x.name === D.pack);
    // a typed-in package is measured against the biggest listed package that is no faster than it
    const ref = p || (custom ? [...PK].reverse().find((x) => speedOf(x.name) <= speedOf(D.speed)) || PK[0] : null);
    const stdMonth = p ? Number(p.monthly_rate) : null;
    const fee = D.change ? (n(D.fee) ?? stdFee) : stdFee;
    const monthly = custom ? n(D.custom) : D.change ? (n(D.monthly) ?? stdMonth) : stdMonth;
    const low = SETUP.low || {};
    const minFee = n(low.fee) ?? stdFee;
    const minMonth = ref ? (n((low.plans || {})[ref.name]) ?? Number(ref.monthly_rate)) : 0;
    const plan = custom ? (D.speed ? D.speed + ' Mbps' : '') : D.pack;
    const standard = !custom && fee === stdFee && monthly === stdMonth;
    const below = monthly != null && (fee < minFee || monthly < minMonth);
    return { plan, custom, fee, monthly, stdFee, stdMonth, minFee, minMonth, standard, below, cheaper: stdMonth != null && monthly < stdMonth };
  }

  // ---------- the kit ----------
  const perM = () => n(SETUP.cablePerM); // set by the sales manager beside the kits; until then the price is typed
  const cableCost = () => perM() != null ? (n(D.cable) > 0 ? n(D.cable) * perM() : 0) : (n(D.cableCost) || 0);
  const cableSum = () => n(D.cable) > 0 ? `${n(D.cable)} m × ${Z.kes(perM())} = <b>${Z.kes(cableCost())}</b>` : `${Z.kes(perM())} a metre`;
  const kitOf = () => { const k = (SETUP.kits || {})[D.pack]; return (k && k.length ? k : (SETUP.kits || {})[''] || KIT); };
  const theirs = (name) => D.theirs[name];
  function money() {
    const o = offer(), ours = kitOf().filter((i) => !theirs(i.name));
    const kit = ours.reduce((t, i) => t + (i.price || 0), 0), extra = kit + cableCost() + (n(D.otherCost) || 0);
    return { ours, extra, first: o.fee + extra, unpriced: ours.filter((i) => i.price == null).map((i) => i.name) };
  }
  const extras = () => [n(D.cable) > 0 ? `Extra cable ${n(D.cable)} m` : '', D.other.trim()].filter(Boolean);
  // what is still not known, each with the screen that fixes it
  function gaps() {
    const g = [], m = money();
    Object.keys(D.theirs).filter((k) => D.theirs[k] && kitOf().some((i) => i.name === k)).forEach((k) => { const t = D.theirs[k];
      if (!t.why || !(t.kind || '').trim()) g.push(['Their ' + k.toLowerCase() + ': why and what kind', 'detail']);
      if (!t.photo && !(t.comment || '').trim()) g.push(['Their ' + k.toLowerCase() + ': picture or comment', 'detail']); });
    if (n(D.cable) > 0 && perM() == null && D.cableCost === '') g.push(['Price of the extra cable', 'detail']);
    if (D.other.trim() && D.otherCost === '') g.push(['Price of ' + D.other.trim(), 'detail']);
    if (m.unpriced.length) g.push(['No price set yet: ' + m.unpriced.join(', '), 'detail']);
    if (!D.building) g.push(['Kind of building', 'house']);
    if (!D.tenure) g.push(['Own or rent', 'house']);
    else if (D.tenure === 'Rent' && D.ownerOk !== 'Yes') g.push(['Owner permission', 'house']);
    if (D.power !== 'Yes') g.push([D.power === 'No' ? 'No power where the router goes' : 'Power where the router goes', 'house']);
    if (!D.spot.trim()) g.push(['Where the router goes', 'house']);
    if (!D.photoHouse) g.push(['Photo of the house', 'photos']);
    if (!D.photoCable) g.push(['Photo where the cable comes in', 'photos']);
    if (!D.lat) g.push(['Map spot', 'photos']);
    if (!D.time) g.push(['Best time', 'pay']);
    return g;
  }

  // ---------- drawing ----------
  const read = (path) => path.split('|').reduce((o, k) => (o || {})[k], D);
  const write = (path, v) => { const a = path.split('|'), last = a.pop(); a.reduce((o, k) => (o[k] = o[k] || {}), D)[last] = v; };
  const idOf = (path) => 'dr-' + path.replace(/[^a-z0-9]+/gi, '-');
  const field = (k, label, attrs = '') => `<label for="${idOf(k)}">${label}</label><input id="${idOf(k)}" data-k="${Z.esc(k)}" value="${Z.esc(read(k) ?? '')}" ${attrs}>`;
  const chips = (k, label, list) => `<p style="font-weight:700;margin:10px 0 4px">${label}</p><div style="display:flex;gap:5px;flex-wrap:wrap">${list.map((v) => `<button type="button" data-pick="${Z.esc(k)}" data-v="${Z.esc(v)}" aria-pressed="${read(k) === v}" style="flex:1;min-height:44px;font:inherit;font-weight:600;color:inherit;border-radius:10px;border:2px solid ${read(k) === v ? 'var(--brand)' : 'var(--surface-2)'};background:${read(k) === v ? 'var(--brand-soft)' : 'var(--surface)'}">${Z.esc(v)}</button>`).join('')}</div>`;
  const photo = (k, label) => `<button type="button" class="btn sec block" data-photo="${Z.esc(k)}" data-title="${Z.esc(label)}" style="margin-top:8px;min-height:56px">📷 ${read(k) ? 'Picture saved · take it again' : label}</button><button type="button" data-photo="${Z.esc(k)}" data-title="${Z.esc(label)}" data-lib="1" style="display:block;width:100%;min-height:40px;background:none;border:0;color:var(--brand);text-decoration:underline;font:inherit">🖼️ From my photos</button><img data-thumb="${Z.esc(read(k) || '')}" alt="${Z.esc(label)}" style="max-width:100%;max-height:120px;border-radius:8px;margin-top:4px" hidden>`;
  const select = (k, label, list) => `<label for="dr-${k}">${label}</label><select id="dr-${k}" data-k="${k}">${Z.opts(list, D[k])}</select>`;
  const pick = (k, v, title, sub = '') => `<button type="button" class="card" data-pick="${k}" data-v="${Z.esc(v)}" aria-pressed="${D[k] === v}" style="display:block;width:100%;text-align:left;font:inherit;color:inherit;margin-bottom:6px;padding:8px 12px;border:2px solid ${D[k] === v ? 'var(--brand)' : 'transparent'};${D[k] === v ? 'background:var(--brand-soft)' : ''}"><b>${Z.esc(title)}</b>${sub ? `<div class="hint" style="margin:0">${Z.esc(sub)}</div>` : ''}</button>`;
  const bar = () => {
    const at = STEPS.findIndex((s) => s[0] === (AT[D.step] || D.step));
    return `<div style="display:flex;gap:4px">${STEPS.map((s, i) => `<div style="flex:1;text-align:center;font-size:11px;font-weight:${i === at ? 800 : 500};color:${i <= at ? 'var(--brand)' : 'var(--ink-faint)'}"><div style="height:6px;border-radius:3px;background:${i <= at ? 'var(--brand)' : 'var(--surface-2)'};margin-bottom:3px"></div>${s[1]}</div>`).join('')}</div>`;
  };
  const next = (label, id = 'dr-next', above = '') => `<div style="position:sticky;bottom:calc(72px + env(safe-area-inset-bottom));padding:6px 0;margin-bottom:26px;background:var(--bg);box-shadow:0 26px 0 var(--bg)">${above}<p id="dr-miss" role="alert" style="color:var(--bad);margin:0 0 6px" hidden></p><button type="button" class="btn block" id="${id}" style="min-height:52px;font-size:17px">${label}</button>${['who', 'notyet', 'done'].includes(D.step) ? '' : '<button type="button" id="dr-notyet" style="display:block;width:100%;background:none;border:0;color:var(--brand);text-decoration:underline;font:inherit;padding:8px">Customer not ready? Save for later</button>'}</div>`;

  function screen() {
    const o = offer();
    if (D.step === 'who') return `<h2>Who did you meet?</h2><div class="card">${field('name', 'Name', 'autocomplete="off"')}${field('phone', 'Phone', 'type="tel" placeholder="07XX XXX XXX"')}${field('phone2', 'Second phone (if any)', 'type="tel"')}
      ${select('area', 'Area', (Z.ref.areas || []).filter((a) => a.active !== false).map((a) => [a.code, a.name || Z.areaName(a.code)]))}${field('landmark', 'Where (landmark)', 'placeholder="e.g. Behind the Total petrol station"')}</div>
      <p class="hint">🏠 Door to door is filled in for you.</p>${next('Next: package →')}`;
    if (D.step === 'pack') return `<h2>Which package?</h2>${chips('people', 'How many people will use it?', PEOPLE.map((x) => x[0]))}<div style="height:8px"></div>${PK.map((p) => pick('pack', p.name, p.name + (suggested() === p.name ? ' · suggested' : ''), Z.kes(p.monthly_rate) + ' a month')).join('')}${pick('pack', 'else', 'Something else', 'Type the speed and price')}
      ${D.pack === 'else' ? `<div class="card">${field('speed', 'Speed (Mbps)', 'inputmode="numeric"')}${field('custom', 'Monthly price (KES)', 'inputmode="numeric"')}</div>` : ''}
      ${next('Next: the kit →')}`;
    if (D.step === 'offer') return `<h2>Your offer</h2><div class="card">${field('fee', `Installation (standard ${Z.fmt(o.stdFee)})`, 'inputmode="numeric"')}
      ${o.custom ? '' : field('monthly', `Monthly (standard ${Z.fmt(o.stdMonth)})`, 'inputmode="numeric"')}
      <div id="dr-lasts-box" ${o.cheaper ? '' : 'hidden'}>${select('lasts', 'Lower monthly price lasts', [['', 'Choose…'], '3 months', '6 months', 'Always'])}</div></div>
      <p style="font-weight:700;margin:8px 0 4px">Why?</p>${WHY.map((w) => pick('why', w, w)).join('')}${field('note', 'Note to the sales manager')}
      <div id="dr-low" class="hint"></div>${next('Use this price →')}
      <button type="button" class="btn sec block" id="dr-std">Back to the standard price</button>`;
    if (D.step === 'kit') { const m = money();
      const box2 = (name, who, on) => `<button type="button" data-kit="${Z.esc(name)}" data-who="${who}" aria-pressed="${on}" aria-label="${Z.esc(name)}: ${who === 'z' ? 'Zuri provides' : 'They provide'}" style="width:44px;height:44px;justify-self:center;border-radius:9px;font-size:22px;font-weight:800;border:2px solid ${on ? 'var(--brand)' : 'var(--ink-faint)'};background:${on ? 'var(--brand)' : 'var(--surface)'};color:#fff">${on ? '✓' : ''}</button>`;
      return `<h2>What is needed</h2><div style="display:grid;grid-template-columns:1fr 64px 64px;gap:6px 4px;align-items:center"><b>${Z.esc(o.plan)} kit</b><small style="text-align:center;font-weight:700">Zuri provides</small><small style="text-align:center;font-weight:700">They provide</small>
        ${kitOf().map((i) => `<div><b>${Z.esc(i.name)}</b><div class="hint" style="margin:0">${theirs(i.name) ? 'Customer has it' : i.price == null ? 'KES ___' : Z.kes(i.price)}</div></div>${box2(i.name, 'z', !theirs(i.name))}${box2(i.name, 't', !!theirs(i.name))}`).join('')}</div>
        ${next('Next: details →', 'dr-next', `<p class="hint" style="margin:0 0 6px"><b>To pay first: ${Z.kes(m.first)}</b> · then ${Z.kes(o.monthly)} a month${m.unpriced.length ? '<br>Some prices are not set yet.' : ''}</p>`)}`; }
    if (D.step === 'detail') return `${kitOf().filter((i) => theirs(i.name)).map((i) => { const k = 'theirs|' + i.name + '|'; return `<h2>Their ${Z.esc(i.name.toLowerCase())}</h2><div class="card">${chips(k + 'why', 'Why?', ['Wants their own', 'From another company'])}${field(k + 'kind', 'What kind is it?')}${photo(k + 'photo', 'Take a picture of it')}${field(k + 'comment', 'Comment', 'placeholder="Anything the installer should know"')}</div>`; }).join('')}
      <h2>Anything extra?</h2><div class="card">${field('cable', 'Extra fiber or cable (metres)', 'inputmode="numeric"')}${perM() == null ? field('cableCost', 'Price for the extra cable (KES)', 'inputmode="numeric"') + '<p class="hint">No price per metre is set yet, so type the price.</p>' : `<p id="dr-cable-sum" class="hint">${cableSum()}</p>`}${field('other', 'Something else', 'placeholder="What is it?"')}${field('otherCost', 'Its price (KES)', 'inputmode="numeric"')}</div>${next('Next: the house →')}`;
    if (D.step === 'house') return `<h2>About the house</h2><div class="card">${chips('building', 'Building', BUILDINGS)}${chips('tenure', 'Do they own it?', ['Own', 'Rent'])}${D.tenure === 'Rent' ? chips('ownerOk', 'Owner says yes to cable and drilling?', ['Yes', 'Need to ask']) : ''}${chips('power', 'Power where the router goes?', ['Yes', 'No'])}${field('spot', 'Where should the router go?', 'placeholder="e.g. Sitting room, by the TV"')}</div>${next('Next: photos →')}`;
    if (D.step === 'photos') return `<h2>Show the installer</h2><div class="card">${photo('photoHouse', 'Take a photo of the house')}${photo('photoCable', 'Take a photo where the cable comes in')}<button type="button" class="btn sec block" id="dr-pin" style="margin-top:8px">${D.lat ? '✅ Spot saved' : '📍 Save this spot on the map'}</button>${field('extra', 'Anything else', 'placeholder="e.g. Dog in the yard"')}</div>${next('Next: payment →')}`;
    if (D.step === 'check') { const g = gaps(), m = money(), t = Object.keys(D.theirs).filter((k) => D.theirs[k] && kitOf().some((i) => i.name === k));
      const ok = (title, sub) => `<div class="card" style="padding:8px 12px;margin-bottom:6px"><b>✅ ${Z.esc(title)}</b><div class="hint" style="margin:0">${Z.esc(sub)}</div></div>`;
      return `<h2>Check before you send</h2><p class="hint">Read this to the customer.</p>${ok(D.name, [D.phone, Z.areaName(D.area), D.landmark].filter(Boolean).join(' · '))}${ok(o.plan, `${Z.kes(o.monthly)} a month · ${o.below ? 'price to be confirmed' : 'to pay first ' + Z.kes(m.first) + (D.when === 'now' ? ', paid now' : ', on installation')}`)}${ok('Kit', (t.length ? 'Their own ' + t.join(', ').toLowerCase() + ' · ' : '') + 'Zuri brings ' + (m.ours.map((i) => i.name).concat(extras()).join(', ').toLowerCase() || 'nothing'))}${ok('When', (D.day ? Z.day(D.day) : 'no day yet') + (D.time ? ', ' + D.time.toLowerCase() : ''))}
        ${g.map((x) => `<button type="button" class="card" data-fix="${x[1]}" style="display:block;width:100%;text-align:left;font:inherit;color:inherit;padding:8px 12px;margin-bottom:6px;border:2px solid var(--bad);background:var(--bad-soft)"><b>❗ ${Z.esc(x[0])}</b><div class="hint" style="margin:0">Missing. Tap to fix.</div></button>`).join('')}
        ${next(o.below ? 'Send to the sales manager →' : 'Send to the manager →', 'dr-finish', g.length ? `<p class="hint" style="margin:0 0 6px">You can still send. The manager sees the ${g.length} in red.</p>` : '')}`; }
    if (D.step === 'notyet') return `<h2>Not yet</h2><div class="card">${chips('whyNot', 'Why not yet?', ['Price', 'Thinking', 'Has another company', 'Owner must agree', 'Other'])}${field('laterNote', 'Note', 'placeholder="e.g. Pays after month end"')}${field('laterDate', 'Go back on', 'type="date"')}</div><p class="hint">It goes on your list, with everything you already filled in.</p>${next('Save for later →', 'dr-later')}`;
    if (D.step === 'pay') { const m = money(), when = `<div class="card">${field('day', 'Day they want it', 'type="date"')}${chips('time', 'Best time', ['Morning', 'Afternoon', 'Evening'])}</div>`;
      const price = `<p class="hint" style="margin:0 0 6px">${Z.esc(o.plan)}: <b>${Z.kes(o.monthly)}</b> a month · installation <b>${Z.kes(o.fee)}</b></p><button type="button" class="btn sec block" id="dr-change" style="margin-bottom:8px">✏️ Offer a different price</button>`;
      if (o.below) return `<h2>Ask the sales manager</h2><div class="card" style="border-left:5px solid var(--warn)"><p style="margin-top:0">${Z.kes(o.fee)} to install and ${Z.kes(o.monthly)} a month is <b>below the lowest price</b>.</p><p>Do not take money yet. Send it, then call.</p>${manager() ? `<a class="btn sec block" href="tel:${Z.esc(manager().phone || '')}">📞 Call ${Z.esc(manager().full_name)}</a>` : ''}</div>${price}${when}${next('Next: check it →')}`;
      return `<h2>When will they pay?</h2>${price}${pick('when', 'install', 'On installation', Z.kes(m.first))}${pick('when', 'now', 'Now', Z.kes(m.first))}
        ${D.when === 'now' ? `<div class="card">${field('amount', 'Amount received (KES)', 'inputmode="numeric"')}${field('ref', 'M-Pesa code, or Cash')}<p class="hint">Zuri only writes it down. It moves no money.</p></div>` : ''}${when}${next('Next: check it →')}`;
    }
    return `<h2>${D.later ? '✅ Saved for later' : '✅ Sent'}</h2><div class="card" style="background:var(--brand-soft)"><b>${Z.esc(D.name)}</b><div>${Z.esc(o.plan)} · ${D.later ? 'saved to go back ' + Z.day(D.laterDate) : D.below ? 'waiting for the price' : D.when === 'now' ? 'paid ' + Z.kes(n(D.amount)) : 'pays on installation'}</div></div>
      ${D.later ? '' : `<div class="card"><b>Next, without you doing anything:</b><ol>${D.below ? '<li>Sales manager decides the price</li>' : o.standard ? '' : '<li>Sales manager is told about the price</li>'}<li>Installer is booked</li><li>Installed and switched on</li></ol></div>`}
      ${next('Next house →', 'dr-again')}<a class="btn sec block" href="#sales">See my sales list</a>`;
  }

  const manager = () => (Z.ref.people || []).find((p) => p.id === SETUP.manager) || null;

  const suggested = () => { const p = PEOPLE.find((x) => x[0] === D.people); if (!p) return ''; const hit = PK.find((q) => speedOf(q.name) >= p[1]) || PK[PK.length - 1]; return hit ? hit.name : ''; };

  // what is still missing on this screen, in plain words
  function missing() {
    const o = offer();
    if (D.step === 'who' || D.step === 'notyet' && !D.name.trim()) return !D.name.trim() ? 'Type their name.' : String(D.phone).replace(/\D/g, '').length < 9 ? 'Type their phone number.' : '';
    if (D.step === 'pack') return !D.pack ? 'Tap a package.' : o.custom && !(speedOf(D.speed) > 0 && n(D.custom) > 0) ? 'Type the speed and the price.' : '';
    if (D.step === 'offer') return !(o.fee >= 0 && o.monthly > 0) ? 'Type the price.' : o.cheaper && !D.lasts ? 'Choose how long the lower monthly price lasts.' : !o.standard && !D.why ? 'Tap why.' : '';
    if (D.step === 'notyet') return !D.whyNot ? 'Tap why.' : '';
    if (D.step === 'pay' && !o.below && D.when === 'now') return !(n(D.amount) > 0) ? 'Type the amount received.' : !D.ref.trim() ? 'Type the M-Pesa code, or Cash.' : '';
    return '';
  }

  const go = (step) => { D.step = step; keep(); draw(); window.scrollTo(0, 0); };
  let box = null;
  function draw() {
    const el = box;
    el.innerHTML = `${D.step === 'done' ? '' : `<p style="margin:0 0 6px"><a class="back" href="#sales" id="dr-back">← ${D.step === 'who' ? 'Sales' : 'Back'}</a></p>`}${bar()}${screen()}`;
    const $ = (s) => el.querySelector(s);
    const redraw = () => { keep(); const y = window.scrollY; draw(); window.scrollTo(0, y); };
    el.querySelectorAll('[data-k]').forEach((i) => { i.oninput = i.onchange = () => { write(i.dataset.k, i.value); keep(); if (D.step === 'offer') warn(); const cs = $('#dr-cable-sum'); if (cs) cs.innerHTML = cableSum(); }; });
    el.querySelectorAll('[data-pick]').forEach((b) => { b.onclick = () => { const k = b.dataset.pick; write(k, b.dataset.v);
      if (k === 'pack') Object.assign(D, { change: false, fee: '', monthly: '', lasts: '', why: '' });
      if (k === 'people' && !D.pack) D.pack = suggested();
      if (k === 'when' && D.when === 'now' && !D.amount) D.amount = String(money().first);
      redraw(); }; });
    el.querySelectorAll('[data-kit]').forEach((b) => { b.onclick = () => { const k = b.dataset.kit; if (b.dataset.who === 'z') delete D.theirs[k]; else D.theirs[k] = D.theirs[k] || {}; redraw(); }; });
    el.querySelectorAll('[data-photo]').forEach((b) => { b.onclick = async () => {
      const shot = await Z.takePhoto({ title: b.dataset.title, library: !!b.dataset.lib }); if (!shot) return;
      try { const key = 'photo_' + Z.uuid(); await Z.idb.putBlob(key, shot); write(b.dataset.photo, key); keep(); if (b.isConnected) redraw(); else if (location.hash.startsWith('#door')) draw(); }
      catch (e) { Z.toast("This phone couldn't keep the photo (storage may be full)."); console.error(e); } }; });
    el.querySelectorAll('[data-thumb]').forEach((img) => { if (img.dataset.thumb) Z.idb.getBlob(img.dataset.thumb).then((b) => { if (b) { img.src = URL.createObjectURL(b); img.hidden = false; } }); });
    el.querySelectorAll('[data-fix]').forEach((b) => { b.onclick = () => { D.fix = true; go(b.dataset.fix); }; });
    const back = $('#dr-back'); if (back && D.step !== 'who') back.onclick = (e) => { e.preventDefault(); if (D.step === 'notyet') return go(D.from || 'pack'); go({ pack: 'who', offer: 'pay', kit: 'pack', detail: 'kit', house: 'detail', photos: 'house', pay: 'photos', check: 'pay' }[D.step]); };
    const stop = () => { const m = missing(), p = $('#dr-miss'); if (p) { p.textContent = m; p.hidden = !m; } return !!m; };
    const nx = $('#dr-next'); if (nx) nx.onclick = () => { if (stop()) return; const to = { who: 'pack', pack: 'kit', offer: 'pay', kit: 'detail', detail: 'house', house: 'photos', photos: 'pay', pay: 'check' }[D.step];
      if (D.fix && D.step !== 'kit') { D.fix = false; return go('check'); } go(to); };
    const ny = $('#dr-notyet'); if (ny) ny.onclick = () => { D.from = D.step; go('notyet'); };
    const ch = $('#dr-change'); if (ch) ch.onclick = () => { const o = offer(); D.change = true; D.amount = ''; D.when = 'install'; if (D.fee === '') D.fee = String(o.fee); if (D.monthly === '' && !o.custom) D.monthly = String(o.monthly); go('offer'); };
    const std = $('#dr-std'); if (std) std.onclick = () => { Object.assign(D, { change: false, fee: '', monthly: '', lasts: '', why: '', note: '' }); go('pay'); };
    const pin = $('#dr-pin'); if (pin) pin.onclick = () => { pin.textContent = 'Finding you…'; if (!navigator.geolocation) { pin.textContent = 'This phone cannot find the spot'; return; }
      navigator.geolocation.getCurrentPosition((p) => { D.lat = p.coords.latitude; D.lng = p.coords.longitude; keep(); pin.textContent = '✅ Spot saved'; }, () => { pin.textContent = '📍 Could not find the spot. Tap to try again'; }, { enableHighAccuracy: true, timeout: 15000 }); };
    const fin = $('#dr-finish'); if (fin) fin.onclick = async () => { if (stop()) return; fin.disabled = true; if (!(await finish())) fin.disabled = false; };
    const lat = $('#dr-later'); if (lat) lat.onclick = async () => { if (stop()) return; lat.disabled = true; if (!(await later())) lat.disabled = false; };
    const again = $('#dr-again'); if (again) again.onclick = () => { D = blank(); keep(); if (location.hash === '#door') { draw(); window.scrollTo(0, 0); } else Z.go('door'); };
    function warn() { const o = offer(), w = $('#dr-low'), l = $('#dr-lasts-box'); if (l) l.hidden = !o.cheaper; if (w) w.innerHTML = o.below ? '<span style="color:var(--bad);font-weight:700">Below the lowest price. The sales manager must say yes first.</span>' : o.standard ? '' : '🔔 The sales manager will be told.'; }
    if (D.step === 'offer') warn();
  }

  // ---------- saving: the same records the sales steps already use ----------
  function task(title, details, to, link, due) {
    const row = { id: Z.uuid(), title: title.slice(0, 200), details, priority: 'high', visibility: 'team', created_by: Z.me.id, due_date: due || Z.ymd(), link_type: 'page', link_ref: link };
    if (to.startsWith('g:')) row.assigned_group = to.slice(2); else row.assigned_to = to;
    Z.enqueue('task_insert', { row });
  }
  const who = () => ({ full_name: D.name.trim(), phone: D.phone.trim(), phone2: D.phone2.trim() || null, area: D.area, landmark: D.landmark.trim() || null });
  async function later() {
    const sales = { source: 'door', by: Z.me.id, at: new Date().toISOString(), want: offer().plan || null, later: { why: D.whyNot, note: D.laterNote.trim() || null, date: D.laterDate }, draft: { ...D, step: D.from || 'pack', id: null } };
    const { data: id, error } = await Z.sb.rpc('save_customer', { p: { ...(D.id ? { id: D.id } : {}), ...who(), status: 'lead', custom: { sales } } });
    if (error) { Z.fail(error); return false; }
    task(`⏰ Go back to ${D.name.trim()}`, [D.whyNot, D.laterNote.trim()].filter(Boolean).join('. '), Z.me.id, 'door/' + id, D.laterDate);
    D.later = true; go('done'); return true;
  }
  async function finish() {
    const o = offer(), m = money(), at = new Date().toISOString(), paid = !o.below && D.when === 'now', visit = Z.uuid();
    const red = gaps().map((x) => x[0]);
    const theirKit = kitOf().filter((i) => theirs(i.name)).map((i) => ({ name: i.name, why: theirs(i.name).why || null, kind: (theirs(i.name).kind || '').trim() || null, comment: (theirs(i.name).comment || '').trim() || null, key: theirs(i.name).photo || null }));
    // photos wait on the phone and upload with the rest of the queue, the same way job photos do
    const pics = [];
    const pic = async (key, label) => { if (!key || !(await Z.idb.getBlob(key))) return; pics.push({ key, label, path: `${visit}/${Z.uuid()}.jpg` }); };
    await pic(D.photoHouse, 'The house'); await pic(D.photoCable, 'Where the cable comes in');
    for (const t of theirKit) await pic(t.key, 'Their ' + t.name.toLowerCase());
    const zuri = m.ours.map((i) => i.name).concat(extras());
    const kitLine = `Zuri brings: ${zuri.join(', ') || 'nothing'}.${theirKit.length ? ' Customer provides: ' + theirKit.map((t) => t.name + (t.kind ? ' (' + t.kind + ')' : '')).join(', ') + '.' : ''}`;
    const why = o.standard ? '' : [D.why, D.note.trim()].filter(Boolean).join('. ');
    const lasts = o.cheaper ? D.lasts : '';
    const price = `${o.plan} · ${Z.kes(o.fee)} to install, ${m.extra ? Z.kes(m.extra) + ' equipment, ' : ''} ${Z.kes(o.monthly)} a month${lasts ? ' (' + (lasts === 'Always' ? 'always' : 'for ' + lasts) + ')' : ''}`;
    const sales = { source: 'door', want: o.plan, notes: D.extra.trim() || null, by: Z.me.id, at, wanted_day: D.day || null, best_time: D.time || null, kit_total: m.extra, missing: red,
      kit: { zuri, theirs: theirKit.map(({ key, ...t }) => t) }, house: { building: D.building || null, tenure: D.tenure || null, owner_ok: D.tenure === 'Rent' ? D.ownerOk || null : null, power: D.power || null, router_spot: D.spot.trim() || null }, photos: pics.map(({ label, path }) => ({ label, path })),
      offer: o.standard ? null : { std_fee: o.stdFee, std_monthly: o.stdMonth, fee: o.fee, monthly: o.monthly, lasts: lasts || null, why: why || null, below: o.below },
      pay: o.below ? null : { when: D.when, amount: paid ? n(D.amount) : null, ref: paid ? D.ref.trim() : null },
      quote: o.below ? null : { plan: o.plan, monthly: o.monthly, fee: o.fee, extra: m.extra, upfront: m.first, lasts: lasts || null, notes: [kitLine, D.spot.trim() ? 'Router: ' + D.spot.trim() : '', D.extra.trim()].filter(Boolean).join(' ') || null, by: Z.me.id, at } };
    const w = who();
    const { data: id, error } = await Z.sb.rpc('save_customer', { p: { ...(D.id ? { id: D.id } : {}), ...w, status: 'lead', lat: D.lat, lng: D.lng, ...(o.below ? {} : { plan: o.plan, monthly_rate: o.monthly }), custom: { sales } } });
    if (error) { Z.fail(error); return false; }
    Z.enqueue('ticket_insert', { row: { id: visit, customer_id: id, area: D.area, kind: 'survey', priority: 'normal', status: 'assigned', assigned_to: Z.me.id, scheduled_for: Z.ymd(), opened_by: Z.me.id, summary: `💼 Sales visit · door to door · wants ${o.plan}`, caller: `${w.full_name} ${w.phone}` } });
    Z.enqueue('event', { row: { id: Z.uuid(), ticket_id: visit, by: Z.me.id, kind: 'note', at, body: `📋 Site visit · ${Z.me.full_name}\nBuilding: ${D.building || '—'} (${D.tenure || 'own or rent not asked'}${D.tenure === 'Rent' ? ', owner: ' + (D.ownerOk || 'not asked') : ''})\nWants: ${o.plan}\nPower at router: ${D.power || '—'}\nRouter goes: ${D.spot.trim() || '—'}\n${kitLine}\nDay: ${D.day ? Z.day(D.day) : '—'} ${D.time}${D.extra.trim() ? '\nNotes: ' + D.extra.trim() : ''}` } });
    pics.forEach((p) => Z.enqueue('photo', { key: p.key, row: { id: Z.uuid(), ticket_id: visit, by: Z.me.id, kind: 'photo', body: p.path, at } }));
    Z.enqueue('ticket_update', { id: visit, fields: { status: 'done', work_done: 'Door sale — done on the spot' } });
    const link = 'sales/' + id, gap = red.length ? ' MISSING: ' + red.join('; ') + '.' : '', boss = SETUP.manager || 'g:partners';
    if (o.below) task(`🔔 Below the lowest price: ${w.full_name}`, `${Z.me.full_name} offered ${price}. ${why} Nothing is agreed and no money was taken. Set the price to go ahead. ${kitLine}${gap}`, boss, link);
    else {
      if (!o.standard) task(`🔔 Not the standard price: ${w.full_name}`, `${Z.me.full_name} sold ${price}. Standard: ${o.stdMonth == null ? 'not a listed package' : Z.kes(o.stdFee) + ' to install, ' + Z.kes(o.stdMonth) + ' a month'}. ${why}`, boss, link);
      if (paid) task(`💵 Check a door payment: ${w.full_name}`, `${Z.me.full_name} received ${Z.kes(n(D.amount))} (${D.ref.trim()}). Check it arrived.`, 'g:finance', link);
      task(`🛠️ Book the installation: ${w.full_name}`, `${price}. ${paid ? 'Paid ' + Z.kes(n(D.amount)) + ' at the door.' : 'Pays on installation.'} Wants it ${D.day ? Z.day(D.day) : 'soon'}. ${kitLine}${gap}`, SETUP.install_manager || 'g:technical', link);
    }
    D.below = o.below; D.later = false; go('done'); return true;
  }

  Z.routes.door = async (args, el) => {
    if (!Z.isOffice()) { el.innerHTML = '<div class="card">🚪 Door sales are for the office, sales and the partners.</div>'; return; }
    box = el; el.innerHTML = '<div class="card muted">Loading…</div>';
    PK = await Z.sb.from('packages').select('name,monthly_rate').order('monthly_rate').then((r) => r.data || [], () => []);
    try { const r = await Z.sb.from('settings').select('value').eq('key', 'sales_setup').maybeSingle(); SETUP = (r.data && r.data.value) || {}; } catch (e) { SETUP = {}; }
    D = { ...blank(), ...(Z.get(KEY, null) || {}) };
    if (args && args[0] && D.id !== args[0]) { const c = (await Z.sb.from('v_customers').select('id,custom').eq('id', args[0]).maybeSingle()).data, d = c && c.custom && c.custom.sales && c.custom.sales.draft; if (d) { D = { ...blank(), ...d, id: c.id }; keep(); } }
    if (el.isConnected) draw();
  };
})();
