"use strict";
const $ = (id) => document.getElementById(id),
  S = DATA.scenes,
  local = ["localhost","127.0.0.1"].includes(location.hostname) && location.port === "8765",
  dates = ["03 Feb", "25 Mar", "Compare"],
  layers = ["Water", "RGB", "NDWI", "NDVI"],
  W = 768,
  H = 640;
let tab = 0,
  date = 1,
  layer = 0,
  cut = 0,
  wipe = 0.5,
  pin,
  zoom = 1,
  dx = 0,
  dy = 0,
  geo,
  obs,
  timer,
  records = [],
  frames = [DATA.fish],
  frame = 0,
  conf = 0.5,
  source = "NOAA training sample",
  busy = false;
try {
  records = JSON.parse(localStorage.getItem("2p:v1") || "[]");
} catch {}
function toast(t) {
  $("msg").textContent = t;
  $("msg").hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($("msg").hidden = true), 4000);
}
function saveFile(name, body, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function esc(s) {
  const t = document.createElement("span");
  t.textContent = s;
  return t.innerHTML;
}
function seg(arr, index, fn) {
  return (
    '<div class="seg">' +
    arr
      .map(
        (s, i) =>
          '<button aria-pressed="' +
          (i === index) +
          '" class="' +
          (i === index ? "active" : "") +
          '" onclick="' +
          fn +
          "(" +
          i +
          ')">' +
          s +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
function img(b) {
  let a = new Image();
  a.src = "data:image/jpeg;base64," + b;
  return a;
}
async function start() {
  for (const s of S) {
    for (const k of ["water", "veg"])
      s[k] = new Float32Array(
        Uint8Array.from(atob(s[k]), (c) => c.charCodeAt(0)).buffer,
      );
    s.map = document.createElement("canvas");
    s.map.width = W;
    s.map.height = H;
    const a = img(s.image);
    await a.decode();
    let ctx = s.map.getContext("2d");
    ctx.drawImage(a, 0, 0);
    s.raw = ctx.getImageData(0, 0, W, H).data;
  }
  go(3);
}
function heading(title, tools) {
  return '<div class="bar"><h1>' + title + "</h1>" + tools + "</div>";
}
function go(i) {
  tab = i;
  obs?.disconnect();
  document
    .querySelectorAll("nav button")
    .forEach((b, j) => b.classList.toggle("active", [3, 0, 1, 2][j] === tab));
  $("logTab").textContent =
    "Field log" + (records.length ? " (" + records.length + ")" : "");
  if (i === 3) return explore();
  if (i === 2) return logPage();
  if (i === 1) return fishPage();
  $("page").innerHTML =
    heading("Tirupati East", seg(layers, layer, "setLayer")) +
    '<main><div class="stage"><canvas aria-label="Satellite map. Select a point to inspect."></canvas><div class="float glass" id="stamp"></div><div class="float zoom"><button title="Zoom in" onclick="scale(1.5)">+</button><button title="Zoom out" onclick="scale(1/1.5)">−</button><button title="Fit" onclick="scale(0)">⌖</button></div><input id="wipe" aria-label="Compare dates" type="range" value="' +
    wipe * 100 +
    '" oninput="wipe=this.value/100;draw()"><div class="float legend" id="legend"></div></div>' +
    '<aside><section><div class="row"><label>Sentinel‑2 &nbsp; / &nbsp; 2025</label><small>10 m per pixel</small></div>' +
    seg(dates, date, "setDate") +
    "</section>" +
    '<section><div class="row"><h2>Estimated water</h2><span id="diff" class="delta"></span></div><div class="number" id="area"></div><div id="bars"></div><small id="coverage"></small></section>' +
    '<section><div class="row"><label for="cut">NDWI cutoff</label><output id="val"></output></div><input id="cut" type="range" min="-.4" max=".6" step=".01" value="' +
    cut +
    '" oninput="cut=+this.value;paint()"><p>Higher cutoffs keep fewer pixels. <button onclick="cut=0;$(\'cut\').value=0;paint()">Reset</button></p></section>' +
    '<section id="sample"></section><section id="export"></section></aside></main>';
  $("wipe").hidden = date !== 2;
  const c = document.querySelector("canvas");
  let down;
  c.onpointerdown = (e) => {
    down = [e.clientX, e.clientY, dx, dy];
    c.setPointerCapture(e.pointerId);
  };
  c.onpointermove = (e) => {
    if (down) {
      dx = down[2] + e.clientX - down[0];
      dy = down[3] + e.clientY - down[1];
      draw();
    }
  };
  c.onpointerup = (e) => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) {
      const { x, y, k } = geo,
        u = Math.floor((e.offsetX - x) / k),
        v = Math.floor((e.offsetY - y) / k);
      if (u >= 0 && v >= 0 && u < W && v < H) {
        pin = [u, v, date === 2 ? +(e.offsetX >= wipe * c.clientWidth) : date];
        sample();
        draw();
      }
    }
    down = null;
  };
  c.onpointercancel = () => (down = null);
  paint();
  obs = new ResizeObserver(draw);
  obs.observe(c);
}
function setLayer(i) {
  layer = i;
  go(0);
}
function setDate(i) {
  date = i;
  if (pin && i !== 2) pin[2] = i;
  go(0);
}
function scale(f) {
  const z = f ? Math.min(10, Math.max(1, zoom * f)) : 1;
  dx *= z / zoom;
  dy *= z / zoom;
  zoom = z;
  draw();
}
function paint() {
  let n = 0,
    counts = [0, 0],
    threshold = Math.fround(cut);
  S.forEach((s, j) => {
    let a = new Uint8ClampedArray(s.raw);
    for (let i = 0; i < W * H; i++) {
      let valid = Number.isFinite(S[0].water[i] + S[1].water[i]),
        wet = s.water[i] > threshold,
        p = i * 4;
      if (valid) {
        if (!j) n++;
        if (wet) counts[j]++;
      }
      if (layer === 1) continue;
      if (!Number.isFinite(s.water[i])) {
        a.set([36, 46, 47], p);
        continue;
      }
      if (layer === 0) {
        if (wet) {
          a[p] = 14;
          a[p + 1] = 198 + a[p + 1] * 0.26;
          a[p + 2] = 218 + a[p + 2] * 0.2;
        } else {
          a[p] *= 0.73;
          a[p + 1] *= 0.83;
          a[p + 2] *= 0.85;
        }
      } else {
        let t = Math.min(
          1,
          Math.max(0, 0.5 + (layer === 2 ? s.water[i] : s.veg[i] - 0.2) * 1.15),
        );
        const end = layer === 2 ? [0, 92, 146] : [8, 98, 52];
        for (let m = 0; m < 3; m++)
          a[p + m] =
            t < 0.5
              ? [159, 89, 59][m] * (1 - 2 * t) + 478 * t
              : 239 + (end[m] - 239) * (2 * t - 1);
      }
    }
    s.map.getContext("2d").putImageData(new ImageData(a, W, H), 0, 0);
  });
  $("val").textContent = cut.toFixed(2);
  $("stamp").textContent =
    date === 2 ? "03 Feb   /   25 Mar 2025" : dates[date] + " 2025   ·   S2B";
  $("legend").innerHTML =
    [
      '<i class="dot"></i> Candidate water',
      "True colour",
      "Brown → blue · Higher NDWI",
      "Brown → green · Higher NDVI",
    ][layer] + " &nbsp; | &nbsp; N ↑";
  $("area").innerHTML =
    (counts[date === 0 ? 0 : 1] / 100).toFixed(2) +
    " <small>ha · " +
    dates[date === 0 ? 0 : 1] +
    "</small>";
  const d = counts[1] - counts[0];
  $("diff").textContent = (d > 0 ? "+" : "") + (d / 100).toFixed(2) + " ha";
  $("bars").innerHTML = counts
    .map(
      (c, i) =>
        '<div class="row small"><span>' +
        dates[i] +
        "</span><b>" +
        (c / 100).toFixed(2) +
        ' ha</b></div><div class="track" style="margin-bottom:8px"><i style="width:' +
        (100 * c) / Math.max(...counts, 1) +
        "%;opacity:" +
        (i ? 1 : 0.55) +
        '"></i></div>',
    )
    .join("");
  $("coverage").textContent =
    "Feb → Mar across " + (n / 100).toFixed(2) + " valid ha";
  $("export").innerHTML = local
    ? '<a class="btn primary" href="layer/' +
      (date ? "mar" : "feb") +
      "/" +
      ["mask", "rgb", "ndwi", "ndvi"][layer] +
      "?cut=" +
      cut +
      '">Download ' +
      dates[date ? 1 : 0] +
      " " +
      layers[layer] +
      " GeoTIFF ↓</a>"
    : "<p>Open the local app for GeoTIFF exports and media uploads.</p>";
  draw();
  sample();
}
function canvas() {
  let c = document.querySelector("canvas"),
    w = c.clientWidth,
    h = c.clientHeight,
    r = devicePixelRatio || 1;
  c.width = w * r;
  c.height = h * r;
  const ctx = c.getContext("2d");
  ctx.scale(r, r);
  return { ctx, w, h };
}
function draw() {
  if (tab !== 0) return;
  const { ctx, w, h } = canvas(),
    k = Math.min(w / W, h / H) * zoom;
  dx = Math.max(
    -Math.max(0, W * k - w) / 2,
    Math.min(dx, Math.max(0, W * k - w) / 2),
  );
  dy = Math.max(
    -Math.max(0, H * k - h) / 2,
    Math.min(dy, Math.max(0, H * k - h) / 2),
  );
  const x = (w - W * k) / 2 + dx,
    y = (h - H * k) / 2 + dy;
  geo = { x, y, k };
  ctx.imageSmoothingEnabled = k < 2;
  ctx.drawImage(S[date ? 1 : 0].map, x, y, W * k, H * k);
  if (date === 2) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w * wipe, h);
    ctx.clip();
    ctx.drawImage(S[0].map, x, y, W * k, H * k);
    ctx.restore();
    ctx.fillStyle = "white";
    ctx.fillRect(w * wipe - 1, 0, 2, h);
  }
  if (pin) {
    ctx.beginPath();
    ctx.arc(x + (pin[0] + 0.5) * k, y + (pin[1] + 0.5) * k, 7, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#132623";
    ctx.stroke();
    ctx.strokeStyle = "white";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}
function point() {
  const [u, v, j] = pin,
    s = S[j],
    i = u + v * W,
    x = (u + 0.5) / W,
    y = (v + 0.5) / H;
  return {
    type: "Feature",
    geometry: {
      type: "Point",
      coordinates: s.corners.map(
        ([a, b, c, d]) =>
          (a * (1 - x) + b * x) * (1 - y) + (c * (1 - x) + d * x) * y,
      ),
    },
    properties: {
      date: s.date,
      ndwi: s.water[i],
      ndvi: s.veg[i],
      cutoff: cut,
      water: s.water[i] > Math.fround(cut),
      col: u,
      row: v,
    },
  };
}
function sample() {
  const a = $("sample"),
    note = $("note")?.value || "";
  a.innerHTML =
    "<h2>Site sample</h2><p>Select a map point to record its coordinates and index values.</p>";
  if (!pin) return;
  const f = point(),
    p = f.properties,
    [lon, lat] = f.geometry.coordinates;
  if (!Number.isFinite(p.ndwi)) {
    a.innerHTML = "<p>No valid index at this point.</p>";
    return;
  }
  a.innerHTML =
    '<div class="row"><h2>' +
    dates[pin[2]] +
    " · " +
    (p.water ? "Water" : "Below cutoff") +
    '</h2><button onclick="pin=null;sample();draw()">Clear</button></div><p>' +
    lat.toFixed(5) +
    "° N &nbsp; " +
    lon.toFixed(5) +
    '° E</p><div class="row note">NDWI ' +
    p.ndwi.toFixed(3) +
    " &nbsp; NDVI " +
    p.ndvi.toFixed(3) +
    '</div><input id="note" type="text" maxlength="100" placeholder="Site name or field notes" aria-label="Field notes"><button class="primary" onclick="record()">Save to field log</button>';
  $("note").value = note;
}
function persist() {
  try {
    localStorage.setItem("2p:v1", JSON.stringify(records));
    return true;
  } catch {
    return false;
  }
}
function record() {
  const f = point();
  f.properties.note = $("note").value;
  records.unshift(f);
  $("note").value = "";
  $("logTab").textContent = "Field log (" + records.length + ")";
  toast(persist() ? "Site saved" : "Session only. Export before closing.");
}
function logPage() {
  $("page").innerHTML =
    heading(
      "Field log",
      '<button class="primary" ' +
        (!records.length ? "disabled" : "") +
        ' onclick="exportLog()">GeoJSON ↓</button>',
    ) +
    '<div class="list">' +
    (records.length
      ? records
          .map(
            ({ properties: p }, i) =>
              '<section><div class="grow"><h2>' +
              esc(p.note || "Site " + (records.length - i)) +
              "</h2><p>" +
              p.date +
              " · NDWI " +
              p.ndwi.toFixed(3) +
              " · NDVI " +
              p.ndvi.toFixed(3) +
              " · Cutoff " +
              p.cutoff +
              "</p><p>" +
              esc(p.camera || "") +
              '</p></div><button onclick="visit(' +
              i +
              ')">Locate ↗</button><button onclick="removeSite(' +
              i +
              ')">Delete</button></section>',
          )
          .join("")
      : '<section><p>Choose a point in the atlas to start your log.</p><button onclick="go(0)">Open atlas</button></section>') +
    "</div>";
}
function removeSite(i) {
  if (confirm("Delete this observation?")) {
    records.splice(i, 1);
    persist();
    go(2);
  }
}
function visit(i) {
  const p = records[i].properties;
  date = +(p.date === S[1].date);
  pin = [p.col, p.row, date];
  cut = p.cutoff;
  zoom = 1;
  go(0);
}
function exportLog() {
  saveFile(
    "2P-sites.geojson",
    JSON.stringify({ type: "FeatureCollection", features: records }, null, 2),
    "application/geo+json",
  );
}
function fishPage() {
  $("page").innerHTML =
    heading("Fish review", '<button onclick="csv()">Detection CSV ↓</button>') +
    '<main><div class="stage"><canvas style="cursor:default;touch-action:auto"></canvas><div class="float glass" id="source"></div><div class="float legend"><i class="dot" style="background:var(--lime)"></i> Fish · model score</div></div><aside>' +
    "<section><h2>Camera input</h2>" +
    (local
      ? '<input id="upload" type="file" aria-label="Choose camera media" accept=".png,.jpg,.jpeg,.avi,.mov,.mp4" onchange="upload(this.files[0])"><p>Up to 60 MB. Video samples once per second for up to 30 seconds or 3,600 frames.</p>'
      : "<p>Preview mode. Run the local app to analyse your own photos and clips.</p>") +
    '<p id="status" role="status"></p></section>' +
    '<section><div class="row"><h2>Fish in frame</h2><output id="clock"></output></div><div id="total" class="number"></div><div id="chart"></div><p id="peak"></p></section>' +
    '<section><div class="row"><label for="confidence">Minimum score</label><output id="pct"></output></div><input id="confidence" type="range" min=".1" max="1" value="' +
    conf +
    '" step=".01" oninput="conf=+this.value;review()"><p>Overlapping detections are suppressed. Counts can include mistakes and repeated fish across frames.</p></section><section id="attach"></section></aside></main>';
  if (local) $("upload").disabled = busy;
  $("source").textContent = source.slice(0, 34);
  $("status").textContent = busy
    ? "Processing locally…"
    : frames[0] === DATA.fish
      ? "Training example · not a field observation"
      : "Local file · " + frames.length + " sample(s)";
  if (frames[0] !== DATA.fish && records.length)
    $("attach").innerHTML =
      '<label for="sites">Confirm camera site</label><select style="max-width:100%;width:100%;min-width:0" id="sites">' +
      records
        .map(
          ({ properties: p }, i) =>
            '<option value="' +
            i +
            '">' +
            esc((p.note || "Site " + (records.length - i)).slice(0, 20)) +
            " · " +
            p.date +
            "</option>",
        )
        .join("") +
      '</select><button onclick="attach()">Link current frame to site</button>';
  review();
  obs = new ResizeObserver(renderFish);
  obs.observe(document.querySelector("canvas"));
}
function attach() {
  const p = records[+$("sites").value].properties;
  if (
    !confirm(
      "Confirm this camera location and replace any linked frame summary?",
    )
  )
    return;
  p.camera =
    source +
    " @ " +
    frames[frame].time.toFixed(2) +
    " s · " +
    boxes(frames[frame]).length +
    " fish at score ≥ " +
    conf;
  toast(persist() ? "Frame summary linked" : "Session only. Export your log.");
}
async function upload(f) {
  if (!f || busy) return;
  if (f.size > 60000000) return toast("Maximum file size is 60 MB.");
  busy = true;
  fishPageRefresh();
  try {
    let body = new FormData();
    body.append("file", f);
    const res = await fetch("/inspect", { method: "POST", body }),
      a = await res.json();
    if (!res.ok) throw Error(a.detail);
    frames = a;
    source = f.name;
    frame = 0;
  } catch (e) {
    toast(e.message);
  } finally {
    busy = false;
    fishPageRefresh();
  }
}
function fishPageRefresh() {
  if (tab === 1) go(1);
}
const boxes = (f) => f.boxes.filter((b) => b[4] >= conf);
function review() {
  const counts = frames.map((f) => boxes(f).length),
    peak = Math.max(...counts);
  $("total").textContent = counts[frame];
  $("pct").textContent = Math.round(conf * 100) + "%";
  $("clock").textContent = frames[frame].time.toFixed(2) + " s";
  $("chart").style.display = frames.length === 1 ? "none" : "flex";
  $("chart").innerHTML = counts
    .map(
      (c, i) =>
        '<button class="' +
        (frame === i ? "active" : "") +
        '" style="height:' +
        (100 * c) / Math.max(1, peak) +
        '%" title="' +
        frames[i].time.toFixed(2) +
        " s · " +
        c +
        ' fish" onclick="frame=' +
        i +
        ';review()"></button>',
    )
    .join("");
  $("peak").textContent =
    frames.length === 1
      ? "Single image or frame"
      : "Peak " + peak + " fish per frame. Select a bar to inspect.";
  renderFish();
}
function renderFish() {
  if (tab !== 1) return;
  const f = frames[frame],
    a = (f.photo ??= img(f.image));
  if (!a.complete) {
    a.onload = renderFish;
    return;
  }
  const { ctx, w, h } = canvas(),
    k = Math.min(w / a.width, h / a.height),
    W = k * a.width,
    H = k * a.height,
    x = (w - W) / 2,
    y = (h - H) / 2;
  ctx.drawImage(a, x, y, W, H);
  ctx.font = "bold 13px Arial";
  ctx.lineWidth = 2;
  for (const [l, t, b, d, c] of boxes(f)) {
    const u = x + l * W,
      v = y + t * H;
    ctx.strokeStyle = ctx.fillStyle = "#d4fa80";
    ctx.strokeRect(u, v, W * b, H * d);
    ctx.fillRect(u, Math.max(0, v - 21), 43, 21);
    ctx.fillStyle = "#122e2c";
    ctx.fillText(Math.round(100 * c) + "%", u + 6, Math.max(0, v - 21) + 15);
  }
}
function csv() {
  let rows = [
    "seconds,count,min_score,x_norm,y_norm,width_norm,height_norm,score",
  ];
  for (const f of frames) {
    const b = boxes(f);
    for (const row of b.length ? b : [["", "", "", "", ""]])
      rows.push([f.time, b.length, conf, ...row].join(","));
  }
  saveFile("2P-detections.csv", rows.join("\r\n"), "text/csv");
}
start();
