const $ = (q) => document.querySelector(q);
let saved = new Set(),
  tab = "all",
  timer;
const bookmark =
  '<svg viewBox="0 0 24 24"><path d="M5 3h14v18l-7-5-7 5Z"/></svg>';
const share = $("[data-share]").innerHTML.split("</svg>")[0] + "</svg>";
try {
  saved = new Set(JSON.parse(localStorage.getItem("mcc-games") || "[]"));
} catch {}
function notify(s) {
  $("#toast").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 2500);
}
async function send(url, title) {
  try {
    if (navigator.share) {
      await navigator.share({ title, url });
      return;
    }
    await navigator.clipboard.writeText(url);
    notify("Link copied");
  } catch (e) {
    if (e.name !== "AbortError") prompt("Copy this link", url);
  }
}
function card(g) {
  const {
    id,
    video,
    title,
    game,
    host,
    map,
    mode,
    category,
    note,
    count,
    desc,
  } = g;
  return `<article id="${id}">
<div class="media">${video ? `<button class="watch" data-play="${id}" aria-label="Play ${title} ${note || "gameplay"}"><img loading="lazy" src="https://i.ytimg.com/vi/${video}/hqdefault.jpg" alt=""><span class="play">▶</span>${note ? "<em>" + note + "</em>" : ""}</button>` : '<a class="watch" href="https://www.youtube.com/results?search_query=Halo+3+Foundry+Sniper+Pit+Ricochet+custom+game">Search YouTube ↗</a>'}
<span class="badge">Halo ${game}</span><button class="save" data-save="${id}" aria-label="Bookmark ${title}" aria-pressed="${saved.has(id)}">${bookmark}</button></div>
<div class="body"><div class="meta">${category}${$("#sort").value === "popular" ? " · " + (count ? count.toLocaleString("en-US") + " users" : "Unranked") : ""}</div>
<div class="bar"><h3>${title}</h3><button data-share="${id}" aria-label="Share ${title}">${share}</button></div>
<p>${desc}</p>
<dl><dt>Gamertag</dt><dd><a href="https://halocache.com/user/${hosts[host]}/fileshare" target="_blank" rel="noopener">${host} ↗</a></dd>
<dt>Map</dt><dd>${map}</dd><dt>Mode</dt><dd>${mode}</dd></dl>
</div></article>`;
}
function render() {
  const q = $("#query").value.toLowerCase().trim(),
    cat = $("#category").value,
    sort = $("#sort").value;
  let visible = games.filter(
    (g) =>
      (tab === "all" ||
        tab === g.game ||
        (tab === "saved" && saved.has(g.id))) &&
      (!cat || cat === g.category) &&
      [g.title, g.host, g.map, g.mode, g.desc, "Halo " + g.game, g.category]
        .join(" ")
        .toLowerCase()
        .includes(q),
  );
  if (sort === "popular") visible.sort((a, b) => b.count - a.count);
  if (sort === "name") visible.sort((a, b) => a.title.localeCompare(b.title));
  $("#info").hidden = sort !== "popular";
  $("small").textContent = visible.length;
  document
    .querySelectorAll("[data-tab]")
    .forEach((b) => b.setAttribute("aria-pressed", b.dataset.tab === tab));
  $("#cards").innerHTML =
    visible.map(card).join("") ||
    `<div class="empty">${tab === "saved" && !saved.size ? "Bookmark games to keep them here on this device." : "No games match these filters."} <button data-reset>Show all games</button></div>`;
}
function reset() {
  tab = "all";
  $("#query").value = $("#category").value = "";
  $("#sort").value = "picks";
  render();
}
for (let sel of ["#query", "#category", "#sort"]) $(sel).oninput = render;
const player = $("#player");
player.onclose = () => $("#screen").replaceChildren();
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (e.target === player || b?.id === "close") player.close();
  if (!b) return;
  const d = b.dataset;
  if (d.tab) {
    tab = d.tab;
    render();
  }
  if ("reset" in d) reset();
  if (d.save) {
    if (saved.has(d.save)) saved.delete(d.save);
    else saved.add(d.save);
    try {
      localStorage.setItem("mcc-games", JSON.stringify([...saved]));
      notify(
        saved.has(d.save) ? "Saved on this device" : "Removed from saved games",
      );
    } catch {
      notify("Bookmarks available for this session only");
    }
    if (tab === "saved") render();
    else b.setAttribute("aria-pressed", saved.has(d.save));
  }
  if ("share" in d)
    send(
      location.href.split("#")[0] + (d.share ? "#" + d.share : ""),
      games.find((g) => g.id === d.share)?.title || document.title,
    );
  if (d.play) {
    const g = games.find((x) => x.id === d.play);
    $("#player h3").textContent = g.title + (g.note ? " · " + g.note : "");
    $("#player a").href = "https://www.youtube.com/watch?v=" + g.video;
    $("#screen").innerHTML =
      `<iframe title="${g.title}" src="https://www.youtube-nocookie.com/embed/${g.video}?autoplay=1&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    player.showModal();
  }
});
function deep() {
  let id = location.hash.slice(1);
  if (games.some((g) => g.id === id)) {
    if (!document.getElementById(id)) reset();
    document.getElementById(id).scrollIntoView({ block: "center" });
  }
}
render();
deep();
window.onhashchange = deep;
