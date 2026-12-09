"use strict";

const find = (selector) => document.querySelector(selector);
const shelf = find("#shelf");
const chapters = find("#chapters");
const room = find("#room");
const chooser = find("#room-album");
const dock = find("#dock");
const audio = find("#audio");
const seek = find("#seek");
let filter = "Studio album";
let selection = null;
let playRequest = 0;
const icon = (paused) =>
  paused
    ? '<span class="tri" aria-hidden="true"></span>'
    : '<span class="pause" aria-hidden="true"></span>';
const time = (seconds) =>
  Number.isFinite(seconds)
    ? Math.floor(seconds / 60) +
      ":" +
      String(Math.floor(seconds % 60)).padStart(2, "0")
    : "0:00";
const listenObserver = new IntersectionObserver((entries) => {
  for (const entry of entries)
    entry.target.classList.toggle("in-view", entry.isIntersecting);
});
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const motionObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const video = entry.target.querySelector(".album-motion");
    if (!video) continue;
    if (!entry.isIntersecting) video.pause();
  }
}, { rootMargin: "80px 0px", threshold: 0.02 });

function bindAlbumMotion(surface) {
  const video = surface.querySelector(".album-motion");
  if (!video) return;
  const hoverTarget = surface.closest(".card") ?? surface;
  const start = () => {
    if (!prefersReducedMotion.matches) video.play().catch(() => {});
  };
  const stop = () => video.pause();
  hoverTarget.addEventListener("pointerenter", start);
  hoverTarget.addEventListener("pointerleave", stop);
  hoverTarget.addEventListener("focusin", start);
  hoverTarget.addEventListener("focusout", (event) => {
    if (!hoverTarget.contains(event.relatedTarget)) stop();
  });
}

function songRows(album) {
  return album.songs
    .map(
      (
        song,
        index,
      ) => `<button class="song" data-slug="${album.slug}" data-track="${index}" aria-label="Play ${song.title} preview">
    <span class="song-icon">${icon(true)}</span><span>${song.title}</span><small title="Full track length">${time(song.duration / 1000)}</small></button>`,
    )
    .join("");
}

function chapter(album) {
  const sources = album.story.sources
    .map(
      (source) =>
        `<a href="${source.url}" target="_blank" rel="noreferrer">${source.title}</a>`,
    )
    .join(" · ");
  const paragraphs = album.story.paragraphs
    .map((paragraph) => `<p>${paragraph}</p>`)
    .join("");
  return `<section class="chapter album-${album.slug}" id="${album.slug}" style="--tone:${album.color}" aria-labelledby="title-${album.slug}">
    <div class="chapter-inner">
      <div class="chapter-art-column"><figure class="album-plate">
        <div class="chapter-visual sleeve-surface"><video class="album-motion" muted loop playsinline preload="none" aria-hidden="true"><source src="assets/album-motion.mp4" type="video/mp4"></video><img src="${album.cover}" alt="${album.title} cover, ${album.coverEdition}" width="600" height="600" loading="lazy"></div>
        <figcaption><span>${album.coverEdition}</span><a href="${album.artworkReference}" target="_blank" rel="noreferrer">Artwork source</a></figcaption>
      </figure>
      <div class="track-header meta">On the turntable <span>3 previews</span></div>${songRows(album)}
      <div class="chapter-links"><a class="album-link" href="${album.appleUrl}" target="_blank" rel="noreferrer">Full album on Apple Music ↗</a></div>
      <small class="credit">${album.credit}</small></div>
      <article class="album-story"><div class="eyebrow"><span class="rule"></span>${album.kind} / ${album.year}</div>
        <h2 id="title-${album.slug}">${album.title}</h2><h3>${album.story.headline}</h3>
        <div class="story-body">${paragraphs}</div>
        <aside class="listening-note"><h4>Listening notes</h4><p>${album.description}</p></aside>
        <details class="source-note"><summary>Story sources</summary><div>${sources}</div></details>
        <a class="album-link back-index" href="#archive">Back to the records</a>
      </article>
    </div></section>`;
}

function updateShelfControls() {
  find("#back").disabled = shelf.scrollLeft < 2;
  find("#forward").disabled =
    shelf.scrollLeft + shelf.clientWidth >= shelf.scrollWidth - 2;
}

function showCollection(kind) {
  filter = kind;
  const records = albums.filter((album) => album.kind === filter);
  document.querySelectorAll("[data-filter]").forEach((button) => {
    const active = button.dataset.filter === filter;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", active);
  });
  find("#count").textContent = records.length + " RELEASES";
  shelf.innerHTML = records
    .map(
      (album) =>
        `<a class="card album-${album.slug}" href="#${album.slug}" style="--tone:${album.color}" aria-label="Read the story of ${album.title}, ${album.year}">
          <div class="card-art sleeve-surface"><video class="album-motion" muted loop playsinline preload="none" aria-hidden="true"><source src="assets/album-motion.mp4" type="video/mp4"></video><span class="vinyl" aria-hidden="true"></span><img src="${album.cover}" alt="" width="600" height="600" decoding="async"><span class="card-tab" aria-hidden="true">Read story</span></div>
          <div class="card-label"><strong>${album.title}</strong><span class="meta">${album.year}</span></div></a>`,
    )
    .join("");
  shelf.scrollLeft = 0;
  listenObserver.disconnect();
  motionObserver.disconnect();
  chapters.innerHTML = records.map(chapter).join("");
  document.querySelectorAll(".sleeve-surface").forEach((surface) => {
    motionObserver.observe(surface);
    bindAlbumMotion(surface);
  });
  chapters
    .querySelectorAll(".chapter")
    .forEach((section) => listenObserver.observe(section));
  updateShelfControls();
  updatePlaying();
}

function scrollShelf(direction) {
  const card = shelf.firstElementChild;
  if (!card) return;
  const width = card.offsetWidth + parseFloat(getComputedStyle(shelf).gap);
  const visible = Math.max(1, Math.floor((shelf.clientWidth + 1) / width));
  shelf.scrollBy({
    left: direction * visible * width,
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
}

function updatePlaying() {
  const paused = audio.paused;
  find("#play").innerHTML = icon(paused);
  find("#play").setAttribute(
    "aria-label",
    paused ? "Play preview" : "Pause preview",
  );
  document.querySelectorAll(".song").forEach((button) => {
    const active =
      !paused &&
      selection?.album.slug === button.dataset.slug &&
      selection.index === Number(button.dataset.track);
    button.classList.toggle("playing", active);
    button.firstElementChild.innerHTML = icon(!active);
    button.setAttribute(
      "aria-label",
      (active ? "Pause " : "Play ") +
        button.children[1].textContent +
        " preview",
    );
  });
}

function playSong(album, index) {
  const song = album.songs[index];
  const same = selection?.album === album && selection.index === index;
  dock.hidden = false;
  document.body.classList.add("docked");
  find("#audio-status").textContent = "";
  if (same && !audio.paused) {
    ++playRequest;
    audio.pause();
    return;
  }
  if (!same || audio.error) {
    audio.src = song.preview;
    selection = { album, index };
    seek.value = 0;
    seek.disabled = true;
    find("#elapsed").textContent = "0:00";
  }
  if (audio.ended) audio.currentTime = 0;
  find("#dock-cover").src = album.cover;
  find("#dock-title").textContent = song.title;
  find("#dock-album").textContent = album.title + " · Preview";
  find("#full-track").href = song.url;
  const request = ++playRequest;
  audio.play().catch((error) => {
    if (request === playRequest && error.name !== "AbortError") {
      find("#audio-status").textContent =
        "Preview unavailable. Open this track on Apple Music.";
      updatePlaying();
    }
  });
}

function stepTrack(direction) {
  if (!selection) return;
  const { album, index } = selection;
  const allSongs = albums.flatMap((record) =>
    record.songs.map((_, i) => ({ album: record, index: i })),
  );
  const current = allSongs.findIndex(
    (item) => item.album === album && item.index === index,
  );
  const next =
    allSongs[(current + direction + allSongs.length) % allSongs.length];
  playSong(next.album, next.index);
}

function roomTracks() {
  const album = albums.find((record) => record.slug === chooser.value);
  find("#room-summary").innerHTML = `<img src="${album.cover}" alt="${album.title} cover" width="96" height="96"><div><span class="meta">${album.kind} · ${album.year}</span><strong>${album.title}</strong><small>${album.songs.length} song previews</small></div>`;
  find("#room-tracks").innerHTML =
    `<div class="room-list-head"><span class="eyebrow"><span class="rule"></span>ON THE TURNTABLE</span><span class="meta">${String(album.songs.length).padStart(2, "0")} TRACKS</span></div>` +
    songRows(album) +
    `<a class="external" href="${album.appleUrl}" target="_blank" rel="noreferrer">Full album on Apple Music ↗</a>`;
  updatePlaying();
}

chooser.replaceChildren(
  ...albums.map(
    (album) => new Option(album.year + "  |  " + album.title, album.slug),
  ),
);
chooser.addEventListener("change", roomTracks);
document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.matches(".song")) {
    if (room.open) room.close();
    playSong(
      albums.find((album) => album.slug === button.dataset.slug),
      Number(button.dataset.track),
    );
  } else if (button.matches("[data-filter]")) {
    if (location.hash !== "#archive")
      history.replaceState(null, "", "#archive");
    showCollection(button.dataset.filter);
  } else if (button.matches("[data-room]")) {
    chooser.value = selection?.album.slug ?? albums[0].slug;
    roomTracks();
    room.showModal();
  } else if (button.matches("[data-about]")) {
    find("#about").showModal();
  } else if (button.matches(".close")) {
    button.closest("dialog").close();
  }
});
find("#back").onclick = () => scrollShelf(-1);
find("#forward").onclick = () => scrollShelf(1);
shelf.addEventListener("scroll", updateShelfControls, { passive: true });
new ResizeObserver(updateShelfControls).observe(shelf);
find("#start").onclick = () => playSong(albums[0], 0);
find("#play").onclick = () =>
  selection && playSong(selection.album, selection.index);
find("#previous-song").onclick = () => stepTrack(-1);
find("#next-song").onclick = () => stepTrack(1);
find("#stop").onclick = () => {
  ++playRequest;
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
  selection = null;
  dock.hidden = true;
  document.body.classList.remove("docked");
  find("#audio-status").textContent = "";
  updatePlaying();
  find("[data-room]").focus({ preventScroll: true });
};
for (const event of ["play", "pause", "ended"])
  audio.addEventListener(event, updatePlaying);
audio.addEventListener("loadedmetadata", () => {
  seek.disabled = !(audio.duration > 0);
});
audio.addEventListener("timeupdate", () => {
  if (audio.duration > 0)
    seek.value = (audio.currentTime / audio.duration) * 100;
  find("#elapsed").textContent = time(audio.currentTime);
});
audio.addEventListener("error", () => {
  if (selection)
    find("#audio-status").textContent =
      "Preview unavailable. Open this track on Apple Music.";
});
seek.addEventListener("input", () => {
  if (audio.duration > 0)
    audio.currentTime = (seek.value / 100) * audio.duration;
});

function followHash() {
  const album = albums.find((record) => "#" + record.slug === location.hash);
  if (album && album.kind !== filter) showCollection(album.kind);
  if (album) document.getElementById(album.slug).scrollIntoView();
}
const initial = albums.find((album) => "#" + album.slug === location.hash);
showCollection(initial?.kind ?? filter);
if (initial) requestAnimationFrame(followHash);
window.addEventListener("hashchange", followHash);
