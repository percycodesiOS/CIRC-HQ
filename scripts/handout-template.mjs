// HTML for one printed student handout. Used by scripts/build-handouts.mjs to
// render a tagged, bookmarked PDF with Chromium. Student content only: no
// teacher moves, preparation notes, teacher-only links or class records.
import { DESIGN_STAGES, STRANDS, buildStudentLink, getLessonForRef } from "../src/model/playbooks.js";
import { stepVisualsFor, finishedVisualFor } from "../src/model/step-visuals.js";
import { paperStepVisuals } from "../src/model/paper-step-visuals.js";

// System fonts by default: the build then needs no network, and the PDF
// embeds small TrueType subsets. CIRC_HANDOUT_WEB_FONTS=1 uses the site's
// reviewed Google Fonts instead; Chromium on Linux embeds those as Type 3
// outlines, which roughly doubles every file.
const FONT_LINK = "https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito+Sans:opsz,wght@6..12,400;6..12,600;6..12,700;6..12,800&display=swap";
// Liberation Sans first: on Linux, fontconfig would otherwise substitute an
// unrelated font for the Windows names. Windows machines skip to Segoe UI.
const SYSTEM_BODY = '"Liberation Sans", "Segoe UI", "Aptos", Arial, sans-serif';
const WEB_BODY = '"Nunito Sans", "Segoe UI", system-ui, sans-serif';
const WEB_DISPLAY = '"Fredoka", "Nunito Sans", sans-serif';

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function list(items, { ordered = false, className = "" } = {}) {
  const tag = ordered ? "ol" : "ul";
  const attribute = className ? ` class="${className}"` : "";
  return `<${tag}${attribute}>${items.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</${tag}>`;
}

function stepKindClass(step) {
  if (step.kind === "safety") return "step-safety";
  if (step.kind === "exit") return "step-exit";
  if (step.kind === "cleanup" || step.kind === "transition") return "step-quiet";
  return "step-work";
}

function paperPathSection(path, pictures, figure) {
  if (!path) return "";
  if (pictures?.length !== path.directions.length) throw new Error("Missing picture for a paper-path direction");
  const head = path.data.columns.map(column => `<th scope="col">${escapeHtml(column)}</th>`).join("");
  const rows = path.data.rows.map(row => `<tr>${row.map((cell, index) => index === 0 ? `<th scope="row">${escapeHtml(cell)}</th>` : `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("");
  return `<section class="box paper" aria-labelledby="paper-path">
    <h2 id="paper-path">${escapeHtml(path.title ?? "No-fan paper path")}</h2>
    <p class="note">${escapeHtml(path.note)}</p>
    <p><strong>Goal:</strong> ${escapeHtml(path.goal)}</p>
    <ol class="paper-directions">${path.directions.map((direction, i) => `<li>${escapeHtml(direction)}${figure(pictures[i])}</li>`).join("")}</ol>
    <div class="paper-evidence"><h3>Check your paper evidence</h3>
    ${figure(pictures.at(-1))}
    <p><strong>Keep:</strong> ${escapeHtml(path.evidence)}</p>
    <p class="note">${path.title ? "" : escapeHtml(path.data.label) + " "}Unit: ${escapeHtml(path.data.unit)}</p>
    <table><caption>${escapeHtml(path.data.label)}</caption><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>
    </div>
  </section>`;
}

// The original HQ blue and the exact accent pairs from the school Welcome page.
export const HQ_BLUE = "#78B3E0";
const LAB_COLORS = {
  "year:b-meter-voltage": ["#F5CF46", "#173651", "#FBF6E9"],
  "year:b-meter-path": ["#A6EAFF", "#0D3049", "#E7F8FF"],
  "year:b-cad-layout": ["#FFE2A1", "#112F46", "#FFFAF1"],
  "year:b-cad-clearance": ["#175FB5", "#FFFFFF", "#EAF3FF"],
  "year:b-cad-revise": ["#287758", "#FFFFFF", "#95D7B4"]
};
export function labPresentation(entry) {
  const colors = LAB_COLORS[entry.ref];
  if (!colors) return null;
  const visit = entry.places.find(place => place.playbook === "b").meeting;
  const guide = grade => new URL(buildStudentLink({playbook:"b", meeting:visit, grade}, "classroom-guide.html"), "https://percycodesios.github.io/CIRC-HQ/").href;
  return {accent:colors[0], ink:colors[1], tint:colors[2], visit, guides:[guide(5),guide(6)]};
}

export function renderHandoutHtml(entry, { webFonts = process.env.CIRC_HANDOUT_WEB_FONTS === "1", imageSource = src => src } = {}) {
  const lesson = getLessonForRef(entry.ref);
  if (!lesson) throw new Error(`No lesson for ${entry.ref}`);
  const bodyFont = webFonts ? WEB_BODY : SYSTEM_BODY;
  const displayFont = webFonts ? WEB_DISPLAY : SYSTEM_BODY;
  const fontLink = webFonts ? `<link rel="stylesheet" href="${FONT_LINK}">` : "";
  const lab = labPresentation(entry);
  const accent = lab ? "#102B50" : "#175fb5";
  const strands = lesson.strands.map(id => STRANDS.find(strand => strand.id === id)?.label).filter(Boolean);
  const stages = DESIGN_STAGES.map(stage => `<li class="${lesson.stages.includes(stage.id) ? "on" : ""}">${escapeHtml(stage.label)}</li>`).join("");
  const places = entry.places.map(place => escapeHtml(place.label)).join("; ");
  const studentLinks = (lesson.resources ?? []).filter(resource => !resource.teacherOnly);
  const pictures = stepVisualsFor(entry);
  const finish = finishedVisualFor(entry);
  if (pictures.length !== lesson.steps.length || !finish) throw new Error("Missing handout pictures for " + entry.ref);
  const figure = picture => `<figure class="instruction-picture"><img src="${escapeHtml(imageSource(picture.src))}" alt="${escapeHtml(picture.alt)}"><figcaption>${escapeHtml(picture.caption)}</figcaption></figure>`;
  const steps = lesson.steps.map((step, index) => `<li class="step ${stepKindClass(step)}">
      <div class="step-head"><span class="num" aria-hidden="true">${index + 1}</span><h3>Step ${index + 1}: ${escapeHtml(step.label)}</h3><span class="min">${step.minutes} min</span></div>
      ${figure(pictures[index])}
      ${list(step.directions)}
    </li>`).join("");
  const gradeTargets = lesson.adapt.grade5 !== undefined
    ? `<section class="box grade" aria-labelledby="grade-targets"><h2 id="grade-targets">Grade targets</h2><p><strong>Grade 5:</strong> ${escapeHtml(lesson.adapt.grade5)}</p><p><strong>Grade 6:</strong> ${escapeHtml(lesson.adapt.grade6)}</p></section>`
    : "";
  const stationUrl = "https://percycodesios.github.io/CIRC-HQ/operation.html";
  const station = studentLinks.find(resource => resource.url === "operation.html" || resource.url === stationUrl);
  const stationLink = station ? `<p class="meta"><a href="${stationUrl}">${escapeHtml(station.label)}</a> · ${stationUrl}</p>` : "";
  const otherLinks = studentLinks.filter(resource => resource !== station);
  const linkList = otherLinks.length
    ? `<ul>${otherLinks.map(resource => `<li><strong>${escapeHtml(resource.label)}</strong> <span class="url">${escapeHtml(resource.url)}</span><br>${escapeHtml(resource.description)}</li>`).join("")}</ul>`
    : "";
  const linksWithPaperPath = lesson.paperPath?.title && otherLinks.length === 1;
  const links = linkList && !linksWithPaperPath
    ? `<section class="box links" aria-labelledby="links"><h2 id="links">Links and examples</h2>${figure(finish)}${linkList}</section>`
    : "";
  const fileName = `CIRC-${entry.stem}-Student.pdf`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="author" content="CIRC HQ">
<meta name="description" content="Student handout for ${escapeHtml(lesson.title)}: goal, steps, what to turn in and the done-when check.">
<title>${escapeHtml(lesson.title)}</title>
${fontLink}
<style>
  @page { size: letter; margin: 14mm 14mm 16mm; }
  * { box-sizing: border-box; }
  html { font-size: 11.5pt; }
  body { margin: 0; color: #102b50; font-family: ${bodyFont}; line-height: 1.4; }
  h1, h2, h3 { margin: 0; color: #102b50; }
  h1 { font-family: ${displayFont}; font-weight: 700; font-size: 21pt; line-height: 1.1; }
  h2 { font-family: ${displayFont}; font-weight: ${webFonts ? 600 : 700}; font-size: 13.5pt; }
  h3 { font-size: 11.5pt; font-weight: 800; }
  p, ul, ol { margin: 0; }
  ul, ol { padding-left: 1.3em; }
  li + li { margin-top: 2pt; }
  header { display: flex; justify-content: space-between; gap: 12pt; padding-bottom: 8pt; border-bottom: 2.5pt solid ${accent}; margin-bottom: 10pt; }
  .kicker { font-size: 8.5pt; font-weight: 800; letter-spacing: 1pt; text-transform: uppercase; color: ${accent}; margin-bottom: 3pt; }
  .goal { margin-top: 4pt; font-size: 12pt; }
  .goal strong { color: ${accent}; }
  .meta { font-size: 9pt; color: #52618a; font-weight: 700; margin-top: 4pt; }
  .stages { display: flex; gap: 4pt; list-style: none; padding: 0; margin: 5pt 0 0; font-size: 8.5pt; font-weight: 800; }
  .stages li { padding: 1.5pt 6pt; border: 1pt dashed #9aa7bb; border-radius: 5pt; color: #52618a; }
  .stages li.on { border: 1pt solid #2e8f5b; background: #e6f5ec; color: #1f6b43; }
  .top { display: grid; grid-template-columns: 1.4fr 1fr; gap: 8pt; margin-bottom: 10pt; }
  .box { padding: 8pt 10pt; border: 1pt solid #b9c3d2; border-radius: 7pt; break-inside: avoid; }
  .box h2 { margin-bottom: 3pt; }
  .done { background: #fff3c4; border: 1.5pt solid #ffcf4a; }
  .done p { font-weight: 700; }
  .turnin { background: #eaf3ff; border: 1.5pt solid ${accent}; }
  .paper { border-style: dashed; }
  .next { background: #f5ffd0; border-color: #c9d86a; }
  .safe { background: #fff8d6; border-color: #f5cf46; color: #102b50; }
  .safe h2 { color: #102b50; }
  .grade { border-left: 4pt solid ${accent}; }
  .steps-head { display: flex; justify-content: space-between; align-items: baseline; margin: 2pt 0 6pt; }
  .steps-head span { font-size: 9pt; font-weight: 800; color: #52618a; }
  .steps { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 7pt; }
  .step { padding: 7pt 9pt; border: 1pt solid #b9c3d2; border-left: 4pt solid ${accent}; border-radius: 6pt; break-inside: avoid; }
  .step-exit { border-left-color: #2e8f5b; }
  .step-quiet { border-left-color: #8a97ab; }
  .step-safety { border-left-color: #f5cf46; }
  .step-head { display: grid; grid-template-columns: auto 1fr auto; gap: 6pt; align-items: center; margin-bottom: 3pt; }
  .num { display: inline-grid; place-items: center; width: 18pt; height: 18pt; border-radius: 50%; background: ${accent}; color: #fff; font-weight: 800; font-size: 10pt; }
  .step-exit .num { background: #2e8f5b; }
  .step-quiet .num { background: #52618a; }
  .step-safety .num { background: #f5cf46; color: #102b50; }
  .min { font-size: 9pt; font-weight: 800; color: #52618a; white-space: nowrap; }
  .step ul { font-size: 10.5pt; }
  .after { display: grid; grid-template-columns: 1fr 1fr; gap: 7pt; margin-top: 8pt; }
  .after .box p, .after .box li { font-size: 10.5pt; }
  .note { font-weight: 700; color: #102b50; font-size: 9.5pt; }
  table { width: 100%; border-collapse: collapse; margin-top: 4pt; font-size: 9.5pt; }
  caption { text-align: left; font-weight: 800; padding-bottom: 2pt; }
  th, td { border: 0.75pt solid #b9c3d2; padding: 2pt 5pt; text-align: left; }
  thead th { background: #eaf3ff; }
  .url { color: #124a8c; font-weight: 700; word-break: break-all; }
  .links li + li { margin-top: 4pt; }
  .where { margin-top: 8pt; font-size: 9pt; color: #52618a; }
${lesson.paperPath?.title ? `
  @page { margin: 12mm 14mm 14mm; }
  header { padding-bottom: 6pt; margin-bottom: 8pt; }
  .top { gap: 6pt; margin-bottom: 7pt; }
  .box, .step { padding: 6pt 8pt; }
  .steps, .after { gap: 5pt; }
  .box h2 { font-size: 12.5pt; }
` : ""}
${lab ? `header { background:${HQ_BLUE}; border:0; border-right:18pt solid ${lab.accent}; padding:9pt 12pt; border-radius:6pt; }
  header h1,header .kicker,header .goal strong,header .meta { color:#102B50; }
  .step { border-left-color:${lab.accent}; } .step .num { background:${lab.accent};color:${lab.ink}; }
  .grade,.turnin { border-color:${lab.accent};background:${lab.tint}; }
  .teacher-links { border-top:2pt solid ${HQ_BLUE};padding-top:6pt;margin-top:8pt;color:#102B50;font-size:9pt; }
  .teacher-links a { color:#174784;text-decoration:underline;font-weight:700; }` : ""}
  .instruction-picture { margin: 5pt 0 7pt; break-inside: avoid; }
  .instruction-picture img { display: block; width: 100%; height: auto; }
  .instruction-picture figcaption { margin-top: 3pt; color: #26475e; font-size: 9pt; line-height: 1.25; }
  .finished-work { display: grid; grid-template-columns: .8fr 1.2fr; align-items: center; gap: 12pt; }
  .finished-work .instruction-picture { margin: 0; }
  .steps { display: block; }
  .step { display: grid; grid-template-columns: 1fr 1.4fr; grid-template-rows: auto 1fr; align-items: start; column-gap: 12pt; margin-bottom: 7pt; }
  .step-head { grid-column: 1; grid-row: 1; }
  .step .instruction-picture { grid-column: 2; grid-row: 1 / 3; }
  .step ul { grid-column: 1; grid-row: 2; }
  .paper { break-inside: auto; }
  .paper-directions li { break-inside: avoid; }
  .paper-directions .instruction-picture { max-width: 330pt; }
  .paper-evidence { break-inside: avoid; }
  .paper-evidence .instruction-picture, .links .instruction-picture { width: 270pt; }
  .after { break-before: page; align-content: start; }
  .after .turnin { grid-column: 1 / -1; display: grid; grid-template-columns: .8fr 1.2fr; align-items: center; gap: 12pt; }
  .after .turnin .instruction-picture { margin: 0; }
  .paper-directions li, .paper-evidence table { break-inside: avoid; }
</style>
</head>
<body>
<header>
  <div>
    <p class="kicker">CIRC HQ student handout | ${escapeHtml(entry.gradeLabel)}</p>
    <h1>${escapeHtml(lesson.title)}</h1>
    <p class="goal"><strong>Goal:</strong> ${escapeHtml(lesson.goal)}</p>${stationLink}
    <p class="meta">${lesson.minutes} minutes | ${lesson.steps.length} steps | ${escapeHtml(strands.join(", ") || "CIRC")} | ${places}</p>
    <ol class="stages" aria-label="Design process">${stages}</ol>
  </div>
</header>
<main>
  <section class="box finished-work"><div><h2>What yours could look like</h2><p>${escapeHtml(lesson.turnIn)}</p></div>${figure(finish)}</section>
  <div class="top">
    <section class="box done" aria-labelledby="done-when"><h2 id="done-when">You are done when</h2><p>${escapeHtml(lesson.success)}</p></section>
    <section class="box" aria-labelledby="you-will-use"><h2 id="you-will-use">You will use</h2>${list(lesson.materials)}</section>
  </div>
  <section aria-labelledby="steps">
    <div class="steps-head"><h2 id="steps">Steps</h2><span>${lesson.minutes} minutes total. Your teacher says when to move on.</span></div>
    <ol class="steps">${steps}</ol>
  </section>
  <div class="after">
    <section class="box turnin" aria-labelledby="turn-in"><div><h2 id="turn-in">${entry.ref === "year:reflect-reset" ? "Optional checkout" : "What to turn in"}</h2><p>${escapeHtml(lesson.turnIn)}</p></div>${figure(finish)}</section>
    <section class="box paper" aria-labelledby="another-way"><h2 id="another-way">No computer? Another way to do it</h2><p>${escapeHtml(lesson.fallback)}</p>${linksWithPaperPath ? linkList : ""}</section>
    <section class="box next" aria-labelledby="next-challenge"><h2 id="next-challenge">Finished early? Next challenge</h2><p>${escapeHtml(lesson.extension)}</p></section>
    <section class="box safe" aria-labelledby="stay-safe"><h2 id="stay-safe">Stay safe</h2><p>${escapeHtml(lesson.safety)}</p></section>
    ${gradeTargets}
    <section class="box" aria-labelledby="help"><h2 id="help">Stuck? Try this order</h2><ol><li>Read the step again, out loud if you can.</li><li>Ask a partner at your table.</li><li>Raise your hand. Keep working on the next part while you wait.</li></ol></section>
  </div>
  ${paperPathSection(lesson.paperPath, paperStepVisuals[entry.ref], figure)}
  ${links}
  ${lab ? `<p class="teacher-links"><strong>Step-by-step teacher guide · Playbook B, visit ${lab.visit}</strong> &nbsp; <a href="${escapeHtml(lab.guides[0])}">Grade 5</a> &nbsp; <a href="${escapeHtml(lab.guides[1])}">Grade 6</a></p>` : ""}
</main>
</body>
</html>`;
}
