// Dead-simple Playbook A lesson checklist for Grades 5 and 6.
// Dynamically reads all 32 lessons per grade from src/model/playbooks.js.
// Persists completion locally in localStorage under circ_simple_done_v1.
import {
  STRANDS,
  buildStudentLink,
  getPlaybook,
  listMeetings,
  resolveMeeting
} from "./model/playbooks.js";

export const DONE_STORAGE_KEY = "circ_simple_done_v1";
export const PLAYBOOK_ID = "a";

const STRAND_MAP = new Map(STRANDS.map(strand => [strand.id, strand.short]));

function gradeKey(grade) {
  return grade === 6 ? "g6" : "g5";
}

function validGrade(value) {
  return Number(value) === 6 ? 6 : 5;
}

function createEl(documentRef, tag, attrs = {}, children = []) {
  const node = documentRef.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value === null || value === undefined) continue;
    if (key === "className") node.className = value;
    else if (key === "text") node.textContent = String(value);
    else if (key === "onClick" && typeof value === "function") node.addEventListener("click", value);
    else node.setAttribute(key, value === true ? "" : String(value));
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child !== null && child !== undefined && child !== false) {
      node.append(typeof child === "string" ? documentRef.createTextNode(child) : child);
    }
  }
  return node;
}

export function getGradeLessons(grade) {
  const g = validGrade(grade);
  const meetings = listMeetings(PLAYBOOK_ID);
  return meetings.map(meeting => {
    const resolved = resolveMeeting(PLAYBOOK_ID, meeting.number, { grade: g });
    const lesson = resolved?.lesson;
    const onTrack = meeting.kind === "flex"
      ? resolveMeeting(PLAYBOOK_ID, meeting.number, { grade: g, option: "on-track" })?.lesson ?? null
      : null;
    const classroomHref = buildStudentLink({ playbook: PLAYBOOK_ID, meeting: meeting.number, grade: g }, "classroom.html");
    const guideHref = buildStudentLink({ playbook: PLAYBOOK_ID, meeting: meeting.number, grade: g }, "classroom-guide.html");
    const studentHref = buildStudentLink({ playbook: PLAYBOOK_ID, meeting: meeting.number, grade: g }, "student.html");
    const onTrackHref = onTrack
      ? buildStudentLink({ playbook: PLAYBOOK_ID, meeting: meeting.number, grade: g, option: "on-track" }, "classroom.html")
      : null;
    return {
      number: meeting.number,
      code: `A${meeting.number}`,
      grade: g,
      kind: meeting.kind,
      unit: meeting.unit,
      season: meeting.season,
      note: meeting.note ?? "",
      ref: lesson?.ref ?? "",
      title: lesson?.title ?? `Meeting ${meeting.number}`,
      goal: lesson?.goal ?? "",
      minutes: lesson?.minutes ?? 35,
      strands: (lesson?.strands ?? []).map(id => STRAND_MAP.get(id) ?? id),
      onTrackTitle: onTrack?.title ?? "",
      classroomHref,
      guideHref,
      studentHref,
      onTrackHref
    };
  });
}

export function isFocusLesson(item) {
  const haystack = `${item.ref} ${item.title} ${item.goal} ${item.unit}`.toLowerCase();
  if (item.grade === 5) {
    return item.ref.includes("kidwind") || item.ref.includes("meter") || /kidwind|multimeter|meter|voltage/.test(haystack);
  }
  return item.ref.includes("tank") || /circ tank|\btank\b/.test(haystack);
}

export function focusFilterLabel(grade) {
  return validGrade(grade) === 5 ? "KidWind & Multimeters" : "CIRC Tank";
}

export function findMidDecemberMeeting(lessons) {
  const bySeason = lessons.find(item => /december/i.test(item.season));
  if (bySeason) return bySeason.number;
  const byUnit = lessons.find(item => /kidwind|tank/i.test(item.unit));
  return byUnit ? byUnit.number : (lessons[9]?.number ?? lessons[0]?.number ?? 1);
}

export function createEmptyDoneState() {
  return { version: 1, g5: [], g6: [] };
}

function normalizeMeetingList(raw, maxNumber) {
  if (!Array.isArray(raw)) return [];
  const valid = new Set();
  for (const value of raw) {
    const num = Number(value);
    if (Number.isInteger(num) && num >= 1 && num <= maxNumber) valid.add(num);
  }
  return [...valid].sort((a, b) => a - b);
}

export function loadDoneState(storage = globalThis.localStorage, maxNumber = 32) {
  if (!storage || typeof storage.getItem !== "function") {
    return { state: createEmptyDoneState(), error: null };
  }
  try {
    const raw = storage.getItem(DONE_STORAGE_KEY);
    if (!raw) return { state: createEmptyDoneState(), error: null };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return { state: createEmptyDoneState(), error: "Saved progress looked unusual and was ignored." };
    }
    return {
      state: {
        version: 1,
        g5: normalizeMeetingList(parsed.g5, maxNumber),
        g6: normalizeMeetingList(parsed.g6, maxNumber)
      },
      error: null
    };
  } catch {
    return { state: createEmptyDoneState(), error: "Could not read saved checklist progress from this browser." };
  }
}

export function saveDoneState(state, storage = globalThis.localStorage, maxNumber = 32) {
  const clean = {
    version: 1,
    g5: normalizeMeetingList(state?.g5, maxNumber),
    g6: normalizeMeetingList(state?.g6, maxNumber)
  };
  if (!storage || typeof storage.setItem !== "function") {
    return { ok: false, state: clean, error: "Browser storage is unavailable, so changes apply to this view only." };
  }
  try {
    storage.setItem(DONE_STORAGE_KEY, JSON.stringify(clean));
    return { ok: true, state: clean, error: null };
  } catch {
    return { ok: false, state: clean, error: "Could not save checklist progress to browser storage." };
  }
}

export function doneSetForGrade(state, grade) {
  return new Set(state?.[gradeKey(grade)] ?? []);
}

export function toggleLessonDone(state, grade, meetingNumber) {
  const key = gradeKey(grade);
  const next = new Set(state?.[key] ?? []);
  const wasDone = next.has(meetingNumber);
  if (wasDone) next.delete(meetingNumber);
  else next.add(meetingNumber);
  return {
    state: {
      version: 1,
      g5: key === "g5" ? [...next].sort((a, b) => a - b) : [...(state?.g5 ?? [])],
      g6: key === "g6" ? [...next].sort((a, b) => a - b) : [...(state?.g6 ?? [])]
    },
    done: !wasDone
  };
}

export function getUpNextLesson(lessons, doneSet) {
  return lessons.find(item => !doneSet.has(item.number)) ?? null;
}

export function markNextDoneAndAdvance(state, grade, lessons) {
  const currentDone = doneSetForGrade(state, grade);
  const current = getUpNextLesson(lessons, currentDone);
  if (!current) return { state, completed: null, upNext: null };
  const toggled = toggleLessonDone(state, grade, current.number);
  const nextDone = doneSetForGrade(toggled.state, grade);
  return {
    state: toggled.state,
    completed: current,
    upNext: getUpNextLesson(lessons, nextDone)
  };
}

export function markRangeDone(state, grade, upToMeeting) {
  const key = gradeKey(grade);
  const next = new Set(state?.[key] ?? []);
  for (let n = 1; n <= upToMeeting; n += 1) next.add(n);
  return {
    version: 1,
    g5: key === "g5" ? [...next].sort((a, b) => a - b) : [...(state?.g5 ?? [])],
    g6: key === "g6" ? [...next].sort((a, b) => a - b) : [...(state?.g6 ?? [])]
  };
}

export function filterLessons(lessons, doneSet, filterId) {
  if (filterId === "remaining") return lessons.filter(item => !doneSet.has(item.number));
  if (filterId === "focus") return lessons.filter(isFocusLesson);
  if (filterId === "completed") return lessons.filter(item => doneSet.has(item.number));
  return lessons;
}

function groupByUnit(lessons) {
  const groups = [];
  const byTitle = new Map();
  for (const item of lessons) {
    const key = `${item.unit}||${item.season}`;
    if (!byTitle.has(key)) {
      const group = { unit: item.unit, season: item.season, items: [] };
      byTitle.set(key, group);
      groups.push(group);
    }
    byTitle.get(key).items.push(item);
  }
  return groups;
}

function initialGradeFromSearch(search) {
  const params = new URLSearchParams(String(search ?? "").replace(/^\?/, ""));
  return params.get("grade") === "6" ? 6 : 5;
}

export function renderLessonsChecklist(root, {
  documentRef = globalThis.document,
  storage = globalThis.localStorage,
  location = globalThis.location,
  history = globalThis.history
} = {}) {
  if (!root || !documentRef) throw new Error("lessons-checklist-root-required");
  const playbook = getPlaybook(PLAYBOOK_ID);
  const lessonsByGrade = {
    5: getGradeLessons(5),
    6: getGradeLessons(6)
  };
  const totalLessons = lessonsByGrade[5].length;
  const loaded = loadDoneState(storage, totalLessons);

  let doneState = loaded.state;
  let activeGrade = initialGradeFromSearch(location?.search);
  let activeFilter = "all";
  let statusMessage = loaded.error ?? "";
  let statusWarning = Boolean(loaded.error);
  let undoSnapshot = null;
  let confirmReset = false;
  let highlightedMeeting = null;

  const h = (tag, attrs, children) => createEl(documentRef, tag, attrs, children);

  function persist(nextState, message, snapshot = null) {
    const saved = saveDoneState(nextState, storage, totalLessons);
    doneState = saved.state;
    undoSnapshot = snapshot;
    confirmReset = false;
    if (!saved.ok) {
      statusMessage = saved.error;
      statusWarning = true;
    } else {
      statusMessage = message;
      statusWarning = false;
    }
    paint();
  }

  function switchGrade(grade) {
    const nextGrade = validGrade(grade);
    if (nextGrade === activeGrade) return;
    activeGrade = nextGrade;
    activeFilter = "all";
    confirmReset = false;
    highlightedMeeting = null;
    if (typeof history?.replaceState === "function") {
      try {
        const params = new URLSearchParams(String(location?.search ?? "").replace(/^\?/, ""));
        params.set("grade", String(nextGrade));
        history.replaceState(null, "", `?${params.toString()}`);
      } catch {
        // Ignore URL update errors in restricted environments.
      }
    }
    paint();
  }

  function jumpToMidDecember() {
    const lessons = lessonsByGrade[activeGrade];
    const targetNumber = findMidDecemberMeeting(lessons);
    const doneSet = doneSetForGrade(doneState, activeGrade);
    const visible = filterLessons(lessons, doneSet, activeFilter);
    if (!visible.some(item => item.number === targetNumber)) {
      activeFilter = "all";
    }
    highlightedMeeting = targetNumber;
    statusMessage = `Jumped to Mid-December: A${targetNumber} (${lessons.find(item => item.number === targetNumber)?.title ?? ""}).`;
    statusWarning = false;
    undoSnapshot = null;
    paint();
    const card = root.querySelector?.(`#lesson-card-${targetNumber}`);
    card?.scrollIntoView?.({ behavior: "smooth", block: "center" });
    card?.focus?.();
  }

  function buildSpotlight(lessons, doneSet) {
    const upNext = getUpNextLesson(lessons, doneSet);
    if (!upNext) {
      return h("section", {
        className: "up-next-card is-all-done",
        id: "up-next-spotlight",
        "aria-label": "All lessons complete"
      }, [
        h("div", { className: "up-next-badges" }, [
          h("span", { className: "pill-up-next", text: "ALL 32 DONE" }),
          h("span", { className: "meta-pill", text: `Grade ${activeGrade} · ${playbook?.name ?? "Playbook A"}` })
        ]),
        h("div", { className: "up-next-body" }, [
          h("h2", { text: `Every Grade ${activeGrade} Playbook A lesson is checked off.` }),
          h("p", { text: "You can switch tabs for the other grade, uncheck any lesson below, or reset this grade when starting fresh." })
        ]),
        h("div", { className: "up-next-actions" }, [
          h("button", {
            type: "button",
            className: "helper-btn",
            text: "Show completed lessons",
            onClick: () => { activeFilter = "completed"; paint(); }
          })
        ])
      ]);
    }

    const previousState = structuredClone(doneState);
    return h("section", {
      className: "up-next-card",
      id: "up-next-spotlight",
      "aria-labelledby": "up-next-title"
    }, [
      h("div", { className: "up-next-badges" }, [
        h("span", { className: "pill-up-next", text: "UP NEXT" }),
        h("span", { className: "meta-pill", text: `${upNext.code} · Lesson ${upNext.number} of ${totalLessons}` }),
        h("span", { className: "meta-pill", text: `${upNext.unit} · ${upNext.season}` }),
        h("span", { className: "meta-pill", text: `${upNext.minutes} min` })
      ]),
      h("div", { className: "up-next-body" }, [
        h("h2", { id: "up-next-title", text: upNext.title }),
        h("p", { text: upNext.goal }),
        upNext.onTrackTitle
          ? h("p", { className: "up-next-note", text: `Flex on-track option: ${upNext.onTrackTitle}` })
          : null
      ]),
      h("div", { className: "up-next-actions" }, [
        h("button", {
          type: "button",
          id: "mark-current-advance",
          className: "btn-advance",
          text: "Mark Current Done & Advance",
          onClick: () => {
            const result = markNextDoneAndAdvance(doneState, activeGrade, lessons);
            if (!result.completed) return;
            const nextText = result.upNext
              ? `Up next: ${result.upNext.code} ${result.upNext.title}.`
              : `All ${totalLessons} Grade ${activeGrade} lessons are now done.`;
            persist(result.state, `Marked ${result.completed.code} done. ${nextText}`, previousState);
          }
        }),
        h("a", { className: "btn-link", href: upNext.classroomHref, text: "Open Classroom View" }),
        h("a", { className: "btn-link", href: upNext.guideHref, text: "Teacher Guide" }),
        h("a", { className: "btn-link", href: upNext.studentHref, text: "Student View" })
      ])
    ]);
  }

  function buildLessonCard(item, doneSet, upNextNumber) {
    const isDone = doneSet.has(item.number);
    const isUpNext = item.number === upNextNumber;
    const isDec = /december/i.test(item.season);
    const classes = [
      "lesson-card",
      isDone ? "is-done" : "",
      isUpNext ? "is-up-next" : "",
      highlightedMeeting === item.number ? "is-highlighted" : ""
    ].filter(Boolean).join(" ");

    const previousState = structuredClone(doneState);
    return h("li", {
      id: `lesson-card-${item.number}`,
      className: classes,
      tabindex: "-1",
      "data-meeting": String(item.number)
    }, [
      h("div", { className: "lesson-num", "aria-hidden": "true", text: isDone ? `✓ ${item.code}` : item.code }),
      h("div", { className: "lesson-content" }, [
        h("div", { className: "lesson-title-row" }, [
          h("h3", { className: "lesson-title", text: item.title }),
          isUpNext ? h("span", { className: "card-badge is-next", text: "Up Next" }) : null,
          isDec ? h("span", { className: "card-badge is-dec", text: "December" }) : null,
          item.kind === "flex" ? h("span", { className: "card-badge is-flex", text: "Flex" }) : null,
          item.kind === "buffer" ? h("span", { className: "card-badge is-flex", text: "Buffer" }) : null
        ]),
        h("p", { className: "lesson-goal", text: item.goal }),
        h("div", { className: "lesson-meta-row" }, [
          h("span", { text: `Lesson ${item.number} of ${totalLessons} · ${item.minutes} min` }),
          item.onTrackTitle ? h("span", { text: `On-track: ${item.onTrackTitle}` }) : null,
          ...item.strands.map(strand => h("span", { className: "strand-tag", text: strand }))
        ]),
        h("div", { className: "lesson-links" }, [
          h("a", { className: "is-primary-link", href: item.classroomHref, text: "Classroom view" }),
          h("a", { href: item.guideHref, text: "Teacher guide" }),
          h("a", { href: item.studentHref, text: "Student view" }),
          item.onTrackHref ? h("a", { href: item.onTrackHref, text: "On-track lesson" }) : null
        ])
      ]),
      h("div", { className: "lesson-card-action" }, [
        h("button", {
          type: "button",
          className: "mark-done-btn",
          "aria-pressed": String(isDone),
          "data-toggle-meeting": String(item.number),
          text: isDone ? "Done ✓" : "Mark Done",
          onClick: () => {
            const toggled = toggleLessonDone(doneState, activeGrade, item.number);
            const actionLabel = toggled.done
              ? `Marked ${item.code} (${item.title}) done.`
              : `Marked ${item.code} (${item.title}) not done.`;
            persist(toggled.state, actionLabel, previousState);
          }
        })
      ])
    ]);
  }

  function paint() {
    const lessons = lessonsByGrade[activeGrade];
    const doneSet = doneSetForGrade(doneState, activeGrade);
    const doneCount = doneSet.size;
    const remainingCount = totalLessons - doneCount;
    const focusCount = lessons.filter(isFocusLesson).length;
    const percent = totalLessons ? Math.round((doneCount / totalLessons) * 100) : 0;
    const upNext = getUpNextLesson(lessons, doneSet);
    const midDecMeeting = findMidDecemberMeeting(lessons);
    const beforeDecUnchecked = midDecMeeting > 1
      && Array.from({ length: midDecMeeting - 1 }, (_, i) => i + 1).some(n => !doneSet.has(n));

    const g5Done = doneSetForGrade(doneState, 5).size;
    const g6Done = doneSetForGrade(doneState, 6).size;

    const header = h("section", { className: "grade-header", "aria-label": "Grade selector and progress" }, [
      h("div", { className: "grade-header-top" }, [
        h("div", { className: "grade-header-copy" }, [
          h("p", { className: "eyebrow", text: `${playbook?.name ?? "Playbook A"} · ${playbook?.year ?? "2026-27"} · Zero setup required` }),
          h("h1", { text: "All Lessons Checklist" }),
          h("p", { text: "Tap Mark Done on any lesson or press Mark Current Done & Advance. Progress saves straight to this browser." })
        ])
      ]),
      h("div", { className: "grade-tabs", role: "tablist", "aria-label": "Choose grade" }, [
        h("button", {
          type: "button",
          role: "tab",
          id: "tab-grade-5",
          className: "grade-tab",
          "aria-selected": String(activeGrade === 5),
          onClick: () => switchGrade(5)
        }, [
          h("span", { className: "grade-tab-label", text: "Grade 5 (All 32 Lessons)" }),
          h("span", { className: "grade-tab-count", text: `${g5Done}/${totalLessons} done` })
        ]),
        h("button", {
          type: "button",
          role: "tab",
          id: "tab-grade-6",
          className: "grade-tab",
          "aria-selected": String(activeGrade === 6),
          onClick: () => switchGrade(6)
        }, [
          h("span", { className: "grade-tab-label", text: "Grade 6 (All 32 Lessons)" }),
          h("span", { className: "grade-tab-count", text: `${g6Done}/${totalLessons} done` })
        ])
      ]),
      h("div", { className: "progress-row" }, [
        h("div", { className: "progress-meta" }, [
          h("span", {}, [
            `Grade ${activeGrade} progress: `,
            h("strong", { text: `${doneCount} of ${totalLessons} completed (${percent}%)` })
          ]),
          h("span", { text: `${remainingCount} remaining` })
        ]),
        h("div", { className: "progress-track", "aria-hidden": "true" }, [
          h("span", { className: "progress-fill", style: `width: ${percent}%` })
        ])
      ])
    ]);

    const statusBar = h("div", {
      className: statusWarning ? "status-bar is-warning" : "status-bar",
      role: "status",
      "aria-live": "polite",
      hidden: !statusMessage
    }, [
      h("span", { text: statusMessage }),
      undoSnapshot
        ? h("button", {
            type: "button",
            className: "undo-btn",
            text: "Undo",
            onClick: () => {
              const target = undoSnapshot;
              persist(target, "Undid last checklist change.", null);
            }
          })
        : null
    ]);

    const spotlight = buildSpotlight(lessons, doneSet);

    const filters = [
      { id: "all", label: `All ${totalLessons}`, count: totalLessons },
      { id: "remaining", label: "Remaining", count: remainingCount },
      { id: "focus", label: focusFilterLabel(activeGrade), count: focusCount },
      { id: "completed", label: "Completed", count: doneCount }
    ];

    const previousForCatchup = structuredClone(doneState);
    const previousForReset = structuredClone(doneState);
    const toolbar = h("section", { className: "checklist-toolbar", "aria-label": "Filter lessons and quick jump" }, [
      h("div", { className: "filter-pills", role: "group", "aria-label": "Lesson filters" }, filters.map(filter =>
        h("button", {
          type: "button",
          className: "filter-pill",
          "data-filter": filter.id,
          "aria-pressed": String(activeFilter === filter.id),
          onClick: () => {
            activeFilter = filter.id;
            highlightedMeeting = null;
            paint();
          }
        }, [
          h("span", { text: filter.label }),
          h("span", { className: "pill-count", text: `(${filter.count})` })
        ])
      )),
      h("div", { className: "toolbar-helpers" }, [
        h("button", {
          type: "button",
          id: "jump-mid-december",
          className: "helper-btn",
          text: "Jump to Mid-December",
          onClick: jumpToMidDecember
        }),
        beforeDecUnchecked
          ? h("button", {
              type: "button",
              id: "catch-up-december",
              className: "helper-btn is-subtle",
              text: `Mark A1-A${midDecMeeting - 1} Done`,
              onClick: () => {
                const updated = markRangeDone(doneState, activeGrade, midDecMeeting - 1);
                persist(updated, `Caught Grade ${activeGrade} up to Mid-December (A1-A${midDecMeeting - 1} marked done).`, previousForCatchup);
              }
            })
          : null,
        doneCount > 0
          ? h("button", {
              type: "button",
              id: "reset-grade",
              className: confirmReset ? "helper-btn is-danger" : "helper-btn is-subtle",
              text: confirmReset ? `Confirm reset Grade ${activeGrade}?` : `Reset Grade ${activeGrade}`,
              onClick: () => {
                if (!confirmReset) {
                  confirmReset = true;
                  paint();
                  return;
                }
                const key = gradeKey(activeGrade);
                const cleared = {
                  version: 1,
                  g5: key === "g5" ? [] : [...doneState.g5],
                  g6: key === "g6" ? [] : [...doneState.g6]
                };
                persist(cleared, `Reset Grade ${activeGrade} checklist.`, previousForReset);
              }
            })
          : null
      ])
    ]);

    const visibleLessons = filterLessons(lessons, doneSet, activeFilter);
    const listRegion = h("section", { className: "lessons-list-region", "aria-label": `Grade ${activeGrade} lessons` },
      visibleLessons.length
        ? groupByUnit(visibleLessons).map(group =>
            h("div", { className: "unit-group" }, [
              h("div", { className: "unit-heading" }, [
                h("h2", { text: group.unit }),
                h("span", { text: group.season })
              ]),
              h("ol", { className: "lesson-cards" }, group.items.map(item => buildLessonCard(item, doneSet, upNext?.number ?? null)))
            ])
          )
        : [
            h("div", { className: "empty-state" }, [
              h("p", { text: activeFilter === "completed" ? `No Grade ${activeGrade} lessons marked done yet.` : "No lessons match this filter." }),
              h("button", {
                type: "button",
                className: "helper-btn",
                text: `Show all ${totalLessons} lessons`,
                onClick: () => { activeFilter = "all"; paint(); }
              })
            ])
          ]
    );

    root.replaceChildren(header, statusBar, spotlight, toolbar, listRegion);
  }

  paint();
  return {
    getState: () => structuredClone(doneState),
    getActiveGrade: () => activeGrade,
    getActiveFilter: () => activeFilter,
    switchGrade,
    jumpToMidDecember
  };
}

export function initLessonsChecklist() {
  const root = document.getElementById("lessons-app");
  if (!root) return null;
  return renderLessonsChecklist(root);
}

if (typeof document !== "undefined" && document.getElementById("lessons-app")) {
  initLessonsChecklist();
}
