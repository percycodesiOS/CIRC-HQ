// Build one editable Word response sheet per unique lesson, for Teams
// assignments where students type their answers. Pillow prepares the pictures; the .docx is a
// small stored (uncompressed) zip with fixed timestamps, so a rebuild from
// unchanged lesson data produces identical bytes and the asset lock holds.
//
//   node scripts/build-response-sheets.mjs
//   node scripts/build-response-sheets.mjs --only Logo-to-Jingle
import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { HANDOUT_FOLDER, listHandouts } from "../src/model/lesson-finder.js";
import { getLessonForRef } from "../src/model/playbooks.js";
import { stepVisualsFor, finishedVisualFor } from "../src/model/step-visuals.js";
import { HQ_BLUE, labPresentation } from "./handout-template.mjs";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
// 2026-10-11 00:00:00 in MS-DOS date and time fields.
const DOS_TIME = 0;
const DOS_DATE = ((2026 - 1980) << 9) | (10 << 5) | 11;

function xml(value) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function crc32(bytes) {
  let crc = ~0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

// Stored zip entries only. Deterministic: fixed time, no extra fields.
export function buildZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, text] of entries) {
    const nameBytes = Buffer.from(name, "utf8");
    const data = Buffer.from(text, "utf8");
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(DOS_TIME, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(DOS_TIME, 12);
    central.writeUInt16LE(DOS_DATE, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBytes, data);
    centrals.push(central, nameBytes);
    offset += local.length + nameBytes.length + data.length;
  }
  const centralBytes = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBytes.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...locals, centralBytes, end]);
}

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const DRAW = "http://schemas.openxmlformats.org/drawingml/2006";
const WORD_PICTURE_NAMESPACES = `xmlns:r="${REL}" xmlns:wp="${DRAW}/wordprocessingDrawing" xmlns:a="${DRAW}/main" xmlns:pic="${DRAW}/picture"`;
const converted = new Map();

function picturesFor(entry) {
  const lesson = getLessonForRef(entry.ref);
  const steps = stepVisualsFor(entry);
  const final = finishedVisualFor(entry);
  if (steps.length !== lesson.steps.length || !final?.src) throw new Error("Pictures incomplete for " + entry.ref);
  if (labForms[entry.stem]) return [{ ...final, tag: "sample" }];
  const prompts = lesson.steps.map((step, index) => ({ step, index }))
    .filter(({step}) => step.kind === "work" || step.kind === "exit").slice(0, 3);
  const sample = entry.ref === "year:circ-cardboard" ? steps[0] : final;
  return [...prompts.map(({index}) => ({...steps[index], tag:"step" + (index + 1)})), {...sample, tag:"sample"}];
}

function loadPictures(visuals) {
  const paths = [...new Set(visuals.map(v => v.src))].filter(src => !converted.has(src));
  if (!paths.length) return;
  const python = process.env.CIRC_PYTHON || (process.platform === "win32" ? "python" : "python3");
  const result = execFileSync(python, [path.join(ROOT, "scripts", "word-picture.py")], {
    input: JSON.stringify(paths.map(src => path.join(ROOT, ...src.split("/")))), maxBuffer: 128 * 1024 * 1024
  });
  JSON.parse(result).forEach(([width, height, encoded], i) => converted.set(paths[i], {width, height, bytes:Buffer.from(encoded, "base64")}));
}

function drawing(visual, position, inches, maxHeight = 4) {
  const image = converted.get(visual.src);
  const scale = Math.min(inches / image.width, maxHeight / image.height) * 914400;
  const width = Math.round(image.width * scale), height = Math.round(image.height * scale);
  const attributes = `name="${xml(visual.title)}" descr="${xml(visual.alt)}"`;
  return `<w:p><w:pPr><w:keepNext/><w:spacing w:before="20" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${width}" cy="${height}"/><wp:docPr id="${position}" ${attributes}/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="${DRAW}/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${position}" ${attributes}/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="image${position}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${width}" cy="${height}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}

function illustratedPrompt(text, visual) {
  const column = (width, content) => `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${content}</w:tc>`;
  return '<w:tbl><w:tblPr><w:tblW w:w="10080" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="4920"/><w:gridCol w:w="5160"/></w:tblGrid><w:tr>' +
    column(4920, paragraph(run(text, {size:21}), {after:30})) +
    column(5160, drawing(visual, 1, 3.5, 1.07) + paragraph(run("Worked example", {size:16,color:"175FB5"}), {after:16})) + '</w:tr></w:tbl>';
}

function run(text, { bold = false, color = null, size = null } = {}) {
  const props = [bold ? "<w:b/>" : "", color ? `<w:color w:val="${color}"/>` : "", size ? `<w:sz w:val="${size}"/>` : ""].join("");
  return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ""}<w:t xml:space="preserve">${xml(text)}</w:t></w:r>`;
}

function paragraph(runs, { style = null, after = 120, keepNext = false } = {}) {
  const props = `<w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ""}${keepNext ? "<w:keepNext/>" : ""}<w:spacing w:after="${after}"/></w:pPr>`;
  return `<w:p>${props}${Array.isArray(runs) ? runs.join("") : runs}</w:p>`;
}

function heading(text, level = 1) {
  return paragraph(run(text), { style: `Heading${level}`, after: 80 });
}

function bullet(text, keepNext = false) {
  return `<w:p><w:pPr><w:pStyle w:val="ListParagraph"/>${keepNext ? "<w:keepNext/>" : ""}<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr><w:spacing w:after="60"/></w:pPr>${run(text)}</w:p>`;
}

// A one-cell table with a minimum height is the answer box students type in.
function answerBox(prompt, lines = 4) {
  const height = 300 * lines;
  return `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders><w:top w:val="single" w:sz="8" w:color="175FB5"/><w:left w:val="single" w:sz="8" w:color="175FB5"/><w:bottom w:val="single" w:sz="8" w:color="175FB5"/><w:right w:val="single" w:sz="8" w:color="175FB5"/></w:tblBorders><w:tblCellMar><w:top w:w="100" w:type="dxa"/><w:left w:w="140" w:type="dxa"/><w:bottom w:w="100" w:type="dxa"/><w:right w:w="140" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="9360"/></w:tblGrid><w:tr><w:trPr><w:trHeight w:val="${height}" w:hRule="atLeast"/></w:trPr><w:tc><w:tcPr><w:tcW w:w="5000" w:type="pct"/></w:tcPr>${paragraph(run(prompt, { bold: true, color: "52618A", size: 20 }), { after: 60 })}${paragraph(run(""))}</w:tc></w:tr></w:tbl>${paragraph(run(""), { after: 160 })}`;
}

function sentences(text) {
  return String(text).split(/(?<=[.?!])\s+/).map(part => part.trim()).filter(Boolean);
}

const labForms = {
  "Multimeter-1": {
    instructions: "Circle your evidence source: actual meter / paper practice card. On the DOYLE DM900, use DC volts with black in COM and red in V/Ω. Touch black to − and red to + on the AA holder. Read the number and unit aloud, then swap jobs and repeat.",
    columns: ["Test", "Reading with sign (V)", "Red probe touched (+ or -)"],
    rows: [["First reading", "", ""], ["Second reading", "", ""]],
    prompt: "Sketch the meter. Label both lead jacks, the DC setting and where each probe touched the holder."
  },
  "Multimeter-2": {
    instructions: "Circle your evidence source: actual meter / paper practice card. Disconnect all power. On the DOYLE DM900, use black in COM and red in V/Ω. Use the sound-wave setting on the clipped wire loop. Use Ω on the loose 100 Ω resistor.",
    columns: ["Part under test", "Beep, silence or reading", "What the meter showed"],
    rows: [["Closed loop", "", ""], ["Open loop", "", ""], ["Loose 100 Ω resistor", "", ""]],
    prompt: "Mark the break in your wire loop. At the teacher’s current demonstration, trace battery + to red µA/mA, through the meter to black COM, through the 1 kΩ resistor and back to battery −. A 1.5 V cell predicts about 1.5 mA. Label any measured current separately."
  },
  "Arcade-Gate-1": {
    instructions: "Use the class Tinkercad station or a measured paper plan. Make a 60 × 40 × 3 mm base for a 20 mm token. Record the dimensions you used.",
    columns: ["Feature", "Target (mm)", "My dimensions (mm)"],
    rows: [["Base (L × W × H)", "60 × 40 × 3", ""], ["Token width", "20", ""], ["Clear gap between rails", "Wider than the token", ""]],
    prompt: "Sketch a top view. Mark the token path, both inside edges and your measurements."
  },
  "Arcade-Gate-2": {
    instructions: "Aim for two 45 × 4 × 6 mm rails with a 22 mm gap. Measure between the inside faces at both ends using the Tinkercad ruler or a measured paper model.",
    columns: ["Measurement", "Target (mm)", "My measurement (mm)"],
    rows: [["Rail (L × W × H)", "45 × 4 × 6", ""], ["Gap at entrance", "22", ""], ["Gap at exit", "22", ""]],
    prompt: "Which measurement helped you line up the rails? Record any adjustment you made."
  },
  "Arcade-Gate-3": {
    instructions: "Circle one test method: physical token passes / CAD gap checks. For a token, record pass or catch. For CAD, record the gap in mm at the same three spots before and after. Change only one feature.",
    columns: ["Trial or location", "Original result", "Revised result"],
    rows: [["1", "", ""], ["2", "", ""], ["3", "", ""]],
    prompt: "Label the original and revised gate. What changed, and which test result shows the effect?"
  }
};

function labEvidenceTable(form, theme) {
  const widths = [3050, 3050, 3980];
  const borders = ["top", "left", "bottom", "right", "insideH", "insideV"]
    .map(edge => '<w:' + edge + ' w:val="single" w:sz="5" w:color="ABB4BE"/>').join("");
  const grid = widths.map(width => '<w:gridCol w:w="' + width + '"/>').join("");
  const rows = [form.columns, ...form.rows].map((row, index) => {
    const header = index === 0;
    const cells = row.map((label, column) => {
      const fill = header ? theme.accent.slice(1) : column === 0 ? theme.tint.slice(1) : "FFFFFF";
      const content = paragraph(run(label, { bold: header, color: header ? theme.ink.slice(1) : "192734", size: 21 }), { after: 0 });
      return '<w:tc><w:tcPr><w:tcW w:w="' + widths[column] + '" w:type="dxa"/><w:shd w:val="clear" w:fill="' + fill + '"/><w:vAlign w:val="center"/></w:tcPr>' + content + '</w:tc>';
    }).join("");
    const flags = (header ? '<w:tblHeader/>' : '') + '<w:trHeight w:val="' + (header ? 470 : 620) + '" w:hRule="atLeast"/>';
    return '<w:tr><w:trPr>' + flags + '</w:trPr>' + cells + '</w:tr>';
  }).join("");
  return '<w:tbl><w:tblPr><w:tblW w:w="10080" w:type="dxa"/><w:tblBorders>' + borders +
    '</w:tblBorders><w:tblCellMar><w:left w:w="125" w:type="dxa"/><w:right w:w="125" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + grid + '</w:tblGrid>' + rows + '</w:tbl>';
}

function labResponseSheet(lesson, form, theme, visual) {
  const label = text => run(text, { bold: true, color: "102B50" });
  const guideLink = grade => '<w:hyperlink r:id="guide' + grade + '"><w:r><w:rPr><w:b/><w:color w:val="174784"/><w:u w:val="single"/><w:sz w:val="18"/></w:rPr><w:t>Grade ' + grade + '</w:t></w:r></w:hyperlink>';
  const banner = '<w:p><w:pPr><w:shd w:val="clear" w:fill="' + HQ_BLUE.slice(1) + '"/><w:spacing w:before="70" w:after="70"/><w:ind w:left="80"/></w:pPr>' + run("CIRC HQ  /  PLAYBOOK B  /  VISIT " + theme.visit, { bold:true, color:"102B50", size:20 }) + "</w:p>";
  const spaceToWrite = height => '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="5" w:color="AAB5C0"/></w:pBdr><w:spacing w:line="' + height + '" w:lineRule="atLeast" w:after="140"/></w:pPr>' + run(" ") + '</w:p>';
  const body = [
    banner,
    paragraph(run(lesson.title, { color: "101820" }), { style: "Title", after: 85 }),
    paragraph(run(lesson.goal), { after: 100 }),
    paragraph(run("Name or team  ____________________     Class  ______________     Grade  5  /  6"), { after: 130 }),
    illustratedPrompt(form.instructions, visual),
    labEvidenceTable(form, theme),
    paragraph(run(" "), { after: 25 }),
    paragraph(label(form.prompt), { after: 15 }),
    spaceToWrite(2450),
    paragraph([label("Grade 5   "), run(lesson.adapt.grade5)], { after: 55 }),
    paragraph([label("Grade 6   "), run(lesson.adapt.grade6)], { after: 80 }),
    paragraph(label("My answer for my grade"), { after: 15 }),
    spaceToWrite(1300),
    paragraph([label("Turn in   "), run(lesson.turnIn)], { after: 55 }),
    paragraph([run("Step-by-step teacher guide  /  B" + theme.visit + "   ", { bold:true, color:"102B50", size:18 }),guideLink(5),run("   /   ",{size:18}),guideLink(6)], {after:0})
  ].join("");
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document ' + W + ' ' + WORD_PICTURE_NAMESPACES + '><w:body>' + body +
    '<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="830" w:right="1080" w:bottom="830" w:left="1080" w:header="360" w:footer="360" w:gutter="0"/></w:sectPr></w:body></w:document>';
}

export function responseSheetXml(entry, pictures = picturesFor(entry)) {
  const lesson = getLessonForRef(entry.ref);
  loadPictures(pictures);
  if (labForms[entry.stem]) return labResponseSheet(lesson, labForms[entry.stem], labPresentation(entry), pictures[0]);
  const workSteps = lesson.steps.filter(step => step.kind === "work" || step.kind === "exit");
  const optionalReflection = entry.ref === "year:reflect-reset";
  const body = [
    paragraph(run(optionalReflection ? "CIRC HQ optional sketch and reflection sheet" : "CIRC HQ response sheet", { bold: true, color: "175FB5", size: 18 }), { after: 40 }),
    paragraph(run(lesson.title), { style: "Title", after: 60 }),
    paragraph([run("Goal: ", { bold: true, color: "175FB5" }), run(lesson.goal)], { after: 160 }),
    paragraph([run("Name: ", { bold: true }), run("______________________    "), run("Class: ", { bold: true }), run("____________    "), run("Grade: ", { bold: true }), run("5  or  6")], { after: 200 }),
    heading("Before you start"),
    paragraph(run(optionalReflection ? "Choose a project you enjoyed. You may use any space on this page to sketch or write, or simply point to your model or talk about it." : "Read the goal. In your own words, what are you making or finding out today?")),
    answerBox(optionalReflection ? "My project or favorite part (optional)" : "My plan, in one or two sentences", 3),
    heading("While you work"),
    ...workSteps.slice(0, 3).flatMap((step, index) => [
      paragraph([run(`Step ${lesson.steps.indexOf(step) + 1}: ${step.label}`, { bold: true }), run(` (${step.minutes} min)`, { color: "52618A" })], { after: 60, keepNext: true }),
      ...step.directions.map(direction => bullet(direction, true)),
      drawing(pictures[index], index + 1, 6.65, 2.4),
      paragraph(run(pictures[index].caption, {color:"175FB5",size:19}), {after:70}),
      answerBox(index === 0 ? "What I did or decided" : index === 1 ? "What I noticed or measured" : "What I changed and why", 3)
    ]),
    paragraph(run(optionalReflection ? "Optional checkout" : "What to turn in"), { style: "Heading1", after: 80, keepNext: true }),
    paragraph(run(lesson.turnIn), { keepNext: true }),
    drawing(pictures.at(-1), pictures.length, 6.65, 2.4),
    paragraph(run("Worked example. " + pictures.at(-1).caption, {color:"175FB5",size:19}), {after:70}),
    answerBox("Where my work is, or what I shared with my teacher", 2),
    heading("You are done when"),
    ...sentences(lesson.success).map(line => bullet(`[ ]  ${line}`)),
    lesson.adapt.grade5 !== undefined
      ? paragraph([run("Grade 5 target: ", { bold: true }), run(lesson.adapt.grade5), run("    Grade 6 target: ", { bold: true }), run(lesson.adapt.grade6)], { after: 160 })
      : paragraph(run(""), { after: 40 }),
    heading("Reflect"),
    answerBox("At first I ___. Then I changed ___ because ___.", 3),
    heading("Finished early? Next challenge"),
    paragraph(run(lesson.extension)),
    answerBox("What I tried for the next challenge (optional)", 2),
    paragraph(run(`Made from the live lesson on CIRC HQ. Companion file: CIRC-${entry.stem}-Student.pdf.`, { color: "52618A", size: 16 }), { after: 0 })
  ].join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document ${W} ${WORD_PICTURE_NAMESPACES}><w:body>${body}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>`;
}

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles ${W}>
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Aptos" w:hAnsi="Aptos" w:cs="Aptos" w:eastAsia="Aptos"/><w:sz w:val="23"/><w:szCs w:val="23"/><w:color w:val="102B50"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:qFormat/><w:rPr><w:b/><w:sz w:val="44"/><w:szCs w:val="44"/><w:color w:val="102B50"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="30"/><w:szCs w:val="30"/><w:color w:val="175FB5"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="160" w:after="60"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:ind w:left="720"/></w:pPr></w:style>
</w:styles>`;

const NUMBERING = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="&#8226;"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`;

const CONTENT_TYPES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`;

const ROOT_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`;

const DOCUMENT_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/></Relationships>`;

function coreProperties(title) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xml(title)} response sheet</dc:title><dc:creator>CIRC HQ</dc:creator><dc:language>en-US</dc:language><dcterms:created xsi:type="dcterms:W3CDTF">2026-10-11T00:00:00Z</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">2026-10-11T00:00:00Z</dcterms:modified></cp:coreProperties>`;
}

export function buildResponseSheet(entry) {
  const theme = labPresentation(entry);
  const pictures = picturesFor(entry);
  loadPictures(pictures);
  const relationships = theme ? DOCUMENT_RELS.replace("</Relationships>", theme.guides.map((url,index) =>
    '<Relationship Id="guide' + (index+5) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="' + xml(url) + '" TargetMode="External"/>').join("") + "</Relationships>") : DOCUMENT_RELS;
  return buildZip([
    ["[Content_Types].xml", CONTENT_TYPES.replace("</Types>", '<Default Extension="jpg" ContentType="image/jpeg"/></Types>')],
    ["_rels/.rels", ROOT_RELS],
    ["docProps/core.xml", coreProperties(entry.title)],
    ["word/document.xml", responseSheetXml(entry, pictures)],
    ["word/styles.xml", STYLES],
    ["word/numbering.xml", NUMBERING],
    ["word/_rels/document.xml.rels", relationships.replace("</Relationships>", pictures.map((v,i) => `<Relationship Id="image${i+1}" Type="${REL}/image" Target="media/${v.tag}.jpg"/>`).join("") + "</Relationships>")],
    ...pictures.map(v => ["word/media/" + v.tag + ".jpg", converted.get(v.src).bytes])
  ]);
}

export async function buildResponseSheets({ only = null, out = HANDOUT_FOLDER, log = () => {} } = {}) {
  const entries = listHandouts().filter(entry => !only || entry.stem === only);
  if (!entries.length) throw new Error(`No lesson matches ${only}`);
  await mkdir(path.join(ROOT, ...out.split("/")), { recursive: true });
  const results = [];
  loadPictures(entries.flatMap(picturesFor));
  for (const entry of entries) {
    const bytes = buildResponseSheet(entry);
    await writeFile(path.join(ROOT, ...entry.files.docx.split("/")), bytes);
    results.push({ stem: entry.stem, file: entry.files.docx, bytes: bytes.length });
    log(`written   ${entry.files.docx} (${bytes.length} bytes)`);
  }
  return results;
}

const executedDirectly = process.argv[1] && import.meta.url === new URL(`file://${path.resolve(process.argv[1]).replaceAll("\\", "/")}`).href;
if (executedDirectly) {
  const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;
  await buildResponseSheets({ only, log: line => process.stdout.write(`${line}\n`) });
}
