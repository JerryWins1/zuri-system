// Zuri System · 💼 Sales: first contact → site visit → price → installation → a new customer · v1 · 2026-12-10 (app v2.79)
// Jerry (10 Dec): "record a call or some kind of initial contact, where to go, what happens when the salesperson goes on
// site, collecting information when they're there, passing it over to the sales manager, which would have the price and
// everything on it, which then would go to the installation manager, which would then go to the installer."
// Built on what Zuri already has, so no new database file: a lead is a customer with status 'lead'; the visit is a
// 'survey' job, the installation an 'install' job; the visit form is a job note; the price lives in customers.custom.sales.
// The stage is worked out from those, never stored twice:
//   new → visiting (survey job open) → to_price (survey done) → to_install (priced) → installing (install job open)
//   → installed (install job done) → won (status active).  Lost: custom.sales.lost.
// Each hand-over makes a task for the next person and offers a message for the team group (copied, never sent).
//   #sales · #sales/new · #sales/<customer id>
(function () {
  const Z = window.Z;
  const must = (r) => { if (r.error) throw r.error; return r.data; };
  const STAGES = [
    ['new', '📞', 'New contact', 'Book a site visit'],
    ['visiting', '🚶', 'Site visit booked', 'The salesperson visits'],
    ['to_price', '💲', 'Visited', 'The sales manager sets the price'],
    ['to_install', '🛠️', 'Priced', 'The installation manager books it'],
    ['installing', '🔧', 'Installing', 'The installer does the job'],
    ['installed', '✅', 'Installed', 'Switch them on as a customer'],
  ];
  const SOURCES = [['call', '📞 Phone call'], ['walkin', '🚶 Walked in'], ['whatsapp', '💬 WhatsApp'], ['referral', '🤝 A customer sent them'], ['door', '🏠 Sales visit / door to door'], ['other', 'Other']];
  const BUILDINGS = [['home', 'Home'], ['business', 'Business / shop'], ['flats', 'Flats (several homes)'], ['school', 'School / church / office']];
  const stageOf = (k) => STAGES.find((s) => s[0] === k) || ['lost', '✖', 'Lost', ''];
  const S = (c) => (c && c.custom && c.custom.sales) || {};
  const latest = (jobs, kind) => jobs.filter((j) => j.kind === kind && j.status !== 'cancelled').sort((a, b) => String(b.opened_at || '').localeCompare(String(a.opened_at || '')))[0] || null;
  const ACTIVE = ['open', 'assigned', 'in_progress'];
  function stage(c, jobs) {
    const s = S(c);
    if (s.lost) return 'lost';
    const inst = latest(jobs, 'install'), surv = latest(jobs, 'survey');
    if (inst && inst.status === 'done') return s.won_at ? 'won' : 'installed'; // a finished install already makes them Active
    if (c.status === 'active') return 'won';
    if (inst && ACTIVE.includes(inst.status)) return 'installing';
    if (s.quote) return 'to_install';
    if (surv && surv.status === 'done') return 'to_price';
    if (surv && ACTIVE.includes(surv.status)) return 'visiting';
    return 'new';
  }
  const can = () => Z.isOffice();
  const manager = () => Z.isStaff(); // partners and office staff set prices and book installs
  const COLS = 'id,full_name,phone,phone2,area,landmark,lat,lng,status,plan,monthly_rate,account_no,custom,created_at,install_date';

  // ---------- who does what (settings → 'sales_setup'; empty = the group) ----------
  let SETUP = null;
  async function setup() {
    if (SETUP) return SETUP;
    try { const r = await Z.sb.from('settings').select('value').eq('key', 'sales_setup').maybeSingle(); SETUP = (r.data && r.data.value) || {}; } catch (e) { SETUP = {}; }
    return SETUP;
  }
  const person = (id) => (Z.ref.people || []).find((p) => p.id === id) || null;
  const first = (n) => String(n || '').trim().split(/\s+/)[0];
  const task = (title, details, to, link) => {
    const row = { id: Z.uuid(), title: title.slice(0, 200), details, priority: 'high', visibility: 'team', created_by: Z.me.id, due_date: Z.ymd(), link_type: 'page', link_ref: link };
    if (to && to.startsWith('g:')) row.assigned_group = to.slice(2); else row.assigned_to = to || Z.me.id;
    Z.enqueue('task_insert', { row });
  };
  const company = () => (Z.co ? Z.co().name : '') || 'Zuri Fiber';

  // ---------- the team message (copied for the group; Zuri never sends) ----------
  function tell(text, ids) {
    const sh = Z.sheet('📣 Tell the team', `<p class="hint" style="margin-top:0">Paste it in the team's WhatsApp group, or message the next person directly.</p>
      <div class="card" style="white-space:pre-wrap;background:var(--brand-soft)" id="sl-tell-text">${Z.esc(text)}</div>
      <div class="row"><button class="btn" id="sl-tell-copy">📋 Copy for the group</button>${Z.hqMessage ? '<button class="btn sec" id="sl-tell-msg">✉️ Message people</button>' : ''}</div>`);
    Z.$('#sl-tell-copy', sh.el).onclick = async () => { try { if (!window.ZP_LESSON) await navigator.clipboard.writeText(text); Z.toast('Copied. Paste it in the group.'); } catch (e) { Z.toast('Press and hold the message to copy it.'); } };
    const m = Z.$('#sl-tell-msg', sh.el); if (m) m.onclick = () => { sh.close(); try { Z.set('hq_draft', text); } catch (e) {} Z.hqMessage({ ids: (ids || []).filter(Boolean) }); };
  }

  // ---------- data ----------
  async function load(id) {
    let q = Z.sb.from('v_customers').select(COLS);
    q = id ? q.eq('id', id) : q.eq('status', 'lead');
    const custs = must(await q.limit(500));
    if (!id) { // installed in the last 30 days but not switched on here yet: the install made them Active, so they are no longer leads
      const since = new Date(Date.now() - 30 * 864e5).toISOString();
      const done = must(await Z.sb.from('tickets').select('customer_id').eq('kind', 'install').eq('status', 'done').gte('closed_at', since).limit(300)).map((t) => t.customer_id).filter((x) => x && !custs.some((c) => c.id === x));
      if (done.length) custs.push(...must(await Z.sb.from('v_customers').select(COLS).in('id', [...new Set(done)])).filter((c) => S(c).at && !S(c).won_at && !S(c).lost));
    }
    const ids = custs.map((c) => c.id);
    let jobs = [];
    if (ids.length) jobs = must(await Z.sb.from('tickets').select('id,ticket_no,customer_id,kind,status,assigned_to,scheduled_for,opened_at,closed_at,opened_by,summary,work_done').in('customer_id', ids).in('kind', ['survey', 'install']));
    return custs.map((c) => { const js = jobs.filter((j) => j.customer_id === c.id); return { c, jobs: js, st: stage(c, js) }; });
  }
  Z.salesCount = async () => { try { const r = await load(); return r.filter((x) => !['lost', 'won'].includes(x.st)).length; } catch (e) { return 0; } };

  // =====================================================================================================
  Z.routes.sales = async (args, el) => {
    if (!can()) { el.innerHTML = '<div class="card">💼 Sales is for the office, sales and the partners. A salesperson out on a visit finds it in Jobs.</div>'; return; }
    if (args[0] === 'new') return newContact(el);
    if (args[0]) return one(args[0], el);
    return board(el);
  };

  // ---------- the board ----------
  async function board(el) {
    el.innerHTML = '<div class="card muted">Loading…</div>';
    SETUP = null;
    const [rows, st] = await Promise.all([load(), setup()]);
    const showLost = Z.get('sl_lost', false);
    const card = (x) => {
      const s = S(x.c), sv = latest(x.jobs, 'survey'), ins = latest(x.jobs, 'install');
      const who = x.st === 'visiting' && sv ? Z.personName(sv.assigned_to) : x.st === 'installing' && ins ? Z.personName(ins.assigned_to) : '';
      return `<a class="item" href="#${s.later ? 'door' : 'sales'}/${Z.esc(x.c.id)}" data-lead="${Z.esc(x.c.id)}"><div class="grow"><div class="t">${Z.esc(x.c.full_name)}</div>
        <div class="m">${Z.esc(Z.areaName(x.c.area) || '')}${x.c.landmark ? ' · ' + Z.esc(x.c.landmark) : ''}${who ? ' · 👤 ' + Z.esc(who) : ''}${s.quote ? ' · ' + Z.esc(s.quote.plan || '') : ''}${s.later ? ' · ⏰ Go back ' + Z.esc(Z.day(s.later.date)) + ' (' + Z.esc(s.later.why || '') + ')' : ''}${s.missing && s.missing.length ? ' · <span style="color:var(--bad);font-weight:700">❗ ' + s.missing.length + ' missing</span>' : ''}</div></div><span>›</span></a>`;
    };
    el.innerHTML = `<div class="row" style="justify-content:space-between;align-items:baseline"><h2 style="margin-bottom:0">💼 Sales</h2><a class="btn sec" href="#sales/new" id="sl-new">＋ New contact</a></div>
      <a class="btn block" href="#door" id="sl-door" style="min-height:52px;font-size:17px;margin-top:8px">🚪 New door sale →</a>
      <p class="hint" style="margin-top:4px">Every new customer from the first call to switched on. Each step hands over to the next person by itself.</p>
      ${STAGES.map(([k, ic, name, next]) => { const l = rows.filter((x) => x.st === k);
        return `<h3 id="sl-h-${k}">${ic} ${name} <span class="pill ${l.length ? 'brand' : ''}">${l.length}</span> <span class="hint" style="text-transform:none;letter-spacing:0;margin:0">· ${next}</span></h3>
          <div class="card list" id="sl-${k}">${l.length ? l.map(card).join('') : '<div class="empty">None right now.</div>'}</div>`; }).join('')}
      <label class="row" style="gap:6px;margin-top:10px"><input type="checkbox" id="sl-showlost" ${showLost ? 'checked' : ''} style="width:auto"> Show lost contacts (${rows.filter((x) => x.st === 'lost').length})</label>
      ${showLost ? `<div class="card list">${rows.filter((x) => x.st === 'lost').map(card).join('') || '<div class="empty">None.</div>'}</div>` : ''}
      ${Z.isStaff() ? `<details class="card" id="sl-who"><summary style="cursor:pointer"><b>Who does what</b> <span class="hint">(the sales manager and the installation manager get a task at each hand-over)</span></summary>
        <div class="grid2" style="margin-top:6px"><div><label for="sl-mgr">Sales manager (sets the price)</label><select id="sl-mgr"><option value="">Partners (the group)</option>${Z.opts((Z.ref.people || []).filter((p) => p.active !== false && ['admin', 'internal'].includes(p.role)).map((p) => [p.id, p.full_name]), st.manager || '')}</select></div>
        <div><label for="sl-imgr">Installation manager (books the installer)</label><select id="sl-imgr"><option value="">Technical (the group)</option>${Z.opts((Z.ref.people || []).filter((p) => p.active !== false && ['admin', 'internal'].includes(p.role)).map((p) => [p.id, p.full_name]), st.install_manager || '')}</select></div></div>
        <button class="btn sec small" id="sl-who-save" style="margin-top:6px">Save</button></details>` : ''}`;
    if (Z.isStaff()) {
      const pk = await Z.sb.from('packages').select('name,monthly_rate').order('monthly_rate').then((r) => r.data || [], () => []);
      const low = st.low || {}, plans = low.plans || {};
      el.insertAdjacentHTML('beforeend', `<details class="card" id="sl-low"><summary style="cursor:pointer"><b>Lowest prices</b> <span class="hint">(a salesperson can go down to these; blank means the standard price)</span></summary>
        <label for="sl-fee">Standard installation (KES)</label><input id="sl-fee" inputmode="numeric" value="${Z.esc(st.fee ?? 2500)}">
        <label for="sl-low-fee">Lowest installation (KES)</label><input id="sl-low-fee" inputmode="numeric" value="${Z.esc(low.fee ?? '')}">
        ${pk.map((p, i) => `<label for="sl-low-${i}">Lowest monthly · ${Z.esc(p.name)} (standard ${Z.fmt(p.monthly_rate)})</label><input id="sl-low-${i}" data-plan="${Z.esc(p.name)}" inputmode="numeric" value="${Z.esc(plans[p.name] ?? '')}">`).join('')}
        <button class="btn sec small" id="sl-low-save" style="margin-top:6px">Save lowest prices</button></details>
        <details class="card" id="sl-kits"><summary style="cursor:pointer"><b>Equipment kits</b> <span class="hint">(one item per line: name = price)</span></summary>
        ${[['', 'Every package (unless it has its own)'], ...pk.map((p) => [p.name, p.name + ' only'])].map(([k, t], i) => { const list = (st.kits || {})[k] || (k ? [] : [{ name: 'Router' }, { name: 'Connection cables' }, { name: 'Fiber to the house' }]);
          return `<label for="sl-kit-${i}">${Z.esc(t)}</label><textarea id="sl-kit-${i}" data-kitfor="${Z.esc(k)}" rows="4">${Z.esc(list.map((x) => x.name + (x.price != null ? ' = ' + x.price : ' = ')).join('\n'))}</textarea>`; }).join('')}
        <label for="sl-cable">Extra cable: price per metre (KES)</label><input id="sl-cable" inputmode="numeric" value="${Z.esc(st.cablePerM ?? '')}">
        <button class="btn sec small" id="sl-kit-save" style="margin-top:6px">Save kits</button></details>`);
      Z.$('#sl-kit-save', el).onclick = async () => {
        const kits = {};
        el.querySelectorAll('[data-kitfor]').forEach((t) => { const l = t.value.split('\n').map((x) => { const [name, price] = x.split('='); return { name: (name || '').replace(/\|/g, ' ').trim(), price: Z.num((price || '').trim()) }; }).filter((x) => x.name); if (l.length) kits[t.dataset.kitfor] = l; });
        const v = { ...st, kits, cablePerM: Z.num(Z.$('#sl-cable', el).value) };
        const { error } = await Z.sb.from('settings').upsert({ key: 'sales_setup', value: v }, { onConflict: 'key' });
        if (error) return Z.fail(error); SETUP = v; Object.assign(st, v); Z.toast('Saved.');
      };
      Z.$('#sl-low-save', el).onclick = async () => {
        const v = { ...st, fee: Z.num(Z.$('#sl-fee', el).value) ?? 2500, low: { fee: Z.num(Z.$('#sl-low-fee', el).value), plans: Object.fromEntries([...el.querySelectorAll('[data-plan]')].map((i) => [i.dataset.plan, Z.num(i.value)]).filter((x) => x[1] != null)) } };
        const { error } = await Z.sb.from('settings').upsert({ key: 'sales_setup', value: v }, { onConflict: 'key' });
        if (error) return Z.fail(error); SETUP = v; Object.assign(st, v); Z.toast('Saved.');
      };
    }
    Z.$('#sl-showlost', el).onchange = (e) => { Z.set('sl_lost', e.target.checked); Z.route(); };
    const ws = Z.$('#sl-who-save', el); if (ws) ws.onclick = async () => {
      const v = { ...st, manager: Z.$('#sl-mgr', el).value || null, install_manager: Z.$('#sl-imgr', el).value || null };
      const { error } = await Z.sb.from('settings').upsert({ key: 'sales_setup', value: v }, { onConflict: 'key' });
      if (error) return Z.fail(error); SETUP = v; Z.toast('Saved.');
    };
  }

  // ---------- a new contact ----------
  async function newContact(el) {
    const people = (Z.ref.people || []).filter((p) => p.active !== false);
    const areas = (Z.ref.areas || []).filter((a) => a.active !== false);
    const pk = await Z.sb.from('packages').select('name,monthly_rate').order('monthly_rate').then((r) => r.data || [], () => []);
    el.innerHTML = `<p style="margin:0 0 6px"><a class="back" href="#sales">← Sales</a></p><h2>📞 New contact</h2>
      <form class="card" id="sl-nf">
        <div class="grid2"><div><label for="sl-name">Name</label><input id="sl-name" name="full_name" required placeholder="e.g. Grace Wanjiku (Grace Salon)"></div>
          <div><label for="sl-phone">Phone</label><input id="sl-phone" name="phone" type="tel" required placeholder="07XX XXX XXX"></div></div>
        <div class="grid2"><div><label for="sl-area">Area</label><select id="sl-area" name="area" required>${Z.opts(areas.map((a) => [a.code, a.name || Z.areaName(a.code)]), Z.area || (areas[0] || {}).code)}</select></div>
          <div><label for="sl-where">Where (landmark)</label><input id="sl-where" name="landmark" placeholder="e.g. Behind the Total petrol station"></div></div>
        <div class="grid2"><div><label for="sl-src">How they reached us</label><select id="sl-src" name="source">${Z.opts(SOURCES, 'call')}</select></div>
          <div><label for="sl-want">What they want</label><select id="sl-want" name="want"><option value="">Not sure yet</option>${Z.opts(pk.map((p) => [p.name, `${p.name} · ${Z.kes(p.monthly_rate)}`]))}</select></div></div>
        <label for="sl-notes">Notes from the call</label><textarea id="sl-notes" name="notes" placeholder="e.g. Shop with 3 phones, wants to start next week, has heard of us from Mama Njeri"></textarea>
        <h3 style="margin-top:12px">🚶 Book the site visit now? <span class="hint" style="text-transform:none;letter-spacing:0">(you can do it later)</span></h3>
        <div class="grid2"><div><label for="sl-rep">Salesperson</label><select id="sl-rep" name="rep"><option value="">Later</option>${Z.opts(people.map((p) => [p.id, p.full_name]))}</select></div>
          <div><label for="sl-day">Day</label><input id="sl-day" name="day" type="date" value="${Z.ymd(new Date(Date.now() + 864e5))}"></div></div>
        <div style="height:10px"></div><button class="btn block" id="sl-save">Save the contact</button>
      </form>`;
    Z.$('#sl-nf', el).onsubmit = async (e) => {
      e.preventDefault(); const d = Z.formData(e.target); const b = Z.$('#sl-save', el); b.disabled = true;
      const sales = { source: d.source, want: d.want || null, notes: d.notes.trim() || null, by: Z.me.id, at: new Date().toISOString() };
      const { data, error } = await Z.sb.rpc('save_customer', { p: { full_name: d.full_name.trim(), phone: d.phone.trim(), area: d.area, landmark: d.landmark.trim() || null, status: 'lead', custom: { sales } } });
      if (error) { b.disabled = false; return Z.fail(error); }
      const c = { id: data, full_name: d.full_name.trim(), phone: d.phone.trim(), area: d.area, landmark: d.landmark.trim() };
      if (d.rep) bookVisit(c, d.rep, d.day, sales);
      Z.toast(d.rep ? 'Saved, and the visit is booked.' : 'Saved. Book the site visit when you can.');
      Z.go('sales/' + data);
      setTimeout(() => tell(`💼 New contact: ${c.full_name}${c.landmark ? ', ' + c.landmark : ''} (${Z.areaName(c.area)}).${d.want ? ' Wants ' + d.want + '.' : ''}${d.rep ? `\n🚶 Site visit: ${person(d.rep) ? person(d.rep).full_name : ''}, ${Z.day(d.day)}.` : '\nSite visit still to book.'}`, [d.rep]), 400);
    };
  }

  function bookVisit(c, rep, day, s) {
    const row = { id: Z.uuid(), customer_id: c.id, area: c.area, kind: 'survey', priority: 'normal', status: 'assigned', assigned_to: rep, scheduled_for: day || Z.ymd(), opened_by: Z.me.id,
      summary: `💼 Sales visit${s && s.want ? ' · wants ' + s.want : ''}${c.landmark ? ' · ' + c.landmark : ''}${s && s.notes ? '\n' + s.notes : ''}`.slice(0, 500), caller: `${c.full_name} ${c.phone || ''}`.trim() };
    Z.enqueue('ticket_insert', { row });
    return row.id;
  }

  // ---------- one contact: the whole story and the one next step ----------
  async function one(id, el) {
    el.innerHTML = '<div class="card muted">Loading…</div>';
    const [rows, st] = await Promise.all([load(id), setup()]);
    const x = rows[0]; if (!x) { el.innerHTML = '<div class="card">This contact isn\'t here.</div>'; return; }
    const { c, jobs } = x, s = S(c), sv = latest(jobs, 'survey'), ins = latest(jobs, 'install');
    let visit = null;
    if (sv) { try { const ev = must(await Z.sb.from('ticket_events').select('body,at,by').eq('ticket_id', sv.id).order('at', { ascending: false })); visit = ev.find((e) => /^📋 Site visit/.test(e.body || '')) || null; } catch (e) {} }
    const pk = await Z.sb.from('packages').select('name,monthly_rate').order('monthly_rate').then((r) => r.data || [], () => []);
    const [, ic, name, next] = stageOf(x.st);
    const tl = [
      ['📞', `First contact (${(SOURCES.find((q) => q[0] === s.source) || [0, 'contact'])[1].replace(/^\S+ /, '').toLowerCase()})`, s.at || c.created_at, s.by],
      sv && ['🚶', `Site visit booked · ${Z.esc(Z.personName(sv.assigned_to) || '')}, ${Z.day(sv.scheduled_for)}`, sv.opened_at, sv.opened_by],
      sv && sv.status === 'done' && ['📋', 'Visited', sv.closed_at, sv.assigned_to],
      s.quote && ['💲', `Priced: ${Z.esc(s.quote.plan || '')} · ${Z.kes(s.quote.monthly)} a month · ${Z.kes(s.quote.upfront)} to pay first`, s.quote.at, s.quote.by],
      ins && ['🛠️', `Installation booked · ${Z.esc(Z.personName(ins.assigned_to) || '')}, ${Z.day(ins.scheduled_for)}`, ins.opened_at, ins.opened_by],
      ins && ins.status === 'done' && ['🔧', 'Installed', ins.closed_at, ins.assigned_to],
      s.won_at && ['🎉', 'Switched on as a customer', s.won_at, s.won_by],
      s.lost && ['✖', `Lost: ${Z.esc(s.lost.why || '')}`, s.lost.at, s.lost.by],
    ].filter(Boolean);
    el.innerHTML = `<p style="margin:0 0 6px"><a class="back" href="#sales">← Sales</a></p>
      <div class="row" style="justify-content:space-between;align-items:baseline"><h2 style="margin-bottom:0" id="sl-name-h">${Z.esc(c.full_name)}</h2><span class="pill brand" id="sl-stage">${ic} ${name}</span></div>
      <p class="hint" style="margin-top:4px">${Z.esc(Z.areaName(c.area) || '')}${c.landmark ? ' · ' + Z.esc(c.landmark) : ''}${c.phone ? ` · <a href="tel:${Z.esc(c.phone)}">${Z.esc(c.phone)}</a>` : ''} · <a href="#customers/${Z.esc(c.id)}">customer page</a></p>
      ${s.notes || s.want ? `<div class="card" id="sl-first"><b>From the first contact</b><p style="margin:4px 0 0">${s.want ? 'Wants <b>' + Z.esc(s.want) + '</b>. ' : ''}${Z.esc(s.notes || '')}</p></div>` : ''}
      ${visit ? `<div class="card" id="sl-visit" style="border-left:4px solid var(--brand)"><b>📋 What the salesperson found</b><div style="white-space:pre-wrap;margin-top:4px">${Z.esc(String(visit.body).replace(/^📋 Site visit[^\n]*\n?/, ''))}</div><a class="hint" href="#jobs/${Z.esc(sv.id)}">Photos, pin and notes on the visit →</a></div>` : ''}
      ${s.missing && s.missing.length ? `<div class="card" id="sl-missing" style="border:2px solid var(--bad);background:var(--bad-soft)"><b>❗ Missing from the sale</b><ul style="margin:4px 0 0">${s.missing.map((m) => `<li>${Z.esc(m)}</li>`).join('')}</ul></div>` : ''}
      ${s.kit ? `<div class="card" id="sl-kit"><b>Zuri brings</b><div>${Z.esc(s.kit.zuri.join(', ') || 'Nothing')}</div>${s.kit.theirs.length ? `<b style="display:block;margin-top:6px">Customer provides</b>${s.kit.theirs.map((t) => `<div>${Z.esc([t.name, t.kind, t.why, t.comment].filter(Boolean).join(' · '))}</div>`).join('')}` : ''}<div id="sl-pics" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"></div></div>` : ''}
      <div id="sl-act"></div>
      <h3>The story so far</h3><div class="card timeline" id="sl-tl">${tl.map(([i, t, at, by]) => `<div class="ev">${i} ${t}${by && Z.personName(by) ? ' · ' + Z.esc(Z.personName(by)) : ''} <span class="m">${at ? Z.when(at) : ''}</span></div>`).join('')}</div>
      ${!['won', 'lost'].includes(x.st) ? '<button class="btn sec small" id="sl-lost" style="margin-top:8px">✖ They are not going ahead</button>' : ''}`;
    const act = Z.$('#sl-act', el);
    if (s.photos && s.photos.length) Z.sb.storage.from('ticket-photos').createSignedUrls(s.photos.map((p) => p.path), 3600).then((r) => { const box = Z.$('#sl-pics', el); if (box) box.innerHTML = s.photos.map((p, i) => { const u = r.data && r.data[i] && r.data[i].signedUrl; return `<figure style="margin:0;width:46%">${u ? `<a href="${Z.esc(u)}" target="_blank" rel="noopener"><img src="${Z.esc(u)}" alt="${Z.esc(p.label)}" style="width:100%;border-radius:8px"></a>` : ''}<figcaption class="hint" style="margin:0">${Z.esc(p.label)}${u ? '' : ' · not uploaded yet'}</figcaption></figure>`; }).join(''); waiting(box); }, () => {});
    async function waiting(box) {
      for (let i = 0; i < s.photos.length; i++) {
        const fig = box.children[i], q = fig && !fig.querySelector('img') && Z.queue.find((it) => it.op === 'photo' && it.data.row.body === s.photos[i].path);
        const b = q && await Z.idb.getBlob(q.data.key).catch(() => null);
        if (b) { const img = document.createElement('img'); img.src = URL.createObjectURL(b); img.alt = s.photos[i].label; img.style.cssText = 'width:100%;border-radius:8px'; fig.prepend(img); fig.querySelector('figcaption').textContent = s.photos[i].label + ' · waiting to upload'; }
      }
    }
    const save = async (patch, sales) => { const { error } = await Z.sb.rpc('save_customer', { p: { id: c.id, ...patch, custom: { ...(c.custom || {}), sales: { ...s, ...sales } } } }); if (error) { Z.fail(error); return false; } return true; };
    const people = (Z.ref.people || []).filter((p) => p.active !== false);
    if (x.st === 'new') {
      act.innerHTML = `<div class="card" style="border-left:5px solid var(--warn)"><b>Next: book the site visit</b>
        <div class="grid2" style="margin-top:6px"><div><label for="sl-v-rep">Salesperson</label><select id="sl-v-rep">${Z.opts(people.map((p) => [p.id, p.full_name]), (people.find((p) => p.role === 'field') || {}).id)}</select></div>
        <div><label for="sl-v-day">Day</label><input id="sl-v-day" type="date" value="${Z.ymd(new Date(Date.now() + 864e5))}"></div></div>
        <button class="btn" id="sl-v-go" style="margin-top:8px">🚶 Book the visit</button></div>`;
      Z.$('#sl-v-go', el).onclick = () => { const rep = Z.$('#sl-v-rep', el).value, day = Z.$('#sl-v-day', el).value; bookVisit(c, rep, day, s); Z.toast('Booked. It is in ' + first(Z.personName(rep)) + '\'s jobs.'); Z.route();
        setTimeout(() => tell(`🚶 Site visit booked: ${c.full_name}${c.landmark ? ', ' + c.landmark : ''}. ${Z.personName(rep)}, ${Z.day(day)}.`, [rep]), 400); };
    } else if (x.st === 'visiting') {
      act.innerHTML = `<div class="card" style="border-left:5px solid var(--brand)"><b>Waiting for the site visit</b><p class="hint" style="margin:4px 0">${Z.esc(Z.personName(sv.assigned_to) || 'The salesperson')} has it in Jobs for ${Z.day(sv.scheduled_for)}. On site they fill in <b>💼 Site visit</b> on the job and tap <b>Send to the sales manager</b>.</p><a class="btn sec small" href="#jobs/${Z.esc(sv.id)}">Open the visit</a></div>`;
    } else if (x.st === 'to_price') {
      const want = s.want || (visit && (String(visit.body).match(/Wants: (.+)/) || [])[1]) || '';
      const p0 = pk.find((p) => p.name === want) || pk[0] || {}, of = s.offer || {};
      act.innerHTML = manager() ? `<form class="card" id="sl-q" style="border-left:5px solid var(--warn)"><b>Next: the price</b> <span class="hint">(sales manager)</span>
          ${s.offer ? `<p id="sl-offer" style="margin:6px 0 0">Offered at the door: <b>${Z.kes(of.fee)}</b> to install, <b>${Z.kes(of.monthly)}</b> a month. ${Z.esc(of.why || '')}</p>` : ''}
          <div class="grid2" style="margin-top:6px"><div><label for="sl-q-plan">Package</label><select id="sl-q-plan" name="plan">${Z.opts(pk.map((p) => [p.name, `${p.name} · ${Z.kes(p.monthly_rate)}`]), p0.name)}</select></div>
          <div><label for="sl-q-month">Monthly (KES)</label><input id="sl-q-month" name="monthly" inputmode="numeric" value="${Z.esc(of.monthly ?? p0.monthly_rate ?? '')}" required></div>
          <div><label for="sl-q-fee">Installation fee (KES)</label><input id="sl-q-fee" name="fee" inputmode="numeric" value="${Z.esc(of.fee ?? 2500)}" required></div>
          <div><label for="sl-q-extra">Extra cable or materials (KES)</label><input id="sl-q-extra" name="extra" inputmode="numeric" value="${Z.esc(s.kit_total ?? 0)}"></div></div>
          <label for="sl-q-notes">Notes for the installer</label><input id="sl-q-notes" name="notes" placeholder="e.g. 120 m drop cable, pole needed by the gate">
          <div class="hint" id="sl-q-total" style="margin-top:6px"></div>
          <button class="btn" id="sl-q-go" style="margin-top:8px">✅ Approve the price — send to installation</button></form>`
        : `<div class="card"><b>Waiting for the sales manager to set the price.</b></div>`;
      const f = Z.$('#sl-q', el);
      if (f) {
        const tot = () => { const d = Z.formData(f); const up = (Z.num(d.fee) || 0) + (Z.num(d.extra) || 0); Z.$('#sl-q-total', el).innerHTML = `To pay before installation: <b>${Z.kes(up)}</b> · then <b>${Z.kes(Z.num(d.monthly) || 0)}</b> a month.`; };
        Z.$('#sl-q-plan', el).onchange = (e) => { const p = pk.find((q) => q.name === e.target.value); if (p) Z.$('#sl-q-month', el).value = p.monthly_rate; tot(); };
        f.oninput = tot; tot();
        f.onsubmit = async (e) => {
          e.preventDefault(); const d = Z.formData(f); const b = Z.$('#sl-q-go', el); b.disabled = true;
          const quote = { plan: d.plan, monthly: Z.num(d.monthly), fee: Z.num(d.fee) || 0, extra: Z.num(d.extra) || 0, upfront: (Z.num(d.fee) || 0) + (Z.num(d.extra) || 0), notes: d.notes.trim() || null, by: Z.me.id, at: new Date().toISOString() };
          if (!(await save({ plan: d.plan, monthly_rate: quote.monthly }, { quote }))) { b.disabled = false; return; }
          const im = st.install_manager;
          task(`🛠️ Book the installation: ${c.full_name}`, `Priced by ${Z.me.full_name}: ${quote.plan}, ${Z.kes(quote.upfront)} first, ${Z.kes(quote.monthly)} a month.${quote.notes ? ' ' + quote.notes : ''}`, im || 'g:technical', 'sales/' + c.id);
          Z.toast('Approved. The installation manager has it.'); Z.route();
          setTimeout(() => tell(`💲 Priced: ${c.full_name} (${Z.areaName(c.area)}). ${quote.plan}, ${Z.kes(quote.upfront)} to pay first, then ${Z.kes(quote.monthly)} a month.\n🛠️ Over to installation.`, [im]), 400);
        };
      }
    } else if (x.st === 'to_install') {
      const techs = Z.techs ? Z.techs(c.area) : [];
      act.innerHTML = `${c.phone && !(s.pay && s.pay.when === 'now') ? `<div class="card"><b>📲 Send the price to ${Z.esc(first(c.full_name))}</b><p class="hint" style="margin:4px 0">${Z.esc(s.quote.plan)} · ${Z.kes(s.quote.upfront)} to pay before installation, then ${Z.kes(s.quote.monthly)} a month.</p><a class="btn sec small" id="sl-quote-wa" target="_blank" rel="noopener" href="${Z.esc((Z.waHref ? Z.waHref : (p, t) => 'https://wa.me/' + Z.phone254(p) + '?text=' + encodeURIComponent(t))(c.phone, `Habari ${first(c.full_name)}, thank you for choosing ${company()}. Your price: ${s.quote.plan}, ${Z.kes(s.quote.upfront)} to pay before installation (installation fee${s.quote.extra ? ' and materials' : ''}), then ${Z.kes(s.quote.monthly)} a month. We will call you to book the day.`))}">💬 WhatsApp the price</a></div>` : ''}
        ${manager() ? `<div class="card" style="border-left:5px solid var(--warn)"><b>Next: book the installer</b> <span class="hint">(installation manager)</span>${s.quote.notes ? `<p class="hint" style="margin:4px 0">📝 ${Z.esc(s.quote.notes)}</p>` : ''}
          <div class="grid2" style="margin-top:6px"><div><label for="sl-i-tech">Installer</label><select id="sl-i-tech">${Z.opts(techs.map((p) => [p.id, p.full_name]))}</select></div>
          <div><label for="sl-i-day">Day</label><input id="sl-i-day" type="date" value="${Z.esc(s.wanted_day || Z.ymd(new Date(Date.now() + 2 * 864e5)))}"></div></div>
          <button class="btn" id="sl-i-go" style="margin-top:8px" ${techs.length ? '' : 'disabled'}>🛠️ Book the installation</button>${techs.length ? '' : '<p class="hint">No field techs in this area yet. Admin → People.</p>'}</div>`
        : '<div class="card"><b>Waiting for the installation manager to book an installer.</b></div>'}`;
      const g = Z.$('#sl-i-go', el); if (g) g.onclick = () => {
        const tech = Z.$('#sl-i-tech', el).value, day = Z.$('#sl-i-day', el).value;
        const row = { id: Z.uuid(), customer_id: c.id, area: c.area, kind: 'install', priority: 'normal', status: 'assigned', assigned_to: tech, scheduled_for: day, opened_by: Z.me.id,
          summary: `🛠️ New install · ${s.quote.plan}${s.quote.notes ? ' · ' + s.quote.notes : ''}${c.landmark ? ' · ' + c.landmark : ''}\n${s.pay && s.pay.when === 'now' ? 'Paid ' + Z.kes(s.pay.amount) + ' at the door.' : 'Collect ' + Z.kes(s.quote.upfront) + ' before connecting if not already paid.'}`.slice(0, 500), caller: `${c.full_name} ${c.phone || ''}`.trim() };
        Z.enqueue('ticket_insert', { row }); Z.toast('Booked. It is in ' + first(Z.personName(tech)) + '\'s jobs.'); Z.route();
        setTimeout(() => tell(`🛠️ Installation booked: ${c.full_name}${c.landmark ? ', ' + c.landmark : ''}. ${Z.personName(tech)}, ${Z.day(day)}. ${s.quote.plan}.`, [tech]), 400);
      };
    } else if (x.st === 'installing') {
      act.innerHTML = `<div class="card" style="border-left:5px solid var(--brand)"><b>Installation booked</b><p class="hint" style="margin:4px 0">${Z.esc(Z.personName(ins.assigned_to) || 'The installer')} has it in Jobs for ${Z.day(ins.scheduled_for)}. When they finish the job, it comes back here.</p><a class="btn sec small" href="#jobs/${Z.esc(ins.id)}">Open the installation job</a></div>`;
    } else if (x.st === 'installed') {
      act.innerHTML = `<div class="card" style="border-left:5px solid var(--ok)"><b>Installed 🎉 Next: switch them on as a customer</b><p class="hint" style="margin:4px 0">Makes them Active in Zuri. Then add them on the billing website so their package starts.</p>
        <button class="btn" id="sl-won">✅ Switch on as a customer</button></div>`;
      Z.$('#sl-won', el).onclick = async (e) => { e.target.disabled = true;
        if (!(await save({ status: 'active', install_date: c.install_date || Z.ymd() }, { won_at: new Date().toISOString(), won_by: Z.me.id }))) { e.target.disabled = false; return; }
        task(`Add ${c.full_name} on the billing website`, `Installed and switched on in Zuri. ${s.quote ? s.quote.plan + ', ' + Z.kes(s.quote.monthly) + ' a month.' : ''}${s.quote && s.quote.lasts && s.quote.lasts !== 'Always' ? ' That monthly price lasts ' + s.quote.lasts + ', then standard.' : ''}`, 'g:finance', 'customers/' + c.id);
        Z.toast('Switched on. Finance has a task to add them on the billing website.'); Z.route();
        setTimeout(() => tell(`🎉 New customer connected: ${c.full_name} (${Z.areaName(c.area)})${s.quote ? ', ' + s.quote.plan : ''}. Sold by ${Z.personName(sv && sv.assigned_to) || '—'}, installed by ${Z.personName(ins && ins.assigned_to) || '—'}. Asante team!`, []), 400); };
    } else if (x.st === 'won') {
      act.innerHTML = '<div class="alert ok">🎉 A customer now. Their page has everything from here on.</div>';
    }
    const lost = Z.$('#sl-lost', el); if (lost) lost.onclick = () => {
      const sh = Z.sheet('✖ Not going ahead', `<label for="sl-lost-why">Why? (one line helps us learn)</label><input id="sl-lost-why" placeholder="e.g. Too far from a cabinet · chose another provider · price"><div style="height:8px"></div><button class="btn block" id="sl-lost-go">Save</button>`);
      Z.$('#sl-lost-go', sh.el).onclick = async () => { const why = Z.$('#sl-lost-why', sh.el).value.trim(); sh.close(); if (await save({}, { lost: { why, at: new Date().toISOString(), by: Z.me.id } })) { Z.toast('Saved as lost.'); Z.go('sales'); } };
    };
  }

  // ---------- on the visit job (Jobs): the salesperson fills it in on site ----------
  Z.salesVisitBox = async (box, t, c) => {
    if (!box || !t || t.kind !== 'survey' || !c || c.status !== 'lead' || !/💼/.test(t.summary || '')) return;
    if (!['open', 'assigned', 'in_progress'].includes(t.status)) { box.innerHTML = '<div class="alert ok">💼 Site visit sent to the sales manager.</div>'; return; }
    const pk = await Z.sb.from('packages').select('name,monthly_rate').order('monthly_rate').then((r) => r.data || [], () => []);
    const st = await setup();
    if (!box.isConnected) return;
    box.innerHTML = `<h3>💼 Site visit</h3><form class="card" id="sv-f">
      <p class="hint" style="margin-top:0">Fill this in while you are there. Drop the pin and add a photo of the building above. Then send it to the sales manager.</p>
      <div class="grid2"><div><label for="sv-build">Building</label><select id="sv-build" name="building">${Z.opts(BUILDINGS)}</select></div>
        <div><label for="sv-want">Package they want</label><select id="sv-want" name="want">${Z.opts(pk.map((p) => [p.name, `${p.name} · ${Z.kes(p.monthly_rate)}`]), (c.custom && c.custom.sales && c.custom.sales.want) || '')}</select></div>
        <div><label for="sv-who">Who you met</label><input id="sv-who" name="who" placeholder="e.g. Grace, the owner"></div>
        <div><label for="sv-cable">Cable needed, about (metres)</label><input id="sv-cable" name="cable" inputmode="numeric" placeholder="e.g. 80"></div>
        <div><label for="sv-cab">Nearest cabinet or pole</label><input id="sv-cab" name="cab" placeholder="e.g. Cabinet K3 by the market"></div>
        <div><label for="sv-ready">Ready to pay?</label><select id="sv-ready" name="ready">${Z.opts([['yes', 'Yes, ready now'], ['soon', 'Yes, in a few days'], ['thinking', 'Still thinking']])}</select></div></div>
      <label for="sv-notes">Anything else</label><textarea id="sv-notes" name="notes" placeholder="e.g. Wants it near the counter. Dog in the yard."></textarea>
      <div style="height:8px"></div><button class="btn block" id="sv-go">📤 Send to the sales manager</button></form>`;
    Z.$('#sv-f', box).onsubmit = (e) => {
      e.preventDefault(); const d = Z.formData(e.target);
      const B = (BUILDINGS.find((x) => x[0] === d.building) || [0, d.building])[1], R = { yes: 'Yes, ready now', soon: 'In a few days', thinking: 'Still thinking' }[d.ready];
      const body = `📋 Site visit · ${Z.me.full_name}\nBuilding: ${B}\nWants: ${d.want || '—'}\nMet: ${d.who.trim() || '—'}\nCable: about ${d.cable || '?'} m\nNearest cabinet/pole: ${d.cab.trim() || '—'}\nReady to pay: ${R}${d.notes.trim() ? '\nNotes: ' + d.notes.trim() : ''}`;
      Z.enqueue('event', { row: { id: Z.uuid(), ticket_id: t.id, by: Z.me.id, kind: 'note', body, at: new Date().toISOString() } });
      Z.enqueue('ticket_update', { id: t.id, fields: { status: 'done', work_done: 'Site visit done — sent to the sales manager' } });
      task(`💲 Price it: ${c.full_name}`, body.replace(/^📋 Site visit · [^\n]*\n/, ''), st.manager || 'g:partners', 'sales/' + c.id);
      Z.toast('Sent. The sales manager has it.'); Z.route();
      setTimeout(() => tell(`📋 Site visit done: ${c.full_name}${c.landmark ? ', ' + c.landmark : ''}. ${B}, wants ${d.want || '—'}, about ${d.cable || '?'} m of cable. ${R}.\n💲 Over to the sales manager.`, [st.manager]), 400);
    };
  };

  // ---------- Home: one line ----------
  Z.salesHome = async (box) => {
    if (!box || !can()) return;
    const rows = await load().catch(() => []);
    const n = (k) => rows.filter((x) => x.st === k).length;
    const open = rows.filter((x) => !['lost', 'won'].includes(x.st)).length;
    if (!box.isConnected) return;
    const door = '<a class="btn block" href="#door" id="sl-home-door" style="min-height:52px;font-size:17px;margin-bottom:10px">🚪 New door sale →</a>';
    if (!open) { box.innerHTML = door; return; }
    box.innerHTML = door + `<a class="card" href="#sales" id="sl-home" style="display:block;text-decoration:none;color:inherit;border-left:4px solid var(--brand)"><div class="row" style="justify-content:space-between"><b>💼 Sales · ${open} on the way</b><span>›</span></div>
      <div class="hint" style="margin:0">${[['new', 'to book a visit'], ['to_price', 'to price'], ['to_install', 'to book an installer'], ['installed', 'to switch on']].filter(([k]) => n(k)).map(([k, t]) => `${n(k)} ${t}`).join(' · ') || 'Visits and installations booked'}</div></a>`;
  };
})();
