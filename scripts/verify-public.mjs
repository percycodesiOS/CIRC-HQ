import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

import { getPublicStaticManifest } from "./dev-server.mjs";
import { HANDOUT_ASSETS, HANDOUT_FILES } from "./handout-manifest.mjs";
import { STEP_IMAGE_MODULES, STEP_IMAGE_FILES, STEP_IMAGE_LOCKS } from "./step-image-manifest.mjs";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const LEGACY_NORMALIZED_SHA256 =
  "6E7FF5AA3B15A57A44F0D3351C6C6A5A3B3D14813E9B5616AF3D138C5E41B69F";
const EXPECTED_ROOT_GITIGNORE = "/.superpowers/\n/.worktrees/\n/.firebase/\n/.firebaserc\n/firebase-debug.log\n/firestore-debug.log\n/ui-debug.log\n/node_modules/\n";
const ALLOWED_UNTRACKED = new Set([
  "scripts/step-image-manifest.mjs",
  "tests/step-visuals.test.mjs",
  ...STEP_IMAGE_MODULES,
  ...STEP_IMAGE_FILES,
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
  "tests/classroom.test.mjs",
  "tests/classroom-start.test.mjs",
  "tests/classroom-purpose.test.mjs",
  "tests/classroom-resume.test.mjs",
  "scripts/build-classroom-sheets.py",
  "scripts/classroom_picture_pages.py",
  "scripts/word-picture.py",
  "network-lab.html",
  "real-or-fake.html",
  "real-or-fake.css",
  "src/real-or-fake.js",
  "src/chooser-return.js",
  "assets/real-or-fake/lunar-field-a.jpg",
  "assets/real-or-fake/lunar-field-b.webp",
  "assets/real-or-fake/meter-sticker.jpg",
  "network-lab.css",
  "assets/guides/CIRC-Network-Lab.pdf",
  "tests/network-lab.test.mjs",
  ".gitattributes",
  "walkthrough.html",
  "fid.css",
  "fid.html",
  "tests/fid.test.mjs",
  "_config.yml",
  "design-qa.md",
  "assets/circ-hq-maker.webp",
  "assets/designers-challenge-sketch.webp",
  "assets/icons/LICENSE-phosphor.txt",
  "assets/guides/CIRC-Classroom-Cards.pdf",
  "assets/guides/CIRC-Classroom-Toolkit.pdf",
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
  "assets/teaching/cardboard-build-step.webp",
  "assets/teaching/class-board-1.webp",
  "assets/teaching/class-board-2.webp",
  "assets/teaching/class-board-3.webp",
  "assets/teaching/class-board-4.webp",
  "assets/teaching/class-board-5.webp",
  "assets/teaching/class-board-6.webp",
  "assets/teaching/class-board-7.webp",
  "assets/teaching/lesson-picker.webp",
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
  "assets/icons/warning-circle.svg",
  "assets/morning-show-studio.png",
  "assets/tech-terrarium-hero.webp",
  "assets/tech-terrarium-maker-scene.jpg",
  "firebase-config.js",
  "src/model/admin-plan.js",
  "src/model/announcements.js",
  "src/model/circ-year-route.js",
  "src/model/crew-signup.js",
  "src/model/experience-runner.js",
  "src/model/experience-timing-plans.js",
  "src/model/project-catalog.js",
  "src/model/schedule-editor.js",
  "src/model/shared-artifact.js",
  "src/model/schema-admission.js",
  "src/model/step-timer.js",
  "src/model/setup-flow.js",
  "src/ui/project-home.js",
  "src/ui/announcements.js",
  "src/ui/schedule-editor.js",
  "src/ui/setup.js",
  "src/ui/student-studio.js",
  "scripts/verify-public.mjs",
  "tests/admin-plan.test.mjs",
  "tests/circ-year-route.test.mjs",
  "tests/announcements-ui.test.mjs",
  "tests/announcements.test.mjs",
  "tests/experience-runner.test.mjs",
  "tests/experience-timing-plans.test.mjs",
  "tests/project-catalog.test.mjs",
  "tests/project-home.test.mjs",
  "tests/schedule-editor.test.mjs",
  "tests/schedule-ui.test.mjs",
  "tests/shared-artifact.test.mjs",
  "tests/setup-ui.test.mjs",
  "tests/step-timer.test.mjs",
  "tests/security.test.mjs",
  "student.html",
  "lessons.html",
  "lessons.css",
  "src/lessons-checklist.js",
  "src/student.js",
  "src/model/playbooks.js",
  "src/model/playbook-lessons.js",
  "src/model/dated-updates.js",
  "src/model/class-progress.js",
  "src/ui/playbook-view.js",
  "src/ui/teacher-home.js",
  "src/ui/dated-updates-panel.js",
  "src/ui/step-icons.js",
  "assets/playbook/strand-cs.svg",
  "assets/playbook/strand-digital.svg",
  "assets/playbook/strand-engineering.svg",
  "assets/playbook/strand-library.svg",
  "docs/DATED-UPDATES-IMPORT.md",
  "docs/superpowers/plans/2026-09-29-simple-student-teacher-ab.md",
  "tests/playbooks.test.mjs",
  "tests/student-page.test.mjs",
  "tests/dated-updates.test.mjs",
  "tests/lessons-checklist.test.mjs",
  "tests/teacher-home.test.mjs"
]);
const FORBIDDEN_CANDIDATE_ROOTS = new Set([
  ".git",
  ".superpowers",
  "internal",
  "node_modules",
  "private",
  "private-data",
  "test-results"
]);
const GATE_NAMES = Object.freeze([
  "candidate-boundary",
  "pages-boundary",
  "runtime-import-boundary",
  "entrypoint-identity",
  "legacy-lock",
  "asset-lock",
  "firebase-placeholders",
  "typography-scan",
  "credential-scan",
  "local-path-scan",
  "privacy-sentinel-scan",
  "public-runtime-policy",
  "dom-sink-scan",
  "server-allowlist",
  "javascript-syntax",
  "node-tests"
]);
const EXPECTED_PUBLIC_MANIFEST = Object.freeze([
  "circ-brand.css",
  "assets/icons/sv-interlock-transparent.png",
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
  "assets/teaching/cardboard-build-step.webp",
  "assets/teaching/class-board-1.webp",
  "assets/teaching/class-board-2.webp",
  "assets/teaching/class-board-3.webp",
  "assets/teaching/class-board-4.webp",
  "assets/teaching/class-board-5.webp",
  "assets/teaching/class-board-6.webp",
  "assets/teaching/class-board-7.webp",
  "assets/teaching/lesson-picker.webp",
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
  "src/model/circ-year-route.js",
  "src/model/class-progress.js",
  "src/model/crew-signup.js",
  "src/model/dated-updates.js",
  "src/model/experience-runner.js",
  "src/model/experience-timing-plans.js",
  "src/model/lesson-guide.js",
  "src/model/playbook-lessons.js",
  "src/model/playbooks.js",
  "src/model/project-catalog.js",
  "src/model/schedule-editor.js",
  "src/model/schedule.js",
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
].sort());
const REVIEWED_CANDIDATE_MANIFEST = new Set([
  "scripts/step-image-manifest.mjs",
  "tests/step-visuals.test.mjs",
  "tests/classroom.test.mjs",
  "tests/classroom-start.test.mjs",
  "tests/classroom-purpose.test.mjs",
  "tests/classroom-resume.test.mjs",
  "scripts/build-classroom-sheets.py",
  "scripts/classroom_picture_pages.py",
  "scripts/word-picture.py",
  ".gitattributes",
  "_config.yml",
  ".gitignore",
  "BUILDLOG.md",
  "design-qa.md",
  "README.md",
  ...EXPECTED_PUBLIC_MANIFEST,
  "assets/icons/LICENSE-phosphor.txt",
  "classroom-legacy.html",
  "docs/FIREBASE-ACTIVATION-GATE.md",
  "docs/superpowers/plans/2026-09-01-circ-hq-cloud-setup.md",
  "docs/superpowers/specs/2026-09-01-circ-hq-cloud-setup-design.md",
  "firebase-config.example.js",
  ".firebaserc.example",
  "firebase.json",
  "firestore.rules",
  "package-lock.json",
  "package.json",
  "scripts/dev-server.mjs",
  "scripts/verify-public.mjs",
  "src/storage/cloud-domains.js",
  "src/storage/cloud-sync.js",
  "src/storage/firebase-adapter.js",
  "src/storage/room-sync.js",
  "src/storage/sync-engine.js",
  "src/model/setup-flow.js",
  "src/model/schedule-editor.js",
  "src/ui/setup.js",
  "src/ui/student-studio.js",
  "src/ui/schedule-editor.js",
  "src/model/experience-runner.js",
  "src/model/experience-timing-plans.js",
  "src/model/step-timer.js",
  "src/ui/curriculum.js",
  "tests/access.test.mjs",
  "tests/admin-plan.test.mjs",
  "tests/circ-year-route.test.mjs",
  "tests/announcements-ui.test.mjs",
  "tests/announcements.test.mjs",
  "tests/app-render.test.mjs",
  "tests/board-view.test.mjs",
  "tests/cloud-domains.test.mjs",
  "tests/cloud-runtime.test.mjs",
  "tests/cloud-sync.test.mjs",
  "tests/dev-server.test.mjs",
  "tests/fid.test.mjs",
  "tests/firestore-rules.test.mjs",
  "tests/firebase-adapter.test.mjs",
  "tests/room-sync.test.mjs",
  "tests/experience-runner.test.mjs",
  "tests/experience-timing-plans.test.mjs",
  "tests/lesson-guide.test.mjs",
  "tests/local-store.test.mjs",
  "tests/network-lab.test.mjs",
  "tests/public-shell.test.mjs",
  "tests/release-final-fixes.test.mjs",
  "tests/project-catalog.test.mjs",
  "tests/project-home.test.mjs",
  "tests/schedule.test.mjs",
  "tests/schedule-editor.test.mjs",
  "tests/schedule-ui.test.mjs",
  "tests/security.test.mjs",
  "tests/shared-artifact.test.mjs",
  "tests/settings.test.mjs",
  "tests/state.test.mjs",
  "tests/sync-engine.test.mjs",
  "tests/setup-flow.test.mjs",
  "tests/setup-ui.test.mjs",
  "tests/step-timer.test.mjs",
  "tests/teacher-plan-v1.test.mjs",
  "tests/teacher-plan.test.mjs",
  "tests/today-render.test.mjs",
  "tests/today-ui.test.mjs",
  "tests/view-model.test.mjs",
  "tests/weather.test.mjs",
  "tests/week.test.mjs",
  "docs/DATED-UPDATES-IMPORT.md",
  "docs/superpowers/plans/2026-09-29-simple-student-teacher-ab.md",
  "tests/playbooks.test.mjs",
  "tests/student-page.test.mjs",
  "tests/dated-updates.test.mjs",
  "tests/lessons-checklist.test.mjs",
  "tests/teacher-home.test.mjs",
  "scripts/build-handouts.mjs",
  "scripts/build-playbook-guides.py",
  "scripts/build-response-sheets.mjs",
  "scripts/handout-manifest.mjs",
  "scripts/handout-template.mjs",
  "tests/handouts.test.mjs",
  "tests/lesson-finder.test.mjs",
  "tests/resources-page.test.mjs",
  "docs/REDESIGN-2026-10-11-GRADES-5-6.md",
  "docs/TEAMS-READINESS.md",
  "assets/fonts/LICENSE-OFL.txt"
]);
const EXPECTED_FIREBASE_EXAMPLE = `export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
`;
const FIREBASE_CONFIG_NORMALIZED_SHA256 =
  "515124045D47491930A1023CA7C2EA33A1B06F7DCA8F757E6EAEEEAEA6BF6B61";
const FIREBASE_CONFIG_RELATIVE_PATH = "firebase-config.js";
const FIREBASE_CONFIG_SOURCE = /^export const firebaseConfig = Object\.freeze\(\{\n  apiKey: "([^"\r\n]+)",\n  authDomain: "([^"\r\n]+)",\n  projectId: "([^"\r\n]+)",\n  storageBucket: "([^"\r\n]+)",\n  messagingSenderId: "([^"\r\n]+)",\n  appId: "([^"\r\n]+)"\n\}\);\n$/;
const FIREBASE_API_KEY = /^AIza[0-9A-Za-z_-]{30,}$/;
const EXPECTED_FIREBASE_CONFIG = Object.freeze({
  authDomain: "circ-hq-k6-2026.firebaseapp.com",
  projectId: "circ-hq-k6-2026",
  storageBucket: "circ-hq-k6-2026.firebasestorage.app",
  messagingSenderId: "632944747131",
  appId: "1:632944747131:web:8c73a2a896c1940a25f8de"
});
const PRIVATE_TOKEN_HASHES = new Set([
  "8f1cd8978c4742dd88bbf2ff7e90d8400050a458d83b918f56df6155b5aa73db",
  "0589511a38b0471a42b27f17af23dce45a4d1391520d68cbef2423cc63926b06",
  "617691e80055b0f4c880fc33529f353e163817b68353af20858ae38fd4610946",
  "e532e49622b3677cb9c752f898db641efda10740a1261052a5bb5c1153544f47",
  "5239782b651dbc9eacb7da45bda519277b7c61c37e47c40d753fe7666219b032",
  "2d896fcb5fc39cb6451819f8399161eed315e55386103fcbfbddac8f6a23ec51"
]);
const TEXT_EXTENSIONS = new Set([
  ".css",
  ".fragment",
  ".html",
  ".js",
  ".json",
  ".rules",
  ".yml",
  ".md",
  ".mjs",
  ".py",
  ".svg",
  ".txt"
]);
const REVIEWED_BINARY_ASSETS = new Map([
  ["assets/guides/KidWind-Power-Company-Student-Example.pptx","C5BE63F9D525A5AD3E263DE0BA1F2AE486AB75C16CC3AB8165A2BC341FBF815B"],
  ["assets/guides/KidWind-Power-Company-Presentation.pptx","9234ACF5C630016D64F8518816CC2A6E6527CE52099965C15F88A159F1124E13"],
  ["assets/guides/KidWind-Power-Company-Student-Binder.pdf","4A611D52CE37A539F089F84029A0B69D80A2999DDE79E0AFE30AB29F57ECE6B6"],
  ["assets/guides/KidWind-Power-Company-Teacher-Guide.pdf","F44E3B539FBE78F6F5F5A7751963036814C9A28639D52FB69011C1C7D9280A83"],
  ["assets/real-or-fake/lunar-field-a.jpg", "3E31813F8D043593256A6FEE8A01DFC05250BBFA28D485219D64CDD5AE6D2300"],
  ["assets/real-or-fake/lunar-field-b.webp", "05CF40CDCCC8B0A65FD4F94AAD6C6AE4B05E6E3D9B719E3FAE275FEB070089CE"],
  ["assets/real-or-fake/meter-sticker.jpg", "311C04730CCDB4DD5D67A537811B20B6B9A41710948D55C156DACC3FABA1073C"],
  ["assets/guides/CIRC-Tank-First-Idea.pdf","52275F395E942E9FD1606783B180CBE98897EE786A6E960C7D0794D272432D61"],
  ["assets/guides/CIRC-Basket-Build.pdf","C65CAD9C4B19BACB8CF6D7E642B21E204CDF47B4042BC069B81AB8D435E2651E"],
  ["assets/guides/CIRC-Quick-Draw-Observations.pdf","12ECCCAD79DCA19930830F62DDF255A00BE9F0BB8E55646549137F2168963BC9"],
  ["assets/teaching/cardboard-build-step.webp","C7FFF4B27CED41AFF879824D4D4FAAC0C3BC4981392A8265072855267CDD4F73"],
  ["assets/teaching/class-board-1.webp","5FB38A74F065EF268F829B8BD1DBFD96F87D5F4C9BB56D17B8365DC472003183"],
  ["assets/teaching/class-board-2.webp","6BDEE892B1F1CDCBF56F6ED836B74679C78F481E624241B7349855599B04E8DC"],
  ["assets/teaching/class-board-3.webp","769A496D30D0C0BC846209713E21EB28D8B1277299AD05AC7841E386F7BDAE44"],
  ["assets/teaching/class-board-4.webp","67A99C15CB74ED9915C15B85F94940F73350FA1A671B2A91AB300C03C61C0BA2"],
  ["assets/teaching/class-board-5.webp","9D571928BFFAB051BE15C348A30D3EC454BB4EDCB78730BFF139EEFE51D7938F"],
  ["assets/teaching/class-board-6.webp","6D68438282A4898D0D2E1EE5FDBAA1C63A3E9809F0909EB067E4A62B4EA025FD"],
  ["assets/teaching/class-board-7.webp","4AA0EDFA9136A21C54D13BDF255B802DC4527A97744C9728B31D006DEFF48F72"],
  ["assets/teaching/lesson-picker.webp","D9FDAE24DA53B2A30BAFF9AC84F3DD66ABBD6416920BC7970CA8C0ABCA7902C2"],
  ...STEP_IMAGE_LOCKS,
  ...HANDOUT_ASSETS,
  ["assets/fonts/barlow-condensed-bold-latin.woff2", "3787A5A419171630E6890CFA47C4DA067474D005CD0FF8DC11EC090FDC3EE2B8"],
  ["assets/fonts/fredoka-latin.woff2", "99D6C78E043710D4F83ED90716779798B7B04EB690F73E0AD0E8F32D1F0E98C2"],
  ["assets/fonts/nunito-sans-latin.woff2", "C9746AD68C8A1A94E9D8981AE5093FD4DF05B6809E8B5AFECD08DF1A3BDB7E62"],
  ["assets/guides/CIRC-Network-Lab.pdf","FA3D062A87F0A6E805A8964790D13875240413797901D8997846FAAA38BE639C"],
  ["assets/guides/CIRC-Station-Week-Student-Packet.pdf","8609638605DF2063DCCFB67C5844AD6875F09D25EC94158B3D0C368D8E0381DB"],
  ["assets/guides/CIRC-Station-Week-Teacher-Guide.pdf","6787E12098605F59A365A33B92886464B5FA105830AD1B4F7EAFAB6B12FF4D12"],
  ["assets/guides/CIRC-Classroom-Toolkit.pdf","A589B949BB2F025EE3E14A8E1913A2DD9005FC2398178DC437A711D4938EE288"],
  ["assets/guides/ECTV-Interview-Edit-Handout.pdf","CE852A21CAF3A8C4815247D7A22810665B7DC24F30A4EFC42D57DD5CEA2AB465"],
  ["assets/guides/CIRC-Playbook-A.pdf","EBBB0E43F3EDA81B131D35D376F9EF5868BF956E27CB9F68A8090AF12B968C3E"],
  ["assets/teaching/arcade-gate.webp","0245945209DD3507408CF18AE404438A0983DB60F3009524DA970CEF44C191E9"],
  ["assets/teaching/meter-continuity.webp","E4290FA0F15CEE4CDB125D6FEA18601B6989F7EF664925AFEED6F532AD941882"],
  ["assets/teaching/wright-first-flight.webp","B45A2A15CCAFE357A17F1E9811103F9B2CC64776BE61D0A4F7364FF661429F41"],
  ["assets/teaching/wright-layout.webp","E32834034501F55BD43F60B914DD83C2A5207CA44ECE18A1FE6296AB69A69D83"],
  ["assets/teaching/wright-stack.webp","822E2A0A42F5CF440C4B83F708D343EE39072A3598F6FE374DA0E9DDC512F7FA"],
  ["assets/teaching/wright-finished.webp","F383BAAB7DF5D577F54143CC654066159788DE9359E2CEA7D532F34788926432"],
  ["assets/teaching/meter-voltage.webp","418542F31CEE584A56600C8B21EA4DE2ECA31B89A066707014B7AFB952E7FB2C"],
  ["assets/teaching/operation-feedback.webp","567F32849798DCDC2795BE2090D4B3C501A92B8B651FA70B64D4CA21EB37D7A2"],
  ["assets/teaching/skate-park.webp","41C86AA7DC2647F0714C0CF949B76177163728111EE5826EFBCC482FCCC3A408"],
  ["assets/teaching/cardboard-class-screen.webp","7A4CF9A7B12FE6D3740A81204681567026F2BBEEB3F7F8DC9EDE03ACD005106F"],
  ["assets/teaching/table-board.webp","91A1C479F75A0A742BF6559922CAAC78A399FA081F6827368F9534A60168BE4F"],
  ["assets/teaching/table-pieces.webp","FB40D37192EF01DA9DC1305EA0636EB3C0189CF700B5DDF1EE4D7BE74855E071"],
  ["assets/teaching/table-play.webp","E2CBD2D767290FEFE9B738A640C0C348EB68D682B88978CF7E847E7B314FA2DF"],
  ["assets/teaching/table-screen.webp","237B9B701E344329B4B185226E03403A163D44EBA03F0021150A584703A1C8F2"],
  ["assets/teaching/student-controls.webp","BF4B900498D5FBA84603CB7098C45BB0B76C93F64C960C650BE7CA76F52C1E8E"],
  ["assets/teaching/tank-sketch.webp","989F8D5C006CF73FF4ABA0F99AB54827CE953FCD585303713D6AB2AE48016762"],
  ["assets/teaching/wind-electric.webp","8BBA52090AE2AC26FC218D49F5204AE614CBD40D88A45B8852C606CF883B9BF8"],
  ["assets/teaching/wind-lift.webp","C0C219ECCCCE4CD1E234FDBAEB49D32134B441F8E15EE3A5ED7CC4E6670B0C39"],
  ["assets/guides/CIRC-Playbook-B.pdf","24067CA0235CC31DE061013BFE6E29BD918252CBDD2514BCDE3371AE15894B68"],
  ["assets/guides/CIRC-Teacher-Guide.pdf","1A3835ACFD5CBDD5C0D47FE3C1EA50F31AC23F38F5CECF6769F5F749EF15787C"],
  ["assets/guides/CIRC-Classroom-Cards.pdf","881F96502EC0815E3B1A697CECE1E5E4C258F8A14C00DBEC2506253288625032"],
  [
    "assets/circ-hq-maker.webp",
    "5F725CE9D91E94BD753435F493892CAC0B3FB63C73E48F5A45608348118204A3"
  ],
  [
    "assets/designers-challenge-sketch.webp",
    "207704BEEF933454EE3BEFF35C345F940605E946E60FD786409E5A1A3AA5F17F"
  ],
  [
    "assets/morning-show-studio.png",
    "F14EE598AD8C8D0A68E77F105EC9AE8808E62588C391108856EDB4CDB0543BCC"
  ],
  [
    "assets/icons/sv-interlock.png",
    "499429B4CB659489684D1CC93CDC48D13CFE9F8FAF445A41932439CFA765CCB6"
  ],
  [
    "assets/icons/sv-interlock-transparent.png",
    "0E2704C629373FF935B65561A44929B819570E8239C40FC9CAE832F71E91466C"
  ],
  [
    "assets/tech-terrarium-hero.webp",
    "0854D643412ADAF5F720818DB9F665397D1942C721CDFCC096CA1A80A9DE2109"
  ],
  [
    "assets/tech-terrarium-maker-scene.jpg",
    "12B7FE81F0C3639283FB1EBB3A1C0856E8752F2FBD920B52A35A44F2128AF3E4"
  ],
  [
    "assets/ectv/morning-announcements.png",
    "68A35B9B52FB031A38770C20EE5A63B394189FB9A8D9159B449F561CAD718C8D"
  ],
  [
    "assets/ectv/03-anchor-background.png",
    "FFB001B078D1C516B8268AE6BB2B5BD7EBEC12EF99006D111F415DFEA7E75D01"
  ],
  [
    "assets/ectv/ECTV-Logo-Transparent.png",
    "62A10EF7815D7B54845D54E643A6E52EE47DFAC3FEF066A710DD53D74FB4A0CF"
  ],
  [
    "assets/ectv/ECTV-Team-Logo.png",
    "518A405768CAEF818C8614D40C07766D1CDD0700DB01216356EFDD4C9970917A"
  ]
]);

function normalizedPath(value) {
  return String(value).replaceAll("\\", "/");
}

function normalizedText(value) {
  let text;
  try {
    const bytes = Buffer.isBuffer(value) ? value : Buffer.from(value);
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
  const normalized = text.replaceAll("\r\n", "\n");
  return normalized.includes("\r") ? null : normalized;
}

export function normalizedTextSha256(value) {
  const normalized = normalizedText(value);
  return normalized === null
    ? null
    : createHash("sha256").update(normalized, "utf8").digest("hex").toUpperCase();
}

export function getExpectedPublicManifest() {
  return [...EXPECTED_PUBLIC_MANIFEST];
}

export async function inspectReleaseLocks(root = ROOT) {
  const [legacyBytes, firebaseBytes] = await Promise.all([
    readFile(path.join(root, "classroom-legacy.html")),
    readFile(path.join(root, "firebase-config.example.js"))
  ]);
  return {
    legacyOk: normalizedTextSha256(legacyBytes) === LEGACY_NORMALIZED_SHA256,
    firebaseOk: normalizedText(firebaseBytes) === EXPECTED_FIREBASE_EXAMPLE
  };
}

export async function inspectFirebaseConfigLock(root = ROOT) {
  try {
    const bytes = await readFile(path.join(root, FIREBASE_CONFIG_RELATIVE_PATH));
    const source = normalizedText(bytes);
    const match = source?.match(FIREBASE_CONFIG_SOURCE);
    if (!match || !FIREBASE_API_KEY.test(match[1]) ||
        match[2] !== EXPECTED_FIREBASE_CONFIG.authDomain ||
        match[3] !== EXPECTED_FIREBASE_CONFIG.projectId ||
        match[4] !== EXPECTED_FIREBASE_CONFIG.storageBucket ||
        match[5] !== EXPECTED_FIREBASE_CONFIG.messagingSenderId ||
        match[6] !== EXPECTED_FIREBASE_CONFIG.appId ||
        normalizedTextSha256(bytes) !== FIREBASE_CONFIG_NORMALIZED_SHA256) {
      return { ok: false, count: 1 };
    }
    return { ok: true, count: 1 };
  } catch {
    return { ok: false, count: 1 };
  }
}

export async function inspectAssetLocks(root = ROOT) {
  let violations = 0;
  for (const [relativePath, expectedHash] of REVIEWED_BINARY_ASSETS) {
    try {
      const bytes = await readFile(path.join(root, ...relativePath.split("/")));
      const actualHash = createHash("sha256").update(bytes).digest("hex").toUpperCase();
      if (actualHash !== expectedHash) violations += 1;
    } catch {
      violations += 1;
    }
  }
  return violations === 0
    ? { ok: true, count: REVIEWED_BINARY_ASSETS.size }
    : { ok: false, count: violations };
}

export async function inspectRepositoryIgnore(root = ROOT) {
  try {
    const ignoreBytes = await readFile(path.join(root, ".gitignore"));
    return normalizedText(ignoreBytes) === EXPECTED_ROOT_GITIGNORE;
  } catch {
    return false;
  }
}

function isForbiddenCandidatePath(value) {
  const candidate = normalizedPath(value);
  const segments = candidate.split("/");
  if (
    candidate === "" ||
    candidate.startsWith("/") ||
    /^[a-z]:/i.test(candidate) ||
    segments.some((segment) => segment === "" || segment === "." || segment === "..")
  ) return true;
  if (!new Set([".gitignore", ".gitattributes", ".firebaserc.example"]).has(candidate) && segments.some((segment) => segment.startsWith("."))) {
    return true;
  }
  const root = segments[0].toLowerCase();
  return FORBIDDEN_CANDIDATE_ROOTS.has(root) ||
    segments.some((segment) => segment.toLowerCase() === "__private__");
}

export function parseNulList(value) {
  const text = Buffer.isBuffer(value) ? value.toString("utf8") : String(value ?? "");
  return text.split("\0").filter(Boolean).map(normalizedPath);
}

export function classifyCandidatePaths(candidatePaths, trackedPaths) {
  const tracked = new Set(trackedPaths.map(normalizedPath));
  let trackedCount = 0;
  let allowedUntrackedCount = 0;
  let unexpectedUntrackedCount = 0;
  let forbiddenCandidateCount = 0;
  let unreviewedCandidateCount = 0;
  let unsupportedCandidateCount = 0;

  for (const rawPath of candidatePaths) {
    const candidate = normalizedPath(rawPath);
    if (isForbiddenCandidatePath(candidate)) forbiddenCandidateCount += 1;
    if (!REVIEWED_CANDIDATE_MANIFEST.has(candidate)) unreviewedCandidateCount += 1;
    if (!isSupportedCandidate(candidate)) unsupportedCandidateCount += 1;
    if (tracked.has(candidate)) trackedCount += 1;
    else if (ALLOWED_UNTRACKED.has(candidate)) allowedUntrackedCount += 1;
    else unexpectedUntrackedCount += 1;
  }

  return {
    candidateCount: candidatePaths.length,
    trackedCount,
    allowedUntrackedCount,
    unexpectedUntrackedCount,
    forbiddenCandidateCount,
    unreviewedCandidateCount,
    unsupportedCandidateCount
  };
}

export function getGateNames() {
  return [...GATE_NAMES];
}

function runProcess(command, argumentsList, options = {}) {
  return spawnSync(command, argumentsList, {
    cwd: ROOT,
    encoding: null,
    maxBuffer: 64 * 1024 * 1024,
    windowsHide: true,
    ...options
  });
}

function gitListAt(root, argumentsList) {
  const result = runProcess("git", argumentsList, { cwd: root });
  if (result.status !== 0 || result.error) throw new Error("git-list-failed");
  return parseNulList(result.stdout);
}

function gitList(argumentsList) {
  return gitListAt(ROOT, argumentsList);
}

function candidateBoundaryResult(candidatePaths, trackedPaths) {
  const counts = classifyCandidatePaths(candidatePaths, trackedPaths);
  const tracked = new Set(trackedPaths.map(normalizedPath));
  const violations = candidatePaths.reduce((count, rawPath) => {
    const candidate = normalizedPath(rawPath);
    const unexpected = !tracked.has(candidate) && !ALLOWED_UNTRACKED.has(candidate);
    const violates = unexpected ||
      isForbiddenCandidatePath(candidate) ||
      !REVIEWED_CANDIDATE_MANIFEST.has(candidate) ||
      !isSupportedCandidate(candidate);
    return count + Number(violates);
  }, 0);
  return {
    ok: violations === 0,
    count: violations === 0 ? counts.candidateCount : violations,
    ...counts
  };
}

export function inspectCandidateBoundary(root = ROOT) {
  return candidateBoundaryResult(
    gitListAt(root, ["ls-files", "-co", "--exclude-standard", "-z"]),
    gitListAt(root, ["ls-files", "-z"])
  );
}

function isAutomaticallyJekyllHidden(relativePath) {
  const candidate = normalizedPath(relativePath);
  return candidate === "_config.yml" || candidate.split("/").some((segment) =>
    segment.startsWith(".") || segment.startsWith("_")
  );
}

export function parseJekyllPublicationConfig(value) {
  const text = normalizedText(value);
  if (text === null) return null;
  let section = null;
  let sawIncludes = false;
  let sawExclusions = false;
  const includes = [];
  const exclusions = [];
  for (const line of text.split("\n")) {
    if (line === "" || line.startsWith("#")) continue;
    if (line === "include:") {
      if (sawIncludes) return null;
      sawIncludes = true;
      section = includes;
      continue;
    }
    if (line === "exclude:") {
      if (sawExclusions) return null;
      sawExclusions = true;
      section = exclusions;
      continue;
    }
    const match = line.match(/^  - (\.?[A-Za-z0-9][A-Za-z0-9._/-]*)$/);
    if (!section || !match) return null;
    const entry = normalizedPath(match[1]);
    if (
      entry.endsWith("/") ||
      isForbiddenCandidatePath(entry) ||
      section.includes(entry)
    ) return null;
    section.push(entry);
  }
  return sawIncludes && sawExclusions
    ? { includes, exclusions }
    : null;
}

export function parseJekyllExcludes(value) {
  return parseJekyllPublicationConfig(value)?.exclusions ?? null;
}

function matchesConfiguredPath(relativePath, configuredPaths) {
  const candidate = normalizedPath(relativePath);
  return configuredPaths.some((configuredPath) =>
    candidate === configuredPath || candidate.startsWith(configuredPath)
  );
}

export function pagesPublicationBoundaryResult(candidatePaths, publication) {
  if (
    !publication ||
    !Array.isArray(publication.includes) ||
    !Array.isArray(publication.exclusions)
  ) return { ok: false, count: 1 };
  const { includes, exclusions } = publication;
  const runtime = new Set(EXPECTED_PUBLIC_MANIFEST);
  let violations = Number(
    JSON.stringify(includes) !== JSON.stringify([FIREBASE_CONFIG_RELATIVE_PATH])
  );
  for (const rawPath of candidatePaths) {
    const candidate = normalizedPath(rawPath);
    const hidden = isAutomaticallyJekyllHidden(candidate);
    const included = matchesConfiguredPath(candidate, includes);
    const excluded = matchesConfiguredPath(candidate, exclusions);
    const published = included || (!hidden && !excluded);
    if (runtime.has(candidate)) {
      violations += Number(!published);
    } else {
      violations += Number(published);
    }
  }
  return violations === 0
    ? { ok: true, count: candidatePaths.length }
    : { ok: false, count: violations };
}

export async function inspectPagesPublicationBoundary(root = ROOT) {
  const candidates = gitListAt(root, ["ls-files", "-co", "--exclude-standard", "-z"]);
  try {
    const config = await readFile(path.join(root, "_config.yml"));
    return pagesPublicationBoundaryResult(candidates, parseJekyllPublicationConfig(config));
  } catch {
    return { ok: false, count: 1 };
  }
}

function staticModuleSpecifiers(source) {
  const specifiers = [];
  const pattern = /^\s*(?:import\s+(?:(?:[\s\S]*?)\s+from\s+)?|export\s+(?:[\s\S]*?)\s+from\s+)["']([^"']+)["']/gm;
  for (const match of source.matchAll(pattern)) specifiers.push(match[1]);
  return specifiers;
}

function resolveRelativeModulePath(importer, specifier) {
  if (typeof specifier !== "string" || !specifier.startsWith(".")) return null;
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(importer), specifier));
  return resolved.startsWith("src/") && resolved.endsWith(".js") ? resolved : null;
}

export async function inspectRuntimeImportBoundary(root = ROOT) {
  const runtime = new Set(EXPECTED_PUBLIC_MANIFEST);
  const pending = ["src/app.js", "src/student.js", "src/classroom.js"];
  const inspected = new Set();
  let violations = Number(!runtime.has(FIREBASE_CONFIG_RELATIVE_PATH));
  try {
    await readFile(path.join(root, FIREBASE_CONFIG_RELATIVE_PATH));
  } catch {
    violations += 1;
  }

  while (pending.length > 0) {
    const importer = pending.pop();
    if (inspected.has(importer)) continue;
    inspected.add(importer);

    let source;
    try {
      source = await readFile(path.join(root, ...importer.split("/")), "utf8");
    } catch {
      violations += 1;
      continue;
    }

    for (const specifier of staticModuleSpecifiers(source)) {
      const imported = resolveRelativeModulePath(importer, specifier);
      if (!imported || !runtime.has(imported)) {
        violations += 1;
        continue;
      }
      pending.push(imported);
    }
  }

  return violations === 0
    ? { ok: true, count: inspected.size }
    : { ok: false, count: violations };
}

function isTextCandidate(relativePath) {
  const basename = path.posix.basename(relativePath);
  return basename === ".gitignore" || basename === ".gitattributes" || basename === ".firebaserc.example" ||
    basename === "README" ||
    TEXT_EXTENSIONS.has(path.posix.extname(relativePath));
}

function isSupportedCandidate(relativePath) {
  return isTextCandidate(relativePath) || REVIEWED_BINARY_ASSETS.has(relativePath);
}

async function readCandidate(root, relativePath) {
  return readFile(path.join(root, ...relativePath.split("/")), "utf8");
}

async function createContext(root) {
  const candidates = gitListAt(root, ["ls-files", "-co", "--exclude-standard", "-z"]);
  const tracked = gitListAt(root, ["ls-files", "-z"]);
  const reviewedCandidates = candidates.filter((candidate) =>
    REVIEWED_CANDIDATE_MANIFEST.has(candidate) &&
    !isForbiddenCandidatePath(candidate) &&
    isSupportedCandidate(candidate)
  );
  const textPaths = reviewedCandidates.filter(isTextCandidate);
  const trackedTextPaths = tracked.filter(isTextCandidate);
  const textEntries = await Promise.all(textPaths.map(async (relativePath) => ({
    relativePath,
    text: await readCandidate(root, relativePath)
  })));
  const trackedTextEntries = await Promise.all(trackedTextPaths.map(async (relativePath) => ({
    relativePath,
    text: await readCandidate(root, relativePath)
  })));
  return { root, candidates, tracked, reviewedCandidates, textEntries, trackedTextEntries };
}

function passCount(count) {
  return { ok: true, count };
}

function resultFromViolations(checkedCount, violations) {
  return violations === 0
    ? passCount(checkedCount)
    : { ok: false, count: violations };
}

// The one staff address Kenny publishes on purpose on the public ECTV pages.
// Removing it before the scan keeps every OTHER school address a violation,
// so this narrows the gate by exactly one approved value rather than disabling it.
// Assembled at runtime so this scanner does not trip its own email pattern.
const APPROVED_PUBLIC_CONTACT_EMAIL = ["macekkw", "@", "svsd", ".", "net"].join("");
const APPROVED_PUBLIC_CONTACT_PAGES = new Set(["ectv.html", "ectv-imovie.html"]);

export function countCredentialViolations(
  text,
  { allowPublicFirebaseKey = false, allowPublicContactEmail = false } = {}
) {
  const scanned = allowPublicContactEmail
    ? text.replaceAll(APPROVED_PUBLIC_CONTACT_EMAIL, "")
    : text;
  const apiKeyPattern = /\bAIza[0-9A-Za-z_-]{30,}\b/;
  const patterns = [
    /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
    /\bAKIA[0-9A-Z]{16}\b/,
    apiKeyPattern,
    /\bgh[pousr]_[0-9A-Za-z]{20,}\b/,
    /\bxox[baprs]-[0-9A-Za-z-]{20,}\b/,
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.(?:edu|school|k12\.[A-Z]{2}|net)\b/i
  ];
  return patterns.reduce((count, pattern) => {
    if (allowPublicFirebaseKey && pattern === apiKeyPattern) return count;
    return count + Number(pattern.test(scanned));
  }, 0);
}

export function countLocalPathViolations(text) {
  const slash = "[\\\\/]";
  const dotCodex = ["\\.", "codex"].join("");
  const unixUsers = ["/", "Users", "/"].join("");
  const unixHome = ["/", "home", "/"].join("");
  const tildeHome = ["~", "/"].join("");
  const dollarHome = ["\\$", "(?:\\{)?", "HOME", "(?:\\})?"].join("");
  const userProfile = [
    "(?:%", "USERPROFILE", "%|\\$", "(?:env:)?", "USERPROFILE", "|\\$\\{", "USERPROFILE", "\\})"
  ].join("");
  const homeDrive = ["HOME", "DRIVE"].join("");
  const homePath = ["HOME", "PATH"].join("");
  const homeDrivePath = [
    "(?:%", homeDrive, "%%", homePath, "%|",
    "\\$(?:env:)?", homeDrive, "\\$(?:env:)?", homePath, "|",
    "\\$\\{", homeDrive, "\\}\\$\\{", homePath, "\\})"
  ].join("");
  const patterns = [
    new RegExp(`(?:^|[\\s(\"'\\x60=])[A-Za-z]:${slash}[^\\s<>\"']+`, "i"),
    /(?:^|[\s("'`=])\\\\(?:\?\\(?:UNC\\)?|\.\\)?[a-z0-9._:-]+[\\/][^\s<>"']+/i,
    /file:(?:\/\/\/[A-Za-z]:[\\/]|\/\/[^/\s]+\/)[^\s<>"']+/i,
    new RegExp(`(?:^|${slash})${dotCodex}(?:${slash}|$)`, "im"),
    new RegExp(`${unixUsers}[^/\\s]+(?:/[^\\s<>\"']*)?`),
    new RegExp(`${unixHome}[^/\\s]+(?:/[^\\s<>\"']*)?`),
    new RegExp(`(?:^|[\\s(\"'\\x60])${tildeHome}[^\\s<>\"']*`),
    new RegExp(`${dollarHome}(?:${slash}|\\b)`),
    new RegExp(`${userProfile}(?:${slash}|\\b)`, "i"),
    new RegExp(`${homeDrivePath}(?:${slash}|\\b)`, "i")
  ];
  return String(text).split(/\r?\n/).reduce(
    (count, line) => count + Number(patterns.some((pattern) => pattern.test(line))),
    0
  );
}

export async function inspectLocalPaths(root = ROOT) {
  const tracked = gitListAt(root, ["ls-files", "-z"]);
  const textPaths = tracked.filter(isTextCandidate);
  let violations = 0;
  for (const relativePath of textPaths) {
    violations += countLocalPathViolations(await readCandidate(root, relativePath));
  }
  return resultFromViolations(textPaths.length, violations);
}

export function countUnsafeRuntimeLinks(text) {
  const links = text.match(/https?:\/\/[^\s"'`<>)]+/gi) ?? [];
  const reviewedStudentLinks = new Set([
    "https://images.nasa.gov/details/as11-40-5878",
    "https://www.canva.com/help/using-magic-edit/",
    "https://www.magicschool.ai/blog-posts/new-magicstudent-experience",
    "https://www.loc.gov/item/00652085/",
    "https://quickdraw.withgoogle.com/",
    "https://percycodesios.github.io/CIRC-HQ/",
    "https://percycodesios.github.io/CyberGrader.io/game/mynecraft.html",
    "https://learn.chompshop.com/learn-chompsaw",
    "https://kidwind.org/performance-calculator/",
    "https://www.tinkercad.com/joinclass",
    "https://makeymakey.com/blogs/how-to-instructions/makey-makey-operation-guide-by-josh-burker",
    "https://www.youtube.com/watch?v=YoqiYSvwCs0",
    "https://www.youtube-nocookie.com/embed/YoqiYSvwCs0",
    "https://www.youtube.com/watch?v=eJC75rducTo",
    "https://www.youtube-nocookie.com/embed/eJC75rducTo",
    "https://www.youtube.com/watch?v=rZV1inYSCbY",
    "https://www.youtube-nocookie.com/embed/rZV1inYSCbY",
    "https://www.youtube.com/watch?v=-CeLBsqU6qw",
    "https://www.youtube-nocookie.com/embed/-CeLBsqU6qw",
    "https://www.beepbox.co/",
    "https://suno.com/",
    "https://www.aijinglemaker.com/",
    "https://resources.svsd.net/",
    "https://www.canva.com/features/add-music-to-video/",
    // Exact dependencies already used by the reviewed public theme and ECTV page.
    // Other URLs on these hosts remain rejected.
    "https://fonts.googleapis.com/",
    "https://fonts.gstatic.com/",
    "https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito+Sans:opsz,wght@6..12,400;6..12,600;6..12,700;6..12,800&display=swap",
    "https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Nunito+Sans:opsz,wght@6..12,600;6..12,800&display=swap",
    "https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js",
    "https://moodle.svsd.net/course/view.php?id=13811",
    "https://forecast.weather.gov/MapClick.php?FcstType=text&lat=40.7112&lg=english&lon=-80.1072",
    "https://forecast.weather.gov/MapClick.php?FcstType=graphical&lat=40.7112&lg=english&lon=-80.1072&unit=0",
    "https://radar.weather.gov/station/KPBZ/standard",
    "https://support.apple.com/en-us/102242",
    "https://support.apple.com/en-us/102353",
    "https://support.apple.com/en-us/102371",
    "https://www.cisco.com/site/us/en/learn/topics/small-business/network-switch-vs-router.html",
    "https://www.trendnet.com/support/faqs/?ToDo=view&catId=967&questId=399",
    "https://www.truecable.com/blogs/cable-academy/t568a-vs-t568b"
  ]);
  let unsafe = 0;
  for (const link of links) {
    let parsed;
    try {
      parsed = new URL(link);
    } catch {
      unsafe += 1;
      continue;
    }
    const allowedHttp = parsed.href === "http://www.w3.org/2000/svg" ||
      parsed.hostname === "127.0.0.1";
    const allowedHttpsHosts = new Set([
      "api.open-meteo.com",
      "circ-hq.invalid",
      "open-meteo.com",
      "www.gstatic.com"
    ]);
    if (parsed.protocol === "http:" && !allowedHttp) unsafe += 1;
    else if (parsed.protocol === "https:" && !allowedHttpsHosts.has(parsed.hostname) && !reviewedStudentLinks.has(parsed.href)) unsafe += 1;
    else if (parsed.protocol !== "http:" && parsed.protocol !== "https:") unsafe += 1;
  }
  return unsafe;
}

function isPublicRuntimePath(relativePath) {
  return relativePath === "app.css" ||
    relativePath === "real-or-fake.html" ||
    relativePath === "real-or-fake.css" ||
    relativePath === "wright-flyer.html" ||
    relativePath === "wright-flyer.css" ||
    relativePath === "operation.html" ||
    relativePath === "student.css" ||
    relativePath === "resources.html" ||
    relativePath === "arcade.html" ||
    relativePath === "ectv-live.html" ||
    relativePath === "ectv-scripts.html" ||
    relativePath === "ectv-scripts.css" ||
    relativePath === "theme.css" ||
    relativePath === "circ-brand.css" ||
    relativePath === "walkthrough.html" ||
    relativePath === "fid.css" ||
    relativePath === "fid.html" ||
    relativePath === "student.html" ||
    relativePath === "classroom.html" ||
    relativePath === "classroom-guide.html" ||
    relativePath === "classroom.css" ||
    relativePath === "classroom-start.css" ||
    (relativePath.startsWith("assets/playbook/") && relativePath.endsWith(".svg")) ||
    relativePath === "index.html" ||
    relativePath === "lessons.html" ||
    relativePath === "lessons.css" ||
    relativePath === "mission-control.html" ||
    (relativePath.startsWith("assets/icons/") && relativePath.endsWith(".svg")) ||
    (relativePath.startsWith("src/") && relativePath.endsWith(".js"));
}

async function candidateBoundaryGate(context) {
  const result = candidateBoundaryResult(context.candidates, context.tracked);
  const ignoreEntry = context.textEntries.find((entry) => entry.relativePath === ".gitignore");
  const ignoreViolation = Number(
    !ignoreEntry || normalizedText(ignoreEntry.text) !== EXPECTED_ROOT_GITIGNORE
  );
  if (result.ok && ignoreViolation === 0) return { ok: true, count: result.count };
  return {
    ok: false,
    count: (result.ok ? 0 : result.count) + ignoreViolation
  };
}

async function pagesBoundaryGate(context) {
  try {
    const config = await readFile(path.join(context.root, "_config.yml"));
    return pagesPublicationBoundaryResult(
      context.candidates,
      parseJekyllPublicationConfig(config)
    );
  } catch {
    return { ok: false, count: 1 };
  }
}

async function runtimeImportBoundaryGate(context) {
  return inspectRuntimeImportBoundary(context.root);
}

async function entrypointIdentityGate(context) {
  const [indexBytes, mirrorBytes] = await Promise.all([
    readFile(path.join(context.root, "index.html")),
    readFile(path.join(context.root, "mission-control.html"))
  ]);
  return resultFromViolations(2, Number(!indexBytes.equals(mirrorBytes)));
}

async function legacyLockGate(context) {
  const locks = await inspectReleaseLocks(context.root);
  return resultFromViolations(1, Number(!locks.legacyOk));
}

async function assetLockGate(context) {
  return inspectAssetLocks(context.root);
}

async function firebasePlaceholdersGate(context) {
  const [locks, configLock] = await Promise.all([
    inspectReleaseLocks(context.root),
    inspectFirebaseConfigLock(context.root)
  ]);
  return resultFromViolations(2, Number(!locks.firebaseOk) + Number(!configLock.ok));
}

async function typographyGate(context) {
  const forbidden = new RegExp(`[${String.fromCodePoint(0x2013)}${String.fromCodePoint(0x2014)}]`, "u");
  const violations = context.textEntries.reduce(
    (count, entry) => count + Number(forbidden.test(entry.text)),
    0
  );
  return resultFromViolations(context.textEntries.length, violations);
}

async function credentialGate(context) {
  let violations = 0;
  const configLock = await inspectFirebaseConfigLock(context.root);
  for (const entry of context.textEntries) {
    violations += countCredentialViolations(entry.text, {
      allowPublicFirebaseKey: configLock.ok && entry.relativePath === FIREBASE_CONFIG_RELATIVE_PATH,
      allowPublicContactEmail: APPROVED_PUBLIC_CONTACT_PAGES.has(entry.relativePath)
    });
  }
  return resultFromViolations(context.textEntries.length, violations);
}

async function localPathGate(context) {
  let violations = 0;
  for (const entry of context.trackedTextEntries) {
    violations += countLocalPathViolations(entry.text);
  }
  return resultFromViolations(context.trackedTextEntries.length, violations);
}

async function privacySentinelGate(context) {
  let tokensChecked = 0;
  let violations = 0;
  for (const entry of context.textEntries) {
    if (entry.relativePath === "classroom-legacy.html") continue;
    for (const token of entry.text.toLowerCase().match(/[a-z]+/g) ?? []) {
      tokensChecked += 1;
      const digest = createHash("sha256").update(token).digest("hex");
      if (PRIVATE_TOKEN_HASHES.has(digest)) violations += 1;
    }
  }
  return resultFromViolations(tokensChecked, violations);
}

export function countPublicRuntimePolicyViolations(text) {
  // The reviewed classroom MYnecraft URL is a retained compatibility route,
  // not a link to the legacy grading application. Permit that exact URL only.
  const policyText = String(text).replace(/https:\/\/percycodesios\.github\.io\/CyberGrader\.io\/game\/mynecraft\.html(?=$|[\s"'`<>)])/g, "");
  const policyPatterns = [
    /CyberGrader/i,
    /\b(?:classCode|joinCode|studentAlias|studentAccount|studentRoster)\b/i,
    /\b(?:students|studentAccounts|classCodes)\s*\//i,
    /district[^\n]{0,40}(?:logo|mark)|(?:logo|mark)[^\n]{0,40}district/i
  ];
  return policyPatterns.reduce((count, pattern) => count + Number(pattern.test(policyText)), 0) + countUnsafeRuntimeLinks(String(text));
}

async function publicRuntimePolicyGate(context) {
  let violations = 0;
  let checked = 0;
  for (const entry of context.textEntries) {
    if (!isPublicRuntimePath(entry.relativePath)) continue;
    checked += 1;
    violations += countPublicRuntimePolicyViolations(entry.text);
  }
  return resultFromViolations(checked, violations);
}

async function domSinkGate(context) {
  const patterns = [
    /\.innerHTML\s*=/,
    /\.outerHTML\s*=/,
    /\binsertAdjacentHTML\s*\(/,
    /\bdocument\.write\s*\(/,
    /\bcreateContextualFragment\s*\(/
  ];
  let checked = 0;
  let violations = 0;
  for (const entry of context.textEntries) {
    if (!entry.relativePath.startsWith("src/") || !entry.relativePath.endsWith(".js")) continue;
    checked += 1;
    for (const pattern of patterns) violations += Number(pattern.test(entry.text));
  }
  return resultFromViolations(checked, violations);
}

async function serverAllowlistGate() {
  const actual = getPublicStaticManifest();
  const violations = Number(JSON.stringify(actual) !== JSON.stringify(EXPECTED_PUBLIC_MANIFEST));
  return resultFromViolations(actual.length, violations);
}

async function javascriptSyntaxGate(context) {
  const scripts = context.reviewedCandidates.filter((candidate) => /\.(?:js|mjs)$/i.test(candidate));
  let violations = 0;
  for (const relativePath of scripts) {
    const result = runProcess(process.execPath, ["--check", relativePath], { cwd: context.root });
    if (result.status !== 0 || result.error) violations += 1;
  }
  return resultFromViolations(scripts.length, violations);
}

async function nodeTestsGate(context) {
  const tests = context.reviewedCandidates.filter(
    (candidate) => candidate.startsWith("tests/") && candidate.endsWith(".test.mjs")
  );
  if (tests.length === 0) return passCount(0);
  const result = runProcess(process.execPath, ["--test", ...tests], { cwd: context.root });
  return resultFromViolations(tests.length, Number(result.status !== 0 || Boolean(result.error)));
}

const GATES = Object.freeze([
  ["candidate-boundary", candidateBoundaryGate],
  ["pages-boundary", pagesBoundaryGate],
  ["runtime-import-boundary", runtimeImportBoundaryGate],
  ["entrypoint-identity", entrypointIdentityGate],
  ["legacy-lock", legacyLockGate],
  ["asset-lock", assetLockGate],
  ["firebase-placeholders", firebasePlaceholdersGate],
  ["typography-scan", typographyGate],
  ["credential-scan", credentialGate],
  ["local-path-scan", localPathGate],
  ["privacy-sentinel-scan", privacySentinelGate],
  ["public-runtime-policy", publicRuntimePolicyGate],
  ["dom-sink-scan", domSinkGate],
  ["server-allowlist", serverAllowlistGate],
  ["javascript-syntax", javascriptSyntaxGate],
  ["node-tests", nodeTestsGate]
]);

export async function runPublicVerification(root = ROOT) {
  const resolvedRoot = path.resolve(root);
  const results = new Map();
  let testContext;
  try {
    testContext = await createContext(resolvedRoot);
  } catch {
    for (const name of GATE_NAMES) process.stdout.write(`FAIL ${name} count=1\n`);
    return false;
  }

  async function runGate(name, gate, context) {
    let result;
    try {
      result = await gate(context);
    } catch {
      result = { ok: false, count: 1 };
    }
    results.set(name, result);
  }

  await runGate("node-tests", nodeTestsGate, testContext);

  let syntaxContext;
  try {
    syntaxContext = await createContext(resolvedRoot);
    await runGate("javascript-syntax", javascriptSyntaxGate, syntaxContext);
  } catch {
    results.set("javascript-syntax", { ok: false, count: 1 });
  }

  let finalContext;
  try {
    finalContext = await createContext(resolvedRoot);
    for (const [name, gate] of GATES) {
      if (name === "node-tests" || name === "javascript-syntax") continue;
      await runGate(name, gate, finalContext);
    }
  } catch {
    for (const [name] of GATES) {
      if (!results.has(name)) results.set(name, { ok: false, count: 1 });
    }
  }

  let passed = true;
  for (const name of GATE_NAMES) {
    const result = results.get(name) ?? { ok: false, count: 1 };
    const status = result.ok ? "PASS" : "FAIL";
    const count = Number.isSafeInteger(result.count) && result.count >= 0 ? result.count : 1;
    process.stdout.write(`${status} ${name} count=${count}\n`);
    if (!result.ok) passed = false;
  }
  return passed;
}

const executedDirectly = process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (executedDirectly) {
  const passed = await runPublicVerification();
  if (!passed) process.exitCode = 1;
}
