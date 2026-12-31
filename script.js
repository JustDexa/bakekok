'use strict';
const $ = id => document.getElementById(id);
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function link(text, href) {
  const a = el('a', text);
  a.href = href;
  return a;
}
function image(src, alt = '') {
  const img = el('img');
  img.src = src;
  img.alt = alt;
  return img;
}
function icon(id) {
  const img = image('assets/' + id + (id === 'logo-uns' ? '.png' : '.svg'));
  img.className = 'icon';
  return img;
}
function level(score) {
  if (score >= 85) return ['Mahir', 'advanced'];
  if (score >= 70) return ['Menengah', 'intermediate'];
  return ['Dasar', 'basic'];
}
function period(r, now = new Date().getFullYear()) {
  if (!r.tahun_mulai) return 'Tahun belum dicantumkan';
  const end = r.tahun_selesai || now;
  const years = end - r.tahun_mulai;
  if (r.tahun_selesai && !years) return String(end);
  return r.tahun_mulai + ' – ' + (r.tahun_selesai || 'Sekarang') +
    ' · ' + (years ? years + ' tahun' : 'Kurang dari 1 tahun');
}
function theme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('theme').title = dark ? 'Mode terang' : 'Mode gelap';
  $('theme').setAttribute('aria-label', $('theme').title);
}
try { theme(localStorage.getItem('theme') === 'dark'); } catch { theme(false); }
let switching = false;
$('theme').onclick = async () => {
  if (switching) return;
  const dark = document.documentElement.dataset.theme !== 'dark';
  const apply = () => {
    theme(dark);
    try { localStorage.setItem('theme', document.documentElement.dataset.theme); } catch {}
  };
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    apply();
    return;
  }
  const rect = $('theme').getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
  const root = document.documentElement;
  root.style.setProperty('--origin', x + 'px ' + y + 'px');
  root.style.setProperty('--radius', radius + 'px');
  switching = true;
  try {
    const transition = document.startViewTransition(apply);
    await Promise.all([transition.ready.catch(() => {}), transition.finished]);
  } catch {
    apply();
  } finally {
    switching = false;
  }
};
$('print').onclick = () => window.print();

function profile(p) {
  $('portrait').append(image(p.foto, 'Foto ' + p.nama));
  document.title = p.nama + ' — CV & Portofolio';
  $('brand').textContent = p.nama.split(' ')[0] + '.';
  const contacts = el('div', null, 'links');
  contacts.append(link(p.email, 'mailto:' + p.email), link('GitHub ↗', 'https://github.com/' + p.github));
  const name = el('h1',p.nama);
  $('bio').append(el('div', p.tagline, 'label'), name,
    el('div', p.nim + '   /   ' + p.lokasi, 'meta'), el('p', p.tentang), contacts);
  $('footer').append(el('b',p.nama),link('Kembali ke atas ↑','#profil'));
}
function projectLink(r) {
  const a = link(r.label_url + ' ↗', r.url);
  a.className = 'project-link';
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}
function description(r) {
  const box = el('div', null, 'description');
  if (r.url) box.append(projectLink(r));
  if (r.teknologi) box.append(el('p', r.teknologi, 'tech'));
  const list = el('ul');
  for (const item of r.deskripsi) list.append(el('li', item));
  if (list.childElementCount) box.append(list);
  return box;
}
function gallery(r) {
  if (!r.galeri?.length) return image(r.gambar, r.judul);
  const box = el('div', null, 'gallery');
  const photo = image(r.gambar);
  const controls = el('div', null, 'views');
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Pilih tampilan proyek');
  const info = el('small', r.catatan_galeri);
  function choose(i) {
    const view = r.galeri[i];
    photo.src = view.src;
    photo.alt = r.nama_pendek + ' — ' + view.label;
    [...controls.children].forEach((btn, j) => btn.setAttribute('aria-pressed', i === j));
  }
  r.galeri.forEach((view, i) => {
    const btn = el('button', view.label);
    btn.onclick = () => choose(i);
    controls.append(btn);
  });
  choose(0);
  box.append(photo, controls, info);
  return box;
}
function project(r) {
  const card = el('button', null, 'project');
  const title = el('strong',r.nama_pendek);
  title.append(el('span','＋'));
  card.append(image(r.gambar, 'Pratinjau ' + r.nama_pendek),title, el('small',r.peran + ' · ' + r.instansi));
  if (r.galeri?.length) card.append(el('span', r.galeri.length + ' tampilan', 'badge'));
  card.onclick = () => {
    $('caption').textContent = r.nama_pendek;
    $('preview').replaceChildren(gallery(r),el('b',r.peran + ' · ' + r.instansi),description(r));
    document.querySelector('dialog').showModal();
    $('preview').scrollTop = 0;
  };
  const tile = el('article',null,'tile');
  tile.append(card);
  if (r.url) tile.append(projectLink(r));
  $('projects').append(tile);
}
function historyList(rows) {
  let active = 'Semua';
  const items = rows.map(r => {
    const item = el('article',null,'entry');
    const info = el('div');
    const label = [r.kategori,r.jenis,r.peran].filter(Boolean).join(' · ');
    info.append(el('small',label,'label'),el('h3',r.judul),el('div',r.instansi,'meta'));
    if (r.deskripsi.length || r.teknologi) {
      const detail = el('details');
      detail.append(el('summary','Lihat rincian'),description(r));
      info.append(detail);
    }
    item.append(r.gambar ? image(r.gambar,'') : icon(r.ikon || (r.kategori === 'Pendidikan' ? 'school' : 'event')),
      info,el('small',period(r),'date'));
    $('riwayat').append(item);
    return {item, category:r.kategori, text:[r.judul,r.instansi,label,period(r),r.teknologi,...r.deskripsi].join(' ').toLowerCase()};
  });
  function filter() {
    const q = $('search').value.toLowerCase().trim();
    let count = 0;
    for (const row of items) {
      row.item.hidden = (active !== 'Semua' && active !== row.category) || !row.text.includes(q);
      if (!row.item.hidden) count++;
    }
    for (const b of $('filters').children) b.setAttribute('aria-pressed', b.textContent === active);
    $('count').textContent = count ? count + ' dari ' + rows.length + ' riwayat' : 'Tidak ada hasil. Coba kata lain atau pilih Semua.';
  }
  for (const type of ['Semua','Pendidikan','Pengalaman','Proyek']) {
    const b = el('button', type);
    b.onclick = () => { active = type; filter(); };
    $('filters').append(b);
  }
  $('search').oninput = filter;
  filter();
}
function skills(data) {
  $('note').textContent = data.catatan_skor;
  for (const type of new Set(data.keahlian.map(s=>s.jenis))) {
    const group = el('div');
    group.append(el('h3',type));
    for (const s of data.keahlian.filter(s=>s.jenis === type)) {
      const [label, color] = level(s.skor);
      const card = el('article',null,'skill ' + color);
      const bar = el('progress');
      bar.max = 100;
      bar.value = s.skor;
      bar.setAttribute('aria-label',s.nama);
      card.append(icon(s.ikon),el('b',s.nama),el('small',label + ' · ' + s.skor + '%'),bar);
      group.append(card);
    }
    $('keahlian').append(group);
  }
}
function render(data) {
  profile(data.profil);
  data.riwayat.filter(r=>r.gambar).forEach(project);
  historyList(data.riwayat);
  skills(data);
  for (const s of [...data.prestasi,...data.sertifikasi]) {
    const row = el('article',null,'entry');
    const body = el('div');
    body.append(el('h3',s.judul),el('div',s.instansi || s.keterangan,'meta'));
    row.append(icon(s.ikon),body,el('small',s.tahun,'date'));
    $('sertifikasi').append(row);
  }
}
let closed = [];
window.addEventListener('beforeprint', () => {
  closed = [...document.querySelectorAll('details:not([open])')];
  closed.forEach(d=>d.open = true);
});
window.addEventListener('afterprint', () => closed.forEach(d=>d.open = false));
fetch('data.json').then(response => {
  if (!response.ok) throw Error(response.status);
  return response.json();
}).then(render).catch(error => {
  console.error(error);
  $('error').textContent = 'CV gagal dimuat. Muat ulang halaman atau periksa koneksi ke data.json.';
});

