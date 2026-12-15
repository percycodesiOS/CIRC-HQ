import { admitLocalState, buildBoardProjection } from "./model/access.js";
import { buildAdminPlanDocument } from "./model/admin-plan.js";
import { loadCrewSignups, saveCrewSignup, removeCrewSignup } from "./model/crew-signup.js";
import {
  applyEcmsAnnouncementOutline,
  applyPreparedEcmsAnnouncement,
  clearLocalAnnouncementDraft,
  evaluateAnnouncementDraft,
  hasAnnouncementScript,
  loadArchivedAnnouncementDraft,
  loadLocalAnnouncementArchive,
  loadLocalAnnouncementDraft,
  resetAnnouncementDraft,
  resetAnnouncementCrew,
  saveLocalAnnouncementDraft,
  saveDatedAnnouncementDraft,
  setAnnouncementCheck,
  setAnnouncementCrewCheck,
  setAnnouncementTeacherReview,
  updateAnnouncementDetails,
  updateAnnouncementCrewTime,
  updateAnnouncementSection
} from "./model/announcements.js";
import {
  EXPERIENCE_TIMING_PLANS,
  REPLICA_LESSON_CHOICES,
  CIRCUIT_RESCUE_LESSON_CHOICES,
  getExperienceTimingPlan,
  getReplicaLessonChoice
} from "./model/experience-timing-plans.js";
import {
  advanceExperienceRunnerClock,
  applyExperienceRunnerAction,
  createExperienceRunner,
  getActiveRunnerStep,
  validateExperienceRunner
} from "./model/experience-runner.js";
import { PROJECTS, getProjectByNumber } from "./model/project-catalog.js";
import { handoutForRef } from "./model/lesson-finder.js";
import {
  addScheduleEvent,
  compileScheduleDraft,
  copyScheduleDay,
  createBlankScheduleDraft,
  createScheduleDraftFromPlan,
  duplicateScheduleEvent,
  editScheduleEvent,
  mergeHomeroomLevels,
  removeScheduleEvent
} from "./model/schedule-editor.js";
import { generateEventId } from "./model/schema-admission.js";
import {
  TECH_TERRARIUM_ARTIFACT_ID,
  createTechTerrariumArtifact,
  getCurrentContribution,
  recordArtifactHandoff,
  validateSharedArtifact
} from "./model/shared-artifact.js";
import { ownerKeyForTeacher } from "./model/state.js";
import { createWeatherService } from "./services/weather.js";
import { createCloudRuntimeController } from "./runtime/cloud-runtime.js";
import { createBrowserFirebaseClient, createFirebaseClient } from "./storage/firebase-adapter.js";
import { LocalStore } from "./storage/local-store.js";
import { buildBoardView } from "./ui/board.js";
import { buildStudentStudio } from "./ui/student-studio.js";
import {
  buildAnnouncementsLiveView,
  buildAnnouncementsWorkflow,
  buildCrewSignupView
} from "./ui/announcements.js";
import { buildRoomView } from "./ui/room.js";
import { buildScheduleEditor } from "./ui/schedule-editor.js";
import { advanceProjectProgress, buildProjectHomeView } from "./ui/project-home.js";
import {
  applyPlanImport,
  applySettingsRestore,
  exportSettingsBackup,
  previewClosure,
  previewCycleDayOverride,
  previewMakeupDayStatus,
  previewPlanImport,
  previewSettingsRestore,
  previewSpecialEvent
} from "./ui/settings.js";
import { buildSetupHelpView, buildSetupView } from "./ui/setup.js";
import { buildTodayPresentation, buildWelcomePresentation } from "./ui/today-ui.js";
import { buildTodayViewModel } from "./ui/view-model.js";
import { buildWeekModel } from "./model/week.js";
import { runnerStepIconFile } from "./ui/step-icons.js";
import { buildStudentLink, currentWeekLesson, getPlaybook, parseStudentLink, playbookPlaceLabel, resolveClassLesson, resolveMeeting, resolveSupplementalLesson } from "./model/playbooks.js";
import { appendClassJournal, classPlace, exportTeachingRecord, loadClassJournal, loadClassProgress, previewTeachingRecord, restoreTeachingRecord, saveClassPlace } from "./model/class-progress.js";
import {
  clearDatedUpdates,
  datedUpdatesForDate,
  loadDatedUpdates,
  previewDatedUpdatesText,
  saveDatedUpdates
} from "./model/dated-updates.js";
import { buildCurrentWeekEntry, buildLessonCard, buildLessonFigure, buildPlaybookBrowser, buildSupplementalLibrary } from "./ui/playbook-view.js";
import { finishedVisualFor, stepVisualsFor } from "./model/step-visuals.js";
import { buildQuickLaunchCard, buildTeacherAgenda, buildTeacherHome, formatSeconds } from "./ui/teacher-home.js";
import { buildDatedUpdatesPanel } from "./ui/dated-updates-panel.js";

export { runnerStepIconFile };

// The school poster links to the directory. Keep explicit teacher and student
// bookmarks working, and route children before any saved teacher state is read.
export function studentRedirectTarget(location) {
  const hash = String(location?.hash ?? "");
  const search = String(location?.search ?? "");
  const hashWantsStudent = /^#student(?:$|[?&])/.test(hash);
  const searchParams = new URLSearchParams(search.replace(/^\?/, ""));
  if ((location?.pathname?.endsWith("/") || location?.pathname?.endsWith("/index.html")) && !hash && !searchParams.has("view")) {
    const curriculum = parseStudentLink(search);
    if (curriculum.lesson) return buildStudentLink(curriculum);
    return buildStudentLink({ ...curriculum, playbook: curriculum.playbook ?? "a" }, "classroom.html");
  }
  if (!hashWantsStudent && searchParams.get("view") !== "student") return null;
  const source = hashWantsStudent ? hash.replace(/^#student[?&]?/, "") : search;
  return buildStudentLink(parseStudentLink(source));
}

function localhostName(hostname) {
  return ["127.0.0.1", "localhost", "::1", "[::1]"].includes(hostname);
}

export async function loadPrivateSeedOnLocalhost({
  hostname,
  fetchImpl = globalThis.fetch,
  store
}) {
  if (!localhostName(hostname)) {
    return { status: "not-localhost", state: store?.load?.().state ?? null, nextAction: null };
  }
  let planResponse;
  try {
    planResponse = await fetchImpl("/__private__/plan.json", { cache: "no-store" });
  } catch {
    return { status: "not-found", state: store.load().state, nextAction: null };
  }
  if (!planResponse?.ok) {
    return { status: "not-found", state: store.load().state, nextAction: null };
  }
  const planText = await planResponse.text();
  let source;
  try {
    source = JSON.parse(planText);
  } catch {
    return {
      status: "invalid-plan",
      state: store.load().state,
      nextAction: "Open Settings and choose a valid schedule file."
    };
  }

  let migrationOptions;
  if (source?.format === "playbook.teacherPlan.v1") {
    let optionsResponse;
    try {
      optionsResponse = await fetchImpl("/__private__/migration-options.json", { cache: "no-store" });
    } catch {
      optionsResponse = null;
    }
    if (!optionsResponse?.ok) {
      return {
        status: "migration-options-required",
        state: store.load().state,
        nextAction: "Open Settings and check the private migration options."
      };
    }
    try {
      migrationOptions = JSON.parse(await optionsResponse.text());
    } catch {
      return {
        status: "migration-options-required",
        state: store.load().state,
        nextAction: "Open Settings and check the private migration options."
      };
    }
  }

  const current = store.load().state.plan;
  const preview = previewPlanImport(current, planText, { migrationOptions });
  if (!preview.ok) {
    return {
      status: "preview-failed",
      state: store.load().state,
      nextAction: "Open Settings to review the schedule import problem."
    };
  }
  const applied = applyPlanImport(store, preview.previewToken);
  return applied.ok
    ? { status: "applied", state: applied.state, nextAction: null }
    : {
        status: "apply-failed",
        state: store.load().state,
        nextAction: "Open Settings and preview the schedule again."
      };
}

function element(tagName, options = {}, children = []) {
  const node = document.createElement(tagName);
  if (options.className) node.className = options.className;
  if (options.text !== undefined) node.textContent = String(options.text);
  for (const [name, value] of Object.entries(options.attributes ?? {})) {
    if (value !== null && value !== undefined) node.setAttribute(name, String(value));
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child) node.append(child);
  }
  return node;
}

function localDateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

function snapshotAttributes(node) {
  if (!node?.attributes) return [];
  return Array.from(node.attributes, (attribute) =>
    Array.isArray(attribute)
      ? [attribute[0], attribute[1]]
      : [attribute.name, attribute.value]
  );
}

function restoreAttributes(node, snapshot) {
  if (!node?.attributes) return;
  for (const attribute of Array.from(node.attributes)) {
    node.removeAttribute(Array.isArray(attribute) ? attribute[0] : attribute.name);
  }
  for (const [name, value] of snapshot) node.setAttribute(name, value);
}

function buildHeading(model, onBoard, onWeek = null, boardReady = false) {
  const boardButton = element("button", {
    className: "board-button",
    text: boardReady ? "Open Board" : "Choose a lesson",
    attributes: { type: "button" }
  });
  boardButton.addEventListener("click", onBoard);
  const weekButton = onWeek
    ? element("button", {
        className: "board-button week-button",
        text: "My week",
        attributes: { type: "button" }
      })
    : null;
  weekButton?.addEventListener("click", onWeek);
  const cycle = model.cycle.day ? `Day ${model.cycle.day}` : "No cycle day";
  return element("div", { className: "page-heading" }, [
    element("div", {}, [
      element("h1", { text: "Today" }),
      element("p", { className: "date-line", text: model.clock.dateLabel }),
      element("p", { className: "day-clock" }, [
        element("span", { text: cycle }),
        element("span", {
          className: "clock-value",
          text: model.clock.timeLabel,
          attributes: { "data-live-clock": "" }
        })
      ])
    ]),
    weekButton
      ? element("div", { className: "page-heading-actions" }, [weekButton, boardButton])
      : boardButton
  ]);
}

function fidEntry() {
  return element("section", { className: "fid-home-entry", attributes: { "aria-label": "Flexible Instruction Day activities" } }, [
    element("div", {}, [
      element("h2", { text: "Flexible Instruction Day" }),
      element("p", { text: "On a FID day the schedule is different. Log in at your class time so you get marked present. Times and details are posted in the Specials Team on Microsoft Teams." }),
      element("p", { text: "Grades 5-6. Four short activities. You can make one up later if you miss it." })
    ]),
    element("a", { className: "button-link fid-open-link", text: "Open FID activities", attributes: { href: "fid.html", target: "_blank", rel: "noopener", "aria-label": "Open FID activities in a new tab" } })
  ]);
}

function welcomeEntranceCards(actions) {
  const teacherButton = element("button", {
    className: "entrance-cta secondary-action",
    text: "Open teacher side",
    attributes: { type: "button" }
  });
  teacherButton.addEventListener("click", () => actions.setWelcomeEntrance("teacher"));
  return element("div", { className: "welcome-entrances", attributes: { "aria-label": "Choose your side" } }, [
    element("article", { className: "entrance-card entrance-student" }, [
      element("h2", { text: "Student side" }),
      element("p", { text: "Today's activity, simple steps, what to turn in, and both playbooks. No sign-in." }),
      element("a", {
        className: "entrance-cta primary-action",
        text: "Open student side",
        attributes: { href: "student.html" }
      })
    ]),
    element("article", { className: "entrance-card entrance-teacher" }, [
      element("h2", { text: "Teacher side" }),
      element("p", { text: "Your next obligation, this class's lesson, the timer and your schedule on this device." }),
      teacherButton
    ]),
    element("p", {
      className: "welcome-privacy entrance-note",
      text: "These doors change the screen, not who can see what. The student side never loads a schedule. Your schedule stays on this device unless you choose private sync."
    })
  ]);
}

function welcomeRoute(actions) {
  const presentation = buildWelcomePresentation();
  const weekLesson = currentWeekLesson(actions.localDate);
  const setup = element("button", {
    className: "primary-action welcome-primary",
    text: presentation.setupAction,
    attributes: { type: "button" }
  });
  setup.addEventListener("click", actions.openSchedule);
  const sync = element("button", {
    className: "secondary-action welcome-secondary",
    text: presentation.syncAction,
    attributes: { type: "button" }
  });
  sync.addEventListener("click", actions.openCloudSetup);
  const preview = element("button", {
    className: "welcome-preview-action",
    text: presentation.previewAction,
    attributes: { type: "button" }
  });
  preview.addEventListener("click", actions.openPreview);
  return element("section", {
    className: "welcome-view welcome-terrarium",
    attributes: { "data-view": "welcome" }
  }, [
    element("img", {
      className: "welcome-maker",
      attributes: {
        src: "assets/tech-terrarium-maker-scene.jpg",
        alt: "CIRC grades 5-6. Illustration inspired by our computer-case terrarium, with rock caves, colorful maker creatures, and circuits.",
        width: "1942",
        height: "809"
      }
    }),
    element("div", { className: "welcome-copy" }, [
      element("p", { className: "eyebrow", text: presentation.eyebrow }),
      element("h1", { text: presentation.title }),
      element("p", { className: "welcome-description", text: presentation.description }),
      ["2026-09-09", "2026-09-10"].includes(actions.localDate) ? element("div", { className: "day-five-start" }, [
        element("p", { className: "eyebrow", text: "Thursday, September 10 | Day 5" }),
        actionButton("Open Day 5 build", "primary-action", () => actions.openRunner(2, { modeId: "replica-cardboard" })),
        element("p", { text: "Cardboard, rulers, tape and tabs. Start the 35-minute lesson without signing in. This preview's timers reset if the page reloads." })
      ]) : null,
      actions.welcomeEntrance === "teacher"
        ? element("div", { className: "welcome-teacher-actions" }, [
            buildQuickLaunchCard({ documentRef: document }),
            buildCurrentWeekEntry(weekLesson, { audience: "teacher", documentRef: document, onStart: actions.openPreview }),
            weekLesson ? element("p", { text: "Start the station lesson without setting up a schedule. This preview stays on screen only; reloading resets its timers." }) : null,
            element("div", { className: "welcome-actions" }, [setup, sync, preview]),
            element("p", {}, [actionButton("Browse Playbooks A and B", "button-link", () => actions.navigate("projects"))]),
            element("p", {}, [element("a", { className: "button-link", text: "Complete first-use walkthrough", attributes: { href: "walkthrough.html", target: "_blank", rel: "noopener" } })]),
            element("p", { className: "welcome-privacy", text: "Schedules stay private to the signed-in teacher." }),
            backToEntrances(actions)
          ])
        : welcomeEntranceCards(actions)
    ]),
    fidEntry()
  ]);
}

function backToEntrances(actions) {
  const back = element("button", {
    className: "button-link welcome-back",
    text: "Not a teacher? Go back",
    attributes: { type: "button" }
  });
  back.addEventListener("click", () => actions.setWelcomeEntrance(null));
  return element("p", {}, [back]);
}

function buildTeacherPicker(model, onSelect) {
  const children = [element("span", { text: "Teacher view" })];
  for (const teacher of model.teacher.options) {
    const button = element("button", {
      text: teacher.name,
      attributes: {
        type: "button",
        "aria-pressed": String(model.teacher.selected?.id === teacher.id)
      }
    });
    button.addEventListener("click", () => onSelect(teacher.id));
    children.push(button);
  }
  return element("div", {
    className: "teacher-picker",
    attributes: { "aria-label": "Teacher view" }
  }, children);
}

function buildPlanNotice(presentation, navigate, detail = "") {
  const button = element("button", {
    className: "primary-action",
    text: presentation.actionLabel,
    attributes: { type: "button" }
  });
  button.addEventListener("click", () => navigate("settings"));
  return element("section", { className: "setup-card" }, [
    element("h2", { text: presentation.title }),
    detail ? element("p", { text: detail }) : null,
    button
  ]);
}

function buildPrivateSeedRecovery(detail, navigate) {
  const button = element("button", {
    className: "secondary-action",
    text: "Open Settings",
    attributes: { type: "button" }
  });
  button.addEventListener("click", () => navigate("settings"));
  return element("section", {
    className: "private-seed-recovery",
    attributes: { role: "status", "aria-live": "polite" }
  }, [
    element("p", { text: detail }),
    button
  ]);
}

const WEATHER_ICON_FILES = Object.freeze({
  sun: "sun",
  "partly-cloudy": "cloud-sun",
  cloud: "cloud",
  rain: "cloud-rain",
  snow: "snowflake",
  storm: "cloud-lightning",
  unavailable: "warning-circle"
});


function imageIcon(name, label, className = "action-icon") {
  return element("img", {
    className,
    attributes: {
      src: `assets/icons/${name}.svg`,
      alt: label,
      role: label ? "img" : null,
      "aria-label": label || null
    }
  });
}

function weatherIcon(icon) {
  const file = WEATHER_ICON_FILES[icon?.name] ?? WEATHER_ICON_FILES.unavailable;
  return imageIcon(file, icon?.label ?? "Weather unavailable", `weather-icon weather-icon-${icon?.name ?? "unavailable"}`);
}

function buildNowCard(now) {
  const timing = [];
  if (now.endLabel) timing.push(element("span", { text: `Ends ${now.endLabel}` }));
  if (now.countdown) timing.push(element("strong", { text: now.countdown }));
  return element("section", { className: "now-card" }, [
    element("p", { className: "card-label", text: "NOW" }),
    element("h2", { text: now.title }),
    element("div", { className: "now-timing" }, timing)
  ]);
}

function buildNextCard(next) {
  return element("section", { className: "next-card" }, [
    element("p", { className: "card-label", text: "NEXT" }),
    element("h2", { text: next.title }),
    next.startLabel ? element("p", { className: "card-meta", text: next.startLabel }) : null
  ]);
}

export function buildWeatherCard(weather, onRefresh, refreshing = false) {
  const copy = weather.status === "unavailable"
    ? [element("p", { className: "weather-unavailable", text: weather.label })]
    : [
        element("strong", { className: "weather-temp", text: weather.temperature }),
        element("span", { className: "weather-feels", text: `Feels ${weather.feelsLike}` }),
        element("span", { className: "weather-condition", text: weather.condition }),
        weather.caveat
          ? element("span", { className: "weather-caveat", text: weather.caveat })
          : null
      ];
  if (typeof onRefresh === "function") {
    const refresh = element("button", {
      className: "weather-refresh",
      text: refreshing ? "Updating weather..." : weather.status === "ready" ? "Refresh weather" : "Retry weather",
      attributes: { type: "button" }
    });
    refresh.disabled = refreshing;
    refresh.addEventListener("click", onRefresh);
    copy.push(refresh);
  }
  return element("section", {
    className: `weather-card ${weather.status}`,
    attributes: {
      "aria-label":
        weather.status === "stale"
          ? "Current weather. Updated earlier."
          : "Current weather"
    }
  }, [weatherIcon(weather.icon), element("div", { className: "weather-copy" }, copy)]);
}

function buildDutyCard(duty) {
  if (!duty) return null;
  return element("section", { className: `duty-card ${duty.state}` }, [
    element("p", { className: "card-label", text: duty.state === "active" ? "DUTY NOW" : "DUTY SOON" }),
    element("h2", { text: duty.title }),
    element("p", { className: "card-meta", text: [duty.assignment, duty.location].filter(Boolean).join(" | ") })
  ]);
}

function buildTimeline(timeline, onToggle) {
  const button = element("button", {
    className: "timeline-toggle",
    text: timeline.controlLabel,
    attributes: {
      type: "button",
      "aria-expanded": String(timeline.expanded),
      "aria-controls": "full-day-list"
    }
  });
  button.addEventListener("click", onToggle);
  const children = [button];
  if (timeline.expanded) {
    const list = element("div", { className: "timeline", attributes: { id: "full-day-list" } });
    for (const entry of timeline.rows) {
      list.append(element("article", { className: `timeline-row ${entry.state}` }, [
        element("div", { className: "timeline-time", text: entry.timeLabel }),
        element("div", { className: "timeline-title", text: entry.title }),
        entry.stateCue ? element("span", { className: "timeline-state", text: entry.stateCue }) : null
      ]));
    }
    children.push(list);
  }
  return element("section", { className: "full-day" }, children);
}

function actionButton(label, className, onClick, iconName = null) {
  const children = [element("span", { text: label })];
  if (iconName) children.push(imageIcon(iconName, "", "button-icon"));
  const button = element("button", {
    className,
    attributes: { type: "button" }
  }, children);
  button.addEventListener("click", onClick);
  return button;
}

function downloadAdminPlan(project) {
  const documentText = buildAdminPlanDocument(project);
  const blob = new Blob([documentText], { type: "text/html;charset=utf-8" });
  const href = URL.createObjectURL(blob);
  const link = element("a", {
    attributes: {
      href,
      download: `CIRC-${project.id}-admin-plan.html`
    }
  });
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(href);
}

function buildProjectHero(view, actions) {
  const project = view.currentProject;
  const artwork = projectArtwork(project, "project-hero-art");
  return element("section", { className: `project-hero${artwork ? " project-hero-terrarium" : ""}` }, [
    artwork,
    element("div", { className: "project-hero-copy" }, [
      element("p", { className: "project-kicker", text: view.projectLabel }),
      element("h2", { className: "project-title", text: project.title }),
      element("p", { className: "project-strapline", text: project.strapline }),
      view.previewOnly
        ? element("div", { className: "preview-launch" }, [
            element("p", {
              className: "preview-only-note",
              text: "Preview only. Nothing is saved."
            }),
            actionButton("Preview experience", "project-run-button", () => actions.openRunner(project.number), "arrow-right")
          ])
        : element("div", { className: "project-launch-actions" }, [
            actionButton("Preview lesson", "secondary-action", () => actions.openConfiguredPreview(project.number)),
            actionButton(view.actions.run, "project-run-button", () => actions.openRunner(project.number), "arrow-right")
          ])
    ]),
    element("div", { className: "project-quick-actions" }, [
      actionButton(view.actions.teacher, "project-quick-button", () => actions.openTeacher(project.number), "presentation-chart"),
      actionButton(view.actions.student, "project-quick-button", () => actions.openStudent(project.number), "student")
    ])
  ]);
}

function projectArtwork(project, className) {
  return project.number === 2 && !project.replicaLesson
    ? element("img", {
        className: `${className} terrarium-maker-scene`,
        attributes: {
          src: "assets/tech-terrarium-maker-scene.jpg",
          alt: "Illustration inspired by our computer-case terrarium, with rock caves, colorful maker creatures, and circuits. CIRC grades 5-6.",
          width: "1942",
          height: "809"
        }
      })
    : null;
}

function buildIndependencePath(view) {
  const stages = view.independencePath.map((stage, index) => element("li", {
    className: `independence-stage${stage.active ? " active" : ""}${stage.complete ? " complete" : ""}`,
    attributes: { "aria-current": stage.active ? "step" : null }
  }, [
    element("span", { className: "stage-number", text: index + 1 }),
    element("span", { className: "stage-label", text: stage.label })
  ]));
  return element("section", { className: "independence-section" }, [
    element("p", { className: "section-kicker", text: "The independence path" }),
    element("h2", { text: "From watch me to student studio" }),
    element("ol", { className: "independence-path" }, stages)
  ]);
}

function buildProjectTrail(view, actions) {
  const steps = view.trail.map((step) => {
    const button = element("button", {
      className: `project-trail-step ${step.state}`,
      text: step.number,
      attributes: {
        type: "button",
        title: `Experience ${step.number}: ${step.title}`,
        "aria-label": `Experience ${step.number}: ${step.title}, ${step.state}`,
        "aria-current": step.state === "current" ? "step" : null
      }
    });
    button.addEventListener("click", () => actions.openTeacher(step.number));
    return element("li", {}, [button]);
  });
  return element("section", { className: "project-trail-section" }, [
    element("p", { className: "section-kicker", text: "The 36-experience year map" }),
    element("div", { className: "trail-heading" }, [
      element("h2", { text: "Your 36-experience year map" }),
      actionButton("Open Playbooks", "trail-link", () => actions.navigate("projects"))
    ]),
    element("ol", {
      className: "project-trail",
      attributes: { "aria-label": "All 36 experiences" }
    }, steps)
  ]);
}

function buildFastFinish(view) {
  const image = view.currentProject.number === 2
    ? element("img", {
        className: "fast-finish-art",
        attributes: {
          src: "assets/designers-challenge-sketch.webp",
          alt: "A design sketch for improving the technology terrarium",
          width: "480",
          height: "300"
        }
      })
    : null;
  return element("section", { className: "fast-finish-card" }, [
    image,
    element("div", { className: "fast-finish-copy" }, [
      element("p", { className: "section-kicker", text: "Fast finish" }),
      element("h2", { text: view.fastFinish.title }),
      element("p", { text: view.fastFinish.directions })
    ])
  ]);
}

function formatRunnerTime(seconds) {
  const safeSeconds = Number.isInteger(seconds) && seconds >= 0 ? seconds : 0;
  return `${Math.floor(safeSeconds / 60)}:${String(safeSeconds % 60).padStart(2, "0")}`;
}

function runnerTimerCard(label, seconds, timerKey, className = "") {
  return element("section", { className: `runner-timer-card ${className}`.trim() }, [
    element("p", { className: "runner-timer-label", text: label }),
    element("strong", {
      className: "runner-timer-value",
      text: formatRunnerTime(seconds),
      attributes: { "data-runner-timer": timerKey }
    })
  ]);
}

function runnerStudentDirections(step) {
  const list = element("ol", { className: "runner-student-directions" });
  for (const direction of step.directions) {
    list.append(element("li", { text: direction }));
  }
  return list;
}

function runnerTeacherDirections(step) {
  const directions = step.teacher?.directions;
  if (Array.isArray(directions)) return directions;
  return typeof directions === "string" ? [directions] : [];
}

function runnerCue(label, content, className = "") {
  const body = Array.isArray(content) ? textList(content, "runner-cue-list") : element("p", { text: content });
  return element("section", { className: `runner-cue ${className}`.trim() }, [
    element("h3", { text: label }),
    body
  ]);
}

function runnerCommandBar(step, runner, controls = [], { student = false } = {}) {
  const timer = runner.timer;
  const ariaLabel = student || controls.length === 0
    ? "Live lesson timers"
    : "Live lesson controls and timers";
  return element("section", {
    className: `runner-command-bar${student ? " runner-student-command-bar" : ""}${controls.length ? "" : " no-controls"}`,
    attributes: { "aria-label": ariaLabel }
  }, [
    element("div", { className: "runner-command-step" }, [
      element("span", {
        text: `Step ${timer.currentStepIndex + 1} of ${runner.steps.length}`
      }),
      element("strong", { text: step.label })
    ]),
    element("div", { className: "runner-command-timers" }, [
      runnerTimerCard("Step timer", timer.currentStepRemainingSeconds, "step", "runner-step-timer"),
      runnerTimerCard("Class timer", timer.totalRemainingSeconds, "class")
    ]),
    controls.length
      ? element("div", { className: "runner-controls runner-command-controls" }, controls)
      : null
  ].filter(Boolean));
}

function runnerStepRail(runner) {
  const activeIndex = runner.timer.currentStepIndex;
  const lessonComplete = runner.timer.status === "complete";
  const finishedAtLastStep = lessonComplete && activeIndex === runner.steps.length - 1;
  const items = runner.steps.map((step, index) => {
    const state = finishedAtLastStep || index < activeIndex
      ? "complete"
      : index === activeIndex
        ? lessonComplete ? "ended" : "active"
        : "upcoming";
    const stateLabel = state === "complete"
      ? "Done"
      : state === "active"
        ? "Now"
        : state === "ended"
          ? "Ended here"
          : "Next";
    return element("li", {
      className: `runner-step-rail-item ${state}`,
      attributes: { "aria-current": state === "active" || state === "ended" ? "step" : null }
    }, [
      imageIcon(runnerStepIconFile(step), "", "runner-step-icon"),
      element("span", { className: "runner-step-copy" }, [
        element("strong", { text: `${index + 1}. ${step.label}` }),
        element("span", { text: `${step.minutes} min | ${stateLabel}` })
      ])
    ]);
  });
  return element("section", { className: "runner-step-rail-wrap" }, [
    element("div", { className: "runner-step-rail-heading" }, [
      element("p", { className: "section-kicker", text: "Lesson path" }),
      element("strong", { text: `${activeIndex + 1} of ${runner.steps.length} steps` })
    ]),
    element("ol", {
      className: "runner-step-rail",
      attributes: { "aria-label": "All timed lesson steps" }
    }, items)
  ]);
}

function runnerMoreContext(project) {
  return element("details", { className: "runner-more-context" }, [
    element("summary", { text: "More context" }),
    element("section", {}, [
      element("h3", { text: "Objective" }),
      element("p", { text: project.objective })
    ]),
    element("section", {}, [
      element("h3", { text: "Materials" }),
      textList(project.materials)
    ]),
    element("section", {}, [
      element("h3", { text: "Safety" }),
      element("p", { text: project.safety })
    ]),
    element("section", {}, [
      element("h3", { text: "Teacher context" }),
      textList([...project.teacherSay, ...project.teacherDo])
    ])
  ]);
}

function runnerDetour(detour) {
  return element("section", { className: "runner-detour", attributes: { role: "status" } }, [
    element("div", {}, [
      element("p", { className: "section-kicker", text: "Pause for a question" }),
      element("h2", { text: "Discuss the question" }),
      element("p", { text: "Class clock keeps running. Step time is held." })
    ]),
    runnerTimerCard("Discussion timer", detour.remainingSeconds, "detour", "runner-detour-timer")
  ]);
}

function formatScheduleClock(minutes) {
  const normalized = ((minutes % (24 * 60)) + (24 * 60)) % (24 * 60);
  const hour24 = Math.floor(normalized / 60);
  const minute = normalized % 60;
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 || 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${period}`;
}

function runnerSchedule(current) {
  if (current?.type !== "teach" || !Number.isInteger(current.endMinutes)) return null;
  return {
    endLabel: formatScheduleClock(current.endMinutes),
    cleanupLabel: formatScheduleClock(current.endMinutes - 6)
  };
}

function sharedArtifactCard(context, actions) {
  if (!context) return null;
  const statusLabel = context.status === "complete"
    ? "Artifact complete"
    : context.status === "parked"
      ? "Artifact parked"
      : "Artifact active";
  const children = [
    element("div", { className: "artifact-heading" }, [
      element("div", {}, [
        element("p", { className: "section-kicker", text: "Shared Tech Terrarium" }),
        element("h2", { text: context.stageTitle })
      ]),
      element("span", { className: `artifact-status artifact-status-${context.status}`, text: statusLabel })
    ]),
    element("p", { className: "artifact-contribution-label", text: "Current contribution" }),
    element("p", { className: "artifact-contribution", text: context.contributionTitle }),
    context.classLabel
      ? element("span", { className: "artifact-class-chip", text: context.classLabel })
      : null
  ];

  if (context.controlsEnabled && context.pendingHandoff) {
    children.push(element("section", {
      className: "artifact-confirmation",
      attributes: { role: "status", "aria-live": "polite" }
    }, [
      element("p", { text: `Confirm ${context.pendingHandoff} for this class visit?` }),
      element("div", { className: "artifact-confirmation-actions" }, [
        actionButton("Confirm handoff", "primary-action", actions.confirmArtifactHandoff),
        actionButton("Cancel", "secondary-action", actions.cancelArtifactHandoff)
      ])
    ]));
  } else if (context.controlsEnabled) {
    children.push(element("div", {
      className: "artifact-handoff-controls",
      attributes: { "aria-label": "Shared artifact handoff" }
    }, [
      actionButton("Ready", "artifact-handoff artifact-ready", () => actions.chooseArtifactHandoff("ready")),
      actionButton("Repeat", "artifact-handoff artifact-repeat", () => actions.chooseArtifactHandoff("repeat")),
      actionButton("Park", "artifact-handoff artifact-park", () => actions.chooseArtifactHandoff("park"))
    ]));
  }

  return element("section", { className: "shared-artifact-card" }, children.filter(Boolean));
}

function replicaProjectContext(project, runner) {
  const active = runner?.projectNumber === project.number ? runner : null;
  const modeId = active?.modeId ?? (project.number === 2 ? "build-new" : null);
  const fallbackId = active?.selectedFallbackId;
  const ref = modeId ? `year:${modeId}` : fallbackId
    ? `catalog:${project.number}:${fallbackId}` : `catalog:${project.number}`;
  const plan = getExperienceTimingPlan(project.number, modeId ? { modeId } : fallbackId ? { fallbackId } : undefined);
  const lessonSteps = plan?.steps ?? [];
  const choice = project.number === 2 && modeId ? getReplicaLessonChoice(modeId) : null;
  if (!choice) return { ...project, ref, lessonSteps };
  // The teacher script and the student directions must both describe the lesson
  // that is actually selected, not the broader Tech Terrarium project.
  return {
    ...project,
    ref,
    replicaLesson: true,
    yearMeeting: playbookPlaceLabel(`year:${choice.id}`),
    lessonSteps,
    title: choice.title,
    objective: choice.objective,
    materials: choice.materials,
    safety: choice.safety,
    teacherSay: [],
    teacherDo: choice.teacherContext,
    studentSteps: lessonSteps.length
      ? lessonSteps.map((step) => `${step.label} (${step.minutes} min): ${step.directions.join(" ")}`)
      : project.studentSteps,
    fastFinish: { title: "Check and hand off", directions: choice.fastFinish }
  };
}

function lessonSequenceCard(project, audience = "teacher") {
  const steps = project.lessonSteps ?? [];
  if (!steps.length) return null;
  const totalMinutes = steps.reduce((sum, step) => sum + step.minutes, 0);
  const visuals = stepVisualsFor(project);
  return element("section", { className: "project-detail-card wide lesson-sequence-card" }, [
    element("h2", { text: `Lesson sequence (${steps.length} steps, ${totalMinutes} minutes)` }),
    element("p", {
      className: "lesson-sequence-note",
      text: "This is the selected lesson. The student directions and the class timer use this same sequence."
    }),
    element("ol", { className: "lesson-sequence" }, steps.map((step, index) => element("li", {
      className: "lesson-sequence-step"
    }, [
      element("p", { className: "lesson-step-head" }, [
        element("strong", { text: step.label }),
        element("span", { className: "lesson-step-minutes", text: `${step.minutes} min` })
      ]),
      audience === "teacher" && step.teacherDirections?.length
        ? element("div", { className: "lesson-step-block" }, [
            element("p", { className: "lesson-step-label", text: "Teacher" }),
            textList(step.teacherDirections)
          ])
        : null,
      step.directions.length
        ? element("div", { className: "lesson-step-block" }, [
            element("p", { className: "lesson-step-label", text: "Students" }),
            textList(step.directions)
          ])
        : null,
      buildLessonFigure(element, visuals[index])
    ].filter(Boolean))))
  ]);
}

function runnerStepFigure(project, runner) {
  const index = runner.timer.currentStepIndex;
  const current = runner.steps[index];
  const planned = project.lessonSteps[index];
  // A runner saved before a curriculum revision can carry earlier directions.
  // Only pair a picture with the action to which it belongs.
  if (!planned || !current || planned.directions.length !== current.directions.length ||
      !planned.directions.every((direction, i) => direction === current.directions[i])) return null;
  return buildLessonFigure(element, stepVisualsFor(project)[index]);
}

function runnerFinishExample(project) {
  const visual = finishedVisualFor(project);
  return visual ? element("details", { className: "runner-more-context" }, [
    element("summary", { text: "What yours could look like" }),
    buildLessonFigure(element, visual, true)
  ]) : null;
}

function replicaLessonChooser(actions) {
  const choiceCard = (choice) => element("article", { className: "replica-lesson-choice" }, [
    actionButton(choice.label, "primary-action replica-lesson-button", () => actions.openRunner(2, { modeId: choice.id })),
    element("p", { text: choice.summary })
  ]);
  const currentLesson = (section) => actions.currentReplicaLesson && (actions.currentReplicaLesson.id.startsWith("circuit-rescue-") ? "circuit" : actions.currentReplicaLesson.id === "replica-resin" ? "resin" : "replica") === section
    ? element("div", { className: "replica-current-lesson" }, [
      element("p", { text: `Current lesson: ${actions.currentReplicaLesson.title}. Reopen it to continue, or explicitly reset it for a new class.` }),
      actionButton("Start this lesson for a new class", "secondary-action", () => actions.openRunner(2, { modeId: actions.currentReplicaLesson.id, restart: true }))
    ]) : null;
  return element("div", { className: "replica-unit-choices" }, [
    element("section", {
      className: "replica-lessons",
      attributes: { "aria-labelledby": "device-setup-heading" }
    }, [
      element("p", { className: "section-kicker", text: "One-time class setup" }),
      element("h2", { text: "Devices and accounts", attributes: { id: "device-setup-heading" } }),
      element("p", { text: "Run this once with a class that has not done it. Trackpad, best performance, night light, Teams settings and the blue cloud. It fills a whole period, so do not plan other content on top of it." }),
      element("p", { text: "Teach left click and right click first. The battery step needs a right-click, so a student who cannot right-click is stuck at step two." }),
      element("div", { className: "replica-lesson-choices" }, REPLICA_LESSON_CHOICES.filter((choice) => choice.id === "setup-devices").map(choiceCard))
    ]),
    element("section", {
      className: "replica-lessons",
      attributes: { "aria-labelledby": "replica-lessons-heading" }
    }, [
      element("p", { className: "section-kicker", text: "Tech Terrarium lesson choices" }),
      element("h2", { text: "Ehrman Crest replica lessons", attributes: { id: "replica-lessons-heading" } }),
      element("p", { text: "Finish the shared cardboard school first. Classes have not touched the Tech Terrarium. Keep each team's work apart and preserve the existing habitat and technology." }),
      element("p", { text: "Choose the lesson your crew needs. Each lesson plan totals 35 minutes; during a scheduled class, the class clock uses its remaining time. Opening the same choice keeps its current step; replacing a different lesson requires confirmation." }),
      element("div", { className: "replica-lesson-choices" }, REPLICA_LESSON_CHOICES.filter((choice) => !["replica-resin", "setup-devices"].includes(choice.id)).map(choiceCard)),
      element("p", { text: "Choose Day 5 for the current finish-and-ChompSaw lesson. Repeat it for every class through all five cycle days. The historical button label does not mean that all classes meet on Day 5. Paper/cardboard only at the saw; plexiglass and the computer-casing door are adult work." }),
      currentLesson("replica"),
      actionButton("Original Tech Terrarium", "secondary-action", () => actions.openRunner(2, { modeId: "build-new" })),
      element("details", { className: "replica-operation-notes" }, [
        element("summary", { text: "Daily preparation" }),
        element("p", { text: "Announcement crew arrives by 8:50 a.m.; the 8:55 broadcast targets three minutes including the opening, silence, Pledge and closing. On Day 4, prepare and finalize all announcements for the following week. Select actual broadcast dates yourself; this does not change the school rotation or calendar." })
      ])
    ]),
    element("section", {
      className: "replica-lessons",
      attributes: { "aria-labelledby": "circuit-rescue-heading" }
    }, [
      element("p", { className: "section-kicker", text: "Regular CIRC class" }),
      element("h2", { text: "Circuit Rescue: build a buzzer game", attributes: { id: "circuit-rescue-heading" } }),
      element("p", { text: "An Operation-style battery circuit over two or three class contacts, about two or three full rotations. Six reusable team sets serve each incoming class. Start each class at its actual stage; no Arduino or Raspberry Pi is required." }),
      element("p", { text: "Pilot the matched 3 V parts before class. The game signals contact and never shocks anyone. Use the paper simulation while parts are unavailable. These choices use the existing lesson timer and Student directions; they do not change the annual route automatically." }),
      element("div", { className: "replica-lesson-choices" }, CIRCUIT_RESCUE_LESSON_CHOICES.map(choiceCard)),
      currentLesson("circuit")
    ]),
    element("section", {
      className: "replica-lessons",
      attributes: { "aria-labelledby": "standalone-resin-heading" }
    }, [
      element("p", { className: "section-kicker", text: "Separate CIRC unit" }),
      element("h2", { text: "Resin on hold: design without pouring", attributes: { id: "standalone-resin-heading" } }),
      element("p", { text: "Use paper, cardboard and classroom materials for the dry design lesson while supplies are unresolved. No resin purchase or whole-school casting project is required. Any later teacher trial needs a separate materials and school-procedure check." }),
      element("div", { className: "replica-lesson-choices" }, REPLICA_LESSON_CHOICES.filter((choice) => choice.id === "replica-resin").map(choiceCard)),
      currentLesson("resin")
    ])
  ]);
}

function experienceRunnerRoute(project, runner, actions, artifactContext = null) {
  project = replicaProjectContext(project, runner);
  if (project.replicaLesson) artifactContext = null;
  const timer = runner.timer;
  if (timer.status === "complete") {
    const stoppedStep = runner.steps[timer.currentStepIndex] ?? { label: "Lesson complete" };
    return element("section", {
      className: "experience-runner",
      attributes: { "data-view": "experience-runner" }
    }, [
      runnerCommandBar(stoppedStep, runner),
      element("div", { className: "runner-heading" }, [
        element("p", { className: "project-kicker", text: `Experience ${project.number} of ${PROJECTS.length}` }),
        element("h1", { text: "Lesson complete" }),
        element("p", { text: `${project.title} is complete. Both timers have stopped.` }),
        project.replicaLesson ? actionButton("Start this lesson for a new class", "primary-action", () => actions.openRunner(2, { modeId: runner.modeId, restart: true })) : null,
        actionButton("Back to Today", "primary-action", () => actions.navigate("today"))
      ]),
      sharedArtifactCard(artifactContext, actions),
      buildLessonFigure(element, finishedVisualFor(project), true),
      runnerStepRail(runner)
    ]);
  }
  const step = getActiveRunnerStep(runner, { teacherKey: actions.teacherKey });
  const paused = timer.status === "paused";
  const ready = timer.status === "ready";
  const expired = timer.status === "step-expired";
  const detourActive = runner.detour?.status === "active";
  const lastStep = timer.currentStepIndex === runner.steps.length - 1;
  const primaryControl = actionButton(
    ready ? "Start class" : paused ? "Resume" : "Pause",
    "runner-control runner-primary-control",
    () => actions.applyRunnerAction(ready ? "start" : paused ? "resume" : "pause")
  );
  const controls = detourActive
      ? [
          actionButton("Add 2 minutes", "runner-control", () => actions.applyRunnerAction("add-detour-time")),
          actionButton("Return to build", "runner-control runner-primary-control", () => actions.applyRunnerAction("return-to-build")),
          actionButton("Go to cleanup", "runner-control runner-safe-landing", () => actions.applyRunnerAction("safe-landing"))
        ]
      : ready
        ? [primaryControl]
        : [
            primaryControl,
            actionButton("+1 min", "runner-control", () => actions.applyRunnerAction("add-minute")),
            actionButton("Previous", "runner-control", () => actions.applyRunnerAction("previous")),
            actionButton(lastStep ? "Finish Lesson" : "Next Step", "runner-control runner-next", () => actions.applyRunnerAction(lastStep ? "finish" : "next"))
          ];
  const supportControls = paused || ready || detourActive
    ? []
    : [actionButton("Pause for a question", "runner-control runner-detour-control", () => actions.applyRunnerAction("start-detour"))];
  const teacherDirections = runnerTeacherDirections(step);
  const teacherAction = teacherDirections.length > 0
    ? runnerCue("Teacher action", teacherDirections)
    : null;
  const studentDirections = step.directions;
  const artwork = runnerStepFigure(project, runner)
    ?? projectArtwork(project, "runner-focus-art");
  return element("section", {
    className: "experience-runner",
    attributes: { "data-view": "experience-runner" }
  }, [
    runnerCommandBar(step, runner, controls),
    element("div", { className: "runner-heading" }, [
      actionButton("Back to Today", "detail-back", () => actions.navigate("today")),
      element("p", { className: "project-kicker", text: project.yearMeeting || `Experience ${project.number} of ${PROJECTS.length}` }),
      element("h1", { text: project.title }),
      actions.previewOnly
        ? element("p", { className: "runner-preview-label", text: "Preview only" })
        : element("p", { className: "runner-device-owner", text: "This device is running the class" }),
      actionButton("Student directions", "primary-action runner-student-action", () => actions.openStudent(project.number), "student"),
      project.replicaLesson ? actionButton("Start this lesson for a new class", "secondary-action", () => actions.openRunner(2, { modeId: runner.modeId, restart: true })) : null
    ]),
    actions.schedule ? element("div", { className: "runner-schedule" }, [
      element("strong", { text: `Class ends at ${actions.schedule.endLabel}` }),
      element("span", { text: `Cleanup begins at ${actions.schedule.cleanupLabel}` })
    ]) : null,
    detourActive ? runnerDetour(runner.detour) : null,
    expired ? element("p", {
      className: "runner-expired",
      text: detourActive
        ? "Step time is up. Return to build or choose Go to cleanup."
        : "Step time is up. Choose Next Step when the class is ready.",
      attributes: { role: "alert" }
    }) : null,
    element("div", { className: `runner-focus-layout${artwork ? "" : " no-art"}` }, [
      element("section", { className: "runner-step-card" }, [
        element("p", { className: "section-kicker", text: `Step ${timer.currentStepIndex + 1} of ${runner.steps.length}` }),
        element("h2", { text: step.label }),
        element("div", { className: "runner-now-grid" }, [
          element("section", { className: "runner-cue runner-student-card" }, [
            element("h3", { text: "Students" }),
            runnerStudentDirections(step)
          ]),
          teacherAction,
          element("details", { className: "runner-teacher-help" }, [
            element("summary", { text: "More teacher help" }),
            element("div", { className: "runner-teacher-help-grid" }, [
              runnerCue(
                "Done when",
                `Students have completed ${studentDirections.length === 1 ? "this direction" : `all ${studentDirections.length} directions`} and can show the result.`
              ),
              runnerCue("If stuck", "Pause. Model one example. Restart with one team."),
              runnerCue("Finished early", [project.fastFinish.title, project.fastFinish.directions]),
              runnerCue("Return to the build", "Good question. Let us test it while we keep building.", "runner-return-cue")
            ])
          ])
        ]),
        runnerMoreContext(project)
      ]),
      artwork
    ].filter(Boolean)),
    runnerFinishExample(project),
    supportControls.length
      ? element("div", { className: "runner-support-controls" }, supportControls)
      : null,
    runnerStepRail(runner),
    sharedArtifactCard(artifactContext, actions)
  ].filter(Boolean));
}

function studentRunnerRoute(project, runner, actions) {
  project = replicaProjectContext(project, runner);
  const step = getActiveRunnerStep(runner, { teacherKey: actions.teacherKey });
  const timer = runner.timer;
  return element("section", {
    className: "board-view project-student-view runner-student-view",
    attributes: { "data-view": "project-student" }
  }, [
    runnerCommandBar(step, runner, [], { student: true }),
    element("div", { className: "board-heading" }, [
      element("p", { className: "eyebrow", text: "Student directions" }),
      element("h1", { text: project.title }),
      project.yearMeeting ? element("p", { className: "board-lesson", text: project.objective }) : null,
      actions.previewOnly
        ? element("p", { className: "runner-preview-label", text: "Preview only" })
        : null,
      element("p", { className: "board-lesson", text: `Step ${timer.currentStepIndex + 1} of ${runner.steps.length}: ${step.label}` }),
      element("div", { className: "runner-student-exits" }, [
        actionButton("Teacher controls", "secondary-action", () => actions.navigate("experience-runner")),
        actionButton("Exit student view", "primary-action", () => actions.navigate("today"))
      ])
    ]),
    element("section", { className: "board-section runner-student-step" }, [
      element("h2", { text: step.label }),
      runnerStudentDirections(step)
    ]),
    runnerStepFigure(project, runner)
      ?? projectArtwork(project, "runner-student-art"),
    timer.status === "complete" ? buildLessonFigure(element, finishedVisualFor(project), true) : runnerFinishExample(project),
    runnerStepRail(runner)
  ].filter(Boolean));
}

function buildToday(model, actions, options) {
  const presentation = buildTodayPresentation(model, options);
  const projectView = actions.projectView;
  const children = [buildHeading(
    model,
    () => actions.navigate(options.boardReady ? "board" : "projects"),
    () => actions.navigate("week"),
    options.boardReady
  )];
  if (actions.lastCompletion) {
    children.push(element("div", {
      className: "completion-undo",
      attributes: { role: "status", "aria-live": "polite" }
    }, [
      element("p", { text: `${actions.lastCompletion.title} marked complete.` }),
      actionButton("Undo", "completion-undo-action", actions.undoCompletion)
    ]));
  }
  if (presentation.showTeacherSelector) {
    children.push(buildTeacherPicker(model, actions.selectTeacher));
  }
  children.push(buildTeacherHome(options.teacherHome, options.teacherHomeActions, { documentRef: document }));

  // Everything below is optional and starts collapsed.
  const more = [];
  if (["2026-09-09", "2026-09-10"].includes(actions.localDate)) {
    more.push(element("section", { className: "day-five-start", attributes: { "aria-labelledby": "day-five-heading" } }, [
      element("p", { className: "eyebrow", text: "Thursday, September 10, 2026 | Day 5" }),
      element("h2", { text: "Today they build", attributes: { id: "day-five-heading" } }),
      element("p", { text: "One stable cardboard school module, a fit check and a clear next-crew label. The full 35-minute lesson is ready." }),
      element("ol", {}, [
        element("li", { text: "Set out cardboard, rulers, pencils, tape and labeled trays. Tape and tabs are enough to run the lesson." }),
        element("li", { text: "Open the build, check the current class, then choose Start class. For each later class, choose Start this lesson for a new class." }),
        element("li", { text: "Project only Student directions. Both timers stay visible; you choose Next Step. Use freestanding modules if the aerial reference is not ready." })
      ]),
      actionButton("Open Day 5 build", "primary-action", () => actions.openRunner(2, { modeId: "replica-cardboard" })),
      actionButton("Open morning announcements", "secondary-action", actions.openAnnouncements)
    ]));
  }
  if (presentation.setup) {
    more.push(buildPlanNotice(
      presentation.setup,
      actions.navigate,
      actions.privateSeedMessage
    ));
  } else {
    const dashboard = presentation.dashboard;
    const companionCards = [
      buildNextCard(dashboard.next),
      buildWeatherCard(dashboard.weather, actions.refreshWeather, options.weatherRefreshing),
      buildDutyCard(dashboard.duty)
    ].filter(Boolean);
    more.push(element("div", { className: "today-overview" }, [
      buildNowCard(dashboard.now),
      element("div", { className: "today-companions" }, companionCards)
    ]));
    if (dashboard.special) {
      more.push(element("div", {
        className: "special-banner",
        text: `${dashboard.special.title}: ${dashboard.special.timeLabel}`
      }));
    }
  }

  more.push(buildProjectHero(projectView, actions));
  if (projectView.currentProject.number === 2) more.push(replicaLessonChooser(actions));
  if (options.artifactContext) {
    more.push(sharedArtifactCard(options.artifactContext, actions));
  }
  more.push(element("details", { className: "today-plan-ahead" }, [
    element("summary", { text: "Plan ahead" }),
    buildIndependencePath(projectView),
    buildProjectTrail(projectView, actions),
    buildFastFinish(projectView)
  ]));

  if (presentation.dashboard) {
    more.push(buildTimeline(presentation.dashboard.timeline, actions.toggleTimeline));
  }
  if (presentation.dashboard) {
    more.push(element("details", { className: "today-details" }, [
      element("summary", { text: "Details" }),
      element("p", { text: presentation.dashboard.quietStatus }),
      element("a", {
        className: "attribution-link",
        text: "Weather by Open-Meteo",
        attributes: { href: "https://open-meteo.com/", target: "_blank", rel: "noreferrer" }
      })
    ]));
  }
  if (actions.privateSeedMessage) {
    children.push(buildPrivateSeedRecovery(actions.privateSeedMessage, actions.navigate));
  }
  const moreTools = element("details", {
    className: "today-more-tools",
    attributes: options.moreToolsOpen ? { open: "" } : {}
  }, [
    element("summary", { text: "More tools: weather, board, week, Tech Terrarium and the full timeline" }),
    ...more
  ]);
  moreTools.addEventListener("toggle", () => options.onMoreToolsToggle?.(moreTools.getAttribute("open") !== null));
  children.push(moreTools);
  return element("section", { attributes: { "data-view": "today" } }, children);
}

function textList(items, className = "plain-list") {
  const list = element("ul", { className });
  for (const item of Array.isArray(items) ? items : []) {
    list.append(element("li", { text: item }));
  }
  return list;
}

function boardRoute(board, navigate) {
  const exit = element("button", {
    className: "primary-action",
    text: "Return to Today",
    attributes: { type: "button" }
  });
  exit.addEventListener("click", () => navigate("today"));
  const lesson = [
    board.objective ? element("section", { className: "board-section" }, [
      element("h2", { text: "Objective" }),
      element("p", { text: board.objective })
    ]) : null,
    board.steps.length ? element("section", { className: "board-section" }, [
      element("h2", { text: "Steps" }),
      textList(board.steps)
    ]) : null,
    board.materials.length ? element("section", { className: "board-section" }, [
      element("h2", { text: "Materials" }),
      textList(board.materials)
    ]) : null,
    board.safety ? element("section", { className: "board-section" }, [
      element("h2", { text: "Safety" }),
      element("p", { text: board.safety })
    ]) : null,
    board.cleanup ? element("section", { className: "board-section" }, [
      element("h2", { text: "Cleanup" }),
      element("p", { text: board.cleanup })
    ]) : null,
    board.exitPrompt ? element("section", { className: "board-section" }, [
      element("h2", { text: "Exit" }),
      element("p", { text: board.exitPrompt })
    ]) : null
  ].filter(Boolean);
  return element("section", { className: "board-view", attributes: { "data-view": "board" } }, [
    element("div", { className: "board-heading" }, [
      element("p", { className: "eyebrow", text: "Board" }),
      element("h1", { text: board.classTitle || "Choose a lesson to project" }),
      !board.classTitle ? element("p", { text: "Open a lesson in Playbooks, then choose Student directions. This board only shows a class and lesson reviewed for classroom display." }) : null,
      !board.classTitle ? actionButton("Choose a lesson", "secondary-action", () => navigate("projects")) : null,
      board.lessonTitle ? element("p", { className: "board-lesson", text: board.lessonTitle }) : null,
      board.countdown ? element("strong", { className: "board-countdown", text: board.countdown }) : null,
      board.currentProcessStep ? element("p", { className: "board-process", text: `Current step: ${board.currentProcessStep}` }) : null,
      exit
    ]),
    ...lesson
  ]);
}

function playbookGuides() {
  return element("section", { className: "pb-guides", attributes: { "aria-labelledby": "pb-guides-title" } }, [
    element("h2", { text: "Printable guides", attributes: { id: "pb-guides-title" } }),
    element("p", { text: "Every lesson has its own small student PDF and a Word response sheet on the handouts page, made from the on-screen lesson. The current guides cover Playbooks A and B, including both grade paths, the KidWind labs and Makey Makey Circuit Rescue. Print only the lesson you need. The screen-card deck uses PDF bookmarks and one step per page for projection." }),
    element("div", { className: "classroom-year-downloads" }, [
      element("a", {
        className: "primary-action",
        text: "Handouts and guides: one PDF per lesson",
        attributes: { href: "resources.html", target: "_blank", rel: "noopener" }
      }),
      element("a", {
        className: "secondary-action",
        text: "Full-year teacher guide",
        attributes: { href: "assets/guides/CIRC-Teacher-Guide.pdf", target: "_blank", rel: "noopener" }
      }),
      element("a", {
        className: "secondary-action",
        text: "Classroom screen cards",
        attributes: { href: "assets/guides/CIRC-Classroom-Cards.pdf", target: "_blank", rel: "noopener" }
      }),
      element("a", {
        className: "secondary-action",
        text: "Circuit Rescue, logo-to-jingle and NeuroArt check",
        attributes: { href: "assets/guides/CIRC-Classroom-Toolkit.pdf", target: "_blank", rel: "noopener" }
      })
    ])
  ]);
}

function networkLabEntry() {
  return element("section", { className: "pb-guides", attributes: { "aria-labelledby": "network-lab-title" } }, [
    element("h2", { text: "Connect the dots: Ethernet lab", attributes: { id: "network-lab-title" } }),
    element("p", { text: "Seven tables build, inspect and test practice cables over two class visits. Includes a visual T568B card, rotating jobs, teacher preparation and a printable check-in tracker. Choose it when materials are ready; this does not advance the annual playbook." }),
    element("div", { className: "classroom-year-downloads" }, [
      element("a", { className: "secondary-action", text: "Open networking lesson", attributes: { href: "network-lab.html" } }),
      element("a", { className: "secondary-action", text: "Offline copy: download + print", attributes: { href: "assets/guides/CIRC-Network-Lab.pdf", download: "CIRC-Network-Lab.pdf" } })
    ])
  ]);
}

function projectsRoute(actions) {
  const view = actions.playbookView;
  const resolved = view.lesson ? resolveSupplementalLesson(view.lesson) : resolveMeeting(view.playbookId, view.meeting, { grade: view.grade, option: view.option });
  const openSupplemental = lesson => actions.setPlaybookView({ lesson }, { focusLesson: true });
  const week = currentWeekLesson(actions.localDate);
  const lessonCard = resolved ? buildLessonCard(resolved, {
    audience: "teacher",
    documentRef: document,
    actions: {
      onChoosePath: (pathId) => actions.setPlaybookView(pathId === "g5" || pathId === "g6"
        ? { grade: pathId === "g5" ? 5 : 6 }
        : { option: pathId === "on-track" ? "on-track" : null }),
      onStart: resolved.lesson ? () => actions.openRunner(
        resolved.lesson.runner.projectNumber,
        resolved.lesson.runner.modeId ? { modeId: resolved.lesson.runner.modeId } : {}
      ) : null,
      studentHref: buildStudentLink(view.lesson ? { lesson: view.lesson, grade: view.grade } : { playbook: view.playbookId, meeting: view.meeting, grade: view.grade, option: view.option }),
      handoutHref: resolved.lesson ? handoutForRef(resolved.lesson.ref)?.files.pdf ?? null : null
    }
  }) : null;
  const browser = buildPlaybookBrowser(view.playbookId, {
    audience: "teacher",
    selected: view.lesson ? null : view.meeting,
    documentRef: document,
    onSwitchPlaybook: (id) => actions.setPlaybookView({ playbookId: id, meeting: getPlaybook(id).nextMeeting, option: null, lesson: null }),
    onOpenMeeting: (id, number) => actions.setPlaybookView({ playbookId: id, meeting: number, option: null, lesson: null }, { focusLesson: true })
  });
  const cards = PROJECTS.map((project) => {
    const button = element("button", {
      className: "project-library-card",
      attributes: {
        type: "button",
        "aria-label": `Open Experience ${project.number}: ${project.title}`
      }
    }, [
      element("span", { className: "project-library-number", text: String(project.number).padStart(2, "0") }),
      element("span", { className: "project-library-title", text: project.title }),
      element("span", { className: "project-library-phase", text: project.independence })
    ]);
    button.addEventListener("click", () => actions.openTeacher(project.number));
    return button;
  });
  return element("section", { attributes: { "data-view": "projects" } }, [
    element("div", { className: "page-heading projects-heading" }, [
      element("div", {}, [
        element("p", { className: "eyebrow", text: "The Playbook" }),
        element("h1", { text: "Playbooks A and B" }),
        element("p", { className: "date-line", text: "Two full-year routes that alternate by school year. Pick a meeting to see the whole lesson." })
      ])
    ]),
    buildCurrentWeekEntry(week, { audience: "teacher", documentRef: document, onOpenLesson: openSupplemental, onStart: week ? () => actions.openRunner(2, { modeId: week.supplementalId }) : null }),
    element("div", { className: "pb-teacher-layout" }, [
      element("div", { className: "pb-teacher-lesson" }, [lessonCard]),
      element("div", { className: "pb-teacher-browser" }, [browser])
    ]),
    buildSupplementalLibrary({ audience: "teacher", documentRef: document, onOpenLesson: openSupplemental }),
    networkLabEntry(),
    playbookGuides(),
    element("details", { className: "pb-more" }, [
      element("summary", { text: "More: all 36 experiences, morning announcements, FID and replica lessons" }),
      element("section", {
        className: "announcements-feature",
        attributes: { "aria-labelledby": "announcements-feature-heading" }
      }, [
        element("div", { className: "announcements-feature-copy" }, [
          element("p", { className: "section-kicker", text: "Featured Grade 6 tool" }),
          element("h2", {
            text: "Grade 6 Morning Announcements",
            attributes: { id: "announcements-feature-heading" }
          }),
          element("p", {
            text: "A clear rite of passage workflow for preparing, rehearsing, reviewing, and delivering the school broadcast."
          }),
          element("p", {
            text: "Live scripts are on Moodle. Sign in with your school account, open ECTV, then Today's Script. The ECTV home page has crew jobs and the illustrated iMovie guide."
          }),
          element("p", {
            className: "announcements-feature-note",
            text: "Optional studio drafts stay on this device. Add approved broadcast wording only, and keep student rosters somewhere private."
          })
        ]),
        element("div", { className: "announcements-feature-actions" }, [
          element("a", {
            className: "primary-action announcements-feature-action",
            text: "Open scripts in Moodle",
            attributes: {
              href: "https://moodle.svsd.net/course/view.php?id=13811",
              target: "_blank",
              rel: "noopener noreferrer"
            }
          }),
          element("a", {
            className: "secondary-action",
            text: "Open ECTV home and guides",
            attributes: { href: "ectv.html" }
          }),
          actionButton(
            "Open announcement studio",
            "secondary-action",
            actions.openAnnouncements
          )
        ])
      ]),
      fidEntry(),
      replicaLessonChooser(actions),
      element("h2", { text: "All 36 Experiences" }),
      element("p", { text: "Extra choices and original guides stay here when you need them." }),
      element("div", { className: "project-library" }, cards)
    ])
  ]);
}

function projectDetailHeading(project, label, onBack) {
  return element("div", { className: "project-detail-heading" }, [
    actionButton("Back to Today", "detail-back", onBack),
    element("p", { className: "project-kicker", text: `Experience ${project.number} of ${PROJECTS.length}` }),
    element("p", { className: "section-kicker", text: label }),
    element("h1", { text: project.title }),
    element("p", { className: "project-strapline", text: project.strapline })
  ]);
}

function teacherProjectRoute(project, actions) {
  const download = actionButton(
    "Download admin plan",
    "secondary-action detail-download",
    () => downloadAdminPlan(project),
    "download-simple"
  );
  const student = actionButton(
    "Student directions",
    "primary-action",
    () => actions.openStudent(project.number),
    "student"
  );
  const isCurrentProject = project.number === actions.projectView.currentProject.number;
  const complete = isCurrentProject && !actions.projectView.progressComplete && !actions.previewOnly
    ? actionButton(
        project.number < PROJECTS.length
          ? "Complete experience and move to next"
          : "Mark final experience complete",
        "primary-action progress-action",
        () => actions.completeProject(project.number)
      )
    : null;
  const completedStatus = isCurrentProject && actions.projectView.progressComplete
    ? element("p", {
        className: "progress-complete-note",
        text: "All 36 experiences complete. Demo Day stays available for review."
      })
    : null;
  return element("section", {
    className: "project-detail teacher-project-detail",
    attributes: { "data-view": "project-teacher" }
  }, [
    projectDetailHeading(project, "Teacher script", () => actions.navigate("today")),
    project.number === 2 ? replicaLessonChooser(actions) : null,
    element("div", { className: "project-detail-actions" }, [
      student,
      download,
      complete,
      completedStatus
    ].filter(Boolean)),
    element("div", { className: "project-detail-grid" }, [
      element("section", { className: "project-detail-card wide" }, [
        element("h2", { text: "Goal" }),
        element("p", { text: project.objective })
      ]),
      project.replicaLesson ? null : element("section", { className: "project-detail-card" }, [
        element("h2", { text: "Say this" }),
        textList(project.teacherSay)
      ]),
      element("section", { className: "project-detail-card" }, [
        element("h2", { text: project.replicaLesson ? "Before you start" : "Teacher moves" }),
        textList(project.teacherDo)
      ]),
      project.replicaLesson ? null : element("section", { className: "project-detail-card wide" }, [
        element("h2", { text: "Student build path" }),
        textList(project.studentSteps)
      ]),
      lessonSequenceCard(project),
      element("section", { className: "project-detail-card" }, [
        element("h2", { text: "Materials" }),
        textList(project.materials)
      ]),
      element("section", { className: "project-detail-card" }, [
        element("h2", { text: "Safety and cleanup" }),
        element("p", { text: project.safety }),
        element("p", { text: project.cleanup })
      ]),
      element("section", { className: "project-detail-card" }, [
        element("h2", { text: "Exit evidence" }),
        element("p", { text: project.exitEvidence }),
        buildLessonFigure(element, finishedVisualFor(project), true)
      ]),
      element("section", { className: "project-detail-card wide fast-finish-detail" }, [
        element("p", { className: "section-kicker", text: "Fast finish" }),
        element("h2", { text: project.fastFinish.title }),
        element("p", { text: project.fastFinish.directions }),
        element("p", { className: "stretch-line", text: `Stretch: ${project.stretch}` })
      ])
    ])
  ]);
}

function studentProjectRoute(project, actions, runner) {
  if (runner?.projectNumber === project.number) {
    return studentRunnerRoute(project, runner, actions);
  }
  project = replicaProjectContext(project, null);
  return element("section", {
    className: "board-view project-student-view",
    attributes: { "data-view": "project-student" }
  }, [
    element("div", { className: "board-heading" }, [
      element("p", { className: "eyebrow", text: "Student directions" }),
      element("h1", { text: project.title }),
      element("p", { className: "board-lesson", text: project.objective }),
      actionButton("Return to Today", "primary-action", () => actions.navigate("today"))
    ]),
    element("section", { className: "board-section" }, [
      element("h2", { text: "Build path" }),
      textList(project.studentSteps)
    ]),
    lessonSequenceCard(project, "student"),
    element("section", { className: "board-section" }, [
      element("h2", { text: "Materials" }),
      textList(project.materials)
    ]),
    element("section", { className: "board-section" }, [
      element("h2", { text: "Safety" }),
      element("p", { text: project.safety })
    ]),
    element("section", { className: "board-section" }, [
      element("h2", { text: "Cleanup" }),
      element("p", { text: project.cleanup })
    ]),
    element("section", { className: "board-section board-exit-card" }, [
      element("h2", { text: "Show your evidence" }),
      element("p", { text: project.exitEvidence }),
      buildLessonFigure(element, finishedVisualFor(project), true)
    ]),
    element("section", { className: "board-section fast-finish-detail" }, [
      element("p", { className: "section-kicker", text: "Fast finish" }),
      element("h2", { text: project.fastFinish.title }),
      element("p", { text: project.fastFinish.directions }),
      element("p", { className: "stretch-line", text: `Stretch: ${project.stretch}` })
    ])
  ]);
}

function weekRoute(week, actions) {
  const printButton = actionButton("Print my week", "secondary-action week-print", () => {
    globalThis.window?.print?.();
  });
  const heading = element("div", { className: "page-heading" }, [
    element("div", {}, [
      element("p", { className: "eyebrow", text: "The Playbook" }),
      element("h1", { text: "My week" }),
      element("p", {
        className: "date-line",
        text: week.status === "ready"
          ? week.rangeLabel
          : "Your next school days in one place"
      })
    ]),
    element("div", { className: "page-heading-actions" }, [
      week.status === "ready" ? printButton : null,
      actionButton("Back to Today", "board-button", () => actions.navigate("today"))
    ].filter(Boolean))
  ]);
  if (week.status !== "ready") {
    return element("section", { attributes: { "data-view": "week" } }, [
      heading,
      element("section", { className: "setup-card week-empty" }, [
        element("p", { text: week.nextAction }),
        actionButton("Open Schedule", "primary-action", () => actions.navigate("schedule"))
      ])
    ]);
  }
  const dayCards = week.days.map((day) => {
    const headingId = `week-day-${day.dateKey}`;
    const blocks = day.blocks.length
      ? element("ol", { className: "week-blocks" }, day.blocks.map((block) => element("li", {
          className: "week-block",
          attributes: {
            "data-type": block.type,
            "data-state": block.state,
            ...(block.state === "current" ? { "aria-current": "time" } : {})
          }
        }, [
          element("span", { className: "week-block-time", text: block.timeLabel }),
          element("span", { className: "week-block-title", text: block.title })
        ])))
      : null;
    return element("article", {
      className: "week-day",
      attributes: {
        "aria-labelledby": headingId,
        "data-today": day.isToday ? "true" : "false",
        "data-school": day.cycleDay ? "true" : "false"
      }
    }, [
      element("header", { className: "week-day-head" }, [
        element("div", {}, [
          element("h2", {
            text: day.isToday ? `${day.weekday} (today)` : day.weekday,
            attributes: { id: headingId }
          }),
          element("p", { className: "week-day-date", text: day.shortDate })
        ]),
        element("span", { className: "week-cycle", text: day.cycleLabel })
      ]),
      day.cycleDay
        ? element("p", {
            className: "week-day-count",
            text: day.classCount === 1 ? "1 class" : `${day.classCount} classes`
          })
        : null,
      day.note ? element("p", { className: "week-day-note", text: day.note }) : null,
      blocks
    ]);
  });
  return element("section", { attributes: { "data-view": "week" } }, [
    heading,
    element("div", { className: "week-grid" }, dayCards),
    element("p", {
      className: "week-footnote",
      text: "Times come from your schedule. Cycle days follow the district calendar. Change either one in Schedule or Settings."
    })
  ]);
}

function roomRoute(state, cloudPresentation = null) {
  const view = buildRoomView(state, cloudPresentation);
  const sections = view.genericSections.map((section) => element("details", {
    className: "tool-card"
  }, [
    element("summary", { text: section.title }),
    section.status ? element("p", { className: "status-note", text: section.status }) : null,
    textList(section.items)
  ]));
  const privateResources = view.privateResources.length
    ? view.privateResources.map((resource, index) => element("article", { className: "resource-row" }, [
        element("h3", { text: resource.title }),
        typeof resource.note === "string" ? element("p", { text: resource.note }) : null,
        typeof resource.safeHref === "string" ? element("a", {
          className: "resource-link",
          text: "Open resource",
          attributes: {
            href: resource.safeHref,
            "aria-label": `Open ${resource.title}, ${resource.external ? "external" : "local"} resource ${index + 1}`,
            ...(resource.external
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})
          }
        }) : null
      ]))
    : [element("p", { className: "empty-note", text: view.privateResourceStatus })];
  return element("section", { attributes: { "data-view": "room" } }, [
    element("div", { className: "page-heading" }, [
      element("div", {}, [
        element("p", { className: "eyebrow", text: "The Playbook" }),
        element("h1", { text: "Room" }),
        element("p", { className: "date-line", text: "Generic operating help and your saved private references" })
      ])
    ]),
    view.cloudRoom ? element("section", { className: "cloud-room-summary" }, [
      element("h2", { text: "Shared CIRC room" }),
      element("p", { text: view.cloudRoom.name ?? "No CIRC room selected" }),
      view.cloudRoom.role ? element("p", { text: `Role: ${view.cloudRoom.role}` }) : null,
      view.cloudRoom.syncLabel ? element("p", { text: view.cloudRoom.syncLabel }) : null
    ].filter(Boolean)) : null,
    element("div", { className: "tool-grid" }, sections),
    element("section", { className: "private-resources" }, [
      element("h2", { text: "Private resources" }),
      ...privateResources
    ])
  ]);
}

function scheduleRoute(context, extra = null) {
  const teacherButtons = context.teachers.length > 1
    ? element("div", {
        className: "schedule-teacher-switcher",
        attributes: { "aria-label": "Choose teacher schedule" }
      }, [
        element("span", { text: "Editing schedule for" }),
        ...context.teachers.map((teacher) => {
          const button = element("button", {
            className: "secondary-action",
            text: teacher.name || "Teacher",
            attributes: {
              type: "button",
              "aria-pressed": String(teacher.id === context.selectedTeacherId)
            }
          });
          button.addEventListener("click", () => context.onSelectTeacher(teacher.id));
          return button;
        })
      ])
    : null;
  const status = context.status
    ? element("p", {
        className: "schedule-editor-status",
        text: context.status,
        attributes: { role: "status", "aria-live": "polite" }
      })
    : null;
  const editor = buildScheduleEditor(context.editor, { document });
  return element("section", {
    className: "schedule-route",
    attributes: { "data-view": "schedule" }
  }, [teacherButtons, status, editor, extra].filter(Boolean));
}

function recoveryRoute(context) {
  let previewToken = null;
  const status = element("p", {
    className: "import-message",
    text: "CIRC HQ is read-only. Choose an external full-state backup, preview it, then explicitly restore it.",
    attributes: { role: "status", "aria-live": "polite" }
  });
  const picker = element("input", {
    attributes: {
      id: "full-state-backup-file",
      type: "file",
      accept: "application/json,.json"
    }
  });
  const pickerLabel = element("label", {
    className: "file-picker-label",
    text: "Choose full-state backup file",
    attributes: { for: "full-state-backup-file" }
  });
  const previewButton = element("button", {
    text: "Preview restore",
    attributes: { type: "button" }
  });
  const restoreButton = element("button", {
    className: "primary-action",
    text: "Restore backup",
    attributes: { type: "button", disabled: "" }
  });

  const resetPreview = () => {
    previewToken = null;
    restoreButton.setAttribute("disabled", "");
  };
  picker.addEventListener("change", resetPreview);
  previewButton.addEventListener("click", async () => {
    resetPreview();
    const file = picker.files?.[0];
    if (!file) {
      status.textContent = "No backup file selected. Damaged local data was not changed.";
      return;
    }
    try {
      const preview = previewSettingsRestore(await file.text());
      if (!preview.ok) throw new Error("invalid backup");
      previewToken = preview.previewToken;
      restoreButton.removeAttribute("disabled");
      const planSummary = preview.summary.hasPlan
        ? `${preview.summary.teacherCount} teacher plan(s)`
        : "no teacher plan";
      status.textContent = `Valid backup preview is ready. It contains ${planSummary}. Select Restore backup to replace the damaged local copies.`;
    } catch {
      status.textContent = "This full-state backup is invalid and cannot be restored. Damaged local data was not changed.";
    }
  });
  restoreButton.addEventListener("click", () => {
    if (!previewToken) return;
    const result = applySettingsRestore(context.store, previewToken);
    resetPreview();
    if (!result.ok) {
      status.textContent = "Restore failed. Damaged local data was not changed. Preview the backup again.";
      return;
    }
    context.completeRestore(result.state);
  });

  return element("section", { attributes: { "data-view": "recovery" } }, [
    element("div", { className: "page-heading" }, [
      element("div", {}, [
        element("p", { className: "eyebrow", text: "Local recovery" }),
        element("h1", { text: "Saved state cannot be read" }),
        element("p", {
          className: "date-line",
          text: "The primary and local backup copies are not usable. This is not a clean first setup."
        })
      ])
    ]),
    element("section", { className: "setup-card" }, [
      element("p", {
        className: "recovery-notice",
        text: "Unrecoverable local state is locked. CIRC HQ is read-only and will not save, import, export, run, or change settings until a valid full-state backup is explicitly restored.",
        attributes: { role: "alert" }
      }),
      element("p", {
        text: "If no external full-state backup exists, do not clear site data unless you accept permanent data loss. The damaged raw copies remain untouched."
      }),
      status,
      pickerLabel,
      picker,
      element("div", { className: "settings-row" }, [previewButton, restoreButton])
    ])
  ]);
}

function settingsRoute(context) {
  const readOnly = context.importAllowed !== true;
  const importMessage = element("p", {
    className: "import-message",
    text: readOnly
      ? "Read-only preview. Set up this device before importing or applying changes."
      : context.privateSeedMessage || "Choose a saved CIRC schedule backup to preview it.",
    attributes: { role: "status", "aria-live": "polite" }
  });
  const applyButton = element("button", {
    className: "primary-action",
    text: "Apply",
    attributes: { type: "button", disabled: "" }
  });
  const calendarMessage = element("p", {
    className: "calendar-change-message",
    text: readOnly
      ? "Set up this device before changing the calendar."
      : "Choose a date and an action. Nothing changes until Save calendar change is selected.",
    attributes: { role: "status", "aria-live": "polite" }
  });
  const calendarApplyButton = element("button", {
    className: "primary-action calendar-change-apply",
    text: "Save calendar change",
    attributes: { type: "button", disabled: "" }
  });
  const picker = element("input", {
    attributes: {
      id: "teacher-plan-file",
      type: "file",
      accept: "application/json,.json",
      ...(readOnly ? { disabled: "" } : {})
    }
  });
  const pickerLabel = element("label", {
    className: "file-picker-label",
    text: "Choose CIRC schedule backup",
    attributes: { for: "teacher-plan-file" }
  });

  picker.addEventListener("change", async () => {
    if (readOnly) return;
    context.previewToken = null;
    applyButton.setAttribute("disabled", "");
    calendarApplyButton.setAttribute("disabled", "");
    const file = picker.files?.[0];
    if (!file) {
      importMessage.textContent = "No file selected. Existing local data was not changed.";
      return;
    }
    try {
      const preview = previewPlanImport(context.state.plan, await file.text(), {
        migrationOptions: context.migrationOptions
      });
      if (!preview.ok) throw new Error("unsupported");
      context.previewToken = preview.previewToken;
      applyButton.removeAttribute("disabled");
      calendarApplyButton.setAttribute("disabled", "");
      importMessage.textContent = `Backup preview ready: ${preview.summary.teacherCount} teacher schedule(s) and ${preview.summary.eventCount} time block(s). Nothing has changed yet.`;
    } catch {
      importMessage.textContent = "That backup could not be opened. The current schedule was not changed.";
    }
  });

  applyButton.addEventListener("click", () => {
    if (readOnly) return;
    if (!context.previewToken) return;
    const result = applyPlanImport(context.store, context.previewToken);
    if (!result.ok) {
      importMessage.textContent = "Apply needs the exact current preview. Preview the change again.";
      return;
    }
    context.replaceState(result.state, { domains: ["plan"], alreadyPersisted: true });
    context.previewToken = null;
    applyButton.setAttribute("disabled", "");
    calendarApplyButton.setAttribute("disabled", "");
    importMessage.textContent = "Schedule backup restored on this browser.";
  });

  const stage = (preview) => {
    if (readOnly) return;
    context.previewToken = preview.ok ? preview.previewToken : null;
    applyButton.setAttribute("disabled", "");
    if (preview.ok) {
      calendarApplyButton.removeAttribute("disabled");
      calendarMessage.textContent = "Calendar change ready for review. Select Save calendar change to keep it.";
    } else {
      calendarApplyButton.setAttribute("disabled", "");
      calendarMessage.textContent = "That calendar change could not be prepared. Existing local data was not changed.";
    }
  };

  calendarApplyButton.addEventListener("click", () => {
    if (readOnly) return;
    if (!context.previewToken) return;
    const result = applyPlanImport(context.store, context.previewToken);
    if (!result.ok) {
      calendarMessage.textContent = "Saving needs the current calendar preview. Prepare the change again.";
      return;
    }
    context.replaceState(result.state, { domains: ["plan"], alreadyPersisted: true });
    context.previewToken = null;
    applyButton.setAttribute("disabled", "");
    calendarApplyButton.setAttribute("disabled", "");
    calendarMessage.textContent = "Calendar change saved on this browser.";
  });

  const closureDate = element("input", { attributes: { type: "date", "aria-label": "Closure date" } });
  const closureButton = element("button", { text: "Add closure", attributes: { type: "button" } });
  closureButton.addEventListener("click", () => stage(previewClosure(context.state.plan, closureDate.value)));

  const makeupDate = element("input", { attributes: { type: "date", "aria-label": "Makeup date" } });
  const makeupStatus = element("select", { attributes: { "aria-label": "Makeup-day status" } }, [
    element("option", { text: "Pending", attributes: { value: "pending" } }),
    element("option", { text: "Instructional", attributes: { value: "instructional" } }),
    element("option", { text: "Closed", attributes: { value: "closed" } })
  ]);
  const makeupButton = element("button", { text: "Set makeup-day status", attributes: { type: "button" } });
  makeupButton.addEventListener("click", () => stage(previewMakeupDayStatus(
    context.state.plan,
    makeupDate.value,
    makeupStatus.value
  )));

  const cycleDate = element("input", { attributes: { type: "date", "aria-label": "Cycle override date" } });
  const cycleDay = element("input", { attributes: { type: "number", min: "1", max: "5", inputmode: "numeric", "aria-label": "Cycle day" } });
  const cycleButton = element("button", { text: "Set cycle-day override", attributes: { type: "button" } });
  cycleButton.addEventListener("click", () => stage(previewCycleDayOverride(
    context.state.plan,
    cycleDate.value,
    Number(cycleDay.value)
  )));

  const specialDate = element("input", { attributes: { type: "date", "aria-label": "Special event date" } });
  const specialLabel = element("input", { attributes: { type: "text", "aria-label": "Special event title", placeholder: "Event title" } });
  const specialButton = element("button", { text: "Add special event", attributes: { type: "button" } });
  specialButton.addEventListener("click", () => stage(previewSpecialEvent(context.state.plan, {
    date: specialDate.value,
    label: specialLabel.value
  })));

  const exportButton = element("button", { text: "Export backup", attributes: { type: "button" } });
  exportButton.addEventListener("click", () => {
    const blob = new Blob([exportSettingsBackup(context.store)], { type: "application/json" });
    const href = URL.createObjectURL(blob);
    const link = element("a", { attributes: { href, download: "circ-hq-backup.json" } });
    link.click();
    URL.revokeObjectURL(href);
  });

  const scheduleButton = element("button", {
    className: "secondary-action",
    text: "Open Schedule",
    attributes: { type: "button" }
  });
  scheduleButton.addEventListener("click", () => context.navigate("schedule"));

  const syncSetupButton = element("button", {
    className: "secondary-action",
    text: "Open sync setup",
    attributes: { type: "button" }
  });
  syncSetupButton.addEventListener("click", () => context.navigate("setup"));

  const advancedBackup = element("details", { className: "schedule-editor-advanced" }, [
    element("summary", { text: "Advanced backup and restore" }),
    element("div", { className: "advanced-settings-body" }, [
      element("section", {}, [
        element("h3", { text: "Restore a saved schedule" }),
        importMessage,
        pickerLabel,
        picker,
        applyButton
      ]),
      element("section", {}, [
        element("h3", { text: "Save a backup" }),
        element("p", { text: "Download a safety copy before a major change." }),
        exportButton
      ])
    ])
  ]);

  return element("section", {}, [
    element("div", { className: "page-heading" }, [
      element("div", {}, [
        element("p", { className: "eyebrow", text: "The Playbook" }),
        element("h1", { text: "Settings" }),
        element("p", { className: "date-line", text: "Schedule, private sync, and safe backups" })
      ])
    ]),
    element("div", { className: "settings-grid" }, [
      element("section", {}, [
        element("h2", { text: "Your schedule" }),
        element("p", { text: "Add classes, duties, lunch, and prep with a simple form." }),
        scheduleButton
      ]),
      element("section", {}, [
        element("h2", { text: "Private sync" }),
        element("p", { text: context.syncPresentation.label }),
        element("p", { className: "settings-note", text: "Sign in once on each device so the same teacher plan follows you." }),
        syncSetupButton
      ]),
      element("section", {}, [
        element("h2", { text: "Calendar overrides" }),
        element("p", { text: "Record a closing, makeup day, cycle change, or one-day event." }),
        element("div", { className: "settings-row" }, [closureDate, closureButton]),
        element("div", { className: "settings-row" }, [makeupDate, makeupStatus, makeupButton]),
        element("div", { className: "settings-row" }, [cycleDate, cycleDay, cycleButton]),
        element("div", { className: "settings-row" }, [specialDate, specialLabel, specialButton]),
        element("div", { className: "calendar-change-review" }, [calendarMessage, calendarApplyButton])
      ]),
      element("section", {}, [
        element("h2", { text: "Weather resource" }),
        element("p", { text: "Bus-duty weather uses Open-Meteo when a forecast is available." }),
        element("a", {
          className: "attribution-link",
          text: "Open-Meteo attribution",
          attributes: { href: "https://open-meteo.com/", target: "_blank", rel: "noreferrer" }
        })
      ]),
      advancedBackup
    ])
  ]);
}

export function renderApp(root, services = {}) {
  const store = services.store ?? new LocalStore(window.localStorage);
  const weatherService = services.weatherService ?? createWeatherService();
  const loaded = store.load();
  let state = loaded.state;
  let recoveryStatus = loaded.status;
  let route = recoveryStatus === "unrecoverable" ? "recovery" : state.plan ? "today" : "welcome";
  // Which entrance the visitor picked on the splash: null, "student" or "teacher".
  // This chooses which doorway to show. It is NOT an authorization boundary and
  // never grants teacher rights; real teacher access stays with the existing
  // sign-in and the server-side rules.
  let welcomeEntrance = null;
  let selectedTeacherId =
    services.teacherId ??
    state.preferences?.teacherId ??
    state.plan?.teachers?.[0]?.id ??
    null;
  let selectedProjectNumber = buildProjectHomeView(
    state,
    { teacherId: selectedTeacherId }
  ).currentProject.number;
  let lastCompletion = null;
  let weather = { status: "unavailable", label: "Weather unavailable" };
  let weatherRefreshing = false;
  let lastWeatherAttempt = null;
  let previewToken = null;
  let previewOnly = recoveryStatus === "unrecoverable" || !state.plan;
  let configuredPreview = false;
  let previewRunner = null;
  let setupImportAllowed = false;
  let privateSeedMessage = "";
  let scheduleDraft = null;
  let scheduleTeacherId = null;
  let scheduleSelectedCycleDay = 1;
  let scheduleCopyTargetDay = 2;
  let scheduleErrors = [];
  let scheduleStatus = "";
  let scheduleFileRequest = 0;
  let scheduleReturnRoute = null;
  let timelineExpanded = false;
  let pendingArtifactHandoff = null;
  let lastBoundaryKey = "";
  let lastRenderedMinute = "";
  let lastRunnerLayoutKey = "";
  let appDestroyed = false;
  const siteHeader = document.querySelector(".site-header");
  const liveStatus = document.getElementById("app-status");
  const navButtons = [...document.querySelectorAll("[data-route]")];
  const siteHeaderSnapshot = snapshotAttributes(siteHeader);
  const liveStatusSnapshot = snapshotAttributes(liveStatus);
  const navSnapshots = navButtons.map((button) => snapshotAttributes(button));

  const now = () => services.clock?.now?.() ?? new Date();
  const announcementStorage = services.announcementStorage ?? globalThis.window?.localStorage ?? null;
  const loadedAnnouncement = loadLocalAnnouncementDraft(announcementStorage, {
    date: localDateKey(now())
  });
  let announcementDraft = loadedAnnouncement.draft;
  let announcementSavedSnapshot = JSON.stringify(announcementDraft);
  let announcementArchive = loadLocalAnnouncementArchive(announcementStorage);
  let announcementStatus = loadedAnnouncement.status === "invalid"
    ? "The saved announcement draft could not be read. A fresh local draft is open, and the unreadable saved value was left untouched."
    : "";
  let crewSignupForm = { date: localDateKey(now()), classLabel: "", firstName: "", role: "announcer1", side: "primary" };
  let crewSignupStatus = "";
  let studentStudioDesk = "video";
  let studentStudioStep = 0;
  // Device-only teacher records for the simple teacher side. Never synced.
  let privateStorage = services.privateStorage ?? null;
  if (!privateStorage) {
    try { privateStorage = globalThis.window?.localStorage ?? null; } catch { privateStorage = null; }
  }
  let playbookView = { playbookId: "a", meeting: getPlaybook("a").nextMeeting, grade: null, option: null };
  let focusLessonAfterRender = false;
  let focusDatedAfterRender = false;
  let moreToolsOpen = false;
  let datedPreview = null;
  let datedStatus = "";
  let classPlaceMessage = "";
  const memoryClassPlaces = new Map();
  let journalSelectedClass = "";
  let journalMessage = "";
  const journalDrafts = new Map();
  // Which class visit started the current runner. Memory only: after a reload a
  // class-card start asks before replacing an unfinished lesson.
  let runnerVisitKey = null;

  // Re-render helpers: keep keyboard focus and expanded sections in place.
  function activeElementInsideRoot() {
    const active = globalThis.document?.activeElement;
    if (!active || active === globalThis.document?.body) return null;
    if (typeof root.contains === "function" && !root.contains(active)) return null;
    return active;
  }

  function editingInsideRoot() {
    const active = activeElementInsideRoot();
    return Boolean(active && /^(input|select|textarea)$/i.test(active.tagName ?? ""));
  }

  function focusedIdInsideRoot() {
    const id = activeElementInsideRoot()?.getAttribute?.("id");
    return id || null;
  }

  function walkNodes(node, visit) {
    visit(node);
    for (const child of Array.from(node?.children ?? [])) walkNodes(child, visit);
  }

  function findById(node, id) {
    let found = null;
    walkNodes(node, (candidate) => {
      if (!found && candidate.getAttribute?.("id") === id) found = candidate;
    });
    return found;
  }

  function detailsKey(node) {
    const summary = Array.from(node.children ?? []).find((child) => /^summary$/i.test(child.tagName ?? ""));
    return `${node.className ?? ""}|${summary?.textContent ?? ""}`;
  }

  function openDetailsKeys(node) {
    const keys = new Set();
    walkNodes(node, (candidate) => {
      if (/^details$/i.test(candidate.tagName ?? "") && candidate.getAttribute?.("open") !== null && candidate.getAttribute?.("open") !== undefined) {
        keys.add(detailsKey(candidate));
      }
    });
    return keys;
  }

  function restoreOpenDetails(node, keys) {
    if (!keys.size) return;
    walkNodes(node, (candidate) => {
      if (/^details$/i.test(candidate.tagName ?? "") && keys.has(detailsKey(candidate))) candidate.setAttribute("open", "");
    });
  }

  function confirmAction(message) {
    if (typeof services.confirmAction === "function") return services.confirmAction(message) === true;
    return typeof globalThis.window?.confirm === "function" && globalThis.window.confirm(message) === true;
  }

  function classVisitKey(event, currentTime) {
    const classKey = String(event.classId || event.label || event.title || "").trim().slice(0, 80);
    return `${runnerOwnerKey()}|${localDateKey(currentTime)}|${event.id}|${classKey}`;
  }

  function classDurationAt(currentTime, model) {
    const event = currentTeachingEvent(model);
    if (!event || !Number.isInteger(event.endMinutes)) return 35 * 60;
    const scheduledEnd = new Date(currentTime);
    scheduledEnd.setHours(Math.floor(event.endMinutes / 60), event.endMinutes % 60, 0, 0);
    return Math.max(1, Math.min(35 * 60, Math.ceil((scheduledEnd.getTime() - currentTime.getTime()) / 1000)));
  }

  function reviewChangedClass() {
    classPlaceMessage = "The scheduled class changed. Check this class's lesson before starting.";
    navigate("today");
  }

  function teacherHomeContext(model, currentTime = now()) {
    const weekLesson = currentWeekLesson(localDateKey(currentTime));
    if (!state.plan) return { hasPlan: false, weekLesson };
    const nowMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();
    const loaded = loadDatedUpdates(privateStorage, { now: currentTime });
    const dated = datedUpdatesForDate(loaded.book, localDateKey(currentTime), {
      now: currentTime,
      scheduleEvents: model.timeline
    });
    if (loaded.status === "invalid") {
      dated.freshness = "Saved dated updates could not be read. They were left untouched. Import a fresh file.";
    }
    const agenda = buildTeacherAgenda({ status: model.status, timeline: model.timeline, nowMinutes, dated });
    // This class: the current class, else one that ended in the last 10 minutes
    // (so it can be marked done), else the next class, else the day's last class.
    const teachEvents = model.timeline.filter((event) => event.type === "teach" &&
      Number.isInteger(event.startMinutes) && Number.isInteger(event.endMinutes));
    const ended = teachEvents.filter((event) => event.endMinutes <= nowMinutes);
    const recent = ended.filter((event) => nowMinutes - event.endMinutes <= 10).at(-1);
    const currentTeach = teachEvents.find((event) => event.startMinutes <= nowMinutes && nowMinutes < event.endMinutes);
    const nextTeach = teachEvents.find((event) => event.startMinutes > nowMinutes);
    const teachEvent = currentTeach ?? recent ?? nextTeach ?? ended.at(-1) ?? null;
    let classCard = null;
    if (teachEvent) {
      const event = teachEvent;
      const classKey = String(event.classId || event.label || event.title || "").trim().slice(0, 80);
      const progress = loadClassProgress(privateStorage, runnerOwnerKey());
      const place = effectiveClassPlace(progress.book, classKey, event.label || event.title, event.homeroomLevel);
      classCard = {
        label: event.title,
        when: event === currentTeach ? "Now" : event === recent ? "Just finished" : event === nextTeach ? "Next class" : "Earlier today",
        classKey,
        visitKey: classVisitKey(event, currentTime),
        place,
        resolved: resolveClassLesson(place, localDateKey(currentTime)),
        lastVisit: loadClassJournal(privateStorage, runnerOwnerKey()).book.entries
          .filter(item => item.classKey === classKey && item.date <= localDateKey(currentTime))
          .sort((a, b) => b.date.localeCompare(a.date) || b.recordedAt.localeCompare(a.recordedAt))[0] ?? null,
        message: classPlaceMessage
      };
    }
    const lookahead = agenda.next || agenda.current.length ? null : lookAheadObligation(loaded.book, currentTime);
    const runner = selectedRunner();
    const runnerStep = runner ? runner.steps?.[runner.timer.currentStepIndex] : null;
    return {
      hasPlan: true,
      weekLesson,
      planProblem: ["plan-required", "plan-unsupported", "teacher-unavailable"].includes(model.status)
        ? model.nextAction
        : "",
      agenda,
      dated,
      lookahead,
      lookaheadChecked: !agenda.next && !agenda.current.length,
      cycleDay: model.cycle?.day ?? null,
      duty: model.alerts?.duty ?? null,
      classCard,
      journal: teachingRecordContext(classCard, currentTime),
      runner: runner ? {
        title: runner.title,
        stepLabel: runnerStep?.label ?? "",
        stepSeconds: runner.timer.currentStepRemainingSeconds,
        totalSeconds: runner.timer.totalRemainingSeconds,
        status: runner.timer.status
      } : null
    };
  }

  function teachingRecordContext(classCard, currentTime) {
    const teacher = state.plan?.teachers?.find(item => item.id === selectedTeacherId);
    const loaded = loadClassJournal(privateStorage, runnerOwnerKey());
    const classes = [...new Map(Object.values(teacher?.days ?? {}).flat().filter(item => item.type === "teach").map(item => {
      const key = String(item.classId || item.label || item.title || "").trim().slice(0, 80);
      return [key, { key, label: String(item.label || item.title || key).slice(0, 160), homeroomLevel: item.homeroomLevel, fromSchedule: true }];
    })).values()].filter(item => item.key);
    // A new school-year schedule must not make last year's imported visits
    // disappear. Historical classes are selectable only in this private record.
    for (const entry of loaded.book.entries) {
      if (!classes.some(item => item.key === entry.classKey)) classes.push({ key: entry.classKey, label: entry.classLabel, fromSchedule: false });
    }
    if (!classes.length) return null;
    const selected = classes.find(item => item.key === journalSelectedClass) ?? classes.find(item => item.key === classCard?.classKey) ?? classes[0];
    const draftKey = `${runnerOwnerKey()}|${selected.key}`;
    const progress = loadClassProgress(privateStorage, runnerOwnerKey());
    const placeFor = item => effectiveClassPlace(progress.book, item.key, item.label, item.homeroomLevel);
    const place = placeFor(selected);
    const suggested = resolveClassLesson(place, localDateKey(currentTime));
    const draft = journalDrafts.get(draftKey) ?? { date: localDateKey(currentTime), lessonTitle: suggested?.lesson?.title || "", status: "continued", note: "", nextVisit: "" };
    return {
      classes: classes.map(item => ({ ...item, grade: placeFor(item).grade })),
      selectedClassKey: selected.key, selectedClassLabel: selected.label, draftKey, draft,
      entries: loaded.book.entries.filter(item => item.classKey === selected.key).sort((a, b) => b.date.localeCompare(a.date) || b.recordedAt.localeCompare(a.recordedAt)),
      canSave: !previewOnly && !["invalid", "unavailable"].includes(loaded.status),
      message: journalMessage || (["invalid", "unavailable"].includes(loaded.status) ? "Saved teaching notes could not be read. They were left untouched." : "")
    };
  }

  // After today's last obligation (or on a no-school day), look ahead through the
  // saved calendar and imported dated updates. Nothing is inferred beyond them.
  function lookAheadObligation(book, currentTime) {
    for (let offset = 1; offset <= 21; offset += 1) {
      const day = new Date(currentTime);
      day.setHours(12, 0, 0, 0);
      day.setDate(day.getDate() + offset);
      const dateKey = localDateKey(day);
      const future = buildTodayViewModel({
        plan: state.plan,
        teacherId: selectedTeacherId,
        dateKey,
        now: day,
        nowMinutes: -1
      });
      const updates = datedUpdatesForDate(book, dateKey, { now: currentTime }).items
        .filter((item) => item.status !== "cancelled");
      const items = [
        ...future.timeline.map((event) => ({
          title: event.title,
          type: event.type,
          startMinutes: event.startMinutes,
          endMinutes: event.endMinutes,
          place: event.dutyDetails?.location || "",
          source: "schedule"
        })),
        ...updates.map((item) => ({
          title: item.title,
          type: item.kind,
          startMinutes: item.startMinutes,
          endMinutes: item.endMinutes,
          place: item.place ?? "",
          source: "update",
          status: item.status,
          verifiedLabel: item.verifiedLabel,
          conflicts: item.conflicts
        }))
      ].filter((item) => Number.isInteger(item.startMinutes) && Number.isInteger(item.endMinutes))
        .sort((left, right) => left.startMinutes - right.startMinutes);
      if (items.length) {
        return {
          dateKey,
          dateLabel: new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(day),
          cycleDay: future.cycle?.day ?? null,
          item: items[0]
        };
      }
    }
    return null;
  }

  function saveCurrentClassPlace(classCard, place) {
    const next = { playbook: place.playbook, meeting: place.meeting, grade: place.grade ?? null, option: place.option ?? null };
    if (previewOnly) {
      memoryClassPlaces.set(classCard.classKey, { ...next, saved: false });
      classPlaceMessage = "Preview only. This class place is not saved.";
      return;
    }
    try {
      saveClassPlace(privateStorage, runnerOwnerKey(), classCard.classKey, next, { now: now() });
      memoryClassPlaces.delete(classCard.classKey);
      classPlaceMessage = "Saved on this browser for this class.";
    } catch (error) {
      memoryClassPlaces.set(classCard.classKey, { ...next, saved: false });
      classPlaceMessage = `${error.message} Using this choice until the page reloads.`;
    }
  }

  function effectiveClassPlace(book, classKey, label, homeroomLevel) {
    const temporary = memoryClassPlaces.get(classKey);
    return temporary ? { ...temporary, grade: temporary.grade ?? homeroomLevel ?? null } : classPlace(book, classKey, label, homeroomLevel);
  }

  function teacherHomeActions(home) {
    return {
      onJournalClassChange: (key) => { journalSelectedClass = key; journalMessage = ""; render(); },
      onJournalDraft: (field, value) => {
        if (!home.journal || !["date", "lessonTitle", "status", "note", "nextVisit"].includes(field)) return;
        const draft = journalDrafts.get(home.journal.draftKey) ?? home.journal.draft;
        journalDrafts.set(home.journal.draftKey, { ...draft, [field]: value });
      },
      onJournalSave: () => {
        if (!home.journal?.canSave) return;
        const draft = journalDrafts.get(home.journal.draftKey) ?? home.journal.draft;
        if (!draft.note.trim() || !draft.lessonTitle.trim()) {
          journalMessage = "Enter the activity and what this class actually did before saving.";
          render(); return;
        }
        if (draft.status !== "planned" && draft.date > localDateKey(now())) {
          journalMessage = "A future visit can be marked Planned only. Check the date before recording it as taught.";
          render(); return;
        }
        try {
          appendClassJournal(privateStorage, runnerOwnerKey(), { ...draft, classKey: home.journal.selectedClassKey, classLabel: home.journal.selectedClassLabel }, { now: now() });
          journalDrafts.delete(home.journal.draftKey);
          journalMessage = "Class note saved and read back on this browser. The lesson position is unchanged.";
        } catch (error) { journalMessage = error.message; }
        render();
      },
      onJournalExport: () => {
        try {
          if (previewOnly) throw new Error("Open your saved workspace to download its teaching record.");
          const text = exportTeachingRecord(privateStorage, runnerOwnerKey());
          const filename = `circ-teaching-record-${localDateKey(now())}.json`;
          if (typeof services.downloadText === "function") services.downloadText(filename, text, "application/json");
          else {
            const href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
            const link = element("a", { attributes: { href, download: filename } });
            link.click(); URL.revokeObjectURL(href);
          }
          journalMessage = "Private download prepared with this teacher’s visit notes and saved class places.";
        } catch (error) { journalMessage = error.message; }
        render();
      },
      onJournalImport: (file) => {
        if (previewOnly) { journalMessage = "Open your saved workspace before importing a teaching record."; render(); return; }
        const owner = runnerOwnerKey();
        Promise.resolve().then(() => (services.readFileText ?? (value => value.text()))(file)).then(text => {
          if (appDestroyed || previewOnly || runnerOwnerKey() !== owner) throw new Error("The selected workspace changed. Choose the file again.");
          const preview = previewTeachingRecord(privateStorage, owner, text);
          const summary = `New visit notes: ${preview.addedNotes}. Class places to restore: ${preview.restoredPlaces}. Class places to keep: ${preview.keptPlaces}.`;
          if (!preview.changes.length) { journalMessage = "Already up to date. All saved notes and class places were kept."; return; }
          const fileNote = preview.legacy ? "This older file contains notes only and does not identify the teacher. Check that it is yours. " : "";
          const details = preview.placeDetails.slice(0, 4).map(({ classKey, action, place }) =>
            `${action} ${classKey}: ${place.playbook.toUpperCase()}${place.meeting}${place.grade ? `, Grade ${place.grade}` : ""}${place.option ? ", on-track option" : ""}`);
          if (preview.placeDetails.length > details.length) details.push(`And ${preview.placeDetails.length - details.length} more.`);
          if (!confirmAction([fileNote + summary, ...details, "Restore this private teaching record?"].join("\n"))) {
            journalMessage = "Restore cancelled. Your teaching record is unchanged."; return;
          }
          restoreTeachingRecord(privateStorage, runnerOwnerKey(), preview);
          for (const detail of preview.placeDetails) {
            if (detail.action === "Restore") memoryClassPlaces.delete(detail.classKey);
          }
          journalMessage = `Restore verified. New visit notes: ${preview.addedNotes}. Restored class places: ${preview.restoredPlaces}. Kept class places: ${preview.keptPlaces}.`;
        }).catch(error => { journalMessage = error.message; }).finally(() => { if (!appDestroyed) render(); });
      },
      openSchedule: () => openSchedule(),
      openSchedulePage: () => openSchedule(),
      openScheduleImport: () => openSetup(),
      openDatedUpdates: () => {
        focusDatedAfterRender = true;
        openSchedule();
      },
      openPlaybook: (id) => {
        playbookView = { ...playbookView, playbookId: id, meeting: getPlaybook(id).nextMeeting, option: null, lesson: null };
        navigate("projects");
      },
      openSupplementalLesson: (lesson) => {
        if (!resolveSupplementalLesson(lesson)) return;
        playbookView = { ...playbookView, lesson };
        navigate("projects");
      },
      startWeekLesson: () => {
        const week = currentWeekLesson(localDateKey(now()));
        if (week) openRunner(2, { modeId: week.supplementalId });
      },
      openRunner: () => {
        const runner = selectedRunner();
        if (!runner) return;
        selectedProjectNumber = runner.projectNumber;
        navigate("experience-runner");
      },
      onPlaceChange: (place) => {
        if (!home.classCard || currentWeekLesson(localDateKey(now()))) return;
        saveCurrentClassPlace(home.classCard, place);
        render();
      },
      onStartClassLesson: () => {
        const currentTime = now();
        const card = teacherHomeContext(todayModel(currentTime), currentTime).classCard;
        if (!card || card.visitKey !== home.classCard?.visitKey) {
          reviewChangedClass();
          return;
        }
        const lesson = card?.resolved?.lesson;
        if (!lesson) return;
        const selection = {
          expectedVisitKey: card.visitKey,
          ...(lesson.runner.modeId ? { modeId: lesson.runner.modeId } : {})
        };
        const runner = selectedRunner();
        const sameLesson = runner?.projectNumber === lesson.runner.projectNumber &&
          (lesson.runner.modeId === undefined || runner?.modeId === lesson.runner.modeId);
        // Resume only the same class visit. Any other class starts fresh at step 1,
        // with confirmation before replacing the previous lesson.
        if (runner && sameLesson && runnerVisitKey === card.visitKey) {
          openRunner(lesson.runner.projectNumber, selection);
          return;
        }
        openRunner(lesson.runner.projectNumber, { ...selection, restart: Boolean(runner) });
        if (route === "experience-runner") runnerVisitKey = card.visitKey;
      }
    };
  }

  function datedUpdatesPanel() {
    const loaded = loadDatedUpdates(privateStorage, { now: now() });
    const readText = services.readFileText ?? ((file) => file.text());
    return buildDatedUpdatesPanel({
      book: loaded.book,
      preview: datedPreview,
      status: loaded.status === "invalid"
        ? "Saved dated updates could not be read. They were left untouched."
        : loaded.status === "unavailable" && !datedStatus
          ? "This browser's storage is unavailable, so dated updates cannot be saved here."
          : datedStatus
    }, {
      onCheckText: (text) => {
        datedPreview = previewDatedUpdatesText(text, { now: now() });
        datedStatus = "";
        render();
      },
      onReadFile: (file) => {
        Promise.resolve()
          .then(() => readText(file))
          .then((text) => {
            datedPreview = previewDatedUpdatesText(text, { now: now() });
            datedStatus = "";
          })
          .catch(() => {
            datedPreview = null;
            datedStatus = "That file could not be read. Nothing was imported.";
          })
          .finally(() => { if (!appDestroyed) render(); });
      },
      onApply: () => {
        if (!datedPreview?.ok) return;
        try {
          const saved = saveDatedUpdates(privateStorage, datedPreview.value, { now: now() });
          datedStatus = `Imported ${saved.updates.length} dated updates for ${saved.checkedFrom} to ${saved.checkedThrough}.`;
          datedPreview = null;
        } catch (error) {
          datedStatus = error.message;
        }
        render();
      },
      onClear: () => {
        if (!confirmAction("Remove the dated updates saved on this browser? Your five-day schedule is not changed.")) return;
        datedStatus = clearDatedUpdates(privateStorage)
          ? "Dated updates removed from this browser."
          : "Dated updates could not be removed. Check this browser's storage.";
        datedPreview = null;
        render();
      }
    }, { documentRef: document });
  }

  function adoptPersistedState(nextState) {
    state = admitLocalState(nextState);
    previewOnly = !state.plan;
    configuredPreview = false;
    previewRunner = null;
    selectedTeacherId = state.plan?.teachers?.find(({ id }) => id === selectedTeacherId)?.id ??
      state.plan?.teachers?.[0]?.id ?? null;
    selectedProjectNumber = buildProjectHomeView(
      state,
      { teacherId: selectedTeacherId }
    ).currentProject.number;
    return state;
  }

  function persistAndAdoptState(nextState) {
    const admitted = admitLocalState(nextState);
    const persisted = typeof store.save === "function" ? store.save(admitted) : admitted;
    return adoptPersistedState(persisted);
  }

  function downloadLocalBackup() {
    let text;
    try {
      text = exportSettingsBackup(store);
    } catch {
      return;
    }
    if (typeof services.downloadText === "function") {
      services.downloadText("circ-hq-backup.json", text, "application/json");
      return;
    }
    const blob = new Blob([text], { type: "application/json" });
    const href = URL.createObjectURL(blob);
    const link = element("a", { attributes: { href, download: "circ-hq-backup.json" } });
    link.click();
    URL.revokeObjectURL(href);
  }

  const runtime = createCloudRuntimeController({
    store,
    clock: { now },
    readFileText: services.readFileText ?? ((file) => file.text()),
    migrationOptions: services.migrationOptions ?? null,
    getState: () => state,
    acceptPersistedState: adoptPersistedState,
    persistAndAcceptState: persistAndAdoptState,
    invalidate: () => {
      if (!appDestroyed) render();
    },
    routes: {
      openToday: () => navigate("today"),
      previewExperience: () => {
        if (state.plan) openConfiguredPreview(selectedProjectNumber);
        else openPreview();
      },
      openSetupHelp: () => {
        route = "setup-help";
        render();
      },
      openSchedule: () => {
        scheduleReturnRoute = "setup";
        navigate("schedule");
      },
      enterDemo: () => {
        previewOnly = true;
        configuredPreview = false;
        previewRunner = null;
        route = "setup";
      },
      exitDemo: () => {
        previewOnly = !state.plan;
        route = state.plan ? "today" : "welcome";
      },
      returnToSetup: () => {
        route = "setup";
        render();
      },
      replaceTeacherPlan: () => {
        setupImportAllowed = true;
        navigate("settings");
      },
      exportLocalBackup: downloadLocalBackup
    }
  });

  function commitLocal(nextState, { domains = [], sharedHandoff = null } = {}) {
    const persisted = persistAndAdoptState(nextState);
    void runtime.afterLocalCommit({ domains, state: persisted });
    if (sharedHandoff) {
      void runtime.afterSharedHandoff({ state: persisted, handoff: sharedHandoff });
    }
    return persisted;
  }

  function confirmFinish() {
    const message = "Finish this lesson? Both timers will stop at 0:00.";
    if (typeof services.confirmFinish === "function") {
      return Boolean(services.confirmFinish(message));
    }
    return typeof window.confirm === "function" ? window.confirm(message) : false;
  }

  function runnerOwnerKey() {
    return ownerKeyForTeacher(selectedTeacherId);
  }

  function selectedRunner() {
    const owner = runnerOwnerKey();
    const runner = previewOnly ? previewRunner : state.experienceRunners?.[owner];
    if (!runner) return null;
    if (!validateExperienceRunner(runner, { teacherKey: owner }).ok) return null;
    const currentTime = now().getTime();
    const lastTickTime = new Date(runner.lastTickAt).getTime();
    const updatedTime = new Date(runner.updatedAt).getTime();
    return lastTickTime <= currentTime && updatedTime <= currentTime ? runner : null;
  }

  function setRunnerInMemory(runner) {
    if (previewOnly) {
      previewRunner = structuredClone(runner);
      return selectedRunner();
    }
    const nextState = structuredClone(state);
    const runners = nextState.experienceRunners &&
      typeof nextState.experienceRunners === "object" &&
      !Array.isArray(nextState.experienceRunners)
      ? nextState.experienceRunners
      : {};
    nextState.experienceRunners = {
      ...runners,
      [runnerOwnerKey()]: runner
    };
    state = nextState;
    return selectedRunner();
  }

  function saveRunner(runner) {
    if (previewOnly) return setRunnerInMemory(runner);
    setRunnerInMemory(runner);
    state.updatedAt = now().toISOString();
    state = commitLocal(state, { domains: [] });
    return selectedRunner();
  }

  function runnerLayoutKey(runner, model = todayModel()) {
    if (!runner) return "";
    return [
      route,
      selectedTeacherId ?? "no-teacher",
      runnerOwnerKey(),
      runner.projectNumber,
      runner.timer.currentStepIndex,
      runner.timer.status,
      runner.detour?.status ?? "build",
      model.current?.id ?? "no-current-event",
      model.current?.type ?? "no-current-type",
      model.clock?.dateKey ?? "no-visit-date",
      previewOnly ? "preview" : "live",
      state.plan ? "plan" : "no-plan"
    ].join(":");
  }

  function updateRunnerTimerText(runner) {
    const classTimer = root.querySelector('[data-runner-timer="class"]');
    const stepTimer = root.querySelector('[data-runner-timer="step"]');
    if (!classTimer || !stepTimer) return false;
    classTimer.textContent = formatRunnerTime(runner.timer.totalRemainingSeconds);
    stepTimer.textContent = formatRunnerTime(runner.timer.currentStepRemainingSeconds);
    const detourTimer = root.querySelector('[data-runner-timer="detour"]');
    if (detourTimer && runner.detour?.status === "active") {
      detourTimer.textContent = formatRunnerTime(runner.detour.remainingSeconds);
    }
    return true;
  }

  function refreshRunnerView(runner) {
    if (!runner) {
      render();
      return;
    }
    const model = todayModel();
    if (reconcilePendingArtifactHandoff(model)) {
      render();
      return;
    }
    const key = runnerLayoutKey(runner, model);
    if (
      (route === "experience-runner" || route === "project-student") &&
      key === lastRunnerLayoutKey &&
      updateRunnerTimerText(runner)
    ) return;
    render();
  }

  function reconcileRunner() {
    const runner = selectedRunner();
    if (!runner || (runner.timer.status !== "running" && runner.timer.status !== "step-expired")) {
      return { runner, changed: false };
    }
    const next = advanceExperienceRunnerClock(runner, {
      teacherKey: runnerOwnerKey(),
      nowIso: now().toISOString()
    });
    if (next.lastTickAt === runner.lastTickAt && next.timer.totalRemainingSeconds === runner.timer.totalRemainingSeconds) {
      return { runner, changed: false };
    }
    return { runner: setRunnerInMemory(next), changed: true };
  }

  function openRunner(projectNumber, { modeId, restart = false, expectedVisitKey } = {}) {
    const project = getProjectByNumber(projectNumber);
    if (!project) return;
    const current = selectedRunner();
    const explicitSelection = modeId !== undefined;
    if (explicitSelection && (projectNumber !== 2 || !getExperienceTimingPlan(2, { modeId }))) return;
    const sameSelection = current?.projectNumber === projectNumber && current?.modeId === modeId;
    // A restart for a new class always asks first. Cancel keeps the existing lesson.
    if (!explicitSelection && current && restart === true) {
      const message = `Start "${EXPERIENCE_TIMING_PLANS[projectNumber - 1].title}" for a new class? This replaces "${current.title}" and resets both timers. Cancel keeps the existing lesson.`;
      const confirmed = typeof services.confirmReplaceRunner === "function"
        ? services.confirmReplaceRunner(message) === true
        : typeof window.confirm === "function" && window.confirm(message) === true;
      if (!confirmed) return;
    }
    if (explicitSelection && current && (!sameSelection || restart === true)) {
      const title = getExperienceTimingPlan(2, { modeId }).title;
      const message = restart === true && sameSelection
        ? `Start "${title}" for a new class? This resets the current step and both timers. A current scheduled class still uses its remaining time. Cancel keeps the existing lesson.`
        : `Replace the saved lesson "${current.title}" with "${title}"? Its current step and timers will be replaced. Cancel keeps the existing lesson.`;
      const confirmed = typeof services.confirmReplaceRunner === "function"
        ? services.confirmReplaceRunner(message) === true
        : typeof window.confirm === "function" && window.confirm(message) === true;
      if (!confirmed) return;
    }
    if (
      (explicitSelection && (!sameSelection || restart === true)) ||
      (!explicitSelection && (!current ||
      restart === true ||
      current.projectNumber !== projectNumber ||
      current.timer.status === "complete" ||
      (!previewOnly && current.timer.status === "ready")))
    ) {
      const plan = EXPERIENCE_TIMING_PLANS[projectNumber - 1];
      const currentTime = now();
      const model = todayModel(currentTime);
      if (expectedVisitKey) {
        const card = teacherHomeContext(model, currentTime).classCard;
        if (!card || card.visitKey !== expectedVisitKey || ["Just finished", "Earlier today"].includes(card.when)) {
          reviewChangedClass();
          return;
        }
      }
      const activeEvent = currentTeachingEvent(model);
      const created = createExperienceRunner(plan, {
        teacherKey: runnerOwnerKey(),
        nowIso: currentTime.toISOString(),
        classDurationSeconds: classDurationAt(currentTime, model),
        ...(projectNumber === 2 ? {
          modeId: modeId ?? (current?.projectNumber === 2 ? current.modeId : "build-new")
        } : {})
      });
      if (previewOnly) setRunnerInMemory(created);
      else saveRunner(created);
      if (!previewOnly) runnerVisitKey = activeEvent ? classVisitKey(activeEvent, currentTime) : null;
    }
    selectedProjectNumber = projectNumber;
    navigate("experience-runner");
  }

  function applyRunnerAction(action) {
    let { runner } = reconcileRunner();
    if (!runner) return;
    if (action === "finish") {
      if (!confirmFinish()) return;
      action = "next";
    }
    const currentTime = now();
    if (action === "start" && runner.timer.status === "ready") {
      const model = todayModel(currentTime);
      if (!previewOnly && runnerVisitKey) {
        const card = teacherHomeContext(model, currentTime).classCard;
        if (!card || card.visitKey !== runnerVisitKey || ["Just finished", "Earlier today"].includes(card.when)) {
          reviewChangedClass();
          return;
        }
      }
      // Only the class clock changes at Start. Keep the selected mode, step and
      // directions intact; paused and active runners retain their existing clocks.
      runner = structuredClone(runner);
      runner.timer.totalRemainingSeconds = classDurationAt(currentTime, model);
      const event = currentTeachingEvent(model);
      if (!previewOnly && event) runnerVisitKey = classVisitKey(event, currentTime);
    }
    const next = saveRunner(applyExperienceRunnerAction(runner, action, {
      teacherKey: runnerOwnerKey(),
      nowIso: currentTime.toISOString()
    }));
    refreshRunnerView(next);
  }

  function todayModel(currentTime = now()) {
    const syncPresentation = runtime.getSyncPresentation();
    const model = buildTodayViewModel({
      plan: state.plan,
      teacherId: selectedTeacherId,
      dateKey: localDateKey(currentTime),
      now: currentTime,
      nowMinutes: currentTime.getHours() * 60 + currentTime.getMinutes(),
      weather,
      syncStatus: services.syncStatus ?? syncPresentation.status
    });
    if (services.syncStatus === undefined) model.sync = syncPresentation;
    return model;
  }

  function currentTeachingEvent(model = todayModel()) {
    const current = model.current;
    return current?.type === "teach" &&
      typeof current.id === "string" &&
      current.id !== "" &&
      current.id === current.id.trim()
      ? current
      : null;
  }

  function artifactForTeacherDisplay(nowIso) {
    const stored = validateSharedArtifact(
      state.sharedArtifacts?.[TECH_TERRARIUM_ARTIFACT_ID]
    );
    return stored ?? createTechTerrariumArtifact({
      artifactId: TECH_TERRARIUM_ARTIFACT_ID,
      nowIso
    });
  }

  function teacherArtifactContext(model, projectNumber, allowControls = false) {
    if (projectNumber !== 2) return null;
    const artifact = artifactForTeacherDisplay(now().toISOString());
    const contribution = getCurrentContribution(artifact);
    if (!contribution) return null;
    const event = currentTeachingEvent(model);
    const eligibility = artifactHandoffEligibility(model, artifact);
    const controlsEnabled = allowControls && Boolean(eligibility);
    return {
      stageTitle: contribution.stageTitle,
      contributionTitle: contribution.title,
      status: artifact.status,
      classLabel: typeof event?.title === "string" && event.title.trim() !== ""
        ? event.title
        : "",
      controlsEnabled,
      pendingHandoff: controlsEnabled && pendingArtifactHandoffMatches(eligibility)
        ? pendingArtifactHandoff.handoff
        : null
    };
  }

  function artifactHandoffEligibility(model, artifact = artifactForTeacherDisplay(now().toISOString())) {
    const event = currentTeachingEvent(model);
    const runner = selectedRunner();
    const visitDate = localDateKey(now());
    if (
      !state.plan ||
      previewOnly ||
      route !== "experience-runner" ||
      selectedProjectNumber !== 2 ||
      runner?.projectNumber !== 2 ||
      !event ||
      artifact.status === "complete"
    ) return null;
    if (artifact.visits.some((visit) =>
      visit.eventId === event.id && visit.visitDate === visitDate
    )) return null;
    return {
      eventId: event.id,
      visitDate,
      teacherId: selectedTeacherId,
      runnerOwner: runnerOwnerKey(),
      projectNumber: 2
    };
  }

  function pendingArtifactHandoffMatches(eligibility) {
    if (!pendingArtifactHandoff || !eligibility) return false;
    return Object.keys(pendingArtifactHandoff).length === 6 &&
      ["ready", "repeat", "park"].includes(pendingArtifactHandoff.handoff) &&
      pendingArtifactHandoff.eventId === eligibility.eventId &&
      pendingArtifactHandoff.visitDate === eligibility.visitDate &&
      pendingArtifactHandoff.teacherId === eligibility.teacherId &&
      pendingArtifactHandoff.runnerOwner === eligibility.runnerOwner &&
      pendingArtifactHandoff.projectNumber === eligibility.projectNumber;
  }

  function reconcilePendingArtifactHandoff(model = todayModel()) {
    if (!pendingArtifactHandoff) return false;
    if (pendingArtifactHandoffMatches(artifactHandoffEligibility(model))) return false;
    pendingArtifactHandoff = null;
    return true;
  }

  function chooseArtifactHandoff(handoff) {
    if (!["ready", "repeat", "park"].includes(handoff)) return;
    const model = todayModel();
    const eligibility = artifactHandoffEligibility(model);
    if (!eligibility) return;
    pendingArtifactHandoff = Object.freeze({
      handoff,
      eventId: eligibility.eventId,
      visitDate: eligibility.visitDate,
      teacherId: eligibility.teacherId,
      runnerOwner: eligibility.runnerOwner,
      projectNumber: eligibility.projectNumber
    });
    render();
  }

  function cancelArtifactHandoff() {
    if (!pendingArtifactHandoff) return;
    pendingArtifactHandoff = null;
    render();
  }

  function confirmArtifactHandoff() {
    if (!pendingArtifactHandoff || typeof store.save !== "function") return;
    const currentTime = now();
    const model = todayModel(currentTime);
    const eligibility = artifactHandoffEligibility(model);
    if (!pendingArtifactHandoffMatches(eligibility)) {
      pendingArtifactHandoff = null;
      render();
      return;
    }
    const confirmedHandoff = pendingArtifactHandoff;
    const nowIso = currentTime.toISOString();
    const artifact = artifactForTeacherDisplay(nowIso);
    if (
      artifact.status === "complete" ||
      Date.parse(artifact.updatedAt) > currentTime.getTime()
    ) {
      pendingArtifactHandoff = null;
      render();
      return;
    }
    const transitioned = recordArtifactHandoff(artifact, {
      handoff: confirmedHandoff.handoff,
      eventId: confirmedHandoff.eventId,
      visitDate: confirmedHandoff.visitDate,
      nowIso
    });
    const nextState = structuredClone(state);
    nextState.sharedArtifacts = {
      [TECH_TERRARIUM_ARTIFACT_ID]: transitioned
    };
    nextState.updatedAt = nowIso;
    state = commitLocal(nextState, {
      domains: [],
      sharedHandoff: {
        handoff: confirmedHandoff.handoff,
        eventId: confirmedHandoff.eventId,
        visitDate: confirmedHandoff.visitDate,
        nowIso
      }
    });
    pendingArtifactHandoff = null;
    render();
  }

  function setNavigation() {
    const activeRoute = ["project-teacher", "project-student", "announcements", "announcements-live", "crew-signup", "student-studio"].includes(route)
      ? "projects"
      : route === "week"
        ? "today"
        : route;
    for (const button of navButtons) {
      const active = button.dataset.route === activeRoute;
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    }
  }

  function setBoardShell(active) {
    if (active) {
      for (const node of [siteHeader, liveStatus].filter(Boolean)) {
        node.setAttribute("hidden", "");
        node.setAttribute("inert", "");
        node.setAttribute("aria-hidden", "true");
      }
      if (liveStatus) liveStatus.textContent = "";
      return;
    }
    restoreAttributes(siteHeader, siteHeaderSnapshot);
    restoreAttributes(liveStatus, liveStatusSnapshot);
    if (liveStatus) liveStatus.textContent = "";
  }

  function announceBoundary(model) {
    const key = `${model.status}:${model.current?.id ?? "none"}:${model.next?.id ?? "none"}:${model.duties.active}`;
    if (route === "today" && lastBoundaryKey && key !== lastBoundaryKey) {
      if (liveStatus) liveStatus.textContent = `Schedule updated. ${model.currentLabel}.`;
    }
    lastBoundaryKey = key;
  }

  function navigate(nextRoute) {
    if (recoveryStatus === "unrecoverable") {
      route = "recovery";
      render();
      root.focus({ preventScroll: true });
      return;
    }
    reconcileRunner();
    pendingArtifactHandoff = null;
    if (
      configuredPreview &&
      nextRoute !== "experience-runner" &&
      nextRoute !== "project-student"
    ) {
      configuredPreview = false;
      previewOnly = false;
      previewRunner = null;
    }
    if (nextRoute === "today" && !state.plan) previewOnly = true;
    route = nextRoute;
    if (nextRoute !== "today") timelineExpanded = false;
    render();
    globalThis.window?.scrollTo?.(0, 0);
    root.focus({ preventScroll: true });
  }

  function openTeacher(projectNumber) {
    if (!getProjectByNumber(projectNumber)) return;
    selectedProjectNumber = projectNumber;
    navigate("project-teacher");
  }

  function openStudent(projectNumber) {
    if (!getProjectByNumber(projectNumber)) return;
    reconcileRunner();
    selectedProjectNumber = projectNumber;
    navigate("project-student");
  }

  function completeProject(projectNumber) {
    if (previewOnly) return;
    if (!getProjectByNumber(projectNumber)) return;
    const timestamp = now().toISOString();
    const previousState = structuredClone(state);
    const updated = advanceProjectProgress(state, selectedTeacherId, projectNumber, timestamp);
    state = commitLocal(updated, { domains: ["progress"] });
    lastCompletion = {
      previousState,
      teacherId: selectedTeacherId,
      projectNumber,
      title: getProjectByNumber(projectNumber).title
    };
    selectedProjectNumber = buildProjectHomeView(
      state,
      { teacherId: selectedTeacherId }
    ).currentProject.number;
    navigate("today");
  }

  function undoCompletion() {
    if (previewOnly) return;
    if (!lastCompletion) return;
    const completion = lastCompletion;
    lastCompletion = null;
    state = commitLocal(completion.previousState, { domains: ["progress"] });
    selectedTeacherId = completion.teacherId;
    selectedProjectNumber = completion.projectNumber;
    navigate("today");
  }

  function selectTeacher(teacherId) {
    if (recoveryStatus === "unrecoverable") return;
    lastCompletion = null;
    pendingArtifactHandoff = null;
    selectedTeacherId = teacherId;
    crewSignupForm = { date: localDateKey(now()), classLabel: "", firstName: "", role: "announcer1", side: "primary" };
    crewSignupStatus = "";
    selectedProjectNumber = buildProjectHomeView(
      state,
      { teacherId: selectedTeacherId }
    ).currentProject.number;
    render();
  }

  function replaceState(nextState, { domains = [], alreadyPersisted = true } = {}) {
    lastCompletion = null;
    pendingArtifactHandoff = null;
    if (alreadyPersisted) adoptPersistedState(nextState);
    else persistAndAdoptState(nextState);
    if (state.plan) setupImportAllowed = false;
    if (state.plan) route = "today";
    if (domains.length) void runtime.afterLocalCommit({ domains, state });
    timelineExpanded = false;
    render();
  }

  function updateAnnouncementDraft(update, { rerender = true } = {}) {
    try {
      const wasApproved = announcementDraft.teacherReview?.approved === true;
      const priorCrew = JSON.stringify(announcementDraft.crew);
      announcementDraft = update(announcementDraft);
      announcementStatus = "Changes are local to this device. Choose Save local draft when ready.";
      if (rerender || wasApproved || priorCrew !== JSON.stringify(announcementDraft.crew)) render();
    } catch (error) {
      announcementStatus = error instanceof Error ? error.message : "The announcement draft could not be updated.";
      render();
    }
  }

  function saveAnnouncementDraft() {
    try {
      announcementDraft = saveDatedAnnouncementDraft(announcementStorage, announcementDraft);
      announcementSavedSnapshot = JSON.stringify(announcementDraft);
      announcementStatus = `Saved a dated copy for ${announcementDraft.date} in this browser on this device only. Other saved dates are unchanged.`;
    } catch (error) {
      announcementStatus = error instanceof Error ? error.message : "The local announcement draft could not be saved.";
    }
    announcementArchive = loadLocalAnnouncementArchive(announcementStorage);
    render();
  }

  function loadAnnouncementDraft(date) {
    try {
      const saved = loadArchivedAnnouncementDraft(announcementStorage, date);
      const currentSnapshot = JSON.stringify(announcementDraft);
      if (JSON.stringify(saved) !== currentSnapshot && currentSnapshot !== announcementSavedSnapshot) {
        const message = `Discard unsaved changes in the current draft and load the saved broadcast for ${date}? Cancel keeps your current draft.`;
        const confirmed = typeof services.confirmLoadAnnouncement === "function"
          ? services.confirmLoadAnnouncement(message) === true
          : typeof window.confirm === "function" && window.confirm(message) === true;
        if (!confirmed) return;
      }
      announcementDraft = saved;
      announcementSavedSnapshot = JSON.stringify(saved);
      announcementStatus = `Loaded the saved copy for ${date}. Save local draft keeps any edits and makes this the draft that opens after reload.`;
    } catch (error) {
      announcementStatus = error instanceof Error ? error.message : "The saved broadcast could not be loaded.";
    }
    announcementArchive = loadLocalAnnouncementArchive(announcementStorage);
    render();
  }

  function clearAnnouncementDraft() {
    const message = "Start a blank announcement draft? The current working draft will be removed from this device. Your dated saved scripts will stay.";
    const confirmed = typeof services.confirmClearAnnouncement === "function"
      ? Boolean(services.confirmClearAnnouncement(message))
      : typeof globalThis.window?.confirm === "function"
        ? globalThis.window.confirm(message)
        : false;
    if (!confirmed) return;
    try {
      clearLocalAnnouncementDraft(announcementStorage);
      announcementDraft = resetAnnouncementDraft(announcementDraft, { date: localDateKey(now()) });
      announcementSavedSnapshot = JSON.stringify(announcementDraft);
      announcementStatus = "Blank local draft ready. Your dated saved scripts are unchanged.";
    } catch (error) {
      announcementStatus = error instanceof Error
        ? error.message
        : "The local announcement draft could not be cleared on this device.";
    }
    render();
  }

  function useEcmsAnnouncementOutline() {
    const hasScript = hasAnnouncementScript(announcementDraft);
    if (hasScript) {
      const message = "Replace the current script with the ECMS outline? The current wording will be replaced and preparation, rehearsal, and teacher approval will reset. Cancel keeps your draft.";
      const confirmed = typeof services.confirmReplaceAnnouncement === "function"
        ? services.confirmReplaceAnnouncement(message) === true
        : typeof globalThis.window?.confirm === "function" && globalThis.window.confirm(message) === true;
      if (!confirmed) return;
    }
    updateAnnouncementDraft((draft) => applyEcmsAnnouncementOutline(draft, { replaceExisting: hasScript }));
  }

  function openAnnouncementBroadcast() {
    if (!evaluateAnnouncementDraft(announcementDraft).canGoLive) {
      announcementStatus = "Finish preparation and rehearsal, record teacher approval, and confirm both crew roles or teacher-arranged coverage before going live.";
      render();
      return;
    }
    announcementDraft = setAnnouncementCheck(
      announcementDraft,
      "go-live",
      "broadcastComplete",
      true
    );
    try {
      announcementDraft = saveLocalAnnouncementDraft(announcementStorage, announcementDraft);
      announcementSavedSnapshot = JSON.stringify(announcementDraft);
      announcementStatus = "Broadcast marked complete in this local draft.";
    } catch {
      announcementStatus = "Broadcast view is ready. Local storage is unavailable, so this update was not saved.";
    }
    navigate("announcements-live");
  }

  function usePreparedEcmsAnnouncement(date) {
    const hasScript = hasAnnouncementScript(announcementDraft);
    if (hasScript) {
      const message = `Load the prepared ${date} script? This replaces the current working wording and resets preparation, rehearsal, approval and crew checks. Your saved dates stay unchanged until you explicitly save. Cancel keeps this draft.`;
      const confirmed = typeof services.confirmReplaceAnnouncement === "function"
        ? services.confirmReplaceAnnouncement(message) === true
        : typeof globalThis.window?.confirm === "function" && globalThis.window.confirm(message) === true;
      if (!confirmed) return;
    }
    updateAnnouncementDraft((draft) => applyPreparedEcmsAnnouncement(draft, date, { replaceExisting: hasScript }));
  }

  function announcementWorkflow() {
    return buildAnnouncementsWorkflow({
      draft: announcementDraft,
      savedArchive: announcementArchive,
      status: announcementStatus,
      callbacks: {
        onOpenStudentStudio: () => navigate("student-studio"),
        onOpenCrewSignup: () => {
          crewSignupForm = { ...crewSignupForm, date: announcementDraft.date || localDateKey(now()) };
          crewSignupStatus = "";
          navigate("crew-signup");
        },
        onCrewCheckChange: (slot, field, checked) => updateAnnouncementDraft(
          (draft) => setAnnouncementCrewCheck(draft, slot, field, checked)
        ),
        onCrewTimeChange: (field, value) => updateAnnouncementDraft(
          (draft) => updateAnnouncementCrewTime(draft, field, value)
        ),
        onCrewReset: () => updateAnnouncementDraft((draft) => resetAnnouncementCrew(draft)),
        onDetailChange: (field, value) => updateAnnouncementDraft(
          (draft) => updateAnnouncementDetails(draft, { [field]: value }),
          { rerender: field === "date" }
        ),
        onSectionChange: (section, value) => updateAnnouncementDraft(
          (draft) => updateAnnouncementSection(draft, section, value),
          { rerender: false }
        ),
        onChecklistChange: (phaseId, itemId, complete) => updateAnnouncementDraft(
          (draft) => setAnnouncementCheck(draft, phaseId, itemId, complete)
        ),
        onTeacherReviewChange: (approved) => updateAnnouncementDraft(
          (draft) => setAnnouncementTeacherReview(draft, approved)
        ),
        onSaveLocalDraft: saveAnnouncementDraft,
        onLoadSavedDraft: loadAnnouncementDraft,
        onUseEcmsOutline: useEcmsAnnouncementOutline,
        onUsePreparedEcms: usePreparedEcmsAnnouncement,
        onClearLocalDraft: clearAnnouncementDraft,
        onGoLive: openAnnouncementBroadcast
      }
    }, { document });
  }

  function crewSignupWorkflow() {
    const owner = runnerOwnerKey();
    const saved = loadCrewSignups(announcementStorage, owner);
    const classLabels = [...new Set([
      ...(state.classes ?? []).map(item => item.title),
      ...Object.values(state.plan?.teachers?.find(item => item.id === selectedTeacherId)?.days ?? {}).flat().filter(item => item.type === "teach").map(item => item.label)
    ].filter(Boolean))].sort();
    return buildCrewSignupView({
      form: crewSignupForm, saved, status: crewSignupStatus, classLabels,
      callbacks: {
        onOpenStudentStudio: () => navigate("student-studio"),
        onBack: () => navigate("announcements"),
        onChange: (field, value) => {
          if (!Object.hasOwn(crewSignupForm, field)) return;
          crewSignupForm = { ...crewSignupForm, [field]: value };
          crewSignupStatus = "";
          if (field === "date") render();
        },
        onSave: () => {
          try {
            if (runtime.getSetupModel().mode === "demo") throw new Error("Exit the temporary demo before saving private crew sign-ups.");
            saveCrewSignup(announcementStorage, owner, {
              ...crewSignupForm,
              member: { classLabel: crewSignupForm.classLabel, firstName: crewSignupForm.firstName }
            });
            crewSignupStatus = `Saved ${crewSignupForm.firstName} for ${crewSignupForm.date} in this browser only. the teacher reviews the crew before broadcast.`;
            crewSignupForm = { ...crewSignupForm, firstName: "" };
          } catch (error) { crewSignupStatus = error instanceof Error ? error.message : "The sign-up could not be saved."; }
          render();
        },
        onRemove: slot => {
          const confirmed = typeof services.confirmRemoveCrewSignup === "function"
            ? services.confirmRemoveCrewSignup() === true
            : globalThis.window?.confirm?.("Remove this crew assignment from the selected date? Other jobs and dates stay saved.") === true;
          if (!confirmed) return;
          try {
            if (runtime.getSetupModel().mode === "demo") throw new Error("Exit the temporary demo before changing private crew sign-ups.");
            removeCrewSignup(announcementStorage, owner, { date: crewSignupForm.date, slot });
            crewSignupStatus = "Assignment removed from this date. Choose an open place for the replacement.";
          } catch (error) { crewSignupStatus = error instanceof Error ? error.message : "The assignment could not be removed."; }
          render();
        }
      }
    }, { document });
  }

  function newPrivateTeacherId() {
    const supplied = services.generateTeacherId?.();
    if (typeof supplied === "string" && supplied.trim()) return supplied;
    return generateEventId().replace(/^event-/, "teacher-");
  }

  function resetScheduleEditor() {
    scheduleFileRequest++;
    scheduleDraft = null;
    scheduleTeacherId = null;
    scheduleSelectedCycleDay = 1;
    scheduleCopyTargetDay = 2;
    scheduleErrors = [];
    scheduleStatus = "";
    scheduleReturnRoute = null;
  }

  function ensureScheduleEditor() {
    if (scheduleDraft) return;
    if (state.plan) {
      scheduleDraft = createScheduleDraftFromPlan(state.plan);
      scheduleTeacherId = scheduleDraft.teachers.find(({ id }) => id === selectedTeacherId)?.id ??
        scheduleDraft.teachers[0].id;
    } else {
      scheduleTeacherId = newPrivateTeacherId();
      scheduleDraft = createBlankScheduleDraft({
        teacherId: scheduleTeacherId,
        teacherName: "",
        calendar: {
          anchorDate: "",
          anchorDay: 1,
          lastDate: "",
          noSchool: [],
          conditionalMakeup: [],
          overrides: {}
        }
      });
    }
  }

  function scheduleTeacher() {
    ensureScheduleEditor();
    return scheduleDraft.teachers.find(({ id }) => id === scheduleTeacherId) ?? scheduleDraft.teachers[0];
  }

  function scheduleUiDraft() {
    const teacher = scheduleTeacher();
    return {
      teacherName: teacher.name ?? "",
      firstSchoolDate: scheduleDraft.calendar.anchorDate,
      lastSchoolDate: scheduleDraft.calendar.lastDate,
      anchorCycleDay: scheduleDraft.calendar.anchorDay,
      days: teacher.days
    };
  }

  function noteScheduleEdit(message = "Unsaved changes") {
    scheduleErrors = [];
    scheduleStatus = message;
  }

  function updateScheduleTeacherName(value) {
    const next = structuredClone(scheduleDraft);
    const teacher = next.teachers.find(({ id }) => id === scheduleTeacherId);
    if (!teacher) return;
    teacher.name = value;
    scheduleDraft = next;
    noteScheduleEdit();
  }

  function updateScheduleCalendar(field, value) {
    const next = structuredClone(scheduleDraft);
    next.calendar[field] = value;
    scheduleDraft = next;
    noteScheduleEdit();
  }

  function addScheduleItem(day, type) {
    const labels = {
      teach: "Class",
      prep: "Prep",
      lunch: "Lunch",
      support: "Support",
      duty: "Duty"
    };
    scheduleDraft = addScheduleEvent(scheduleDraft, {
      teacherId: scheduleTeacherId,
      cycleDay: day,
      event: { type, label: labels[type] ?? "Schedule item", start: "", end: "" }
    });
    noteScheduleEdit("New schedule item added. Add its time and name.");
    render();
  }

  function updateScheduleItem(day, eventId, field, value) {
    scheduleDraft = editScheduleEvent(scheduleDraft, {
      teacherId: scheduleTeacherId,
      cycleDay: day,
      eventId,
      changes: { [field]: value }
    });
    noteScheduleEdit();
    if (field === "type") render();
  }

  function duplicateScheduleItem(day, eventId) {
    scheduleDraft = duplicateScheduleEvent(scheduleDraft, {
      teacherId: scheduleTeacherId,
      cycleDay: day,
      eventId
    });
    noteScheduleEdit("Copy added. Change its name or time before saving.");
    render();
  }

  function removeScheduleItem(day, eventId) {
    scheduleDraft = removeScheduleEvent(scheduleDraft, {
      teacherId: scheduleTeacherId,
      cycleDay: day,
      eventId
    });
    noteScheduleEdit("Schedule item removed. Save changes when the day looks right.");
    render();
  }

  function copyScheduleToDay(sourceDay, targetDay) {
    const teacher = scheduleTeacher();
    const targetHasItems = (teacher.days[String(targetDay)] ?? []).length > 0;
    if (targetHasItems) {
      const prompt = `Replace every item on Day ${targetDay} with a copy of Day ${sourceDay}?`;
      const accepted = typeof services.confirmScheduleCopy === "function"
        ? services.confirmScheduleCopy(prompt)
        : typeof window.confirm === "function" && window.confirm(prompt);
      if (!accepted) return;
    }
    scheduleDraft = copyScheduleDay(scheduleDraft, {
      teacherId: scheduleTeacherId,
      sourceDay,
      targetDay
    });
    scheduleSelectedCycleDay = targetDay;
    scheduleCopyTargetDay = targetDay === 5 ? 1 : targetDay + 1;
    noteScheduleEdit(`Day ${sourceDay} copied to Day ${targetDay}.`);
    render();
  }

  function selectScheduleTeacher(teacherId) {
    if (!scheduleDraft?.teachers?.some((teacher) => teacher.id === teacherId)) return;
    scheduleTeacherId = teacherId;
    scheduleSelectedCycleDay = 1;
    scheduleCopyTargetDay = 2;
    scheduleErrors = [];
    scheduleStatus = "";
    render();
  }

  function saveScheduleEditor() {
    const result = compileScheduleDraft(scheduleDraft);
    if (!result.ok) {
      scheduleErrors = result.errors.map(({ message }) => message);
      scheduleStatus = "Nothing was saved. Fix the highlighted schedule details.";
      render();
      return;
    }
    const nextState = structuredClone(state);
    nextState.plan = result.value;
    nextState.preferences = { ...nextState.preferences, teacherId: scheduleTeacherId };
    nextState.updatedAt = now().toISOString();
    selectedTeacherId = scheduleTeacherId;
    const returnRoute = scheduleReturnRoute;
    resetScheduleEditor();
    replaceState(nextState, { domains: ["plan", "preferences"], alreadyPersisted: false });
    if (returnRoute === "setup") {
      route = "setup";
      render();
    }
  }

  async function stageScheduleBackup(file, gradesOnly = false) {
    const request = ++scheduleFileRequest;
    const owner = scheduleTeacherId;
    try {
      const text = await (services.readFileText ? services.readFileText(file) : file.text());
      if (request !== scheduleFileRequest || appDestroyed || route !== "schedule" || scheduleTeacherId !== owner) return;
      const parsed = JSON.parse(text);
      const candidate = parsed?.format === "playbook.teacherPlan.v2" ? parsed : parsed?.plan;
      if (gradesOnly) {
        const merged = mergeHomeroomLevels(scheduleDraft, candidate, owner);
        scheduleDraft = merged.draft;
        scheduleStatus = merged.added ? `Added grade labels to ${merged.added} class blocks in this draft. Review them, then choose Save schedule.` : "No missing grade labels matched this teacher’s class blocks.";
      } else {
        scheduleDraft = createScheduleDraftFromPlan(candidate);
        scheduleTeacherId = scheduleDraft.teachers[0].id;
        scheduleSelectedCycleDay = 1;
        scheduleCopyTargetDay = 2;
        scheduleStatus = "Backup opened for review. Nothing changes until Save schedule is selected.";
      }
      scheduleErrors = [];
    } catch {
      if (request !== scheduleFileRequest || appDestroyed || route !== "schedule" || scheduleTeacherId !== owner) return;
      scheduleErrors = ["That CIRC backup could not be opened. The current schedule was not changed."];
      scheduleStatus = "";
    }
    render();
  }

  function scheduleEditorContext() {
    ensureScheduleEditor();
    return {
      teachers: scheduleDraft.teachers,
      selectedTeacherId: scheduleTeacherId,
      onSelectTeacher: selectScheduleTeacher,
      status: scheduleStatus,
      editor: {
        draft: scheduleUiDraft(),
        selectedCycleDay: scheduleSelectedCycleDay,
        copyTargetDay: scheduleCopyTargetDay,
        errors: scheduleErrors,
        callbacks: {
          onTeacherNameChange: updateScheduleTeacherName,
          onFirstSchoolDateChange: (value) => updateScheduleCalendar("anchorDate", value),
          onLastSchoolDateChange: (value) => updateScheduleCalendar("lastDate", value),
          onAnchorCycleDayChange: (value) => updateScheduleCalendar("anchorDay", value),
          onSelectCycleDay: (day) => {
            scheduleSelectedCycleDay = day;
            scheduleCopyTargetDay = day === 5 ? 1 : day + 1;
            render();
          },
          onAddEvent: addScheduleItem,
          onEventChange: updateScheduleItem,
          onDuplicateEvent: duplicateScheduleItem,
          onRemoveEvent: removeScheduleItem,
          onCopyTargetChange: (day) => {
            scheduleCopyTargetDay = day;
          },
          onCopyDay: copyScheduleToDay,
          onSave: saveScheduleEditor,
          onCancel: () => {
            const hasPlan = Boolean(state.plan);
            resetScheduleEditor();
            navigate(hasPlan ? "today" : "welcome");
          },
          onRestoreBackup: stageScheduleBackup,
          onMergeGrades: state.plan ? file => stageScheduleBackup(file, true) : null
        }
      }
    };
  }

  function completeRecoveryRestore(nextState) {
    recoveryStatus = "primary";
    route = nextState.plan ? "today" : "welcome";
    navButtons.forEach((button, index) => restoreAttributes(button, navSnapshots[index]));
    replaceState(nextState, {
      domains: ["plan", "progress", "preferences", "content"],
      alreadyPersisted: true
    });
    if (resolvedCloudClient) runtime.connect(resolvedCloudClient);
  }

  function toggleTimeline() {
    timelineExpanded = !timelineExpanded;
    render();
  }

  function openPreview() {
    setupImportAllowed = false;
    configuredPreview = false;
    previewRunner = null;
    previewOnly = true;
    const lesson = (currentWeekLesson(localDateKey(now())) ?? resolveMeeting("a", getPlaybook("a").nextMeeting)).lesson;
    openRunner(lesson.runner.projectNumber, { modeId: lesson.runner.modeId });
  }

  function openConfiguredPreview(projectNumber) {
    if (!state.plan || !getProjectByNumber(projectNumber)) return;
    setupImportAllowed = false;
    configuredPreview = true;
    previewOnly = true;
    previewRunner = null;
    openRunner(projectNumber);
  }

  function openSetup() {
    setupImportAllowed = true;
    navigate("settings");
  }

  function openSchedule() {
    scheduleReturnRoute = null;
    navigate("schedule");
  }

  function openCloudSetup() {
    navigate("setup");
  }

  function render() {
    if (recoveryStatus === "unrecoverable") {
      root.replaceChildren(recoveryRoute({
        store,
        completeRestore: completeRecoveryRestore
      }));
      setBoardShell(false);
      for (const button of navButtons) {
        button.setAttribute("disabled", "");
        button.setAttribute("aria-disabled", "true");
        button.removeAttribute("aria-current");
      }
      lastRenderedMinute = "";
      lastRunnerLayoutKey = "";
      return;
    }
    const model = todayModel();
    reconcilePendingArtifactHandoff(model);
    const projectView = buildProjectHomeView(state, {
      teacherId: selectedTeacherId,
      previewOnly
    });
    const runner = selectedRunner();
    const actions = {
      navigate,
      openTeacher,
      openStudent,
      openRunner,
      openConfiguredPreview,
      openPreview,
      openSetup,
      openSchedule,
      openAnnouncements: () => navigate("announcements"),
      openCloudSetup,
      applyRunnerAction,
      chooseArtifactHandoff,
      confirmArtifactHandoff,
      cancelArtifactHandoff,
      completeProject,
      undoCompletion,
      selectTeacher,
      refreshWeather: () => refreshWeather({ force: true }),
      toggleTimeline,
      privateSeedMessage,
      projectView,
      lastCompletion,
      teacherKey: runnerOwnerKey(),
      schedule: runnerSchedule(model.current),
      previewOnly,
      currentReplicaLesson: getReplicaLessonChoice(runner?.modeId),
      localDate: localDateKey(now()),
      welcomeEntrance,
      playbookView,
      setPlaybookView: (patch, { focusLesson = false } = {}) => {
        playbookView = { ...playbookView, ...patch };
        focusLessonAfterRender = focusLesson;
        render();
      },
      setWelcomeEntrance: (value) => {
        welcomeEntrance = value;
        render();
      }
    };
    let view;
    if (route === "welcome") view = welcomeRoute(actions);
    else if (route === "setup") {
      view = buildSetupView(runtime.getSetupModel(), runtime.getSetupActions(), { document });
    }
    else if (route === "setup-help") {
      view = buildSetupHelpView(runtime.getSetupModel(), runtime.getSetupActions(), { document });
    }
    else if (route === "today") {
      const home = teacherHomeContext(model);
      view = buildToday(model, actions, {
        timelineExpanded,
        weatherRefreshing,
        teacherHome: home,
        teacherHomeActions: teacherHomeActions(home),
        boardReady: Boolean(buildBoardProjection(state, model.current?.id).classTitle),
        moreToolsOpen,
        onMoreToolsToggle: (open) => { moreToolsOpen = open; },
        artifactContext: teacherArtifactContext(model, projectView.currentProject.number)
      });
    }
    else if (route === "board") {
      const liveCountdown = model.current?.id && model.countdown
        ? {
            eventId: model.current.id,
            minutes: model.countdown.minutes,
            target: model.countdown.target
          }
        : null;
      const board = buildBoardView(buildBoardProjection(state, model.current?.id, { liveCountdown }));
      view = boardRoute(board, navigate);
    }
    else if (route === "projects") view = projectsRoute(actions);
    else if (route === "announcements") view = announcementWorkflow();
    else if (route === "crew-signup") view = crewSignupWorkflow();
    else if (route === "student-studio") view = buildStudentStudio({
      deskId: studentStudioDesk,
      stepIndex: studentStudioStep,
      onDesk: desk => { studentStudioDesk = desk; studentStudioStep = 0; render(); root.focus({ preventScroll: true }); },
      onStep: step => { studentStudioStep = step; render(); root.focus({ preventScroll: true }); },
      onExit: () => navigate("announcements")
    }, { document });
    else if (route === "announcements-live") {
      if (evaluateAnnouncementDraft(announcementDraft).canGoLive) {
        view = buildAnnouncementsLiveView({
          draft: announcementDraft,
          onExit: () => navigate("announcements")
        }, { document });
      } else {
        route = "announcements";
        announcementStatus = "Teacher review is required before the broadcast view can open.";
        view = announcementWorkflow();
      }
    }
    else if (route === "project-teacher") {
      view = teacherProjectRoute(
        replicaProjectContext(
          getProjectByNumber(selectedProjectNumber) ?? projectView.currentProject,
          runner
        ),
        actions
      );
    }
    else if (route === "experience-runner") {
      const project = getProjectByNumber(selectedProjectNumber) ?? projectView.currentProject;
      view = runner?.projectNumber === project.number
        ? experienceRunnerRoute(
            project,
            runner,
            actions,
            teacherArtifactContext(model, project.number, true)
          )
        : teacherProjectRoute(replicaProjectContext(project, runner), actions);
    }
    else if (route === "project-student") {
      view = studentProjectRoute(
        replicaProjectContext(
          getProjectByNumber(selectedProjectNumber) ?? projectView.currentProject,
          runner
        ),
        {
          navigate: actions.navigate,
          teacherKey: actions.teacherKey,
          previewOnly: actions.previewOnly
        },
        runner
      );
    }
    else if (route === "week") {
      const currentTime = now();
      view = weekRoute(buildWeekModel({
        plan: state.plan,
        teacherId: selectedTeacherId,
        dateKey: localDateKey(currentTime),
        nowMinutes: currentTime.getHours() * 60 + currentTime.getMinutes()
      }), actions);
    }
    else if (route === "schedule") view = scheduleRoute(scheduleEditorContext(), datedUpdatesPanel());
    else if (route === "room") view = roomRoute(state, runtime.getRoomPresentation());
    else {
      const context = {
        store,
        get state() {
          return state;
        },
        get previewToken() {
          return previewToken;
        },
        set previewToken(value) {
          previewToken = value;
        },
        migrationOptions: services.migrationOptions,
        privateSeedMessage,
        get importAllowed() {
          return Boolean(state.plan) || setupImportAllowed;
        },
        syncPresentation: runtime.getSyncPresentation(),
        openSetupHelp: runtime.getSetupActions().openSetupHelp,
        navigate,
        replaceState
      };
      view = settingsRoute(context);
    }
    if (runtime.getSetupModel().mode === "demo" && route !== "setup" && route !== "setup-help") {
      const exitDemo = element("button", {
        className: "primary-action demo-exit-action",
        text: "Exit demo and set up CIRC HQ",
        attributes: { type: "button" }
      });
      exitDemo.addEventListener("click", runtime.getSetupActions().exitDemo);
      view = element("div", { className: "demo-route-frame", attributes: { "data-mode": "demo" } }, [
        element("section", { className: "demo-route-notice" }, [
          element("p", { text: "Temporary demo. Nothing here is saved or synced." }),
          exitDemo
        ]),
        view
      ]);
    }
    const recoveryNotice = recoveryStatus === "recovered-backup"
      ? element("p", {
          className: "recovery-notice",
          text: "Recovered saved playbook state from the local backup because the saved primary copy could not be read. Export a backup before continuing.",
          attributes: { role: "alert" }
        })
      : null;
    const keptFocusId = focusedIdInsideRoot();
    const keptOpenDetails = openDetailsKeys(root);
    root.replaceChildren(...[recoveryNotice, view].filter(Boolean));
    restoreOpenDetails(root, keptOpenDetails);
    if (keptFocusId) findById(root, keptFocusId)?.focus?.({ preventScroll: true });
    setBoardShell(
      route === "board" ||
      route === "project-student" ||
      route === "experience-runner" ||
      route === "announcements-live" ||
      route === "student-studio"
    );
    setNavigation();
    announceBoundary(model);
    const currentTime = now();
    lastRenderedMinute = `${localDateKey(currentTime)}:${currentTime.getHours()}:${currentTime.getMinutes()}`;
    if (focusLessonAfterRender && route === "projects") {
      root.querySelector?.("#pb-lesson-title")?.focus?.();
    }
    if (focusDatedAfterRender && route === "schedule") {
      root.querySelector?.("#dated-updates-title")?.focus?.();
    }
    focusLessonAfterRender = false;
    focusDatedAfterRender = false;
    lastRunnerLayoutKey = (route === "experience-runner" || route === "project-student")
      ? runnerLayoutKey(runner, model)
      : "";
  }

  for (const button of navButtons) {
    button.addEventListener("click", () => navigate(button.dataset.route));
  }

  render();

  const cloudClientPreload = services.cloudClient
    ? Promise.resolve(services.cloudClient)
    : services.cloudClientPromise
      ? Promise.resolve(services.cloudClientPromise).catch(() => createFirebaseClient({ config: {} }))
      : import("../firebase-config.js")
          .then((module) => createBrowserFirebaseClient(module.firebaseConfig))
          .catch(() => createFirebaseClient());
  let resolvedCloudClient = null;

  const privateSeedPromise = services.loadPrivateSeed === false
    ? Promise.resolve({ status: "disabled", state, nextAction: null })
    : loadPrivateSeedOnLocalhost({
        hostname: services.hostname ?? window.location.hostname,
        fetchImpl: services.fetchImpl ?? window.fetch.bind(window),
        store
      }).then((result) => {
        if (result.status === "applied") {
          adoptPersistedState(result.state);
          setupImportAllowed = false;
          route = "today";
          privateSeedMessage = "";
          render();
        } else if (result.nextAction) {
          privateSeedMessage = result.nextAction;
          render();
        }
        return result;
      });

  const readyPromise = Promise.all([privateSeedPromise, cloudClientPreload])
    .then(async ([seedResult, cloudClient]) => {
      resolvedCloudClient = cloudClient;
      if (!appDestroyed && recoveryStatus !== "unrecoverable") {
        const connection = runtime.connect(cloudClient);
        await (connection?.ready ?? Promise.resolve());
      }
      return seedResult;
    });

  async function refreshWeather({ force = false } = {}) {
    if (appDestroyed || weatherRefreshing || !weatherService?.load) return;
    weatherRefreshing = true;
    lastWeatherAttempt = now().getTime();
    if (route === "today") render();
    try {
      const summary = await weatherService.load({ force });
      if (!appDestroyed) weather = summary;
    } catch {
      if (!appDestroyed) weather = { status: "unavailable", label: "Weather unavailable" };
    } finally {
      weatherRefreshing = false;
      if (!appDestroyed && route === "today") render();
    }
  }

  function refreshWeatherIfDue() {
    const refreshAfter = weather.status === "ready" ? 30 * 60 * 1000 : 60 * 1000;
    if (document.visibilityState !== "hidden" &&
        (lastWeatherAttempt === null || now().getTime() - lastWeatherAttempt >= refreshAfter)) {
      void refreshWeather();
    }
  }

  const timer = window.setInterval(() => {
    if (appDestroyed || recoveryStatus === "unrecoverable") return;
    refreshWeatherIfDue();
    const currentTime = now();
    const { runner } = reconcileRunner();
    const clockNode = root.querySelector("[data-live-clock]");
    if (route === "today" && runner) {
      const homeStep = root.querySelector('[data-home-timer="step"]');
      const homeClass = root.querySelector('[data-home-timer="class"]');
      if (homeStep) homeStep.textContent = formatSeconds(runner.timer.currentStepRemainingSeconds);
      if (homeClass) homeClass.textContent = formatSeconds(runner.timer.totalRemainingSeconds);
    }
    if (clockNode) {
      clockNode.textContent = new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit"
      }).format(currentTime);
    }
    const minuteKey = `${localDateKey(currentTime)}:${currentTime.getHours()}:${currentTime.getMinutes()}`;
    if (route === "experience-runner" || route === "project-student") {
      refreshRunnerView(runner);
    } else if (
      // Schedule and Playbooks show no time-based content, so they never
      // re-render on the clock. Today waits while a control is being edited.
      !["setup", "crew-signup", "student-studio", "schedule", "projects"].includes(route) &&
      minuteKey !== lastRenderedMinute &&
      !editingInsideRoot()
    ) render();
  }, 1000);

  const handleVisibilityChange = () => {
    if (recoveryStatus === "unrecoverable") return;
    if (document.visibilityState !== "hidden") {
      refreshWeatherIfDue();
      const { runner } = reconcileRunner();
      if (route === "experience-runner" || route === "project-student") refreshRunnerView(runner);
    }
  };
  document.addEventListener?.("visibilitychange", handleVisibilityChange);
  const handleOnline = () => { void refreshWeather({ force: true }); };
  window.addEventListener?.("online", handleOnline);
  void refreshWeather();

  return {
    navigate,
    selectTeacher,
    get previewOnly() {
      return previewOnly;
    },
    ready: readyPromise,
    destroy() {
      appDestroyed = true;
      runtime.destroy();
      window.clearInterval(timer);
      document.removeEventListener?.("visibilitychange", handleVisibilityChange);
      window.removeEventListener?.("online", handleOnline);
      restoreAttributes(siteHeader, siteHeaderSnapshot);
      restoreAttributes(liveStatus, liveStatusSnapshot);
      if (liveStatus) liveStatus.textContent = "";
      navButtons.forEach((button, index) => restoreAttributes(button, navSnapshots[index]));
      for (const button of navButtons) button.replaceWith(button.cloneNode(true));
    }
  };
}

if (typeof document !== "undefined") {
  const root = document.getElementById("app-main");
  const studentTarget = typeof window !== "undefined" ? studentRedirectTarget(window.location) : null;
  if (studentTarget) window.location.replace(studentTarget);
  else if (root) renderApp(root);
}
