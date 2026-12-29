// Zuri System · 💼 Sales — narrated lessons on the real screens (practice): first contact → site visit → price →
// installation → a new customer · v1 · 2026-12-10 (app v2.79). One chapter per person in the chain.
(function () {
  const Z = window.Z;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const find = (sel) => { if (typeof sel === 'function') return sel(); const [css, text] = sel.split('::'); const all = [...document.querySelectorAll(css)]; return (text ? all.filter((e) => e.textContent.toLowerCase().includes(text.toLowerCase())) : all).find((e) => e.offsetParent !== null) || null; };
  const waitFor = async (sel, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const e = find(sel); if (e) return e; await sleep(120); } return null; };
  const tap = (sel) => async () => { const e = await waitFor(sel); if (e) e.click(); await sleep(800); };
  const type = (sel, text) => async () => { const e = await waitFor(sel); if (!e) return; e.focus(); e.value = ''; for (const ch of String(text)) { e.value += ch; await sleep(String(text).length > 30 ? 10 : 40); } e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
  const choose = (sel, value) => async () => { const e = await waitFor(sel); if (!e) return; const o = [...e.options].find((x) => x.value === value) || [...e.options].find((x) => x.textContent.includes(value)); if (o) e.value = o.value; e.dispatchEvent(new Event('change', { bubbles: true })); await sleep(500); };
  const closeSheet = async () => { const x = document.querySelector('.sheet [data-x]'); if (x) x.click(); await sleep(400); };
  const G = '💼 Sales';
  const C = (id, title, mins, role, next, steps, turn, more = {}) => ({ id, group: G, title, mins, role, next, steps, turn, ...more });
  // Puts a contact back where its chapter needs it, so each chapter plays on its own.
  const reset = (id) => async () => {
    const pk = await Z.sb.from('v_customers').select('id,custom').eq('id', id).maybeSingle();
    if (id === 'sl-4') { // priced, no installation yet, not switched on
      const { data: js } = await Z.sb.from('tickets').select('id').eq('customer_id', 'sl-4').eq('kind', 'install');
      for (const j of js || []) await Z.sb.from('tickets').update({ status: 'cancelled' }).eq('id', j.id);
      const s = ((pk.data || {}).custom || {}).sales || {}; delete s.won_at; delete s.won_by;
      await Z.sb.rpc('save_customer', { p: { id: 'sl-4', status: 'lead', custom: { ...((pk.data || {}).custom || {}), sales: s } } });
    }
    if (id === 'sl-3') { const s = ((pk.data || {}).custom || {}).sales || {}; delete s.quote; await Z.sb.rpc('save_customer', { p: { id: 'sl-3', status: 'lead', plan: null, monthly_rate: null, custom: { ...((pk.data || {}).custom || {}), sales: s } } }); }
    if (id === 'sl-2') { const { data: js } = await Z.sb.from('tickets').select('id').eq('customer_id', 'sl-2').eq('kind', 'survey'); for (const j of js || []) await Z.sb.from('tickets').update({ status: 'assigned' }).eq('id', j.id); }
  };

  const CH = [
    C('sl-contact', '1 · A new contact: the first call', 3, 'callcenter', 'sl-visit', [
      { go: 'customers', el: '#cs-sales', say: 'This is Mary in the office. Everything about a new customer, from the first call to switched on, lives in Sales. Tap Sales.', do: tap('#cs-sales') },
      { el: '#sl-h-new', say: 'One list per step. New contacts, site visits booked, visited, priced, installing, and installed. Each step hands over to the next person by itself.' },
      { el: '#sl-new', say: 'The phone rings. A shop owner wants internet. Tap New contact.', do: tap('#sl-new') },
      { el: '#sl-name', say: 'The name,', do: type('#sl-name', 'Mama Njeri Shop') },
      { el: '#sl-phone', say: 'the phone number,', do: type('#sl-phone', '0712345000') },
      { el: '#sl-where', say: 'and where to go: a landmark the salesperson can find.', do: type('#sl-where', 'Opposite the matatu stage') },
      { el: '#sl-src', say: 'How they reached us. This tells the partners which kind of selling works.' },
      { el: '#sl-want', say: 'What they want, if they know.', do: choose('#sl-want', '10 Mbps') },
      { el: '#sl-notes', say: 'And anything useful from the call.', do: type('#sl-notes', 'Shop and a house behind it. Wants it this week.') },
      { el: '#sl-rep', say: 'Book the site visit now: the salesperson and the day. It goes straight into their Jobs.', do: choose('#sl-rep', 'p-mercy') },
      { el: '#sl-save', say: 'Save.', do: tap('#sl-save') },
      { el: '#sl-tell-text', say: 'Zuri writes one short message for the team group. Copy it and paste it in WhatsApp, so everyone knows a new contact is coming.', do: tap('#sl-tell-copy') },
      { el: '#sl-tl', say: 'And the contact\'s story starts here, with every step, name and time.', do: closeSheet },
    ], ['Add a new contact from a phone call', 'Book the site visit', 'Copy the team message']),

    C('sl-visit', '2 · On site: the salesperson\'s visit', 3, 'sales', 'sl-price', [
      { pre: reset('sl-2'), go: 'jobs', el: '.item::Samuel Kariuki', say: 'This is Mercy, in sales. Today\'s site visit is in her Jobs, like any other job. Open it.', do: tap('.item::Samuel Kariuki') },
      { el: '#jd-sale', say: 'Under the job is the Site visit form. She fills it in while she is there. The pin and a photo of the building go on the job, as usual.' },
      { el: '#sv-build', say: 'What kind of building it is,', do: choose('#sv-build', 'home') },
      { el: '#sv-want', say: 'the package they want,', do: choose('#sv-want', '20 Mbps') },
      { el: '#sv-who', say: 'who she met,', do: type('#sv-who', 'Samuel, the owner') },
      { el: '#sv-cable', say: 'about how much cable is needed,', do: type('#sv-cable', '60') },
      { el: '#sv-cab', say: 'the nearest cabinet or pole,', do: type('#sv-cab', 'Pole by the market gate') },
      { el: '#sv-ready', say: 'and whether they are ready to pay.', do: choose('#sv-ready', 'yes') },
      { el: '#sv-go', say: 'Then: Send to the sales manager. The visit is done, and the sales manager gets a task with everything she found.', do: tap('#sv-go') },
      { el: '#sl-tell-text', say: 'Again, one message for the team.', do: closeSheet },
    ], ['Open the visit in Jobs', 'Fill in the site visit form', 'Send it to the sales manager']),

    C('sl-price', '3 · The sales manager sets the price', 3, 'admin', 'sl-install', [
      { pre: reset('sl-3'), go: 'sales', el: '#sl-to_price', say: 'This is Jerry, the sales manager. Visited contacts wait here for a price. Open Hope Academy.', do: tap('#sl-to_price .item::Hope Academy') },
      { el: '#sl-visit', say: 'He reads what Mercy found on site: a school, about one hundred and fifty metres of cable, a pole needed at the gate.' },
      { el: '#sl-q-plan', say: 'He picks the package. The monthly price comes from the price list.', do: choose('#sl-q-plan', '30 Mbps Business') },
      { el: '#sl-q-fee', say: 'The installation fee,', do: type('#sl-q-fee', '3500') },
      { el: '#sl-q-extra', say: 'and extra cable or materials, because of the long run and the pole.', do: type('#sl-q-extra', '4000') },
      { el: '#sl-q-notes', say: 'A note for the installer.', do: type('#sl-q-notes', 'New pole at the school gate. 150 metres of drop cable.') },
      { el: '#sl-q-total', say: 'Zuri adds it up: what they pay before installation, and then each month.' },
      { el: '#sl-q-go', say: 'Approve the price. It goes straight to the installation manager, as a task.', do: tap('#sl-q-go') },
      { el: '#sl-tell-text', say: 'And the team hears it.', do: closeSheet },
      { el: '#sl-quote-wa', say: 'The price can go to the customer on WhatsApp, already written.' },
    ], ['Open a visited contact', 'Set the package, fee and materials', 'Approve and send to installation']),

    C('sl-install', '4 · The installation manager books the installer', 2, 'technical', 'sl-won', [
      { pre: reset('sl-4'), go: 'sales', el: '#sl-to_install', say: 'This is Dickson, the installation manager. Priced contacts wait here. Open Joseph Mutua.', do: tap('#sl-to_install .item::Joseph Mutua') },
      { el: '#sl-tl', say: 'The whole story is here: the call, the visit, and the price.' },
      { el: '#sl-i-tech', say: 'He picks the installer for that area,', do: choose('#sl-i-tech', 'p-peter') },
      { el: '#sl-i-day', say: 'and the day.' },
      { el: '#sl-i-go', say: 'Book the installation. It lands in Peter\'s Jobs, with the price, the notes and what to collect.', do: tap('#sl-i-go') },
      { el: '#sl-tell-text', say: 'One message for the team.', do: closeSheet },
      { el: '#sl-act', say: 'Peter does the job and finishes it as usual, with photos and the payment. When he taps Job finished, it comes back here.' },
    ], ['Open a priced contact', 'Book the installer and the day']),

    C('sl-won', '5 · Installed: a new customer', 2, 'admin', null, [
      { pre: async () => { await reset('sl-4')(); const r = await Z.sb.from('v_customers').select('area').eq('id', 'sl-4').maybeSingle(); const id = Z.uuid();
          await Z.sb.from('tickets').insert({ id, customer_id: 'sl-4', area: (r.data || {}).area || 'A', kind: 'install', status: 'assigned', assigned_to: 'p-peter', scheduled_for: Z.ymd(), opened_by: 'p-dickson', summary: '🛠️ New install · 10 Mbps' });
          await Z.sb.from('tickets').update({ status: 'done', work_done: 'Installed, speed tested' }).eq('id', id); },
        go: 'home', el: '#sl-home', say: 'Back to Jerry. The Sales card on Home says what is waiting. Peter has finished Joseph\'s installation. Tap it.', do: tap('#sl-home') },
      { el: '#sl-installed', say: 'Installed contacts wait here for one last step. Open Joseph.', do: tap('#sl-installed .item::Joseph Mutua') },
      { el: '#sl-won', say: 'Switch on as a customer. He becomes an active customer, and finance gets a task to add him on the billing website.', do: tap('#sl-won') },
      { el: '#sl-tell-text', say: 'And the last message thanks the whole team, by name: who sold, and who installed.', do: closeSheet },
      { go: 'me', el: 'a[href="#learn"]', say: 'Every chapter is on the Learn page, to watch again any time.' },
    ], ['Switch an installed contact on as a customer', 'Find the finance task it made']),
  ];
  if (Z.lessons) Z.lessons.push(...CH);
})();
