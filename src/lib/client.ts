type Track = { id: string; url: string; title: string };
type SavedTrack = Track & { time: number };
let queue: Track[] = [];
let index = -1;
let pendingSeek: number | null = null;

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s);
const favs = (): string[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('favs') ?? '[]');
    return Array.isArray(saved) && saved.every((item) => typeof item === 'string') ? saved : [];
  } catch {
    return [];
  }
};

function savedTrack(): SavedTrack | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('last-track') ?? 'null');
    if (!saved || typeof saved !== 'object') return null;
    const track = saved as Partial<SavedTrack>;
    if (typeof track.id !== 'string' || typeof track.url !== 'string' || typeof track.title !== 'string' || typeof track.time !== 'number')
      return null;
    return { id: track.id, url: track.url, title: track.title, time: Math.max(0, track.time) };
  } catch {
    return null;
  }
}

function saveTrack(time: number) {
  const track = queue[index];
  if (!track) return;
  try {
    localStorage.setItem('last-track', JSON.stringify({ ...track, time }));
  } catch {
    // Playback remains available if browser storage is disabled or full.
  }
  updateResumeCard();
}

function updateResumeCard() {
  const card = $('#resume-card');
  const track = savedTrack();
  if (!card || !track) {
    if (card) card.hidden = true;
    return;
  }
  card.hidden = false;
  $('#resume-title')!.textContent = track.title;
  $('#resume-time')!.textContent = `متوقف عند ${formatTime(track.time)}`;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const remainder = String(total % 60).padStart(2, '0');
  return minutes >= 60
    ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}:${remainder}`
    : `${minutes}:${remainder}`;
}

function mark() {
  const id = queue[index]?.id;
  document.querySelectorAll<HTMLElement>('[data-track]').forEach((button) => {
    const active = button.dataset.id === id;
    button.closest('li')?.classList.toggle('playing', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function play(i: number, resumeAt = 0) {
  const track = queue[i];
  const audio = $('#audio');
  const player = $('#player');
  if (!track || !audio || !player) return;
  index = i;
  pendingSeek = resumeAt > 0 ? resumeAt : null;
  player.hidden = false;
  player.setAttribute('aria-busy', 'true');
  $('#now')!.textContent = `جار تحميل التلاوة: ${track.title}`;
  audio.src = track.url;
  audio.playbackRate = Number($<HTMLSelectElement>('#rate')?.value ?? 1);
  $<HTMLInputElement>('#seek')?.style.setProperty('--seek-progress', '0%');
  saveTrack(resumeAt);
  void audio.play().catch(() => {
    if (queue[index]?.id === track.id) {
      player.setAttribute('aria-busy', 'false');
      $('#now')!.textContent = `تعذّر تشغيل: ${track.title}`;
    }
  });
  fetch(`/api/play/${track.id}`, { method: 'POST', headers: { 'content-type': 'application/json' } }).catch(() => {});
  mark();
}

function filter() {
  const q = $<HTMLInputElement>('#q');
  if (!q) return;
  const norm = (value: string) => value.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').trim();
  const query = norm(q.value);
  const riwaya = $<HTMLSelectElement>('#riwaya')?.value ?? '';
  const onlyFavs = $('#only-favs')?.getAttribute('aria-pressed') === 'true';
  const saved = favs();
  let visibleReciters = 0;
  document.querySelectorAll<HTMLElement>('[data-name]').forEach((item) => {
    const name = item.dataset.name ?? '';
    const recitations = item.dataset.riwayat ?? '';
    const isVisible = norm(name).includes(query)
      && (!riwaya || recitations.split('|').includes(riwaya))
      && (!onlyFavs || saved.includes(item.dataset.reciter ?? ''));
    item.hidden = !isVisible;
    if (isVisible) visibleReciters++;
  });
  document.querySelectorAll<HTMLElement>('[data-surah-name]').forEach((item) => {
    item.hidden = !norm(item.dataset.surahName ?? '').includes(query);
  });
  const empty = $('#empty');
  const hasResults = document.querySelector('[data-name]') ? visibleReciters > 0
    : [...document.querySelectorAll<HTMLElement>('[data-surah-name]')].some((item) => !item.hidden);
  if (empty) empty.hidden = hasResults;
}

document.addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLElement>('button');
  if (!button) return;
  if (button.hasAttribute('data-track')) {
    const buttons = [...document.querySelectorAll<HTMLElement>('[data-track]')];
    queue = buttons.map((item) => ({ id: item.dataset.id!, url: item.dataset.url!, title: item.dataset.title! }));
    play(buttons.indexOf(button));
  } else if (button.hasAttribute('data-play-all')) {
    const buttons = [...document.querySelectorAll<HTMLElement>('[data-track]')];
    queue = buttons.map((item) => ({ id: item.dataset.id!, url: item.dataset.url!, title: item.dataset.title! }));
    play(0);
  } else if (button.id === 'resume-play') {
    const track = savedTrack();
    if (track) {
      queue = [track];
      play(0, track.time);
    }
  } else if (button.id === 'play-pause') {
    const audio = $<HTMLAudioElement>('#audio');
    if (audio?.paused) void audio.play().catch(() => { $('#now')!.textContent = 'تعذّر استئناف تشغيل التلاوة.'; });
    else audio?.pause();
  } else if (button.dataset.step) {
    play(index + Number(button.dataset.step));
  } else if (button.id === 'repeat') {
    const audio = $<HTMLAudioElement>('#audio');
    if (!audio) return;
    audio.loop = !audio.loop;
    button.setAttribute('aria-pressed', String(audio.loop));
    button.setAttribute('aria-label', audio.loop ? 'إيقاف التكرار' : 'تفعيل التكرار');
  } else if (button.id === 'expand-player') {
    const expanded = document.body.classList.toggle('player-expanded');
    button.setAttribute('aria-pressed', String(expanded));
    button.setAttribute('aria-label', expanded ? 'تصغير المشغل' : 'تكبير المشغل');
  } else if (button.id === 'only-favs') {
    button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
    filter();
  } else if (button.dataset.fav) {
    const id = button.dataset.fav;
    const current = favs();
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    try {
      localStorage.setItem('favs', JSON.stringify(next));
    } catch {
      button.setAttribute('aria-label', 'تعذّر حفظ المفضلة في هذا المتصفح');
    }
    button.setAttribute('aria-pressed', String(next.includes(id)));
    const label = button.querySelector('span');
    if (label) label.textContent = next.includes(id) ? 'أزيل من المفضلة' : 'أضف للمفضلة';
    filter();
  }
});

document.addEventListener('input', (event) => {
  if ((event.target as Element).matches('#q')) filter();
  if ((event.target as Element).matches('#seek')) {
    const range = event.target as HTMLInputElement;
    const audio = $<HTMLAudioElement>('#audio');
    if (audio && Number.isFinite(audio.duration)) audio.currentTime = (Number(range.value) / 1000) * audio.duration;
  }
});

document.addEventListener('change', (event) => {
  const target = event.target as HTMLSelectElement;
  if (target.id === 'rate') {
    const audio = $<HTMLAudioElement>('#audio');
    if (audio) audio.playbackRate = Number(target.value);
  } else if (target.id === 'riwaya') {
    filter();
  }
});

document.addEventListener('timeupdate', () => {
  const audio = $<HTMLAudioElement>('#audio');
  if (!audio || !Number.isFinite(audio.duration)) return;
  const progress = Math.round((audio.currentTime / audio.duration) * 1000);
  const seek = $<HTMLInputElement>('#seek')!;
  seek.value = String(progress);
  seek.style.setProperty('--seek-progress', `${progress / 10}%`);
  $('#elapsed')!.textContent = formatTime(audio.currentTime);
  $('#duration')!.textContent = formatTime(audio.duration);
  saveTrack(audio.currentTime);
}, true);

document.addEventListener('loadedmetadata', () => {
  const audio = $<HTMLAudioElement>('#audio');
  if (!audio) return;
  if (pendingSeek !== null) {
    audio.currentTime = Math.min(pendingSeek, Number.isFinite(audio.duration) ? audio.duration : pendingSeek);
    pendingSeek = null;
  }
  $('#duration')!.textContent = formatTime(audio.duration);
}, true);

document.addEventListener('play', () => {
  $('#play-pause')?.setAttribute('aria-label', 'إيقاف مؤقت');
  $('#player')?.classList.add('is-playing');
}, true);
document.addEventListener('playing', () => {
  const player = $('#player');
  const track = queue[index];
  if (player) player.setAttribute('aria-busy', 'false');
  if (track) $('#now')!.textContent = track.title;
}, true);
document.addEventListener('waiting', () => {
  const track = queue[index];
  if (!track) return;
  $('#player')?.setAttribute('aria-busy', 'true');
  $('#now')!.textContent = `جار تحميل التلاوة: ${track.title}`;
}, true);
document.addEventListener('pause', () => {
  $('#play-pause')?.setAttribute('aria-label', 'تشغيل');
  $('#player')?.classList.remove('is-playing');
  $('#player')?.setAttribute('aria-busy', 'false');
  const audio = $<HTMLAudioElement>('#audio');
  if (audio) saveTrack(audio.currentTime);
}, true);
document.addEventListener('ended', () => {
  const audio = $<HTMLAudioElement>('#audio');
  if (audio?.loop) return;
  if (index + 1 < queue.length) play(index + 1);
  else {
    try {
      localStorage.removeItem('last-track');
    } catch {
      // The completed track no longer needs a resume point.
    }
    updateResumeCard();
  }
}, true);
document.addEventListener('error', (event) => {
  if ((event.target as Element).id === 'audio') {
    $('#player')?.setAttribute('aria-busy', 'false');
    $('#now')!.textContent = 'تعذّر تحميل التلاوة. تحقق من الاتصال وحاول مجدداً.';
  }
}, true);

document.addEventListener('astro:page-load', () => {
  document.querySelectorAll<HTMLElement>('[data-fav]').forEach((button) => {
    const isFavorite = favs().includes(button.dataset.fav ?? '');
    button.setAttribute('aria-pressed', String(isFavorite));
    const label = button.querySelector('span');
    if (label && isFavorite) label.textContent = 'أزيل من المفضلة';
  });
  updateResumeCard();
  mark();
});
