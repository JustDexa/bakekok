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
function symbol(name) {
  const paths = {
    external: 'M5 15 15 5M5 5h10v10',
    up: 'M10 17V3M4 9l6-6 6 6',
    expand: 'M4 10h12M10 4v12',
    chevron: 'm7 4 6 6-6 6'
  };
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'symbol ' + name);
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', paths[name]);
  svg.append(path);
  return svg;
}
function arrowLink(text, href, direction = 'external') {
  const a = link(text, href);
  a.append(symbol(direction));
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
  if (!r.tahun_mulai) return '';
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
  contacts.append(link(p.email, 'mailto:' + p.email), arrowLink('GitHub', 'https://github.com/' + p.github));
  const name = el('h1',p.nama);
  $('bio').append(el('div', p.tagline, 'label'), name,
    el('div', p.nim + '   /   ' + p.lokasi, 'meta'), el('p', p.tentang), contacts);
  $('footer').append(el('b',p.nama),arrowLink('Kembali ke atas','#profil','up'));
}
function projectLink(r) {
  const a = arrowLink(r.label_url, r.url);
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
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function motion(node, frames, duration = 260, options = {}) {
  if (reduced.matches || !node.animate) return null;
  return node.animate(frames, {duration, easing:'cubic-bezier(.2,.75,.25,1)', ...options});
}

// Gerakan singkat juga terlihat setelah ketukan cepat atau aktivasi lewat keyboard.
document.addEventListener('click', event => {
  const target = event.target.closest('button, a, summary');
  if (!target || reduced.matches) return;
  const small = target.matches('.project, summary') ? .985 : .94;
  motion(target, [{scale: String(small)}, {scale:'1.025',offset:.62}, {scale:'1'}], 290);
}, true);

function selectOption(group, selected) {
  const old = group.querySelector('[aria-pressed=true]');
  if (old === selected) return;
  const from = old?.offsetLeft;
  const width = old?.offsetWidth;
  for (const b of group.children) b.setAttribute('aria-pressed', b === selected);
  if (!old || !width || !selected.offsetWidth) return;
  selected.style.setProperty('--dx', (from - selected.offsetLeft) + 'px');
  selected.style.setProperty('--ratio', width / selected.offsetWidth);
}

// Simpan tinggi yang sedang tampil agar arah bisa dibalik di tengah animasi.
function disclosure(detail, summary) {
  const content = detail.querySelector('.description');
  let running;
  summary.onclick = event => {
    if (reduced.matches || !content.animate) return;
    event.preventDefault();
    const expand = !detail.open || detail.classList.contains('folding');
    const start = detail.open ? content.getBoundingClientRect().height : 0;
    running?.cancel();
    detail.open = true;
    detail.classList.toggle('folding', !expand);
    const end = expand ? content.scrollHeight : 0;
    running = motion(content, [
      {height:start+'px',opacity:expand ? .25 : 1},
      {height:end+'px',opacity:expand ? 1 : 0}
    ], expand ? 340 : 230);
    running.onfinish = () => {
      detail.open = expand;
      detail.classList.remove('folding');
      running = null;
    };
  };
}

const modal = document.querySelector('dialog');
function dismiss(event) {
  event.preventDefault();
  if (!modal.open || modal.classList.contains('closing')) return;
  const exit = motion(modal, [
    {opacity:1,transform:'none'},
    {opacity:0,transform:'translateY(16px) scale(.96)'}
  ], 180, {easing:'ease-in'});
  if (!exit) return modal.close();
  modal.classList.add('closing');
  exit.onfinish = exit.oncancel = () => {
    modal.close();
    modal.classList.remove('closing');
  };
}
modal.addEventListener('cancel', dismiss);
modal.querySelector('form').addEventListener('submit', dismiss);
modal.addEventListener('click', event => {
  if (event.target !== modal) return;
  const rect = modal.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) dismiss(event);
});

function gallery(r) {
  if (!r.galeri?.length) return image(r.gambar, r.judul);
  const box = el('div', null, 'gallery');
  const photo = image(r.gambar);
  const controls = el('div', null, 'views');
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Pilih tampilan proyek');
  const info = el('small', r.catatan_galeri);
  let current = -1;
  function choose(i) {
    if (i === current) return;
    const view = r.galeri[i];
    const direction = Math.sign(i - current);
    if (current >= 0) {
      photo.onload = () => {
        if (current !== i || !photo.isConnected) return;
        motion(photo, [
          {opacity:.35, transform:'translateX(' + (direction * 32) + 'px)'},
          {opacity:1, transform:'none'}
        ], 340);
      };
    }
    current = i;
    photo.src = view.src;
    photo.alt = r.nama_pendek + ' — ' + view.label;
    selectOption(controls, controls.children[i]);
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
  title.append(symbol('expand'));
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
      const summary = el('summary','Lihat rincian');
      summary.prepend(symbol('chevron'));
      detail.append(summary,description(r));
      disclosure(detail,summary);
      info.append(detail);
    }
    item.append(r.gambar ? image(r.gambar,'') : icon(r.ikon || (r.kategori === 'Pendidikan' ? 'school' : 'event')),
      info,el('small',period(r),'date'));
    $('riwayat').append(item);
    return {item, category:r.kategori, text:[r.judul,r.instansi,label,period(r),r.teknologi,...r.deskripsi].join(' ').toLowerCase()};
  });
  function filter(animate = false) {
    const q = $('search').value.toLowerCase().trim();
    let count = 0;
    for (const row of items) {
      row.item.hidden = (active !== 'Semua' && active !== row.category) || !row.text.includes(q);
      if (!row.item.hidden) count++;
    }
    const group = $('filters');
    selectOption(group, [...group.children].find(b => b.textContent === active));
    if (animate) {
      motion($('count'), [{opacity:.3}, {opacity:1}]);
      const visible = items.filter(row => !row.item.hidden).slice(0,5);
      visible.forEach(({item}, i) => {
        item.getAnimations?.().filter(a => a.id === 'filter-row').forEach(a => a.cancel());
        motion(item, [{opacity:.25, translate:'0 10px'}, {opacity:1, translate:'0 0'}],
          290, {id:'filter-row', delay:40*i, fill:'backwards'});
      });
    }
    $('count').textContent = count ? count + ' dari ' + rows.length + ' riwayat' : 'Tidak ada hasil. Coba kata lain atau pilih Semua.';
  }
  for (const type of ['Semua','Pendidikan','Pengalaman','Proyek']) {
    const b = el('button', type);
    b.onclick = () => { if (type !== active) { active = type; filter(true); } };
    $('filters').append(b);
  }
  $('search').oninput = () => {
    filter();
    motion($('count'), [{opacity:.4}, {opacity:1}], 170);
  };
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
// Amati sekali saja. Konten tetap terlihat bila animasi tidak tersedia.
function revealSections() {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.add('arrived');
      observer.unobserve(target);
    }
  });
  document.querySelectorAll('section h2, .tile, .entry, .skill').forEach(node => observer.observe(node));
}
function trackSections() {
  const header = document.querySelector('header');
  const links = [...header.querySelectorAll('.menu a')];
  const sections = links.map(link => document.querySelector(link.hash));
  let current = -1;
  let frame = 0;

  function update() {
    frame = 0;
    const line = header.offsetHeight + Math.min(100, innerHeight * .15);
    let index = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= line) index = i;
    });
    // Bagian terakhir bisa lebih pendek daripada area layar.
    if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
      index = links.length - 1;
    }
    if (current !== index) {
      links[current]?.removeAttribute('aria-current');
      links[index].setAttribute('aria-current','location');
      current = index;
    }
    header.classList.toggle('scrolled', scrollY > 4);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  function measure() {
    document.documentElement.style.setProperty('--nav-height', header.offsetHeight + 'px');
    schedule();
  }
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', measure);
  window.addEventListener('pageshow', measure);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    sections.forEach(section => observer.observe(section));
  }
  measure();
  if (links.some(link => link.hash === location.hash)) {
    document.querySelector(location.hash).scrollIntoView({behavior:'instant'});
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
  trackSections();
  revealSections();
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

