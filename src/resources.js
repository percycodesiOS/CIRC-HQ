// Handouts and guides. Curriculum only: like the student page, this module
// and everything it imports never read browser storage, a schedule, a class
// list or cloud data. Filters live in memory and in nothing else.
import { browserPictureUrl, finishedVisualFor } from "./model/step-visuals.js";
import { PLAYBOOKS, buildStudentLink, getPlaybook, KIDWIND_BINDER } from "./model/playbooks.js";
import { listHandouts, searchHandouts } from "./model/lesson-finder.js";
import { buildIcon, createBuilder } from "./ui/playbook-view.js";

// Reviewed public guides. Annual PDF page counts come from the generated files.
export const GUIDES = Object.freeze([
  {
    title: "KidWind power company student binder",
    file: KIDWIND_BINDER[0].url,
    pages: 8,
    audience: "Student",
    status: "current",
    statusLabel: "Grade 5",
    note: KIDWIND_BINDER[0].description
  },
  {
    title: "KidWind power company presentation starter",
    file: KIDWIND_BINDER.find(resource => resource.presentationStarter).url,
    audience: "Student",
    format: "Editable PowerPoint",
    status: "current",
    statusLabel: "Grade 5",
    note: KIDWIND_BINDER.find(resource => resource.presentationStarter).description
  },
  {
    title: "KidWind finished student example",
    file: KIDWIND_BINDER.find(resource => resource.presentationExample).url,
    audience: "Student", format: "Example PowerPoint", status: "current", statusLabel: "Grade 5",
    note: KIDWIND_BINDER.find(resource => resource.presentationExample).description
  },
  {
    title: "Connect the dots: Ethernet lab",
    file: "assets/guides/CIRC-Network-Lab.pdf",
    pages: 5,
    audience: "Student and teacher",
    status: "current",
    statusLabel: "Current",
    note: "Two visits: build and test practice cables, use the T568B diagram and record wire-map results. Includes teacher setup and a blank check-in tracker."
  },
  {
    title: "Classroom Toolkit",
    file: "assets/guides/CIRC-Classroom-Toolkit.pdf",
    pages: 23,
    audience: "Teacher",
    status: "current",
    statusLabel: "Current",
    note: "Circuit Rescue, the logo-to-jingle companion and the optional NeuroArt finish check."
  },
  {
    title: "Full-year teacher guide",
    file: "assets/guides/CIRC-Teacher-Guide.pdf",
    pages: 402,
    audience: "Teacher",
    status: "current",
    statusLabel: "Updated December 1",
    note: "Illustrated teaching steps, finished examples, classroom routines and paper alternatives for both playbooks and the earlier grade links. Grade 5 turbine lessons run alongside Grade 6 CIRC Tank. Both grades build and test an Operation-style Makey Makey game. Print only the lesson you need."
  },
  {
    title: "Classroom screen cards",
    file: "assets/guides/CIRC-Classroom-Cards.pdf",
    pages: 849,
    audience: "Projection",
    status: "current",
    statusLabel: "Updated December 1",
    note: "Project one illustrated step at a time. Bookmarks cover both playbooks, earlier grade links, the two opening rotations and the paper alternatives."
  },
  {
    title: "Build stations: student packet",
    file: "assets/guides/CIRC-Station-Week-Student-Packet.pdf",
    pages: 10,
    audience: "Student",
    status: "current",
    statusLabel: "Current",
    note: "Project steps, a group check and a short reflection for the build-station lesson. Keep one at each table."
  },
  {
    title: "Build stations: teacher guide",
    file: "assets/guides/CIRC-Station-Week-Teacher-Guide.pdf",
    pages: 7,
    audience: "Teacher",
    status: "current",
    statusLabel: "Current",
    note: "Setup, called-group timing and checks for the build-station lesson."
  },
  {
    title: "ECTV interview and edit handout",
    file: "assets/guides/ECTV-Interview-Edit-Handout.pdf",
    pages: 4,
    audience: "Student",
    status: "current",
    statusLabel: "Current",
    note: "Illustrated morning-show handout: turn your footage into a story."
  }
]);

function readFilters(search) {
  const params = new URLSearchParams(String(search ?? "").replace(/^\?/, ""));
  const grade = Number(params.get("grade"));
  const playbook = params.get("playbook");
  const meeting = Number(params.get("meeting"));
  return {
    grade: grade === 5 || grade === 6 ? grade : null,
    playbook: getPlaybook(playbook) ? playbook : null,
    meeting: Number.isInteger(meeting) && meeting > 0 ? meeting : null,
    query: params.get("q") ?? ""
  };
}

export function renderResourceHub(root, { location = globalThis.location, documentRef = globalThis.document } = {}) {
  const h = createBuilder(documentRef);
  const filters = { format: null, ...readFilters(location?.search) };
  const highlight = filters.playbook && filters.meeting ? { playbook: filters.playbook, meeting: filters.meeting } : null;

  const input = h("input", { attributes: { type: "search", id: "resource-search", placeholder: "Lesson name, unit or keyword", autocomplete: "off" } });
  input.value = filters.query;
  const count = h("p", { className: "student-finder-count", attributes: { "aria-live": "polite" } });
  const listHost = h("ol", { className: "resource-list" });
  const buttons = [];
  const filterButton = (text, isOn, onPress) => {
    const button = h("button", { className: "student-filter", text, attributes: { type: "button", "aria-pressed": String(isOn()) }, onClick: () => { onPress(); refresh(); } });
    buttons.push([button, isOn]);
    return button;
  };
  const formatSelect = h("select", { attributes: { id: "resource-format" } }, [
    h("option", { text: "All formats", attributes: { value: "" } }),
    h("option", { text: "Student handout (PDF)", attributes: { value: "pdf" } }),
    h("option", { text: "Response sheet (Word)", attributes: { value: "docx" } }),
    h("option", { text: "Lessons with a no-device paper path", attributes: { value: "paper" } })
  ]);
  formatSelect.addEventListener("change", () => { filters.format = formatSelect.value || null; refresh(); });

  function fileName(file) { return file.slice(file.lastIndexOf("/") + 1); }

  function placeNumber(entry) {
    const preferred = filters.playbook ? entry.places.find(place => place.playbook === filters.playbook) : null;
    const place = preferred ?? entry.places[0];
    return place.supplementalId ? "Extra" : `${place.playbook.toUpperCase()}${place.meeting}`;
  }

  function item(entry) {
    const place = filters.playbook ? entry.places.find(item => item.playbook === filters.playbook) ?? entry.places[0] : entry.places[0];
    const isNow = highlight
      ? entry.places.some(item => item.playbook === highlight.playbook && item.meeting === highlight.meeting)
      : entry.places.some(item => item.playbook === PLAYBOOKS[0].id && item.meeting === PLAYBOOKS[0].nextMeeting);
    const isDone = entry.places.every(item => item.done);
    const studentHref = buildStudentLink({
      playbook: place.playbook,
      meeting: place.meeting,
      grade: place.path === "g5" ? 5 : place.path === "g6" ? 6 : filters.grade,
      option: place.path === "on-track" ? "on-track" : null,
      lesson: place.supplementalId
    });
    const finish = finishedVisualFor(entry);
    const showPdf = filters.format !== "docx";
    const showDocx = filters.format !== "pdf" && filters.format !== "paper";
    return h("li", { className: `resource-item${isNow ? " is-now" : ""}${isDone ? " is-done" : ""}` }, [
      h("span", { className: "resource-number", text: placeNumber(entry), attributes: { "aria-hidden": "true" } }),
      h("div", { className: "resource-copy" }, [
        h("strong", { text: entry.title }),
        finish ? h("img", { className: "resource-example", attributes: { src: browserPictureUrl(finish), alt: finish.alt, loading: "lazy", decoding: "async" } }) : null,
        h("span", { className: "resource-where", text: `${entry.gradeLabel}. ${entry.places.map(item => item.label).join("; ")}.${isNow ? " Up next." : ""}` }),
        h("span", { className: "resource-file", text: `${fileName(entry.files.pdf)} and ${fileName(entry.files.docx)}` }),
        h("div", { className: "resource-actions" }, [
          showPdf ? h("a", { className: "is-primary", attributes: { href: entry.files.pdf, target: "_blank", rel: "noopener", "aria-label": `${entry.title}, student handout PDF` } }, [buildIcon(h, "download"), h("span", { text: "Student PDF" })]) : null,
          showDocx ? h("a", { attributes: { href: entry.files.docx, "aria-label": `${entry.title}, response sheet for Word` } }, [buildIcon(h, "download"), h("span", { text: "Response sheet" })]) : null,
          h("a", { attributes: { href: studentHref, "aria-label": `${entry.title} on the student page` } }, [h("span", { text: "Open on screen" })])
        ])
      ])
    ]);
  }

  function refresh() {
    for (const [button, isOn] of buttons) button.setAttribute("aria-pressed", String(isOn()));
    const entries = searchHandouts({ query: filters.query, grade: filters.grade, playbook: filters.playbook, format: filters.format });
    const total = listHandouts().length;
    const scope = [filters.playbook ? getPlaybook(filters.playbook).name : "both playbooks", filters.grade ? `grade ${filters.grade}` : "grades 5 and 6"].join(", ");
    count.textContent = `${entries.length === total ? total : `${entries.length} of ${total}`} lessons, ${scope}. Files open in a new tab.`;
    listHost.replaceChildren(...(entries.length ? entries.map(item) : [h("li", { className: "student-finder-empty", text: "No lesson matches that. Try fewer words or clear a filter." })]));
  }
  input.addEventListener("input", () => { filters.query = input.value; refresh(); });

  const filterForm = h("form", { className: "resource-filters", attributes: { "aria-label": "Filter the handouts" } }, [
    h("label", { className: "student-search", attributes: { for: "resource-search" } }, [buildIcon(h, "search"), h("span", { className: "visually-hidden", text: "Search handouts" }), input]),
    h("fieldset", {}, [
      h("legend", { text: "Grade" }),
      h("div", { className: "student-filters" }, [
        filterButton("Grade 5", () => filters.grade === 5, () => { filters.grade = filters.grade === 5 ? null : 5; }),
        filterButton("Grade 6", () => filters.grade === 6, () => { filters.grade = filters.grade === 6 ? null : 6; })
      ])
    ]),
    h("fieldset", {}, [
      h("legend", { text: "Playbook" }),
      h("div", { className: "student-filters" }, PLAYBOOKS.map(playbook =>
        filterButton(`${playbook.name}, ${playbook.status.toLowerCase()}`, () => filters.playbook === playbook.id, () => { filters.playbook = filters.playbook === playbook.id ? null : playbook.id; })))
    ]),
    h("label", { text: "Format", attributes: { for: "resource-format" } }, [formatSelect])
  ]);
  filterForm.addEventListener("submit", event => event?.preventDefault?.());

  const guides = h("aside", { className: "resource-guides", attributes: { "aria-labelledby": "resource-guides-title" } }, [
    h("h2", { text: "Guides and teacher references", attributes: { id: "resource-guides-title" } }),
    ...GUIDES.map(guide => h("article", { className: "resource-guide" }, [
      h("div", { className: "resource-guide-head" }, [
        h("strong", { text: guide.title }),
        h("span", { className: `resource-status is-${guide.status}`, text: guide.statusLabel })
      ]),
      h("p", { text: `${guide.audience}. ${guide.format ?? guide.pages + " pages"}. ${guide.note}` }),
      h("a", { text: fileName(guide.file), attributes: { href: guide.file, target: "_blank", rel: "noopener" } })
    ])),
    h("p", { className: "resource-private", text: "Teacher-only assessment notes, exemplar reasoning and answer keys are not on this site. They stay in the private teacher package." })
  ]);

  refresh();
  root.replaceChildren(
    h("div", { className: "student-page-wide" }, [
      h("div", { className: "page-heading" }, [
        h("p", { className: "eyebrow", text: "CIRC HQ | Grades 5 and 6" }),
        h("h1", { text: "Handouts and guides", attributes: { id: "resource-title", tabindex: "-1" } }),
        h("p", { className: "resource-lead", text: "Every lesson has a small PDF with real text, headings and page numbers, plus a Word response sheet students can type in. Pick a grade and playbook, then download only the lesson you need. Full-year references are in the guides section." })
      ]),
      filterForm,
      h("div", { className: "resource-layout" }, [
        h("section", { attributes: { "aria-labelledby": "resource-list-title" } }, [
          h("div", { className: "resource-list-head" }, [
            h("h2", { text: "Lesson handouts", attributes: { id: "resource-list-title" } }),
            count
          ]),
          listHost,
          h("p", { className: "resource-note", text: "One file pattern: CIRC, the lesson name, then Student (PDF) or Response (Word). The number shows where the lesson sits in the chosen playbook." })
        ]),
        guides
      ])
    ])
  );
  return { refresh };
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
  const root = document.getElementById("resource-main");
  if (root) renderResourceHub(root);
}
