import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  DONE_STORAGE_KEY,
  filterLessons,
  findMidDecemberMeeting,
  focusFilterLabel,
  getGradeLessons,
  getUpNextLesson,
  loadDoneState,
  markNextDoneAndAdvance,
  markRangeDone,
  renderLessonsChecklist,
  saveDoneState,
  toggleLessonDone
} from "../src/lessons-checklist.js";
import { listMeetings, resolveMeeting } from "../src/model/playbooks.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

class FakeNode {
  constructor(tagName) {
    this.tagName = tagName;
    this.className = "";
    this.textContent = "";
    this.children = [];
    this.attributes = new Map();
    this.listeners = new Map();
    this.scrolled = false;
    this.focused = false;
  }
  append(...children) {
    for (const child of children) if (child) this.children.push(child);
  }
  replaceChildren(...children) {
    this.children = children.filter(Boolean);
  }
  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }
  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }
  addEventListener(type, listener) {
    this.listeners.set(type, listener);
  }
  click() {
    this.listeners.get("click")?.({ currentTarget: this, preventDefault() {} });
  }
  scrollIntoView() {
    this.scrolled = true;
  }
  focus() {
    this.focused = true;
  }
  querySelector(selector) {
    if (selector.startsWith("#")) {
      const targetId = selector.slice(1);
      if (this.getAttribute("id") === targetId) return this;
    }
    for (const child of this.children) {
      const found = child.querySelector?.(selector);
      if (found) return found;
    }
    return null;
  }
}

const fakeDocument = {
  createElement: tag => new FakeNode(tag),
  createTextNode: text => ({ textContent: String(text), children: [] })
};

function textOf(node) {
  return [node.textContent, ...(node.children ?? []).map(textOf)].filter(Boolean).join(" ");
}

function findAll(node, predicate, out = []) {
  if (predicate(node)) out.push(node);
  for (const child of node.children ?? []) findAll(child, predicate, out);
  return out;
}

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: key => map.delete(key)
  };
}

test("lessons checklist dynamically loads all 32 Playbook A lessons for Grade 5 and Grade 6", () => {
  const playbookMeetings = listMeetings("a");
  assert.equal(playbookMeetings.length, 32);

  for (const grade of [5, 6]) {
    const lessons = getGradeLessons(grade);
    assert.equal(lessons.length, 32);
    assert.deepEqual(lessons.map(item => item.number), Array.from({ length: 32 }, (_, i) => i + 1));
    for (const item of lessons) {
      const expected = resolveMeeting("a", item.number, { grade }).lesson;
      assert.equal(item.title, expected.title);
      assert.equal(item.ref, expected.ref);
      assert.equal(item.classroomHref, `classroom.html?playbook=a&meeting=${item.number}&grade=${grade}`);
      assert.equal(item.studentHref, `student.html?playbook=a&meeting=${item.number}&grade=${grade}`);
      assert.equal(item.guideHref, `classroom-guide.html?playbook=a&meeting=${item.number}&grade=${grade}`);
    }
  }
});

test("persistence uses circ_simple_done_v1 and recovers cleanly from malformed data", () => {
  assert.equal(DONE_STORAGE_KEY, "circ_simple_done_v1");
  const storage = memoryStorage();
  assert.deepEqual(loadDoneState(storage).state, { version: 1, g5: [], g6: [] });

  const toggled = toggleLessonDone({ version: 1, g5: [], g6: [] }, 5, 10);
  assert.equal(toggled.done, true);
  const saved = saveDoneState(toggled.state, storage);
  assert.equal(saved.ok, true);
  assert.deepEqual(JSON.parse(storage.getItem("circ_simple_done_v1")), { version: 1, g5: [10], g6: [] });

  const reloaded = loadDoneState(storage);
  assert.equal(reloaded.error, null);
  assert.deepEqual(reloaded.state, { version: 1, g5: [10], g6: [] });

  const corrupt = memoryStorage({ [DONE_STORAGE_KEY]: "{not-valid-json" });
  const recovered = loadDoneState(corrupt);
  assert.deepEqual(recovered.state, { version: 1, g5: [], g6: [] });
  assert.ok(recovered.error);
});

test("filters, Mid-December lookup, and UP NEXT advance work for both grades", () => {
  const g5 = getGradeLessons(5);
  const g6 = getGradeLessons(6);

  assert.equal(findMidDecemberMeeting(g5), 10);
  assert.equal(findMidDecemberMeeting(g6), 10);
  assert.equal(focusFilterLabel(5), "KidWind & Multimeters");
  assert.equal(focusFilterLabel(6), "CIRC Tank");

  const g5Focus = filterLessons(g5, new Set(), "focus");
  assert.deepEqual(g5Focus.map(item => item.number), [10, 11, 12, 13]);

  const g6Focus = filterLessons(g6, new Set(), "focus");
  assert.ok(g6Focus.length >= 15);
  assert.ok(g6Focus.every(item => item.ref.includes("tank")));

  let state = markRangeDone({ version: 1, g5: [], g6: [] }, 5, 9);
  assert.equal(getUpNextLesson(g5, new Set(state.g5)).number, 10);
  const advanced = markNextDoneAndAdvance(state, 5, g5);
  assert.equal(advanced.completed.number, 10);
  assert.equal(advanced.upNext.number, 11);
  assert.ok(advanced.state.g5.includes(10));
});

test("interactive UI supports tabs, UP NEXT advance, per-card Mark Done, filters, and Mid-December jump", () => {
  const root = new FakeNode("main");
  const storage = memoryStorage();
  const controller = renderLessonsChecklist(root, {
    documentRef: fakeDocument,
    storage,
    location: { search: "" },
    history: { replaceState() {} }
  });

  assert.equal(controller.getActiveGrade(), 5);
  assert.match(textOf(root.querySelector("#up-next-spotlight")), /UP NEXT/);
  assert.match(textOf(root.querySelector("#up-next-title")), /Neuro art and book checkout/);

  root.querySelector("#mark-current-advance").click();
  assert.deepEqual(JSON.parse(storage.getItem(DONE_STORAGE_KEY)).g5, [1]);
  assert.match(textOf(root.querySelector("#up-next-title")), /Canva logo 1/);

  const card3Btn = findAll(root, n => n.tagName === "button" && n.getAttribute("data-toggle-meeting") === "3")[0];
  card3Btn.click();
  assert.deepEqual(JSON.parse(storage.getItem(DONE_STORAGE_KEY)).g5, [1, 3]);

  const completedFilter = findAll(root, n => n.tagName === "button" && n.getAttribute("data-filter") === "completed")[0];
  completedFilter.click();
  assert.equal(findAll(root, n => n.tagName === "li" && n.getAttribute("data-meeting")).length, 2);

  root.querySelector("#jump-mid-december").click();
  assert.equal(controller.getActiveFilter(), "all");
  const decCard = root.querySelector("#lesson-card-10");
  assert.equal(decCard.scrolled, true);
  assert.equal(decCard.focused, true);

  root.querySelector("#tab-grade-6").click();
  assert.equal(controller.getActiveGrade(), 6);
  assert.ok(findAll(root, n => n.tagName === "button" && textOf(n).includes("CIRC Tank")).length === 1);
  assert.equal(findAll(root, n => n.tagName === "li" && n.getAttribute("data-meeting")).length, 32);
});

test("emblem SVG and lessons page contain no em dashes, en dashes, or unsafe external links", async () => {
  const files = [
    "assets/icons/circ-emblem.svg",
    "lessons.html",
    "lessons.css",
    "src/lessons-checklist.js",
    "index.html",
    "mission-control.html",
    "classroom.html",
    "student.html"
  ];
  for (const rel of files) {
    const content = await readFile(path.join(ROOT, rel), "utf8");
    assert.doesNotMatch(content, /[\u2013\u2014]/u, `${rel} must not contain em or en dashes`);
  }
  const emblem = await readFile(path.join(ROOT, "assets/icons/circ-emblem.svg"), "utf8");
  assert.match(emblem, /#273142/i);
  assert.match(emblem, /#38b6f0/i);
  assert.match(emblem, /#facc15/i);
  assert.match(emblem, /#fb923c/i);
  assert.match(emblem, /#146ca4/i);

  for (const page of ["index.html", "classroom.html", "student.html", "lessons.html"]) {
    const html = await readFile(path.join(ROOT, page), "utf8");
    assert.match(html, /assets\/icons\/circ-emblem\.svg/, `${page} should wire circ-emblem.svg`);
  }
  for (const page of ["index.html", "classroom.html"]) {
    const html = await readFile(path.join(ROOT, page), "utf8");
    assert.match(html, /href="lessons\.html"/, `${page} should link to lessons.html`);
  }
});
