// Цэвэр логик: DOM, Firebase-ээс хамааралгүй. Node-д ч тест хийж болно.

export const DEBT_TYPES = ['Хувцас', 'Дэлгүүр тооцоо', 'Урьдчилгаа', 'Урьдчилгаа-Золбоо', 'Суутгал-Юмчин'];
/** Гарц (өдрийн бүтээгдэхүүн): мал тус бүрийн барааны жагсаалт. unit: 'ш' | 'кг'. Админ тохиргоонд засна. */
export const OUT_SPECIES_EXTRA = [{ id: 'uher', name: 'Үхэр, сарлаг' }];
export const outSpecies = config => [...config.species, ...OUT_SPECIES_EXTRA.filter(x => !config.species.some(s => s.id === x.id))];
const I = (id, name, unit) => ({ id, name, unit });
export function defaultOutItems() {
  return {
    aduu: [I('gedes', 'Гэдэс (умс, кита)', 'ш'), I('cul5', '5 цул өрцтэй', 'ш'), I('gedes5', 'Бүтэн гэдэс 5 цултай', 'ш'), I('urts', 'Өрц мах', 'кг'),
      I('suul', 'Сүүл', 'ш'), I('hel', 'Хэл', 'кг'), I('tsus', 'Цус', 'ш'), I('culmah', 'Цул мах', 'кг'), I('uuh', 'Өөх', 'кг'),
      I('tolgoimah', 'Толгой мах', 'кг'), I('hatsar', 'Хацар мах', 'кг'), I('godon', 'Годон', 'кг'), I('zurh', 'Зүрх', 'кг'), I('golt', 'Голт', 'кг'),
      I('dalan', 'Далан', 'кг'), I('zasaa', 'Засаа', 'кг'), I('shormos', 'Шөрмөс', 'кг'), I('tumsug', 'Төмсөг', 'ш'), I('tolgoi', 'Толгой', 'ш'),
      I('aris', 'Арьс', 'ш'), I('olon', 'Өлөн', 'ш'), I('zaya', 'Заяа тарган гэдэс', 'ш')],
    yamaa: [I('cul', 'Цул', 'ш'), I('olon', 'Өлөн', 'ш'), I('hel', 'Ямааны хэл', 'кг'), I('hudaldsan', 'Худалдсан толгой', 'ш'), I('jijig', 'Жижиг мах', 'кг'),
      I('olgoi', 'Олгой', 'кг'), I('shulaa', 'Шулаа', 'ш'), I('mah', 'Ямаа мах', 'кг'), I('yas', 'Яс', 'кг'), I('puunii', 'Пүүний падан', 'ш'), I('uuhnii', 'Өөхний падан', 'ш')],
    khoni: [I('cul', 'Цул', 'ш'), I('olon', 'Өлөн', 'ш'), I('helj', 'Хэлний жин', 'кг'), I('hudaldsan', 'Худалдсан толгой', 'ш'), I('jijig', 'Жижиг мах', 'кг'),
      I('olgoi', 'Олгой', 'кг'), I('shulaa', 'Шулаа', 'ш'), I('suul', 'Хонь сүүл', 'ш'), I('gedes', 'Хонь гэдэс', 'ш'), I('uuh', 'Хонь өөх', 'кг'),
      I('godon', 'Хонь годон', 'ш'), I('yas', 'Яс', 'кг'), I('puunii', 'Пүүний падан', 'ш'), I('uuhnii', 'Өөхний падан', 'ш')],
    uher: [I('elee', 'Элэг', 'кг'), I('uushig', 'Уушиг', 'кг'), I('guzee', 'Гүзээ', 'кг'), I('zurh', 'Зүрх', 'кг'), I('sarhinag', 'Сархинаг', 'ш'),
      I('tolgoimah', 'Толгой мах', 'кг'), I('hatsar', 'Хацар мах', 'кг'), I('hel', 'Хэл', 'кг')]
  };
}
export const outItemsOf = (config, sp) => (config.outItems && config.outItems[sp]) || defaultOutItems()[sp] || [];

/**
 * Гарцын нэгтгэл: мал тус бүрээр бараа бүрийн дотоод / гаднаас / нийт болон хэдэн өдөр.
 * Төрлүүдийг нийлүүлсэн нийт дүн зориуд гаргахгүй.
 */
export function buildOutputs({ outputs, config, from, to, speciesId = 'all' }) {
  const list = outputs.filter(o => o.date >= from && o.date <= to);
  return outSpecies(config).filter(s => speciesId === 'all' || s.id === speciesId).map(sp => {
    const docs = list.filter(o => o.speciesId === sp.id).sort((a, b) => a.date.localeCompare(b.date));
    const cat = new Map(outItemsOf(config, sp.id).map(i => [i.id, i]));
    docs.forEach(d => Object.keys(d.items || {}).forEach(id => { if (!cat.has(id)) cat.set(id, { id, name: d.names?.[id] || id, unit: d.units?.[id] || 'ш', removed: true }); }));
    const items = [...cat.values()].map(it => {
      let own = 0, ext = 0; const dates = new Set();
      docs.forEach(d => { const v = d.items?.[it.id]; if (v) { own += +v.own || 0; ext += +v.ext || 0; if ((+v.own || 0) + (+v.ext || 0) > 0) dates.add(d.date); } });
      return { ...it, own, ext, total: own + ext, days: dates.size };
    });
    return { id: sp.id, name: sp.name, items, used: items.filter(i => i.total > 0), docs: docs.length };
  });
}

export const DEFAULT_PIN = '8008';

export const pad = n => String(n).padStart(2, '0');
export const toDateStr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayStr = (now = new Date()) => toDateStr(now);

export function addDays(str, n) {
  const [y, m, d] = str.split('-').map(Number);
  return toDateStr(new Date(y, m - 1, d + n));
}
export function dateRange(from, to) {
  const out = [];
  let c = from, guard = 0;
  while (c <= to && guard++ < 400) { out.push(c); c = addDays(c, 1); }
  return out;
}
export function monthOf(str) { return str.slice(0, 7); }
export function monthRange(ym) {
  const [y, m] = ym.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  return { from: `${ym}-01`, to: `${ym}-${pad(last)}`, days: last };
}
export function shiftMonth(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}
export function monthLabel(ym) {
  const [y, m] = ym.split('-').map(Number);
  return `${y} оны ${m}-р сар`;
}
export const fmt = n => Number(n || 0).toLocaleString('en-US');
export const shortDate = d => `${+d.slice(5, 7)}.${+d.slice(8)}`;

export function defaultConfig() {
  const positions = ['Бой', 'Гэдэс', 'Хөргүүр', 'Мах', 'Яс', 'Умс', 'Бүртгэл', 'Тогооч', 'Үйлчлэгч', 'Толгой', 'Шөрмөс', 'Галч'];
  const th = (lo, hi, cut) => ({ type: 'threshold', lo, hi, cut });
  const ph = rate => ({ type: 'perHead', rate });
  const fx = rate => ({ type: 'fixed', rate });
  const aduu = {
    Бой: ph(18000), Гэдэс: ph(4000), Хөргүүр: th(100000, 150000, 70), Мах: th(100000, 150000, 70), Яс: th(100000, 150000, 70),
    Умс: th(80000, 100000, 70), Бүртгэл: th(80000, 100000, 70), Тогооч: fx(100000), Үйлчлэгч: fx(100000),
    Толгой: fx(100000), Шөрмөс: fx(100000), Галч: fx(100000)
  };
  const small = (boy, guts) => ({
    Бой: ph(boy), Гэдэс: ph(guts), Хөргүүр: th(100000, 140000, 250), Мах: th(100000, 140000, 250), Яс: th(90000, 120000, 250),
    Умс: th(80000, 100000, 250), Бүртгэл: th(80000, 100000, 250), Тогооч: fx(100000), Үйлчлэгч: fx(80000),
    Толгой: fx(100000), Шөрмөс: fx(100000), Галч: fx(100000)
  });
  return {
    companyName: 'Эмээлт Эрдэнэ Трэйд ХХК',
    species: [{ id: 'aduu', name: 'Адуу' }, { id: 'yamaa', name: 'Ямаа' }, { id: 'khoni', name: 'Хонь' }],
    positions,
    rates: { aduu, yamaa: small(1200, 400), khoni: small(1500, 500) },
    shiftPosition: 'Бой',
    pinHash: null,
    closedMonths: [],
    outItems: defaultOutItems(),
    startDate: null
  };
}

export async function hashPin(pin) {
  const buf = new TextEncoder().encode('tsalin:' + pin);
  const h = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export async function checkPin(pin, cfg) {
  if (!cfg.pinHash) return pin === DEFAULT_PIN;
  return (await hashPin(pin)) === cfg.pinHash;
}

export function ruleText(r) {
  if (!r) return '—';
  if (r.type === 'perHead') return `${fmt(r.rate)}₮ / толгой`;
  if (r.type === 'fixed') return `${fmt(r.rate)}₮ тогтмол`;
  return `<${r.cut}: ${fmt(r.lo)}₮ · ≥${r.cut}: ${fmt(r.hi)}₮`;
}

export function ruleAmount(rule, head, count, fixedOverride) {
  if (!rule) return 0;
  if (rule.type === 'fixed') return fixedOverride > 0 ? fixedOverride : (rule.rate || 0);
  if (rule.type === 'threshold') return head < rule.cut ? rule.lo : rule.hi;
  if (rule.type === 'perHead') return Math.floor((head * rule.rate / Math.max(count, 1)) / 1000) * 1000;
  return 0;
}

/**
 * members: [{wid,name,basePos,dayPos,fixedSalary,borrowed}]
 * rates: {position: rule} (тухайн малын төрлийнх)
 * shifts: [{head, wids:[]}] — зөвхөн shiftPos дээр хамаарна
 */
export function calcDay({ head, members, rates, shifts = [], shiftPos = 'Бой' }) {
  const count = {};
  members.forEach(m => { count[m.dayPos] = (count[m.dayPos] || 0) + 1; });
  const useShifts = shifts.length > 0;
  return members.map(m => {
    const rule = rates[m.dayPos];
    let amt;
    if (head === 0 && !(rule && rule.type === 'fixed')) amt = 0;   // мал ороогүй өдөр зөвхөн тогтмол цалинтай ажил цалинтай
    else if (useShifts && m.dayPos === shiftPos && rule && rule.type === 'perHead') {
      amt = 0;
      shifts.forEach(s => {
        if (s.wids.includes(m.wid)) amt += Math.floor((s.head * rule.rate / Math.max(s.wids.length, 1)) / 1000) * 1000;
      });
    } else {
      amt = ruleAmount(rule, head, count[m.dayPos], m.fixedSalary);
    }
    return { wid: m.wid, name: m.name, basePos: m.basePos, dayPos: m.dayPos, amt, borrowed: !!m.borrowed };
  });
}

/** Өдрийн төлөв: ok | off | pending | miss | future | before */
export function dayStatus(date, { days, offDays, config }, now = new Date()) {
  const today = todayStr(now);
  if (days.some(d => d.date === date)) return 'ok';
  const start = config.startDate || days.reduce((m, d) => (m && m < d.date ? m : d.date), null) || today;
  if (date < start) return 'before';
  if (offDays.some(o => o.date === date)) return 'off';
  if (date > today) return 'future';
  if (date < today) return 'miss';
  return 'pending';
}

export function posIndex(config) {
  const idx = {};
  config.positions.forEach((p, i) => { idx[p] = i; });
  return p => (p in idx ? idx[p] : 999);
}

/**
 * speciesId: 'all' эсвэл тодорхой id. 'all' үед суутгал тооцно.
 */
export function buildSummary({ days, debts, config, from, to, speciesId, dFrom = from, dTo = to }) {
  const dates = dateRange(from, to);
  const per = new Map();
  days.filter(d => d.date >= from && d.date <= to && (speciesId === 'all' || d.speciesId === speciesId)).forEach(d => {
    (d.rows || []).forEach(r => {
      let p = per.get(r.wid);
      if (!p) { p = { wid: r.wid, name: r.name, pos: r.basePos, byDay: {}, worked: new Set(), total: 0 }; per.set(r.wid, p); }
      p.byDay[d.date] = (p.byDay[d.date] || 0) + r.amt;
      p.worked.add(d.date);
      p.total += r.amt;
    });
  });
  const pi = posIndex(config);
  const rows = [...per.values()].map(p => {
    const sum = t => speciesId === 'all'
      ? debts.filter(q => q.wid === p.wid && q.type === t && !q.paid && q.date >= dFrom && q.date <= dTo).reduce((s, q) => s + q.amt, 0)
      : 0;
    const clothes = sum('Хувцас'), store = sum('Дэлгүүр тооцоо'), adv = sum('Урьдчилгаа'), zol = sum('Урьдчилгаа-Золбоо'), yum = sum('Суутгал-Юмчин');
    return { ...p, workedDays: p.worked.size, clothes, store, adv, zol, yum, net: p.total - clothes - store - adv - zol - yum };
  }).sort((a, b) => pi(a.pos) - pi(b.pos) || a.name.localeCompare(b.name, 'mn'));
  const totals = rows.reduce((t, r) => {
    t.total += r.total; t.clothes += r.clothes; t.store += r.store; t.adv += r.adv; t.zol += r.zol; t.yum += r.yum; t.net += r.net; return t;
  }, { total: 0, clothes: 0, store: 0, adv: 0, zol: 0, yum: 0, net: 0 });
  return { dates, rows, totals };
}

/** Нэг ажилтны цалингийн хуудас */
export function buildPayslip({ wid, days, debts, from, to, dFrom = from, dTo = to }) {
  const lines = [];
  days.filter(d => d.date >= from && d.date <= to).sort((a, b) => a.date.localeCompare(b.date)).forEach(d => {
    (d.rows || []).filter(r => r.wid === wid).forEach(r => {
      lines.push({ date: d.date, speciesName: d.speciesName, dayPos: r.dayPos, amt: r.amt });
    });
  });
  const total = lines.reduce((s, l) => s + l.amt, 0);
  const deductions = debts.filter(q => q.wid === wid && !q.paid && q.date >= dFrom && q.date <= dTo);
  const ded = deductions.reduce((s, q) => s + q.amt, 0);
  return { lines, total, deductions, ded, net: total - ded, workedDays: new Set(lines.map(l => l.date)).size };
}

/** Хугацаан дахь малын тоо: орсон мал (толгой), гаднаас худалдан авсан (кг, ширхэг, дүн) — төрөл тус бүрээр */
export function buildAnimalStats({ days, purchases = [], config, from, to }) {
  return config.species.map(s => {
    const ds = days.filter(d => d.speciesId === s.id && d.date >= from && d.date <= to);
    const ps = purchases.filter(p => p.speciesId === s.id && p.date >= from && p.date <= to);
    const sum = (arr, f) => arr.reduce((a, x) => a + (+f(x) || 0), 0);
    return {
      id: s.id, name: s.name,
      head: sum(ds, d => d.head), workDays: new Set(ds.map(d => d.date)).size,
      kg: sum(ps.filter(p => p.unit === 'kg'), p => p.qty),
      pcs: sum(ps.filter(p => p.unit !== 'kg'), p => p.qty),
      amt: sum(ps, p => p.total), buys: ps.length
    };
  });
}
