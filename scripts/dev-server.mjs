import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { HANDOUT_FILES } from "./handout-manifest.mjs";
import { STEP_IMAGE_MODULES, STEP_IMAGE_FILES } from "./step-image-manifest.mjs";

export const DEV_SERVER_HOST = "127.0.0.1";
export const DEFAULT_PORT = 4273;

const CONTENT_TYPES = new Map([
  [".css", "text/css; charset=utf-8"],
  [".pdf", "application/pdf"],
  [".pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation"],
  [".docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  [".woff2", "font/woff2"],
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".svg", "image/svg+xml; charset=utf-8"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".webp", "image/webp"]
]);

const PUBLIC_STATIC_FILES = new Set([
  "operation.html",
  "wright-flyer.html",
  "wright-flyer.css",
  "assets/teaching/wright-first-flight.webp",
  "assets/teaching/wright-layout.webp",
  "assets/teaching/wright-stack.webp",
  "assets/teaching/wright-finished.webp",
  "src/operation.js",
  "classroom.html",
  "circ-tank.html",
  "classroom-guide.html",
  "classroom.css",
  "circ-brand.css",
  "src/classroom.js",
  "src/classroom-start.js",
  "src/classroom-schedule-adapter.js",
  "src/model/classroom-resume.js",
  "classroom-start.css",
  "src/model/classroom-lessons.js",
  "src/model/table-projects.js",
  "assets/teaching/table-board.webp",
  "assets/teaching/table-pieces.webp",
  "assets/teaching/table-play.webp",
  "assets/teaching/table-screen.webp",
  "assets/guides/CIRC-Tank-First-Idea.pdf",
  "assets/guides/CIRC-Basket-Build.pdf",
  "assets/guides/KidWind-Power-Company-Student-Binder.pdf",
  "assets/guides/KidWind-Power-Company-Teacher-Guide.pdf",
  "assets/guides/KidWind-Power-Company-Presentation.pptx",
  "assets/guides/KidWind-Power-Company-Student-Example.pptx",
  "assets/guides/CIRC-Quick-Draw-Observations.pdf",
  "app.css",
  "arcade.html",
  "assets/circ-hq-maker.webp",
  "assets/designers-challenge-sketch.webp",
  "assets/ectv/03-anchor-background.png",
  "assets/ectv/ECTV-Logo-Transparent.png",
  "assets/ectv/ECTV-Team-Logo.png",
  "assets/ectv/flag-us.svg",
  "assets/ectv/imovie-ipad-edit.svg",
  "assets/ectv/morning-announcements.png",
  "assets/ectv/roles/role-anchors.svg",
  "assets/ectv/roles/role-camera.svg",
  "assets/ectv/roles/role-computer.svg",
  "assets/ectv/roles/role-question.svg",
  "assets/ectv/roles/role-weather.svg",
  "assets/guides/CIRC-Classroom-Cards.pdf",
  "assets/guides/CIRC-Classroom-Toolkit.pdf",
  "assets/guides/CIRC-Network-Lab.pdf",
  "assets/guides/CIRC-Station-Week-Student-Packet.pdf",
  "assets/guides/CIRC-Station-Week-Teacher-Guide.pdf",
  "assets/guides/CIRC-Playbook-A.pdf",
  "assets/guides/CIRC-Playbook-B.pdf",
  "assets/teaching/arcade-gate.webp",
  "assets/teaching/meter-continuity.webp",
  "assets/teaching/meter-voltage.webp",
  "assets/teaching/operation-feedback.webp",
  "assets/teaching/skate-park.webp",
  "assets/teaching/cardboard-class-screen.webp",
  "assets/teaching/lesson-picker.webp",
  "assets/teaching/cardboard-build-step.webp",
  "assets/teaching/class-board-1.webp",
  "assets/teaching/class-board-2.webp",
  "assets/teaching/class-board-3.webp",
  "assets/teaching/class-board-4.webp",
  "assets/teaching/class-board-5.webp",
  "assets/teaching/class-board-6.webp",
  "assets/teaching/class-board-7.webp",
  "assets/teaching/student-controls.webp",
  "assets/teaching/tank-sketch.webp",
  "assets/teaching/wind-electric.webp",
  "assets/teaching/wind-lift.webp",
  "assets/guides/CIRC-Teacher-Guide.pdf",
  "assets/guides/ECTV-Interview-Edit-Handout.pdf",
  "assets/icons/arrow-right.svg",
  "assets/icons/books.svg",
  "assets/icons/calendar-dots.svg",
  "assets/icons/chalkboard-teacher.svg",
  "assets/icons/circ-emblem.svg",
  "assets/icons/circ-mark.svg",
  "assets/icons/cloud-lightning.svg",
  "assets/icons/cloud-rain.svg",
  "assets/icons/cloud-sun.svg",
  "assets/icons/cloud.svg",
  "assets/icons/download-simple.svg",
  "assets/icons/gear-six.svg",
  "assets/icons/house.svg",
  "assets/icons/play-circle.svg",
  "assets/icons/presentation-chart.svg",
  "assets/icons/snowflake.svg",
  "assets/icons/student.svg",
  "assets/icons/sun.svg",
  "assets/icons/sv-interlock.png",
  "assets/icons/sv-interlock-transparent.png",
  "assets/icons/warning-circle.svg",
  "assets/morning-show-studio.png",
  "assets/playbook/strand-cs.svg",
  "assets/playbook/strand-digital.svg",
  "assets/playbook/strand-engineering.svg",
  "assets/playbook/strand-library.svg",
  "assets/tech-terrarium-hero.webp",
  "assets/tech-terrarium-maker-scene.jpg",
  "ectv-imovie.html",
  "ectv-live.html",
  "ectv-scripts.css",
  "ectv-scripts.html",
  "ectv.css",
  "ectv.html",
  "fid.css",
  "fid.html",
  "firebase-config.js",
  "index.html",
  "lessons.css",
  "lessons.html",
  "mission-control.html",
  "network-lab.css",
  "real-or-fake.html",
  "real-or-fake.css",
  "src/real-or-fake.js",
  "src/chooser-return.js",
  "assets/real-or-fake/lunar-field-a.jpg",
  "assets/real-or-fake/lunar-field-b.webp",
  "assets/real-or-fake/meter-sticker.jpg",
  "network-lab.html",
  "src/app.js",
  "src/ectv-scripts.js",
  "src/lessons-checklist.js",
  "src/model/access.js",
  "src/model/admin-plan.js",
  "src/model/announcements.js",
  "src/model/class-progress.js",
  "src/model/crew-signup.js",
  "src/model/circ-year-route.js",
  "src/model/dated-updates.js",
  "src/model/experience-runner.js",
  "src/model/experience-timing-plans.js",
  "src/model/lesson-guide.js",
  "src/model/playbook-lessons.js",
  "src/model/playbooks.js",
  "src/model/project-catalog.js",
  "src/model/schedule.js",
  "src/model/schedule-editor.js",
  "src/model/schema-admission.js",
  "src/model/setup-flow.js",
  "src/model/shared-artifact.js",
  "src/model/state.js",
  "src/model/step-timer.js",
  "src/model/teacher-plan-v1.js",
  "src/model/teacher-plan.js",
  "src/model/week.js",
  "src/runtime/cloud-runtime.js",
  "src/services/weather.js",
  "src/storage/cloud-domains.js",
  "src/storage/cloud-sync.js",
  "src/storage/firebase-adapter.js",
  "src/storage/local-store.js",
  "src/storage/room-sync.js",
  "src/storage/sync-engine.js",
  "src/student.js",
  "src/ui/announcements.js",
  "src/ui/board.js",
  "src/ui/dated-updates-panel.js",
  "src/ui/playbook-view.js",
  "src/ui/project-home.js",
  "src/ui/room.js",
  "src/ui/schedule-editor.js",
  "src/ui/settings.js",
  "src/ui/setup.js",
  "src/ui/step-icons.js",
  "src/ui/student-studio.js",
  "src/ui/teacher-home.js",
  "src/ui/today-ui.js",
  "src/ui/view-model.js",
  "student.html",
  "theme.css",
  "walkthrough.html",
  "resources.html",
  "student.css",
  "src/model/lesson-finder.js",
  "src/resources.js",
  "assets/fonts/barlow-condensed-bold-latin.woff2",
  "assets/fonts/fredoka-latin.woff2",
  "assets/fonts/nunito-sans-latin.woff2",
  ...STEP_IMAGE_MODULES,
  ...STEP_IMAGE_FILES,
  ...HANDOUT_FILES
]);

export function getPublicStaticManifest() {
  return [...PUBLIC_STATIC_FILES].sort();
}

function noStoreHeaders() {
  return {
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8"
  };
}

function notFound() {
  return { status: 404, headers: noStoreHeaders(), body: "" };
}

function methodNotAllowed(headers = {}) {
  return {
    status: 405,
    headers: {
      ...headers,
      "Cache-Control": "no-store",
      Allow: "GET, HEAD"
    },
    body: ""
  };
}

function ordinaryRequestUrl(rawTarget) {
  if (
    typeof rawTarget !== "string" ||
    !rawTarget.startsWith("/") ||
    rawTarget.startsWith("//") ||
    /[\u0000-\u0020\u007f\\#]/.test(rawTarget) ||
    /%(?![0-9a-f]{2})/i.test(rawTarget) ||
    /%(?:0[0-9a-f]|1[0-9a-f]|20|23|25|2e|2f|3a|3f|5c|7f)/i.test(rawTarget)
  ) return null;

  const queryStart = rawTarget.indexOf("?");
  const rawPathname = queryStart === -1 ? rawTarget : rawTarget.slice(0, queryStart);
  if (
    rawPathname.includes("%") ||
    rawPathname.split("/").some((segment) => segment === "." || segment === "..")
  ) return null;

  try {
    const parsed = new URL(rawTarget, `http://${DEV_SERVER_HOST}`);
    if (
      parsed.origin !== `http://${DEV_SERVER_HOST}` ||
      `${parsed.pathname}${parsed.search}` !== rawTarget
    ) return null;
    return parsed;
  } catch {
    return null;
  }
}

function unsafePathname(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return true;
  }
  return decoded.includes("\\") || decoded.split("/").includes("..");
}

export function createPrivateSeedRoute(
  pathFromEnvironment,
  exactRoute = "/__private__/plan.json"
) {
  const configuredPath = typeof pathFromEnvironment === "string" && pathFromEnvironment.trim()
    ? path.resolve(pathFromEnvironment)
    : null;
  return async (pathname) => {
    if (!configuredPath || pathname !== exactRoute || unsafePathname(pathname)) return notFound();
    try {
      return {
        status: 200,
        headers: noStoreHeaders(),
        body: await readFile(configuredPath, "utf8")
      };
    } catch {
      return notFound();
    }
  };
}

function publicStaticPath(root, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes("\\") || /[\u0000-\u001f\u007f]/.test(decoded)) return null;
  const segments = decoded.split("/").filter(Boolean);
  if (segments.some((segment) => segment === ".." || segment.startsWith("."))) return null;
  const requested = decoded === "/" ? "index.html" : segments.join("/");
  if (!PUBLIC_STATIC_FILES.has(requested)) return null;
  return path.join(root, ...requested.split("/"));
}

export function createDevServer({
  root = path.resolve(fileURLToPath(new URL("..", import.meta.url))),
  privatePlanPath = process.env.PLAYBOOK_PRIVATE_PLAN,
  privateOptionsPath = process.env.PLAYBOOK_PRIVATE_OPTIONS
} = {}) {
  const planRoute = createPrivateSeedRoute(privatePlanPath, "/__private__/plan.json");
  const optionsRoute = createPrivateSeedRoute(
    privateOptionsPath,
    "/__private__/migration-options.json"
  );
  return createServer(async (request, response) => {
    const url = ordinaryRequestUrl(request.url);
    if (!url) {
      response.writeHead(404, {
        "Cache-Control": "no-store",
        "Content-Type": "text/plain; charset=utf-8"
      });
      response.end();
      return;
    }
    const method = request.method ?? "GET";
    if (method !== "GET" && method !== "HEAD") {
      const privateRequest = url.pathname.startsWith("/__private__/");
      const result = methodNotAllowed(privateRequest ? noStoreHeaders() : {});
      response.writeHead(result.status, result.headers);
      response.end();
      return;
    }
    if (url.pathname.startsWith("/__private__/")) {
      const route = url.pathname === "/__private__/plan.json" ? planRoute : optionsRoute;
      const result = await route(url.pathname);
      response.writeHead(result.status, result.headers);
      response.end(method === "HEAD" ? undefined : result.body);
      return;
    }
    const file = publicStaticPath(path.resolve(root), url.pathname);
    if (!file) {
      response.writeHead(404, {
        "Cache-Control": "no-store",
        "Content-Type": "text/plain; charset=utf-8"
      });
      response.end(method === "HEAD" ? undefined : "Not found");
      return;
    }
    try {
      const info = await stat(file);
      if (!info.isFile()) throw new Error("not a file");
      response.writeHead(200, {
        "Content-Type": CONTENT_TYPES.get(path.extname(file).toLowerCase()) ?? "application/octet-stream",
        "Cache-Control": "no-store"
      });
      if (method === "HEAD") response.end();
      else createReadStream(file).pipe(response);
    } catch {
      response.writeHead(404, {
        "Cache-Control": "no-store",
        "Content-Type": "text/plain; charset=utf-8"
      });
      response.end(method === "HEAD" ? undefined : "Not found");
    }
  });
}

export function startDevServer(options = {}) {
  const server = createDevServer(options);
  const port = Number(process.env.PORT) || DEFAULT_PORT;
  server.listen(port, DEV_SERVER_HOST, () => {
    process.stdout.write(`CIRC HQ local server: http://${DEV_SERVER_HOST}:${port}\n`);
  });
  return server;
}

const executedDirectly = process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (executedDirectly) startDevServer();
