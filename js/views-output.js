// Гарц: өдөр бүрийн бүтээгдэхүүн (дайвар, мах) — бүртгэх, тайлан, Excel. Хоёр сайтад хуваалцана.
import * as store from './store.js';
const { state } = store;
import { outSpecies, outItemsOf, defaultOutItems, buildOutputs, fmt, todayStr, monthOf, monthRange, shiftMonth, shortDate } from './core.js';
import { esc, icon, toast, modal, confirmBox, needOnline } from './ui.js';

const num = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const q = n => (n ? fmt(Math.round(n * 100) / 100) : '<span class="faint">·</span>');
const dd = d => d.replaceAll('-', '.');
const docId = (date, sp) => `${date}_${sp}`;

export function outputsView({ admin = false } = {}) {
  const sps = () => outSpecies(state.config);
  const E = { date: todayStr(), sp: 'aduu', dirty: false };
  const R = { ...(() => { const ym = monthOf(todayStr()); return { from: `${ym}-01`, to: monthRange(ym).to }; })(), sp: 'all' };
  let root;
  const spName = id => sps().find(s => s.id === id)?.name || id;
  const closed = () => !admin && (state.config.closedMonths || []).includes(monthOf(E.date));
  const existing = () => state.outputs.find(o => o.id === docId(E.date, E.sp));

  /* ---------------- Бүртгэх ---------------- */
  function catalogFor(doc) {
    const cat = outItemsOf(state.config, E.sp).map(i => ({ ...i }));
    if (doc) Object.keys(doc.items || {}).forEach(id => { if (!cat.some(i => i.id === id)) cat.push({ id, name: doc.names?.[id] || id, unit: doc.units?.[id] || 'ш', removed: true }); });
    return cat;
  }
  function drawForm() {
    const doc = existing();
    const cat = catalogFor(doc);
    root.querySelector('#oSp').innerHTML = sps().map(s => `<button class="${s.id === E.sp ? 'on' : ''}" data-sp="${esc(s.id)}">${esc(s.name)}</button>`).join('');
    root.querySelector('#oState').innerHTML = closed() ? '<span class="chip bad">Сар хаагдсан</span>' : doc ? '<span class="chip ok">Бүртгэлтэй · засаж байна</span>' : '<span class="chip">Шинэ бүртгэл</span>';
    root.querySelector('#oBody').innerHTML = cat.length ? cat.map(it => {
      const v = doc?.items?.[it.id] || {};
      return `<tr><td><b>${esc(it.name)}</b> <span class="chip">${esc(it.unit)}</span>${it.removed ? ' <span class="chip warn">жагсаалтад алга</span>' : ''}</td>
        <td><input class="inp sm right" type="number" step="any" min="0" inputmode="decimal" data-i="${esc(it.id)}" data-k="own" value="${v.own || ''}" aria-label="${esc(it.name)} дотоод"></td>
        <td><input class="inp sm right" type="number" step="any" min="0" inputmode="decimal" data-i="${esc(it.id)}" data-k="ext" value="${v.ext || ''}" aria-label="${esc(it.name)} гаднаас"></td></tr>`;
    }).join('') : `<tr><td colspan="3" class="empty">Энэ малд барааны жагсаалт хоосон байна.${admin ? ' «Жагсаалт засах» товчоор нэмнэ үү.' : ' Админд хэлнэ үү.'}</td></tr>`;
    root.querySelector('#oWho').value = doc?.who || '';
    root.querySelector('#oNote').value = doc?.note || '';
    root.querySelector('#oDel').classList.toggle('hidden', !doc);
    E.dirty = false;
  }
  function refreshWho() {
    root.querySelector('#oWhoList').innerHTML = state.workers.filter(w => w.active !== false).map(w => `<option value="${esc(w.name)}">`).join('');
  }
  async function save() {
    if (!needOnline()) return;
    if (closed()) { toast('Энэ сар хаагдсан байна', 'bad'); return; }
    const cat = catalogFor(existing());
    const items = {}, names = {}, units = {};
    cat.forEach(it => {
      const own = num(root.querySelector(`[data-i="${CSS.escape(it.id)}"][data-k=own]`)?.value), ext = num(root.querySelector(`[data-i="${CSS.escape(it.id)}"][data-k=ext]`)?.value);
      if (own > 0 || ext > 0) { items[it.id] = {}; if (own > 0) items[it.id].own = own; if (ext > 0) items[it.id].ext = ext; names[it.id] = it.name; units[it.id] = it.unit; }
    });
    if (!Object.keys(items).length) { toast('Дор хаяж нэг барааны утга оруулна уу', 'bad'); return; }
    try {
      await store.saveOutput({ date: E.date, speciesId: E.sp, speciesName: spName(E.sp), items, names, units, who: root.querySelector('#oWho').value.trim(), note: root.querySelector('#oNote').value.trim() });
      E.dirty = false; toast('Гарц хадгалагдлаа');
    } catch (er) { console.error(er); toast('Хадгалж чадсангүй: ' + (er.code || er.message), 'bad'); }
  }
  async function remove() {
    if (!needOnline()) return;
    if (!(await confirmBox('Гарцын бүртгэл устгах', `${dd(E.date)} · ${esc(spName(E.sp))}-ийн бүртгэл бүхлээрээ устна.`, 'Устгах', true))) return;
    try { await store.deleteOutput(docId(E.date, E.sp)); toast('Устгагдлаа'); E.dirty = false; drawForm(); }
    catch (er) { console.error(er); toast('Устгаж чадсангүй: ' + (er.code || er.message), 'bad'); }
  }
  function drawRecent() {
    const l = [...state.outputs].sort((a, b) => b.date.localeCompare(a.date) || a.speciesId.localeCompare(b.speciesId)).slice(0, 10);
    root.querySelector('#oRecent').innerHTML = l.length ? l.map(o => `<tr><td>${dd(o.date)}</td><td><span class="chip info">${esc(o.speciesName || spName(o.speciesId))}</span></td>
      <td class="num">${Object.keys(o.items || {}).length}</td><td>${esc(o.who || '')}</td><td class="num"><button class="btn btn-secondary btn-sm" data-open="${esc(o.id)}">Нээх</button></td></tr>`).join('')
      : `<tr><td colspan="5" class="empty">Бүртгэл алга.</td></tr>`;
  }

  /* ---------------- Жагсаалт засах (админ) ---------------- */
  async function editCatalog() {
    if (!needOnline()) return;
    const cur = outItemsOf(state.config, E.sp).map(i => ({ ...i }));
    const rowHtml = (it, k) => `<div class="row" data-r data-id="${esc(it.id || '')}" style="margin-bottom:6px;flex-wrap:nowrap">
      <input class="inp sm" data-n value="${esc(it.name)}" placeholder="Барааны нэр" aria-label="Нэр" style="flex:1;min-width:0">
      <select class="inp sm" data-u style="width:74px;flex:none"><option${it.unit === 'ш' ? ' selected' : ''}>ш</option><option${it.unit === 'кг' ? ' selected' : ''}>кг</option></select>
      <button class="btn btn-ghost btn-sm" data-rm aria-label="Хасах" style="flex:none">${icon('trash')}</button></div>`;
    const res = await modal({
      title: `${spName(E.sp)} — барааны жагсаалт`,
      body: `<p class="muted" style="margin-bottom:10px">Нэр, нэгжийг засна, шинээр нэмнэ, хэрэггүйг хасна. Хасахад өмнөх бүртгэл устахгүй.</p><div id="cl">${cur.map(rowHtml).join('')}</div>
        <button class="btn btn-secondary btn-sm mt-s" data-add>${icon('plus')} Бараа нэмэх</button>`,
      actions: [{ label: 'Болих', value: null }, {
        label: 'Хадгалах', kind: 'primary',
        value: back => [...back.querySelectorAll('[data-r]')].map(r => ({ id: r.dataset.id, name: r.querySelector('[data-n]').value.trim(), unit: r.querySelector('[data-u]').value })).filter(x => x.name)
      }],
      onOpen: back => back.addEventListener('click', e => {
        if (e.target.closest('[data-rm]')) e.target.closest('[data-r]').remove();
        if (e.target.closest('[data-add]')) { back.querySelector('#cl').insertAdjacentHTML('beforeend', rowHtml({ id: '', name: '', unit: 'кг' })); back.querySelector('#cl [data-r]:last-child [data-n]').focus(); }
      })
    });
    if (!res) return;
    let k = 0;
    const list = res.map(x => ({ id: x.id || `n${Date.now().toString(36)}${k++}`, name: x.name, unit: x.unit }));
    const cfg = structuredClone(state.config);
    cfg.outItems = { ...(cfg.outItems || defaultOutItems()), [E.sp]: list };
    try { await store.saveConfig(cfg); toast('Жагсаалт хадгалагдлаа'); drawForm(); }
    catch (er) { console.error(er); toast('Хадгалж чадсангүй: ' + (er.code || er.message), 'bad'); }
  }

  /* ---------------- Тайлан ---------------- */
  function drawReport() {
    const res = buildOutputs({ outputs: state.outputs, config: state.config, from: R.from, to: R.to, speciesId: R.sp });
    const shown = res.filter(r => r.used.length);
    root.querySelector('#rBody').innerHTML = shown.length ? shown.map(r => `<h3 style="margin:14px 0 8px;font-size:15px">${esc(r.name)} <span class="faint" style="font-weight:500;font-size:12.5px">${r.docs} өдрийн бүртгэл</span></h3>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Бараа</th><th class="num">Дотоод</th><th class="num">Гаднаас</th><th class="num">Нийт</th><th class="num">Өдөр</th></tr></thead><tbody>
      ${r.used.map(i => `<tr style="cursor:pointer" data-det="${esc(r.id)}|${esc(i.id)}"><td><b>${esc(i.name)}</b> <span class="chip">${esc(i.unit)}</span></td><td class="num">${q(i.own)}</td><td class="num">${q(i.ext)}</td><td class="num"><b>${q(i.total)}</b></td><td class="num">${i.days}</td></tr>`).join('')}
      </tbody></table></div>`).join('')
      + `<p class="hint">Мөр дээр дарвал өдөр бүрийн задаргаа гарна. Мал, нэгж өөр тул нийт дүнг нийлүүлээгүй.</p>`
      : `<p class="muted">Энэ хугацаанд гарцын бүртгэл алга.</p>`;
  }
  function detail(spId, itemId) {
    const docs = state.outputs.filter(o => o.speciesId === spId && o.date >= R.from && o.date <= R.to && o.items?.[itemId]).sort((a, b) => a.date.localeCompare(b.date));
    const it = buildOutputs({ outputs: state.outputs, config: state.config, from: R.from, to: R.to, speciesId: spId })[0]?.items.find(x => x.id === itemId);
    modal({
      title: `${spName(spId)} · ${it?.name || itemId}`,
      body: `<p class="sub" style="margin-bottom:8px">${dd(R.from)} – ${dd(R.to)} · нэгж: ${esc(it?.unit || '')}</p><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Огноо</th><th class="num">Дотоод</th><th class="num">Гаднаас</th><th>Хариуцсан</th></tr></thead><tbody>
        ${docs.map(o => `<tr><td>${dd(o.date)}</td><td class="num">${q(o.items[itemId].own)}</td><td class="num">${q(o.items[itemId].ext)}</td><td>${esc(o.who || '')}</td></tr>`).join('')}</tbody></table></div>`
    });
  }
  function exportXlsx() {
    if (!window.XLSX) { toast('Excel сан ачаалагдаагүй байна. Интернэтээ шалгана уу.', 'bad'); return; }
    const res = buildOutputs({ outputs: state.outputs, config: state.config, from: R.from, to: R.to, speciesId: R.sp }).filter(r => r.used.length);
    if (!res.length) { toast('Экспортлох өгөгдөл алга', 'bad'); return; }
    const wb = XLSX.utils.book_new();
    const per = `${dd(R.from)} – ${dd(R.to)}`;
    const safe = n => n.replace(/[\\/?*[\]:]/g, '').slice(0, 31);
    // Нэгтгэл
    const sum = [[state.config.companyName], [`Гарцын нэгтгэл ${per}`], []];
    res.forEach(r => { sum.push([r.name], ['Бараа', 'Нэгж', 'Дотоод', 'Гаднаас', 'Нийт', 'Өдөр']); r.used.forEach(i => sum.push([i.name, i.unit, i.own || '', i.ext || '', i.total, i.days])); sum.push([]); });
    const ws0 = XLSX.utils.aoa_to_sheet(sum); ws0['!cols'] = [{ wch: 26 }, { wch: 7 }, { wch: 11 }, { wch: 11 }, { wch: 11 }, { wch: 8 }];
    XLSX.utils.book_append_sheet(wb, ws0, 'Нэгтгэл');
    // Өдрөөр: мал тус бүр, дотоод / гаднаас тусдаа
    res.forEach(r => ['own', 'ext'].forEach(k => {
      const cols = r.used.filter(i => i[k] > 0);
      if (!cols.length) return;
      const docs = state.outputs.filter(o => o.speciesId === r.id && o.date >= R.from && o.date <= R.to && cols.some(c => o.items?.[c.id]?.[k] > 0)).sort((a, b) => a.date.localeCompare(b.date));
      const aoa = [[state.config.companyName], [`${r.name} · ${k === 'own' ? 'дотоод' : 'гаднаас ирсэн'} ${per}`], [],
        ['Огноо', ...cols.map(c => `${c.name} /${c.unit}/`), 'Хариуцсан ажилтан']];
      docs.forEach(o => aoa.push([dd(o.date), ...cols.map(c => o.items?.[c.id]?.[k] || ''), o.who || '']));
      aoa.push(['Нийт', ...cols.map(c => c[k]), '']);
      const ws = XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = [{ wch: 12 }, ...cols.map(() => ({ wch: 14 })), { wch: 22 }];
      XLSX.utils.book_append_sheet(wb, ws, safe(`${r.name} ${k === 'own' ? 'дотоод' : 'гаднаас'}`));
    }));
    XLSX.writeFile(wb, `Гарц_${R.from}_${R.to}.xlsx`);
    toast('Excel файл татагдлаа');
  }

  return {
    title: 'Гарц',
    mount(r) {
      root = r;
      root.innerHTML = `
        <div class="page-head"><h1>Гарц</h1><p>Өдөр бүр гарсан, ирсэн бүтээгдэхүүн (дайвар, мах). Зөвхөн тухайн өдөр гарсан барааныхаа утгыг оруулна, бусад нь хоосон байж болно.</p></div>
        <div class="card"><div class="card-head"><div><h2>Бүртгэх</h2><div class="mt-s" id="oState"></div></div>
          ${admin ? `<button class="btn btn-secondary btn-sm" data-act="cat">${icon('settings')} Жагсаалт засах</button>` : ''}</div>
          <div class="fgrid"><div><label class="f" for="oDate">Огноо</label><input class="inp" id="oDate" type="date" value="${E.date}"></div>
            <div><label class="f">Мал</label><div class="seg" id="oSp"></div></div></div>
          <div class="tbl-wrap mt" style="max-height:none"><table class="tbl"><thead><tr><th>Бараа</th><th class="num">Дотоод</th><th class="num">Гаднаас ирсэн</th></tr></thead><tbody id="oBody"></tbody></table></div>
          <div class="fgrid mt"><div><label class="f" for="oWho">Хариуцсан ажилтан</label><input class="inp" id="oWho" list="oWhoList" maxlength="120" placeholder="Заавал биш"><datalist id="oWhoList"></datalist></div>
            <div><label class="f" for="oNote">Тэмдэглэл</label><input class="inp" id="oNote" maxlength="200" placeholder="Заавал биш"></div></div>
          <div class="row mt"><button class="btn btn-primary" data-act="save">${icon('check')} Хадгалах</button><button class="btn btn-danger hidden" id="oDel" data-act="del">${icon('trash')} Устгах</button></div></div>
        <div class="card"><div class="card-head"><div><h2>Сүүлийн бүртгэлүүд</h2></div></div>
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Огноо</th><th>Мал</th><th class="num">Төрөл</th><th>Хариуцсан</th><th></th></tr></thead><tbody id="oRecent"></tbody></table></div></div>
        <div class="card"><div class="card-head"><div><h2>Гарцын тайлан</h2><p class="sub">Сонгосон хугацаанд мал тус бүрийн нийт гарц</p></div>
          <button class="btn btn-primary" data-act="xlsx">${icon('download')} Excel татах</button></div>
          <div class="fgrid"><div><label class="f">Он-сар</label><input class="inp" type="month" data-r="month" value="${R.from.slice(0, 7)}"></div>
            <div><label class="f">Эхлэх</label><input class="inp" type="date" data-r="from" value="${R.from}"></div>
            <div><label class="f">Дуусах</label><input class="inp" type="date" data-r="to" value="${R.to}"></div>
            <div><label class="f">Мал</label><select class="inp" data-r="sp"></select></div></div>
          <div id="rBody" class="mt"></div></div>`;
      root.addEventListener('input', e => { if (e.target.closest('#oBody,#oWho,#oNote')) E.dirty = true; });
      root.addEventListener('change', e => {
        const t = e.target;
        if (t.id === 'oDate') { E.date = t.value || todayStr(); drawForm(); return; }
        const f = t.dataset.r; if (!f) return;
        if (f === 'month') { if (!t.value) return; R.from = `${t.value}-01`; R.to = monthRange(t.value).to; root.querySelector('[data-r=from]').value = R.from; root.querySelector('[data-r=to]').value = R.to; }
        else R[f] = t.value;
        drawReport();
      });
      root.addEventListener('click', e => {
        const t = e.target;
        const sp = t.closest('[data-sp]'); if (sp) { E.sp = sp.dataset.sp; drawForm(); return; }
        const op = t.closest('[data-open]'); if (op) { const o = state.outputs.find(x => x.id === op.dataset.open); if (o) { E.date = o.date; E.sp = o.speciesId; root.querySelector('#oDate').value = E.date; drawForm(); root.querySelector('.card').scrollIntoView({ behavior: 'smooth' }); } return; }
        const det = t.closest('[data-det]'); if (det) { const [a, b] = det.dataset.det.split('|'); detail(a, b); return; }
        const a = t.closest('[data-act]')?.dataset.act;
        if (a === 'save') save(); else if (a === 'del') remove(); else if (a === 'xlsx') exportXlsx(); else if (a === 'cat') editCatalog();
      });
      this.refresh(true);
    },
    refresh(force) {
      refreshWho();
      const sel = root.querySelector('[data-r=sp]'); const cur = R.sp;
      sel.innerHTML = `<option value="all">Бүх мал (тусад нь)</option>` + sps().map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
      sel.value = cur;
      if (force === true || !E.dirty) drawForm(); else root.querySelector('#oState').innerHTML = closed() ? '<span class="chip bad">Сар хаагдсан</span>' : existing() ? '<span class="chip ok">Бүртгэлтэй · засаж байна</span>' : '<span class="chip">Шинэ бүртгэл</span>';
      drawRecent(); drawReport();
    }
  };
}
