const sites = [0, 1, 2, 3, 4, 6].map((i) => pools[i]);
let fishID = 0,
  siteID = 0,
  example = false,
  visits = [],
  photo = false;
try {
  visits = JSON.parse(localStorage.getItem("2pVisits") || "[]");
} catch {}
const code = (i) => "T0" + (i + 1);
function plate() {
  if (fishID >= 4) return speciesCard();
  const [name, latin] = species[fishID],
    [ink, fin] = [
      ["#325d64", "#cf6845"],
      ["#26424c", "#546b6b"],
      ["#876332", "#c98a38"],
      ["#47684f", "#b4674a"],
    ][fishID],
    t = fishID === 3,
    deep = fishID === 1 || t;
  let scales = "",
    rays = "",
    stripes = "";
  for (let r = 0; r < 15; r++)
    for (let j = 0; j < 27; j++) {
      let x = 110 + j * 10 + (r % 2) * 5,
        y = 20 + r * 8;
      scales +=
        '<path d="M' +
        x +
        " " +
        y +
        'q-12 5 0 10" fill="none" stroke="' +
        ink +
        '" stroke-opacity=".43" stroke-width=".85"/>';
    }
  for (let i = 0; i < 18; i++)
    rays +=
      '<path d="M313 84L' +
      (389 - i) +
      " " +
      (30 + i * 6) +
      '" stroke="' +
      ink +
      '" stroke-width=".8" fill="none"/>';
  if (t)
    for (let i = 0; i < 8; i++)
      stripes +=
        '<path d="M' +
        (112 + i * 26) +
        ' 28l10 91 8-88" fill="#112d2c" opacity=".23"/>';
  const body =
    "M28 84Q42 60 84 51C158 " +
    (deep ? -3 : 18) +
    " 231 " +
    (deep ? 34 : 42) +
    " 317 73L316 95Q224 " +
    (deep ? 165 : 144) +
    " 92 121Q46 115 28 91Z";
  return (
    '<svg class="plate" role="img" aria-label="' +
    name +
    ' illustration" viewBox="0 0 410 170"><defs><linearGradient id="skin" x2="0" y2="1"><stop stop-color="' +
    ink +
    '"/><stop offset=".48" stop-color="' +
    (fishID === 2 ? "#dcad66" : "#aec2b1") +
    '"/><stop offset=".88" stop-color="#fbf1d4"/><stop offset="1" stop-color="#afa887"/></linearGradient><clipPath id="body"><path d="' +
    body +
    '"/></clipPath><clipPath id="tail"><path d="M294 72Q341 74 389 32L' +
    (t ? "396 86" : "361 86") +
    ' 388 139Q335 96 294 95Z"/></clipPath></defs><g stroke="' +
    ink +
    '" stroke-linejoin="round" fill="' +
    fin +
    '"><g class="tail" clip-path="url(#tail)"><rect x="290" y="20" width="120" height="135"/>' +
    rays +
    '</g><path d="M121 47L' +
    (t
      ? "118 22 130 30 135 17 147 27 155 13 163 23 177 12 184 23 194 14 205 25 231 17 276 60"
      : "164 9 216 47") +
    'Z" fill="' +
    ink +
    '"/><path d="M144 108q12 38 53 39l-19-33M222 116l51 16-17-34"/><path d="' +
    body +
    '" fill="url(#skin)"/><g clip-path="url(#body)">' +
    scales +
    stripes +
    '<path d="M92 87Q216 68 337 89" stroke-dasharray="2 4" fill="none"/></g><path d="M93 50q28 43-3 67M82 62q19 18 6 39M28 87l26 4" fill="none"/><circle cx="64" cy="74" r="10" fill="#eacf8d"/><circle cx="64" cy="74" r="6" fill="#112926"/><circle cx="62" cy="71" r="2" fill="white"/><path d="M102 93Q132 90 160 119Q113 119 102 93Z"/><path d="M106 96l44 20M110 101l27 12" fill="none"/>' +
    (fishID === 2 ? '<path d="M42 90q0 30-22 28" fill="none"/>' : "") +
    "</g></svg>"
  );
}
document.getElementById("newstyle").textContent = `
:root{--deep:#0c252b;--paper:#f7f5eb;--acid:#deff85}
body{background:var(--paper);--ink:var(--deep);--lime:var(--acid);--sea:#08695d}
header{height:68px;padding:0 3vw}nav button{height:68px}nav button.active{box-shadow:inset 0 -3px;color:var(--acid)}
h1{letter-spacing:-1px}.desk{display:grid;grid-template-columns:clamp(350px,31vw,490px) minmax(0,1fr);min-height:calc(100svh - 68px)}
.book{padding:26px clamp(19px,2.35vw,42px);background:var(--paper);display:flex;flex-direction:column;justify-content:center}
.kicker{font:600 11px/1.5 Consolas,monospace;color:#45625b;letter-spacing:1.6px;text-transform:uppercase}
.book select{width:100%;font:normal clamp(34px,3.6vw,53px)/1.2 Georgia;letter-spacing:-1.7px;border:0;padding:0 24px 0 0;appearance:none;background:none}
.picker{position:relative;margin:7px 0 0}.picker:after{content:'⌄';position:absolute;right:3px;top:12%;font-size:25px;pointer-events:none}
.plate{width:100%;max-height:168px;margin:0 auto;animation:glide .65s ease-out;filter:drop-shadow(0 9px 6px #29392118)}
.plate .tail{transform-origin:310px 84px;animation:tail 3s ease-in-out infinite alternate}
@keyframes tail{to{transform:skewY(4deg) scaleX(.93)}}@keyframes glide{from{opacity:0;transform:translateX(18px)}}
.book em{font:italic 17px Georgia;color:#627369}.book .seg{margin:14px 0 10px;background:#e5e9dd}
.site{border:none;border-radius:0;display:grid;align-items:center;text-align:left;grid-template-columns:44px 1fr auto;gap:12px;padding:9px 8px;border-top:1px solid #d6dbce;font-weight:500}
.site[aria-pressed=true]{background:#e3ebd9;box-shadow:inset 3px 0 #11665e}
.site strong{font-family:Consolas,monospace}.site small{font-size:12px}.site i{display:block;height:3px;background:#d0dbcc;margin-top:4px}.site b{display:block;height:100%;background:#137569}
.sea{position:relative;isolation:isolate;background:#0c3039;overflow:hidden;display:grid;place-items:center;min-height:660px;color:white}
.mapbox{width:min(100%,max(655px,98vh));aspect-ratio:1.2;position:relative;align-self:center;margin-bottom:76px}
.mapbox>svg,.mapbox>img{position:absolute;width:100%;height:100%;inset:0}
.mapbox>img{opacity:.75;object-fit:fill}.mapbox>svg{overflow:visible}
.sea:before{content:"";position:absolute;inset:0;background-image:linear-gradient(90deg,#9ab9bf12 1px,transparent 1px),linear-gradient(#9ab9bf12 1px,transparent 1px);background-size:55px 55px}
.mark{position:absolute;transform:translate(-50%,-50%);border:1px solid #ffffffa1;border-radius:30px;background:#10343a;color:white;padding:7px 11px;font:600 13px Consolas,monospace;box-shadow:0 3px 12px #02252c55}
.mark[aria-pressed=true]{background:var(--acid);color:#18372f;border-color:var(--acid);animation:ping 2s infinite}
@keyframes ping{0%{box-shadow:0 0 0 0 #dcff8580}100%{box-shadow:0 0 0 17px #dcff8500}}
.maphead{position:absolute;left:4%;top:4%;right:4%;z-index:2;pointer-events:none;text-shadow:0 1px 5px #001e26}.maphead button{pointer-events:auto;background:#0c252bc9;color:white;border-color:#64888a}.maphead h1{font-size:clamp(26px,3vw,48px)}.sea .kicker{color:#b9dbd5}
.reading{position:absolute;bottom:4%;left:4%;right:4%;background:#09262df5;border:1px solid #67848788;box-shadow:0 14px 35px #001a2222;padding:20px 24px;border-radius:12px;animation:glide .35s}
.reading h2{font:30px Georgia}.reading p{color:#b9d0cb;margin-top:6px}.reading .primary{background:var(--acid);color:#12382f}.reading .row{flex-wrap:wrap}.reading strong{font:31px Georgia;color:var(--acid)}
.reading button:hover{background:white;color:#0c3334}.readout{padding-top:14px;margin-top:15px;border-top:1px solid #ffffff26}
.demo{color:#f6cd91}.surveyForm{display:grid;gap:14px}.surveyForm select,.surveyForm input{width:100%;background:white;border:1px solid #c7d2cb;padding:10px;color:#173730}.surveyForm label{display:block}
.book .tools{gap:4px;margin-top:14px;flex-wrap:wrap}.tools button{font-size:12px;padding:8px}
#page{animation:glide .35s}.stage{background-color:#0c3039}aside{background:var(--paper)}
@media(max-width:950px){.reading{padding:14px}.reading h2,.reading strong{font-size:23px}.mapbox{margin-bottom:135px}.desk{grid-template-columns:320px 1fr}}
@media(max-width:760px){.desk{display:flex;flex-direction:column}.book{padding:18px;display:grid;grid-template-columns:1fr 1fr;gap:0 8px}.book>*{grid-column:1/-1}.book .picker,.book em,.book>.kicker{grid-column:1}.book select{font-size:26px}.plate{grid-column:2;grid-row:1/4}.book .site{grid-column:auto;grid-template-columns:35px 1fr;gap:5px;padding:8px 4px}.site small{display:none}.site strong{font-size:12px}.sea{min-height:0;display:flex;flex-direction:column;padding:18px 12px;gap:14px}.maphead,.reading{position:relative;inset:auto;width:100%}.mapbox{margin:0;width:100%}.mark{font-size:11px;padding:6px}.reading button{font-size:12px;padding:8px}header,nav button{height:56px}header{padding:0 7px}header button{padding:5px;font-size:12px}.brand svg{display:none}nav{gap:0}.brand small{display:none}}
@media(max-width:380px){header button{font-size:11px;padding:4px}.book select{font-size:22px}.brand{font-size:17px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;

function survey(i) {
  let a = visits.filter((v) => v.site === i && v.fish === fishID),
    n = a.length,
    k = a.filter((v) => v.seen).length;
  if (example) {
    n = [18, 24, 16, 20, 22, 14][i];
    k = [
      [13, 11, 6, 15, 8, 4],
      [4, 15, 5, 7, 12, 10],
      [5, 9, 13, 6, 14, 7],
      [8, 6, 7, 12, 9, 11],
    ][fishID % 4][i];
  }
  if (!n) return { n: 0, pct: "No surveys", score: -1 };
  let p = k / n,
    z = 1.96,
    d = 1 + (z * z) / n,
    m = (p + (z * z) / (2 * n)) / d,
    r = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return {
    n,
    k,
    score: p,
    pct: (100 * p).toFixed(1) + "%",
    interval: Math.round(100 * (m - r)) + "–" + Math.round(100 * (m + r)) + "%",
  };
}
function switchFish(n) {
  fishID = +n;
  siteID = best();
  explore();
}
function best() {
  return sites
    .map((_, i) => i)
    .sort((a, b) => survey(b).score - survey(a).score)[0];
}
function switchMode(mode) {
  example = !!mode;
  siteID = best();
  explore();
}
function chooseSite(i) {
  siteID = i;
  document
    .querySelectorAll("[data-site]")
    .forEach((el) => el.setAttribute("aria-pressed", +el.dataset.site === i));
  $("detail").innerHTML = detail();
}
function detail() {
  const i = siteID,
    s = sites[i],
    r = survey(i);
  return (
    '<div class="row"><div><div class="kicker">' +
    code(i) +
    " · " +
    s.lat.toFixed(4) +
    "° N &nbsp; " +
    s.lon.toFixed(4) +
    "° E</div><h2>" +
    s.ha.toFixed(2) +
    ' ha of mapped water</h2></div><button onclick="inspectSite()">View in atlas ↗</button></div><div class="row readout"><div><div class="kicker">' +
    (example ? '<span class="demo">SIMULATED · </span>' : "") +
    species[fishID][0] +
    " detection rate</div><strong>" +
    r.pct +
    "</strong><p>" +
    (r.n
      ? r.k + " of " + r.n + " visits · 95% Wilson interval " + r.interval
      : "Record sightings and non-detections to estimate a rate.") +
    "</p></div>" +
    (example
      ? '<button onclick="switchMode(0)">Leave demo</button>'
      : '<button class="primary" onclick="addVisit()">+ Record visit</button>') +
    "</div>"
  );
}
function inspectSite() {
  let s = sites[siteID];
  date = 1;
  layer = 0;
  cut = 0;
  pin = [s.x, s.y, 1];
  zoom = 1;
  go(0);
  $("note").value = code(siteID);
  window.scrollTo(0, 0);
}
function explore() {
  const ranked = sites
    .map((_, i) => i)
    .sort(
      (a, b) => survey(b).score - survey(a).score || sites[b].ha - sites[a].ha,
    );
  const paths = pools.map((s) => '<path d="' + s.path + '"/>').join("");
  $("page").innerHTML =
    '<div class="desk"><div class="book"><div class="kicker">FishBase · 36,132 species</div>' +
    picker() +
    plate() +
    seg(["Field surveys", "Demo data"], +example, "switchMode") +
    '<p style="margin-bottom:14px">' +
    (example
      ? "<b>Simulated visits only.</b> These percentages are fictional."
      : "Compare sightings per visit, not the probability that a fish lives here.") +
    "</p>" +
    ranked
      .map((i) => {
        let r = survey(i);
        return (
          '<button class="site" data-site="' +
          i +
          '" aria-pressed="' +
          (i === siteID) +
          '" onclick="chooseSite(' +
          i +
          ')"><strong>' +
          code(i) +
          "</strong><span>" +
          r.pct +
          (r.n ? '<i><b style="width:' + r.pct + '"></b></i>' : "") +
          "</span><small>" +
          (r.n
            ? r.k + " / " + r.n + " visits"
            : sites[i].ha.toFixed(2) + " ha") +
          "</small></button>"
        );
      })
      .join("") +
    '<div class="row tools"><button onclick="go(1)">Fish detector ↗</button><button onclick="manage()">Survey records</button><button onclick="siteExport()">GeoJSON ↓</button></div></div>' +
    '<div class="sea"><div class="row maphead"><div><div class="kicker">25 MAR 2025 · SENTINEL‑2</div><h1>Tirupati East</h1></div><button onclick="photo=!photo;explore()">' +
    (photo ? "Site map" : "Satellite") +
    ' ⇄</button></div><div class="mapbox">' +
    (photo
      ? '<img alt="Satellite scene" src="data:image/jpeg;base64,' +
        S[1].image +
        '">'
      : "") +
    '<svg viewBox="0 0 768 640" aria-hidden="true"><defs><g id="patches">' +
    paths +
    "</g></defs>" +
    (photo
      ? ""
      : Array.from(
          { length: 13 },
          (_, j) =>
            '<use href="#patches" fill="none" stroke="#25535b" stroke-linejoin="round" stroke-width="' +
            (226 - j * 18) +
            '"/><use href="#patches" stroke="#0c3039" fill="none" stroke-linejoin="round" stroke-width="' +
            (224 - j * 18) +
            '"/>',
        ).join("")) +
    '<use href="#patches" fill="#4ec1ba" fill-opacity="' +
    (photo ? 0.4 : 0.85) +
    '" stroke="#98f0dc" stroke-width="1.4"/></svg>' +
    sites
      .map(
        (s, i) =>
          '<button class="mark" data-site="' +
          i +
          '" style="left:' +
          s.x / 7.68 +
          "%;top:" +
          s.y / 6.4 +
          '%" aria-pressed="' +
          (i === siteID) +
          '" onclick="chooseSite(' +
          i +
          ')">' +
          code(i) +
          "</button>",
      )
      .join("") +
    '</div><div id="detail" class="reading">' +
    detail() +
    "</div></div></div>";
}
function siteExport() {
  const features = sites.map((s, i) => {
    const r = survey(i);
    return {
      type: "Feature",
      geometry: { type: "Point", coordinates: [s.lon, s.lat] },
      properties: {
        site: code(i),
        date: "2025-03-25",
        ha: s.ha,
        species: species[fishID][0],
        scientific: species[fishID][1],
        fishbase_id: species[fishID][2],
        simulated: example,
        visits: r.n,
        seen: r.k ?? null,
        rate: r.n ? r.score : null,
      },
    };
  });
  saveFile(
    (example ? "DEMO-" : "") + "2P-" + species[fishID][0] + ".geojson",
    JSON.stringify({ type: "FeatureCollection", features }),
    "application/geo+json",
  );
}
function popup(body) {
  $("pop")?.remove();
  let d = document.createElement("dialog");
  d.id = "pop";
  document.body.append(d);
  d.innerHTML = body;
  d.showModal();
}
function today() {
  let now = new Date();
  return new Date(now - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
function addVisit() {
  if (example) return;
  popup(
    '<form class="surveyForm" onsubmit="event.preventDefault();submitVisit()"><h1>' +
      species[fishID][0] +
      " · " +
      code(siteID) +
      '</h1><p>One targeted survey per day. Use the same observation method and effort across visits. Skip uncertain identifications.</p><label>Visit date<input required type="date" id="day" value="' +
      today() +
      '" max="' +
      today() +
      '"></label><label>Observer result<select required id="seen"><option value="">Choose result</option><option value="1">Species confirmed</option><option value="0">Searched, not detected</option></select></label><div id="err" role="alert"></div><div class="row"><button type="button" onclick="$(\'pop\').close()">Cancel</button><button class="primary">Save visit</button></div></form>',
  );
}
function submitVisit() {
  const day = $("day").value;
  if (
    visits.some((v) => v.site === siteID && v.fish === fishID && v.day === day)
  )
    return ($("err").textContent =
      "Already recorded. Remove the old visit in Survey records to replace it.");
  visits.push({
    day,
    site: siteID,
    fish: fishID,
    seen: $("seen").value === "1",
  });
  storeVisits();
  $("pop").close();
  explore();
}
function storeVisits() {
  try {
    localStorage.setItem("2pVisits", JSON.stringify(visits));
  } catch {
    toast("Session only. Export before closing.");
  }
}
function manage() {
  popup(
    '<div class="row"><h2>Field surveys · ' +
      visits.length +
      '</h2><button onclick="$(\'pop\').close()">Close</button></div><p>These records stay in this browser. Demo visits are excluded.</p><button onclick="downloadVisits()">Export CSV ↓</button><p>Import field CSV with columns date,site,species,detected. Use YYYY-MM-DD, T01–T06, the scientific name and 1 or 0.</p><input aria-label="Import visits" type="file" accept=".csv" onchange="loadVisits(this.files[0])"><p id="loadError" role="alert"></p>' +
      visits
        .map(
          (v, i) =>
            '<section><div class="row">' +
            esc(v.day) +
            " · " +
            code(v.site) +
            " · " +
            species[v.fish][0] +
            " · " +
            (v.seen ? "Seen" : "Not detected") +
            '<button onclick="erase(' +
            i +
            ')">Remove</button></div></section>',
        )
        .join(""),
  );
}
function erase(i) {
  if (confirm("Delete this visit?")) {
    visits.splice(i, 1);
    storeVisits();
    explore();
    manage();
  }
}
function downloadVisits() {
  saveFile(
    "2P-surveys.csv",
    [
      "date,site,species,detected",
      ...visits.map((v) =>
        [v.day, code(v.site), species[v.fish][1], +v.seen].join(","),
      ),
    ].join("\r\n"),
    "text/csv",
  );
}

async function loadVisits(file) {
  if (!file) return;
  try {
    if (file.size > 1000000) throw Error("Maximum file size is 1 MB.");
    let [header, ...lines] = (await file.text()).trim().split(/\r?\n/);
    if (header.trim() !== "date,site,species,detected")
      throw Error("Use the exported CSV header and column order.");
    let merged = visits.slice(),
      keys = new Map(
        merged.map((v) => [[v.day, v.site, v.fish].join(), v.seen]),
      );
    for (let [i, line] of lines.entries()) {
      let fields = line.split(",").map((v) => v.trim()),
        [day, id, name, value] = fields;
      let site = sites.findIndex((_, j) => code(j) === id),
        fish = resolveFish(name);
      if (
        fields.length !== 4 ||
        site < 0 ||
        fish < 0 ||
        !/^\d{4}-\d\d-\d\d$/.test(day) ||
        !Number.isFinite(Date.parse(day)) ||
        new Date(day).toISOString().slice(0, 10) !== day ||
        day > today() ||
        !["0", "1"].includes(value)
      )
        throw Error("Invalid entry on line " + (i + 2));
      let key = [day, site, fish].join(),
        seen = value === "1";
      if (keys.has(key)) {
        if (keys.get(key) !== seen)
          throw Error("Conflicting record on line " + (i + 2));
        continue;
      }
      keys.set(key, seen);
      merged.push({ day, site, fish, seen });
    }
    if (
      !confirm(
        "Merge " +
          (merged.length - visits.length) +
          " field visits? Only import actual observations.",
      )
    )
      return;
    visits = merged;
    storeVisits();
    $("pop").close();
    switchMode(0);
  } catch (e) {
    $("loadError").textContent = e.message;
  }
}

const byLatin = new Map(species.map((r, i) => [r[1].toLowerCase(), i]));
const searchable = species.map(([a, b, id, f], i) =>
  [a, b, id, f, i === 0 ? "roho labeo" : i === 1 ? "catla catla" : ""]
    .join(" ")
    .toLowerCase(),
);
function resolveFish(name) {
  const key = name.toLowerCase();
  if (byLatin.has(key)) return byLatin.get(key);
  if (key === "catla catla") return 1;
  const matches = species.flatMap((r, i) =>
    r[0].toLowerCase() === key ? [i] : [],
  );
  return matches.length === 1 ? matches[0] : -1;
}
function picker() {
  const [a, b] = species[fishID];
  return (
    '<button id="species" onclick="browse()" aria-label="Search fish catalogue"><span>' +
    a +
    "</span><b>⌕</b></button><em>" +
    b +
    "</em>"
  );
}
function speciesCard() {
  let [a, b, id, f, env, ind] = species[fishID];
  return (
    '<div class="taxon"><div class="kicker">' +
    (f || "FishBase") +
    " · #" +
    id +
    "</div><b>" +
    (["Freshwater", "Brackish", "Marine"]
      .filter((_, j) => env.includes("FBS"[j]))
      .join(" / ") || "Habitat unspecified") +
    "</b><small>" +
    (ind === 2
      ? "India · freshwater record"
      : ind
        ? "India · country record"
        : "No confirmed India entry in filter") +
    '</small><a target="_blank" rel="noopener" href="https://www.fishbase.se/summary/' +
    id +
    '">FishBase profile ↗</a></div>'
  );
}
let filter = 0,
  query = "",
  limit = 50;
function browse() {
  popup(
    '<div class="row"><h2>Fish catalogue</h2><button onclick="$(\'pop\').close()">Close</button></div><div class="searcher"><input type="search" id="q" aria-label="Search species" placeholder="Common name, scientific name, family or ID"><select id="filter" aria-label="Filter species"><option>Worldwide</option><option>India · freshwater</option><option>India · all</option><option>Freshwater</option><option>Marine</option><option>Brackish</option></select></div><div id="hits" class="kicker"></div><div id="results"></div><small>FishBase v25.04 · Country records do not establish local presence.</small>',
  );
  $("q").value = query;
  $("filter").selectedIndex = filter;
  $("q").oninput = $("filter").onchange = () => {
    limit = 50;
    query = $("q").value;
    filter = $("filter").selectedIndex;
    results();
  };
  results();
  $("q").focus();
  $("q").select();
}
function results(more = false) {
  const words = query.trim().toLowerCase().split(/\s+/);
  let ids = [];
  for (let i = 0; i < species.length; i++) {
    const r = species[i];
    if (
      (filter === 1 && r[5] !== 2) ||
      (filter === 2 && !r[5]) ||
      (filter >= 3 && !r[4].includes("FSB"[filter - 3]))
    )
      continue;
    if (words.every((w) => searchable[i].includes(w))) ids.push(i);
  }
  $("hits").textContent = ids.length.toLocaleString("en-US") + " matches";
  let old = $("results").scrollTop;
  $("results").innerHTML =
    ids
      .slice(0, limit)
      .map(
        (i) =>
          "<button onclick=\"$('pop').close();switchFish(" +
          i +
          ')"><span>' +
          species[i][0] +
          "<small>" +
          species[i][1] +
          "</small></span><small>" +
          species[i][3] +
          "</small></button>",
      )
      .join("") +
    (ids.length > limit
      ? '<button onclick="limit+=50;results(true)">Show more ↓</button>'
      : ids.length
        ? ""
        : "<p>Try a scientific name or switch to Worldwide.</p>");
  $("results").scrollTop = more ? old : 0;
}
document.getElementById("newstyle").textContent += `
.book #species{display:flex;align-items:center;text-align:left;justify-content:space-between;gap:10px;font:normal clamp(27px,3.1vw,48px)/1.06 Georgia;letter-spacing:-1px;border:0;padding:7px 0;overflow-wrap:anywhere}
.book #species b{font:26px Georgia;border:1px solid #bdccbf;border-radius:50%;padding:3px 10px}
.taxon{display:grid;gap:7px;padding:14px 0;border-block:1px solid #cad6ca;margin:15px 0 4px;grid-column:1/-1}.taxon a{color:#11675c;font-size:13px;text-decoration:underline}
#pop:has(#q){width:min(580px,95vw);padding:22px}
.searcher{display:flex;gap:7px;margin:16px 0}.searcher>*{min-width:0;background:#f2f5f0;border:0;border-radius:6px;padding:11px}.searcher input{flex:1}
#results{height:min(53vh,440px);overflow:auto;margin:10px 0}
#results button{display:flex;align-items:center;justify-content:space-between;text-align:left;width:100%;padding:10px 8px;border:0;border-radius:0;border-bottom:1px solid #dee5df;gap:8px}
#results small{display:block;font-weight:400}
#results span small{font-style:italic}
.desk,.book,.reading,.book>*{min-width:0;overflow-wrap:anywhere}
@media(max-width:760px){.book #species{grid-column:1;font-size:23px}.book #species b{font-size:19px;padding:3px 6px}.searcher{flex-direction:column}.book:has(.taxon){display:flex}.book:has(.taxon) #species{width:100%}}
`;
