import { classroomEntryIntent, renderClassroomStart } from './classroom-start.js';
import { boundRoomForLesson, readRoomPlace, saveRoomPlace, withRoomContext } from './model/classroom-resume.js';
import { CLASSROOM_INTRO, TANK_INTRO, basketVisit, classroomSelection, classroomPath,
  classroomPlaybookPath, classroomLessonPath, classroomStartPath, classroomTiming, classroomPost, classroomTeachingVisual, classroomClassGallery, CLASS_SCREEN_VISUAL } from './model/classroom-lessons.js';
import { buildStudentLink, KIDWIND_BINDER } from './model/playbooks.js';
import { browserPictureUrl, stepVisualsFor, finishedVisualFor } from './model/step-visuals.js';
import { paperStepVisuals } from './model/paper-step-visuals.js';
import { boardChallenge, tableCheckpoints } from './model/table-projects.js';

// Insert all lesson content as text nodes, never HTML.
function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    if (key === 'className') node.className = value;
    else if (key === 'value') node.value = value;
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children.flat(Infinity)) if (child != null && child !== false) node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  return node;
}
const list = values => h('ul', {}, values.map(value => h('li', {}, value)));
const p = (text, cls) => h('p', {className:cls}, text);
const title = text => h('h2', {}, text);
const smallTitle = text => h('h3', {}, text);
const details = (summary, ...content) => h('details', {className:'help'}, h('summary', {}, summary), content);
const card = (...children) => h('section', {className:'card'}, children);
const link = (text, href, attrs = {}) => h('a', {href, ...attrs}, text);
const button = (text, id, cls) => h('button', {type:'button', id, className:cls}, text);
const root = document.querySelector('#lesson');
const teacher = document.body.dataset.view === 'teacher';
const localPreview = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
let selection = classroomSelection(location.search), currentStep = 0, timerId = null, remaining = 0, deadline = 0, running = false, hubTimerId = null;

function resources(lesson, items = lesson.resources) {
  return items.filter(item=>teacher || !item.teacherOnly).map(item=>h('a',{className:'resource-link',href:item.url,target:'_blank',rel:'noopener'},item.label,h('small',{},item.description ?? '')));
}
function outline(lesson, expanded = false) {
  const pictures = stepVisualsFor(lesson);
  return h('ol', {className:'outline'}, lesson.steps.map((item, index) => h('li', {},
    h('strong', {}, `${item.label} · ${item.minutes} min`),
    expanded ? [pictures[index], pictures[index]?.reference].filter(Boolean).map(visual =>
      h('figure', {className:'paper-step-figure'},
        h('img', {src:browserPictureUrl(visual), alt:visual.alt, loading:'lazy'}),
        h('figcaption', {}, visual.caption))) : actionFigure(pictures[index], 'outline-step-figure'),
    list(item.directions))));
}
function gradeOptions(selected) {
  return [5,6].map(grade=>h('option',{value:grade,selected:grade===selected},`Grade ${grade} · CIRC`));
}
function lessonOptions(lessons, selected = null) {
  if (!lessons[0]?.playbook) {
    return lessons.map(item=>h('option',{value:item.visit,selected:selected===item.visit},`${item.visit}. ${item.title}`));
  }
  const units = new Map();
  for (const lesson of lessons) {
    if (!units.has(lesson.unit)) units.set(lesson.unit, []);
    units.get(lesson.unit).push(h('option', {value:lesson.meeting,selected:selected===lesson.meeting},
      `${lesson.playbook.toUpperCase()}${lesson.meeting} · ${lesson.title}`));
  }
  return [...units.entries()].map(([unit, options])=>h('optgroup',{label:unit},options));
}
function yearEntry(intent) {
  renderClassroomStart({root,h,teacher,intent});
}
function chooser() {
  const annual=Boolean(selection.playbook);
  const flex=annual&&selection.lesson.kind==='flex'&&selection.lesson.choices?.length>1;
  return h('form',{className:'chooser','aria-label':'Choose class lesson'},
    h('label',{},'GRADE',h('select',{id:'grade'},gradeOptions(selection.grade))),
    h('label',{className:'visit-label'},annual?`${selection.playbookName.toUpperCase()} LESSON`:'CLASS VISIT',h('select',{id:'visit'},lessonOptions(selection.lessons,selection.visit))),
    flex?h('label',{},'LESSON CHOICE',h('select',{id:'flex-choice'},selection.lesson.choices.map(choice=>
      h('option',{value:choice.id,selected:choice.id===(selection.option??'catch-up')},`${choice.label}: ${choice.title}`)))):null,
    button(`Print ${teacher?'guide':'directions'}`,'print'),
    !annual&&selection.grade===6&&selection.visit!==basketVisit?link('Open Basket Build',classroomPath(6,basketVisit,teacher)):null);
}
function route() {
  const annual=Boolean(selection.playbook);
  const node=details(annual?`All ${selection.playbookName} lessons`:'Next class visits · flexible winter route',
    p(annual?'Your teacher chooses which lesson to open. Use the last buffer lesson only when your class has time.':
      `${selection.lessons.length} visits for the coming months. Repeat a visit when a class needs more time. Your teacher chooses the next visit.`,'muted'),
    h('ol',{className:'route'},selection.lessons.map(item=>h('li',{},link(item.title,classroomLessonPath(item,teacher)),h('span',{},item.goal)))));
  node.classList.add('screen-only');return node;
}
function render() {
  stopTimer();selection=classroomSelection(location.search);
  const params = new URLSearchParams(location.search);
  if (params.has('hub')) { renderProjectHub(params.get('hub'), params.get('grade')); return; }
  if (!teacher && params.get('project') === 'tic-tac-toe') { renderTable(); return; }
  const annual=Boolean(selection.playbook);
  document.querySelector('.brand').href=buildStudentLink({playbook:selection.playbook},'classroom.html');
  const entry = classroomEntryIntent(location.search,location.hash);
  if (entry?.target) { location.replace(entry.target); return; }
  if (entry) { yearEntry(entry); return; }
  const lesson=selection.lesson, room=boundRoomForLesson(lesson), requested=Number(new URLSearchParams(location.hash.slice(1)).get('step')??(room?readRoomPlace(room).step:1));
  if (!teacher && params.get('table') === '1') { renderTable(lesson); return; }
  currentStep=Number.isInteger(requested)&&requested>=1&&requested<=lesson.steps.length?requested-1:0;
  document.title=`CIRC HQ | ${teacher?'Teacher guide: ':''}${lesson.title}`;
  document.querySelector('#guide-link').href=room?withRoomContext(classroomLessonPath(lesson,!teacher)+'#step='+(currentStep+1)):classroomLessonPath(lesson,!teacher);
  root.replaceChildren(h('section',{className:'intro'},
    h('div',{className:'badges'},h('span',{className:'badge'},`Grade ${lesson.grade}`),h('span',{className:'badge teal'},`${annual?`${selection.playbookName} · ${lesson.playbook.toUpperCase()}${lesson.meeting}`:`Visit ${lesson.visit}`} · ${lesson.minutes} minutes`)),
    p(teacher?'Ready to teach':'Learn together','eyebrow'),h('h1',{},lesson.title),
    h('nav',{className:'table-quick-links screen-only','aria-label':'Lesson navigation'},
      link('Change grade or class',classroomStartPath(lesson,teacher)),link('Open table view',tablePath(lesson)),
      link('Papers & Project #2',hubPath('project2',lesson.grade))),lessonGoal(lesson)),
    teacher?teacherView(lesson):studentView(lesson),
    details(teacher?'More teaching options · browse any lesson or print':'More options · browse lessons or print',chooser(),route()));
  document.querySelector('#grade').addEventListener('change',event=>navigate(Number(event.target.value),annual?selection.visit:undefined,selection.option));
  document.querySelector('#visit').addEventListener('change',event=>navigate(selection.grade,Number(event.target.value)));
  document.querySelector('#flex-choice')?.addEventListener('change',event=>navigate(selection.grade,selection.visit,event.target.value));
  document.querySelector('.chooser').addEventListener('submit',event=>event.preventDefault());
  document.querySelector('#print').addEventListener('click', async () => {
    const images = [...root.querySelectorAll('img')];
    images.forEach(image => { image.loading = 'eager'; });
    await Promise.allSettled(images.map(image => image.decode()));
    window.print();
  });
  if(teacher){
    document.querySelector('#copy-post').addEventListener('click',()=>copyText(document.querySelector('#post-text').value,'Post copied. Choose the correct existing CIRC post/channel in Teams before using it.'));
    document.querySelector('#copy-link').addEventListener('click',()=>copyText(new URL(classroomLessonPath(lesson),location.href).href,'Student lesson link copied.'));
  }
  renderStep();
}
function boardPath() {
  return 'classroom.html?project=tic-tac-toe';
}

function hubPath(tab = 'project2', grade = 6, asTeacher = teacher) {
  const safeGrade = grade === 5 ? 5 : 6;
  const safeTab = ['project2', 'powerpoint', 'essay', 'presentation'].includes(tab) ? tab : 'project2';
  return `${asTeacher ? 'classroom-guide.html' : 'classroom.html'}?hub=${safeTab}&grade=${safeGrade}`;
}

function projectHubPromo(lesson, extraClass = '') {
  const grade = lesson.grade === 5 ? 5 : 6;
  return h('section', {className:`card hub-promo screen-only${extraClass ? ' '+extraClass : ''}`, 'aria-label':'Project 2 run and easy papers'},
    p(teacher ? 'Teacher walkthrough & 1-page papers' : 'Finished Project 1? Need an easy paper?', 'eyebrow'),
    title('Project #2 Run & Easy Papers'),
    p(teacher
      ? 'Start finished students on Project #2 in 30 seconds, or open the easy 1-page student and teacher walkthroughs for PowerPoints, Short Essays, and Presentations.'
      : 'Done with Project 1? Launch a second project run here, or open the easy 4-box layout for your PowerPoint, Short Essay, or Presentation.'),
    h('div', {className:'hub-promo-links'},
      link('Start Project #2 Run', hubPath('project2', grade), {className:'hub-promo-primary'}),
      link('PowerPoint (4 Slides)', hubPath('powerpoint', grade)),
      link('Short Essay (4 Boxes)', hubPath('essay', grade)),
      link('Presentation (45s Pitch)', hubPath('presentation', grade))));
}

function project2OptionsForGrade(grade, asTeacher) {
  const guide = asTeacher ? '?from=guide' : '';
  if (grade === 5) {
    return [
      {label:'KidWind New Blade Variable Run', note:'Keep the fan and load the same, change ONE new blade variable, and run 3 fresh trials.', href:classroomPlaybookPath(5, 11, asTeacher)},
      {label:'Makey Makey Operation Game', note:'Build a foil-rim retrieval board and test 3 touches plus 3 clear tries.', href:classroomPlaybookPath(5, 18, asTeacher)},
      {label:'3D Tic-Tac-Toe Table', note:'Build a 9-space standing board with two clear piece sets and test a real game.', href:boardPath()},
      {label:'Spot the AI Change', note:'Inspect real vs edited photos and explain the clue that gave it away.', href:'real-or-fake.html'+guide},
      {label:'Connect the Dots: Ethernet Lab', note:'Follow the T568B wire diagram and test a practice cable.', href:'network-lab.html'+guide}
    ];
  }
  return [
    {label:'CIRC Tank: Fresh New Idea', note:'Pick a brand-new problem, draw a 3-label sketch, get green-lit, and build V1.', href:'circ-tank.html'+guide},
    {label:'Basket Build Challenge', note:'Use chopsticks, felt, and cardboard to build a useful tool another table tests.', href:classroomPath(6, basketVisit, asTeacher)},
    {label:'Wright Flyer Basket Challenge', note:'Engineer a sturdy glider frame and improve one join after a test.', href:'wright-flyer.html'+guide},
    {label:'3D Tic-Tac-Toe Table', note:'Build a freestanding 3D board and test finger fit in a real round.', href:boardPath()},
    {label:'Makey Makey Operation Game', note:'Build a retrieval game and transfer your best material choice to CIRC Tank.', href:classroomPlaybookPath(6, 18, asTeacher)}
  ];
}

function hubTabConfig(grade) {
  const isG5 = grade === 5;
  const freshRuns = project2OptionsForGrade(grade, teacher);
  return [
    {
      id: 'project2',
      label: 'Project #2 Run',
      pill: '3 Steps · No New Login Needed',
      heading: 'Finished Project 1? Start Your Project #2 Run',
      lead: 'Once Project 1 works and Mr. Macek gives you a thumbs-up, pick Run A, Run B, or Run C below and start right away.',
      teacherWalkthrough: [
        '15-second Project #1 check: look at the working part plus their finished PowerPoint, Short Essay, or 45-second Pitch.',
        'Pick Run A (Version 2 Upgrade), Run B (Fresh Build below), or Run C (Showcase/Media) together right at their table.',
        'No new student account or roster reset needed: have them tap their Run B link on their Chromebook/iPad OR hand them the 1-page Project #2 Run Pass.'
      ],
      teacherChecks: [
        'Project 1 working build or finished evidence checked off.',
        'Student can name their Project #2 goal in 1 clear sentence.',
        'Student picked Run A, B, or C and knows their first material or slide.'
      ],
      teamsPost: `CIRC HQ Grade ${grade} - Project #2 Run\n1. Show Mr. Macek your working Project 1 + finished paper/slides/pitch for your green light.\n2. Pick ONE Project #2 path:\n- Run A (Level-Up V2): Upgrade 1 big part of Project 1 and compare before vs after.\n- Run B (New Build): Pick a fresh Grade ${grade} build from CIRC HQ.\n- Run C (Showcase): Turn Project 1 into a 4-Slide PowerPoint, 4-Box Essay, or 45-Second Pitch.\nOpen here: ${new URL(hubPath('project2', grade, false), location.href).href}`,
      studentChecks: [
        'Project 1 works and I showed it to Mr. Macek',
        'My Project 1 paper, slides, or pitch is turned in',
        'I picked Run A, Run B, or Run C for Project #2',
        'I have Mr. Macek’s green light to start'
      ],
      cards: [
        {tag:'Step 1 · Check Off', title:'Finish Project #1 First', body:'Before starting Project #2, show Mr. Macek your working Project #1 and your finished PowerPoint, Short Essay, or Pitch so he can sign off Project #1.', starter:'Say aloud: "Project #1 helps ___ by ___. Here is what we tested."'},
        {tag:'Run A · Level Up', title:'Version 2 Upgrade Run', body:'Keep your Project #1 idea, pick ONE big upgrade (stronger, faster, easier to hold, or a new feature), run the exact same test, and compare V1 vs V2.', starter:'Upgrade goal: "We are changing ___ to make it ___."'},
        {tag:'Run B · Fresh Build', title:`Pick a New Grade ${grade} Project #2`, body:'Ready for something brand new? Tap one live challenge below to jump straight into its steps:', links:freshRuns},
        {tag:'Run C · Showcase', title:'Turn Project #1 Into a Final Showcase', body:'Not ready for a new build yet? Use the Easy Papers tabs right beside this one to polish your PowerPoint, Short Essay, or 45-Second Live Pitch.', switchTabs:[['powerpoint','Open PowerPoint Plan'],['essay','Open Easy Essay'],['presentation','Open Pitch Card']]}
      ],
      printTitle: `Project #2 Run Pass (Grade ${grade})`,
      printSubtitle: 'Step 1: Project 1 green light  |  Step 2: Circle Run A, B, or C  |  Step 3: Sketch & start V1',
      printBoxes: [
        {title:'1. Project #1 Signed Off', starter:'Project #1 name: ___________________________   Finished: [ ] Build  [ ] Paper / Slides / Pitch   Mr. Macek OK: ______', lines:1},
        {title:'2. My Project #2 Pick (Circle ONE) & 1-Sentence Goal', starter:'[ ] Run A: Version 2 Upgrade    [ ] Run B: New Build (Name: ___________________)    [ ] Run C: Showcase\nGoal: "Our Project #2 helps ___________________________ by ____________________________________."', lines:2},
        {title:'3. Fast 3-Label Sketch (Working part, Main material, User spot)', starter:'Draw a quick box sketch below and label 3 parts before grabbing supplies:', lines:5, sketch:true},
        {title:'4. First Test & Fix Note', starter:'+ Worked: ________________________________________   Fix next: ________________________________________', lines:2}
      ]
    },
    {
      id: 'powerpoint',
      label: 'PowerPoint (4 Slides)',
      pill: isG5 ? '4 Slides · KidWind Max 25 Words Total' : '4 Slides · Big Pictures, Short Words',
      heading: 'Easy 4-Slide PowerPoint Blueprint',
      lead: 'No walls of text! Put 1 big picture and 1 short line on each slide, then explain the rest out loud.',
      rule: isG5
        ? 'KidWind Rule: Count EVERY visible word across all slides (titles and labels included). Keep the total at 25 words or fewer and let your voice do the explaining!'
        : 'Easy Slide Rule: Big picture first, short words second. Keep each slide to 1 short title + 1 short line (no copied paragraphs!).',
      teacherWalkthrough: [
        'Project the 4-Slide Blueprint below and point to Slide 1 through Slide 4 (takes 2 minutes total).',
        'Have students drop their photos or sketches into Slides 1-4 FIRST before typing a single word.',
        'Do a 15-second screen glance: readable from 6 feet away? Real test result shown? Zero copied paragraphs?'
      ],
      teacherChecks: [
        'All 4 slides present: Title, Sketch/Photo, Test & Fix, Final Result.',
        isG5 ? '25 or fewer total visible words across all slides + real units shown.' : 'Short readable bullets (no copy-paste paragraphs).',
        'Includes at least 1 real photo or labeled sketch and 1 real test result.'
      ],
      teamsPost: `CIRC HQ Grade ${grade} - Easy 4-Slide PowerPoint Plan\nSlide 1: Project name, team, 1-sentence job, photo/logo.\nSlide 2: Clear photo or sketch with 3 short labels.\nSlide 3: Real test result + 1 thing you fixed.\nSlide 4: Final photo + why it works.\n${isG5 ? 'KidWind rule: 25 or fewer visible words total across all slides!' : 'Keep slides visual: big pictures, short words, no paragraphs!'}\nOpen here: ${new URL(hubPath('powerpoint', grade, false), location.href).href}`,
      studentChecks: [
        'Slide 1 has our title, team, and 1-sentence job',
        'Slide 2 has a clear photo or sketch with 3 labels',
        'Slide 3 shows our real test result and 1 fix',
        'Slide 4 shows the final build (short words, easy to read)'
      ],
      extraFiles: isG5 ? KIDWIND_BINDER.filter(item => teacher || !item.teacherOnly) : [
        {label:'CIRC Tank 1-Page Idea Sheet (PDF)', url:'assets/guides/CIRC-Tank-First-Idea.pdf', description:'Use your original sketch for Slide 2.'},
        {label:'Basket Build Table Card (PDF)', url:'assets/guides/CIRC-Basket-Build.pdf', description:'Quick team checklist for Slide 3 and Slide 4.'}
      ],
      cards: [
        {tag:'Slide 1', title:'Title & Big Idea', body:'Put your project name, team names, and ONE big photo or logo.', starter:'1-line job: "Our project helps ___ by ___."'},
        {tag:'Slide 2', title:'Design & 3-Label Visual', body:'Add 1 clear sketch or photo of your build and label 3 spots: (1) Working part, (2) Main material, (3) User spot.', starter:'Keep labels to 1 or 2 words each!'},
        {tag:'Slide 3', title:'Real Test & Fix', body:'Show your real test number or result (with units!) and point to ONE thing you changed after testing.', starter:'Before: ___  ->  Change: ___  ->  After: ___'},
        {tag:'Slide 4', title:'Final Result', body:'Show your best finished photo and 1 short closing line explaining who it helps.', starter:'Closing line: "It works because ___."'}
      ],
      printTitle: `Easy 4-Slide PowerPoint Planner (Grade ${grade})`,
      printSubtitle: isG5 ? 'Plan your 4 slides first! KidWind rule: 25 or fewer visible words total across all slides.' : 'Plan your 4 slides first! Big pictures, short words - no paragraphs on slides.',
      printBoxes: [
        {title:'Slide 1: Title, Team & 1-Sentence Job', starter:'Project name: ____________________________   Photo/logo idea: ____________________________', lines:3},
        {title:'Slide 2: Photo or Sketch + 3 Short Labels', starter:'Label 1 (Working part): ____________  Label 2 (Material): ____________  Label 3 (User spot): ____________', lines:4, sketch:true},
        {title:'Slide 3: Real Test Result & 1 Change', starter:'Test 1 result: ______________________   What we changed: ______________________   New result: ____________', lines:3},
        {title:'Slide 4: Final Build & Closing Line', starter:'Final photo shows: ___________________________   Why it helps: ___________________________', lines:3}
      ]
    },
    {
      id: 'essay',
      label: 'Short Essay (4 Boxes)',
      pill: '4 Boxes · 1-2 Sentences Each',
      heading: 'Easy 4-Box Project Essay Paper',
      lead: 'Staring at a blank page is hard. Fill in these 4 short boxes (1 or 2 sentences each) and your essay is DONE.',
      rule: 'Easy Essay Rule: Fill in all 4 boxes in your own words. Works on printed paper OR typed right into Word or Teams.',
      teacherWalkthrough: [
        'Model Box 1 live on the board in 30 seconds using a simple example (like a desk pencil tray or wind blade).',
        'Have students finish Box 1 and Box 2 first (5 minutes), then stop for a 30-second partner read.',
        'Finish Box 3 and Box 4 (5 minutes). Do a quick 15-second glance for 4 filled boxes + 1 real test/change.'
      ],
      teacherChecks: [
        'All 4 boxes answered in complete sentences.',
        'Names a real test result AND 1 specific change they made.',
        'Written in the student’s own words with name and class at the top.'
      ],
      teamsPost: `CIRC HQ Grade ${grade} - Easy 4-Box Project Essay\nWrite 1-2 clear sentences for each box:\n1. Problem & Goal: We noticed ___ had trouble with ___. Our goal was to build ___.\n2. How We Built It: First we sketched ___. We used ___ so ___.\n3. Test & Fix: When we tested it, ___. We changed ___ because ___.\n4. Final Takeaway: The best part is ___. Next time we would ___.\nOpen here: ${new URL(hubPath('essay', grade, false), location.href).href}`,
      studentChecks: [
        'Box 1 explains who we helped and our goal',
        'Box 2 explains how we built it and our main materials',
        'Box 3 shares our real test and 1 thing we fixed',
        'Box 4 shares our takeaway and I read it out loud once'
      ],
      cards: [
        {tag:'Box 1 · Intro', title:'The Problem & Goal', body:'Tell the reader who needed help and what job your project was meant to do.', starter:'"We noticed ___ had trouble with ___. Our goal was to build ___."'},
        {tag:'Box 2 · Build', title:'How We Built It', body:'Explain your plan, your main materials, and how the working part operates.', starter:'"First, we sketched ___. We built it using ___ so it could ___."'},
        {tag:'Box 3 · Proof', title:'Our Test & Fix', body:'Share what happened during your real test and ONE change you made to improve it.', starter:'"When we tested it, ___. Next, we changed ___ because ___."'},
        {tag:'Box 4 · Ending', title:'Final Takeaway', body:'Wrap up with what worked best and one smart upgrade you would try on Project #2.', starter:'"The best part of our project is ___. On Project #2, we would ___."'}
      ],
      printTitle: `Easy 4-Box Project Essay Sheet (Grade ${grade})`,
      printSubtitle: 'Write 1 or 2 clear sentences in each box. Read your finished boxes out loud before turning in!',
      printBoxes: [
        {title:'Box 1: The Problem & Goal', starter:'Starter: We noticed ___ had trouble with ___. Our goal was to build ___.', lines:4},
        {title:'Box 2: How We Built It', starter:'Starter: First, we sketched ___. We used ___ so the working part could ___.', lines:4},
        {title:'Box 3: Our Test & Fix', starter:'Starter: When we tested it, ___. We changed ___ because ___.', lines:4},
        {title:'Box 4: Final Takeaway', starter:'Starter: The best part of our project is ___. Next time I would ___.', lines:4}
      ]
    },
    {
      id: 'presentation',
      label: 'Presentation (45s Pitch)',
      pill: '4 Beats · 30 to 60 Seconds',
      heading: 'Easy 4-Beat Presentation & Pitch Card',
      lead: 'Do not memorize a speech! Follow these 4 quick beats, point to your build or slide, and practice with the timer below.',
      rule: '3 Speaker Rules: 1. Stand still and face the room. 2. Point right at your model or slide. 3. Loud, slow voice so the back row hears you.',
      teacherWalkthrough: [
        'Put the 4 beats on the board and model a 30-second pitch once so students see how fast and natural it is.',
        'Run a 2-minute partner rehearsal at tables using the 45-second timer below before anyone presents to the class.',
        'During live pitches: 45 seconds to speak + 1 compliment and 1 question from the class, then next group!'
      ],
      teacherChecks: [
        'Every teammate speaks at least 1 beat (or points/demos cleanly).',
        'Points to the real working part or real test evidence.',
        'Finishes smoothly inside 30 to 60 seconds.'
      ],
      teamsPost: `CIRC HQ Grade ${grade} - 45-Second Presentation Card\nBeat 1 (5s) Hook: Hi, we are ___. We built ___ to help ___.\nBeat 2 (15s) Show It: Hold up your build or point to Slide 2 and show the working part.\nBeat 3 (15s) Prove It: When we tested it, ___. So we fixed ___.\nBeat 4 (10s) Wrap Up: Thank you! Any questions?\nPractice with the timer here: ${new URL(hubPath('presentation', grade, false), location.href).href}`,
      studentChecks: [
        'We know who is saying Beats 1, 2, 3, and 4',
        'We know which part or slide we are pointing to',
        'We practiced once with the 45-second timer',
        'We practiced loud, slow voices facing the room'
      ],
      cards: [
        {tag:'Beat 1 · 5 sec', title:'Hook (Start Strong)', body:'Smile, say your names, and state the problem you solved in one quick sentence.', starter:'"Hi, we are ___. We built ___ to help ___."'},
        {tag:'Beat 2 · 15 sec', title:'Show It (Demo)', body:'Hold up your working build or point right at Slide 2. Show the working part in action.', starter:'"Watch this part here - when you ___, it ___."'},
        {tag:'Beat 3 · 15 sec', title:'Prove It (Test & Fix)', body:'Share your real test number or what went wrong the first time, and how you fixed it.', starter:'"When we tested it, ___. So we changed ___."'},
        {tag:'Beat 4 · 10 sec', title:'Wrap Up & Question', body:'End cleanly so the room knows you are finished, then call on one classmate.', starter:'"Thank you for listening! Any questions?"'}
      ],
      printTitle: `45-Second Presentation Cue Card (Grade ${grade})`,
      printSubtitle: 'Fill in a few quick cue words (not full paragraphs!) and hold this card while you present.',
      printBoxes: [
        {title:'Beat 1: Hook (5 sec)  |  Speaker: ___________________', starter:'"Hi, we are __________________. We built __________________ to help __________________."', lines:2},
        {title:'Beat 2: Show It (15 sec)  |  Speaker: ___________________', starter:'Point to this working part: ________________________________________________________________', lines:3},
        {title:'Beat 3: Prove It (15 sec)  |  Speaker: ___________________', starter:'Test result: ___________________________   What we fixed: ___________________________', lines:3},
        {title:'Beat 4: Wrap Up (10 sec)  |  Speaker: ___________________', starter:'"Thank you for listening! Any questions?"   Check: [ ] Loud voice  [ ] Face room  [ ] Point to model', lines:2}
      ]
    }
  ];
}

function buildHubPrintSheet(tab, grade, teacherMode = false) {
  const header = h('div', {className:'hub-print-head'},
    h('div', {},
      p(`CIRC HQ · Grade ${grade}${teacherMode ? ' · Teacher Walkthrough' : ' · Student Easy Paper'}`, 'hub-print-kicker'),
      h('h1', {}, teacherMode ? `${tab.label} - Teacher Walkthrough` : tab.printTitle),
      p(teacherMode ? tab.lead : tab.printSubtitle, 'hub-print-sub')),
    teacherMode ? null : h('div', {className:'hub-print-meta'},
      p('Name(s): ______________________________'),
      p('Class: ________________   Date: __________')));
  if (teacherMode) {
    return h('section', {className:'hub-print-sheet', 'data-print-kind':'teacher'},
      header,
      h('div', {className:'hub-print-box'}, h('h2', {}, '3-Minute Room Walkthrough'), h('ol', {}, tab.teacherWalkthrough.map(item => h('li', {}, item)))),
      h('div', {className:'hub-print-box'}, h('h2', {}, '15-Second Green-Light Check'), h('ul', {}, tab.teacherChecks.map(item => h('li', {}, `[ ] ${item}`)))),
      h('div', {className:'hub-print-grid'}, tab.cards.map(item => h('div', {className:'hub-print-box'},
        h('h2', {}, `${item.tag} - ${item.title}`), p(item.body), item.starter ? p(item.starter, 'hub-print-starter') : null))));
  }
  return h('section', {className:'hub-print-sheet', 'data-print-kind':'student'},
    header,
    h('div', {className:'hub-print-boxes'}, tab.printBoxes.map(box => h('div', {className:`hub-print-box${box.sketch ? ' is-sketch' : ''}`},
      h('h2', {}, box.title),
      ...box.starter.split('\n').map(line => p(line, 'hub-print-starter')),
      box.sketch
        ? h('div', {className:'hub-sketch-area'}, p('Sketch box (draw big and add 3 labels)', 'hub-sketch-hint'))
        : h('div', {className:'hub-write-lines'}, Array.from({length:box.lines}, () => h('div', {className:'hub-write-line'})))))),
    h('div', {className:'hub-print-footer'},
      p('Ready check: [ ] Name & class on top   [ ] Checked with a partner   [ ] Mr. Macek green light: ____________')));
}

function triggerHubPrint(sheetNode) {
  const existing = document.querySelector('#hub-print-stage');
  if (existing) existing.remove();
  const stage = h('div', {id:'hub-print-stage', className:'hub-print-stage'}, sheetNode);
  document.body.append(stage);
  document.body.classList.add('print-hub-paper');
  const cleanup = () => {
    document.body.classList.remove('print-hub-paper');
    stage.remove();
  };
  window.addEventListener('afterprint', cleanup, {once:true});
  window.print();
  setTimeout(cleanup, 1500);
}

function renderProjectHub(rawTab, rawGrade) {
  const grade = rawGrade === '5' ? 5 : 6;
  const tabs = hubTabConfig(grade);
  const normalized = rawTab === 'papers' ? 'powerpoint' : rawTab;
  let activeId = tabs.some(item => item.id === normalized) ? normalized : 'project2';
  document.body.dataset.startScreen = '';
  delete document.body.dataset.startScreen;
  document.querySelector('.brand').href = buildStudentLink({playbook:'a'}, 'classroom.html');

  const grade5Link = link('Grade 5', hubPath(activeId, 5, teacher), {className:grade === 5 ? 'is-active-grade' : '', 'aria-current':grade === 5 ? 'page' : false});
  const grade6Link = link('Grade 6', hubPath(activeId, 6, teacher), {className:grade === 6 ? 'is-active-grade' : '', 'aria-current':grade === 6 ? 'page' : false});
  const modeLink = link(teacher ? 'Switch to Student Screen' : 'Switch to Teacher Walkthrough', hubPath(activeId, grade, !teacher));

  const syncUrls = () => {
    const active = tabs.find(item => item.id === activeId) ?? tabs[0];
    document.title = `CIRC HQ | ${teacher ? 'Teacher Walkthrough: ' : ''}${active.label}`;
    const guideLink = document.querySelector('#guide-link');
    if (guideLink) {
      guideLink.href = hubPath(active.id, grade, !teacher);
      guideLink.textContent = teacher ? 'Open class screen' : 'Teacher guide';
    }
    grade5Link.href = hubPath(active.id, 5, teacher);
    grade6Link.href = hubPath(active.id, 6, teacher);
    modeLink.href = hubPath(active.id, grade, !teacher);
    try {
      history.replaceState(null, '', hubPath(active.id, grade, teacher));
    } catch { /* Safe when history is restricted. */ }
  };

  let pitchSeconds = 45;
  let pitchBase = 45;
  let pitchDeadline = 0;
  let pitchRunning = false;
  const stopHubTimer = () => {
    if (hubTimerId) { clearInterval(hubTimerId); hubTimerId = null; }
    pitchRunning = false;
  };

  const tabButtons = [];
  const tabPanels = [];

  function activateTab(id, moveFocus = false) {
    activeId = id;
    stopHubTimer();
    for (let i = 0; i < tabs.length; i += 1) {
      const selected = tabs[i].id === id;
      const btn = tabButtons[i];
      const panel = tabPanels[i];
      btn.setAttribute('aria-selected', String(selected));
      btn.tabIndex = selected ? 0 : -1;
      if (selected) btn.setAttribute('focusgroupstart', '');
      else btn.removeAttribute('focusgroupstart');
      if (selected) {
        panel.removeAttribute('hidden');
        panel.tabIndex = 0;
      } else {
        panel.setAttribute('hidden', 'until-found');
        panel.removeAttribute('tabindex');
      }
      if (selected) {
        btn.scrollIntoView?.({block:'nearest', inline:'nearest'});
        if (moveFocus) btn.focus();
      }
    }
    syncUrls();
  }

  const tablist = h('div', {className:'hub-tablist screen-only', role:'tablist', focusgroup:'tablist nomemory', 'aria-label':'Choose Project 2 run or easy paper layout'});
  tabs.forEach((tab, index) => {
    const selected = tab.id === activeId;
    const btn = h('button', {
      type:'button',
      role:'tab',
      id:`hub-tab-${tab.id}`,
      className:'hub-tab',
      'aria-selected':String(selected),
      tabindex:selected ? '0' : '-1',
      ...(selected ? {focusgroupstart:''} : {})
    }, tab.label);
    btn.addEventListener('click', () => activateTab(tab.id));
    btn.addEventListener('keydown', event => {
      let nextIndex = null;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = tabs.length - 1;
      if (nextIndex !== null) {
        event.preventDefault();
        activateTab(tabs[nextIndex].id, true);
      }
    });
    tabButtons.push(btn);
    tablist.append(btn);
  });

  const panelHost = h('div', {className:'hub-panels'});
  tabs.forEach(tab => {
    const selected = tab.id === activeId;
    const checkCount = h('strong', {className:'hub-check-count', 'aria-live':'polite'}, `0 of ${tab.studentChecks.length} ready`);
    const checkboxes = [];
    const checkList = h('ul', {className:'hub-check-list'}, tab.studentChecks.map((label, idx) => {
      const box = h('input', {type:'checkbox', id:`hub-chk-${tab.id}-${idx}`});
      box.addEventListener('change', () => {
        const done = checkboxes.filter(item => item.checked).length;
        checkCount.textContent = done === checkboxes.length
          ? `${done} of ${checkboxes.length} ready - show Mr. Macek!`
          : `${done} of ${checkboxes.length} ready`;
      });
      checkboxes.push(box);
      return h('li', {}, h('label', {className:'hub-check-item'}, box, h('span', {}, label)));
    }));

    let pitchWidget = null;
    if (tab.id === 'presentation') {
      const readout = h('output', {className:'hub-pitch-readout', 'aria-label':'Practice pitch time remaining'}, '0:45');
      const startBtn = h('button', {type:'button', className:'primary'}, 'Start 45s practice');
      const resetBtn = h('button', {type:'button'}, 'Reset');
      const setPreset = sec => {
        stopHubTimer();
        pitchBase = sec;
        pitchSeconds = sec;
        readout.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
        startBtn.textContent = `Start ${sec}s practice`;
      };
      const btn45 = h('button', {type:'button', className:'hub-preset-btn'}, '45s Pitch');
      const btn60 = h('button', {type:'button', className:'hub-preset-btn'}, '60s Pitch');
      btn45.addEventListener('click', () => setPreset(45));
      btn60.addEventListener('click', () => setPreset(60));
      resetBtn.addEventListener('click', () => setPreset(pitchBase));
      startBtn.addEventListener('click', () => {
        if (pitchRunning) {
          pitchSeconds = Math.max(0, Math.ceil((pitchDeadline - performance.now()) / 1000));
          stopHubTimer();
          startBtn.textContent = 'Resume';
          return;
        }
        if (pitchSeconds === 0) pitchSeconds = pitchBase;
        pitchDeadline = performance.now() + pitchSeconds * 1000;
        pitchRunning = true;
        startBtn.textContent = 'Pause';
        hubTimerId = setInterval(() => {
          pitchSeconds = Math.max(0, Math.ceil((pitchDeadline - performance.now()) / 1000));
          readout.textContent = `${Math.floor(pitchSeconds / 60)}:${String(pitchSeconds % 60).padStart(2, '0')}`;
          if (!pitchSeconds) {
            stopHubTimer();
            startBtn.textContent = 'Practice again';
            document.querySelector('#status').textContent = 'Practice time is up. Nice pitch!';
          }
        }, 250);
      });
      pitchWidget = h('section', {className:'hub-pitch-timer screen-only', 'aria-label':'Presentation rehearsal timer'},
        h('div', {}, p('Practice right at your table', 'eyebrow'), smallTitle('Rehearsal Pitch Timer')),
        h('div', {className:'hub-pitch-controls'}, btn45, btn60, readout, startBtn, resetBtn));
    }

    const printStudentBtn = h('button', {type:'button', className:'primary'}, teacher ? 'Print 1-Page Student Paper' : 'Print 1-Page Paper');
    printStudentBtn.addEventListener('click', () => triggerHubPrint(buildHubPrintSheet(tab, grade, false)));

    const printTeacherBtn = teacher ? h('button', {type:'button'}, 'Print Teacher Walkthrough') : null;
    printTeacherBtn?.addEventListener('click', () => triggerHubPrint(buildHubPrintSheet(tab, grade, true)));

    const copyBtn = teacher ? h('button', {type:'button'}, 'Copy Teams Directions') : null;
    copyBtn?.addEventListener('click', () => copyText(tab.teamsPost, `${tab.label} directions copied for Teams.`));

    const cardsNode = h('div', {className:'hub-grid'}, tab.cards.map(item => h('article', {className:'hub-card'},
      p(item.tag, 'hub-card-tag'),
      h('h3', {}, item.title),
      p(item.body),
      item.starter ? p(item.starter, 'hub-starter') : null,
      item.links ? h('div', {className:'hub-run-links'}, item.links.map(opt =>
        h('a', {className:'hub-run-link', href:opt.href}, h('strong', {}, opt.label), h('span', {}, opt.note)))) : null,
      item.switchTabs ? h('div', {className:'hub-switch-row'}, item.switchTabs.map(([targetId, label]) => {
        const jump = h('button', {type:'button', className:'hub-switch-btn'}, label);
        jump.addEventListener('click', () => activateTab(targetId, true));
        return jump;
      })) : null)));

    const teacherBox = teacher ? h('section', {className:'hub-teacher-box'},
      h('div', {className:'hub-teacher-col'},
        p('Project & walk through in 3 minutes', 'eyebrow'),
        smallTitle('Teacher Walkthrough'),
        h('ol', {}, tab.teacherWalkthrough.map(stepText => h('li', {}, stepText)))),
      h('div', {className:'hub-teacher-col'},
        p('Before signing off a student or team', 'eyebrow'),
        smallTitle('15-Second Green-Light Check'),
        h('ul', {}, tab.teacherChecks.map(checkText => h('li', {}, checkText))))) : null;

    const filesNode = tab.extraFiles?.length ? h('section', {className:'hub-files screen-only'},
      smallTitle(grade === 5 ? 'Grade 5 KidWind PowerPoint & Binder Files' : 'Matching Printable Sheets'),
      h('div', {className:'hub-file-links'}, tab.extraFiles.map(file =>
        h('a', {className:'resource-link', href:file.url, target:'_blank', rel:'noopener'}, file.label, h('small', {}, file.description ?? ''))))) : null;

    const panel = h('section', {
      role:'tabpanel',
      id:`hub-panel-${tab.id}`,
      'aria-labelledby':`hub-tab-${tab.id}`,
      ...(selected ? {tabindex:'0'} : {hidden:'until-found'})
    }, h('div', {className:'hub-panel-inner'},
      h('div', {className:'hub-bar'},
        h('div', {},
          h('span', {className:'badge teal'}, tab.pill),
          h('h2', {}, tab.heading),
          p(tab.lead, 'muted')),
        h('div', {className:'hub-bar-actions screen-only'}, printStudentBtn, printTeacherBtn, copyBtn)),
      tab.rule ? p(tab.rule, 'hub-rule-banner') : null,
      teacherBox,
      cardsNode,
      pitchWidget,
      filesNode,
      h('section', {className:'hub-check-box screen-only', 'aria-label':'Self check before showing your teacher'},
        h('div', {className:'hub-check-head'}, smallTitle('Quick Finish Check'), checkCount),
        checkList)));

    panel.addEventListener('beforematch', () => activateTab(tab.id));
    tabPanels.push(panel);
    panelHost.append(panel);
  });

  const hero = h('section', {className:'intro hub-hero screen-only'},
    h('div', {className:'badges'},
      h('span', {className:'badge'}, `Grade ${grade}`),
      h('span', {className:'badge teal'}, teacher ? 'Teacher Walkthrough Mode' : 'Student Easy Layout')),
    p(teacher ? 'CIRC HQ · Teacher Walkthrough & 1-Page Papers' : 'CIRC HQ · Student Easy Papers & Second Project Run', 'eyebrow'),
    h('h1', {}, teacher ? 'Project #2 Run & Easy Papers' : 'Project #2 Run & Easy Papers'),
    p(teacher
      ? 'Project this screen to walk students through PowerPoints, Short Essays, Presentations, or launching Project #2 in 30 seconds. Print clean 1-page papers right from each tab.'
      : 'Finished Project #1? Launch Project #2 right here. Working on a PowerPoint, Short Essay, or Presentation? Pick your tab and follow the 4 easy boxes.', 'goal'),
    h('nav', {className:'table-quick-links', 'aria-label':'Hub options'},
      grade5Link,
      grade6Link,
      modeLink,
      link('Choose grade or class', classroomStartPath(null, teacher))));

  root.replaceChildren(h('div', {className:'hub-shell'}, hero, tablist, panelHost));
  syncUrls();
}

function tablePath(lesson) {
  return classroomLessonPath(lesson) + '&table=1';
}

function renderTable(lesson = null) {
  const checkpoints = lesson ? tableCheckpoints(lesson, stepVisualsFor(lesson)) : boardChallenge.checkpoints;
  const name = lesson?.title ?? boardChallenge.title;
  const address = lesson ? tablePath(lesson) : boardPath();
  const chooserUrl = classroomStartPath(lesson);
  const number = Number(new URLSearchParams(location.hash.slice(1)).get('check')) || 1;
  const index = Math.max(0, Math.min(checkpoints.length - 1, Math.trunc(number) - 1));
  const task = checkpoints[index];
  const first = index === 0, last = index === checkpoints.length - 1;
  const heading = task.title ?? (first ? 'Try it together' : 'Test it together');
  const activeTitle = h('h2', {id:'table-task', tabindex:'-1'}, heading);
  const guideLink = document.querySelector('#guide-link');
  guideLink.href = lesson ? classroomLessonPath(lesson,true) : 'walkthrough.html#table-computers';
  guideLink.textContent = lesson ? 'Teacher guide' : 'Table walkthrough';
  document.querySelector('.brand').href = chooserUrl;
  document.title = `CIRC HQ | Table · ${name}`;
  const back = button('← Back', 'table-back');
  back.disabled = first;
  const next = button('Next checkpoint →', 'table-next', 'lesson-action');
  function move(to) {
    history.replaceState(null, '', address + '#check=' + (to + 1));
    renderTable(lesson);
    document.querySelector('#table-task').focus();
  }
  back.addEventListener('click', () => move(index - 1));
  next.addEventListener('click', () => move(index + 1));
  const tools = (lesson?.resources ?? []).filter(item => !item.teacherOnly
    && (item.presentationStarter || !/\.(pdf|docx?|xlsx?|pptx?)(?:[?#]|$)/i.test(item.url))
    && !/form|worksheet|response sheet|handout/i.test(item.label));
  const example = {...task.picture, caption: lesson ? 'Lesson illustration' : task.picture.caption};
  root.replaceChildren(h('article', {className:'table-project'},
    h('header', {className:'table-heading'}, p('CIRC HQ · Table view','eyebrow'), h('h1',{},name),
      h('nav', {className:'table-links','aria-label':'Project views'}, link('Change grade or class',chooserUrl),
        lesson ? link('Full lesson',classroomLessonPath(lesson)) : link('Teacher walkthrough','walkthrough.html#table-computers'))),
    lesson ? lessonGoal(lesson, false) : h('div',{className:'goal-details'},
      title('Today’s goal'),p('Build a tic-tac-toe board that two players can use.'),
      smallTitle('What we’re doing'),p('Make a nine-space board, fit two kinds of pieces and try a whole game.'),
      smallTitle('Why we’re doing it'),p('Playing a round lets you see whether fingers fit between the pieces and whether players can tell them apart.')),
    h('aside',{className:'table-safety'},h('strong',{},'Before you start'),p(lesson?.safety ?? boardChallenge.safety)),
    h('section', {className:'card table-task', 'aria-labelledby':'table-task'},
      h('div', {className:'table-copy'}, p(`Checkpoint ${index + 1} of ${checkpoints.length}`,'badge teal'), activeTitle,
        p(task.action,'table-action'),
        h('div', {className:'table-check'}, h('h3',{},'Ready when…'),p(task.check)),
        h('div', {className:'step-actions table-controls'}, back, last ? null : next)),
      actionFigure(example,'table-picture',true)),
    details('Optional before you leave',p('Show a teammate one thing that worked or one thing you would try next.')),
    tools.length ? h('nav',{className:'table-links','aria-label':'Project tools'},tools.map(item => link(item.label,item.url,{target:'_blank',rel:'noopener'}))) : null,
    p('When class ends, return the shared materials and leave the table ready for the next group.','muted')));
}

function currentStepPanel(lesson) {
  return h('div', {className:'current-step-panel screen-only'},
    h('section',{id:'step-card',className:'card step-card','aria-label':'Current lesson step'}),
    h('div',{className:'step-actions'},button('← Back','previous'),button('Next step →','next',lesson.playbook?'lesson-action':'primary')));
}
function classGallery(lesson, className = 'card') {
  const gallery = classroomClassGallery(lesson.ref);
  if (!gallery) return null;
  return h('section', {className:className+' class-gallery screen-only', 'aria-label':gallery.title},
    title(gallery.title), p(gallery.note),
    h('div', {className:'class-gallery-grid'}, gallery.photos.map(photo => actionFigure(photo, 'class-gallery-photo'))));
}
function studentView(lesson) {
  return h('div',{},h('div',{className:'layout'},h('div',{},
    currentStepPanel(lesson),
    classGallery(lesson),
    details('What is CIRC HQ?',p(CLASSROOM_INTRO),lesson.ref==='classroom:tank-kickoff'?p(TANK_INTRO):null),
    lesson.bladeGuide ? details(lesson.bladeGuide.title, actionFigure(lesson.bladeGuide.picture), list(lesson.bladeGuide.directions)) : null,
    details(`All ${lesson.steps.length} steps at a glance`,outline(lesson)),
    h('section',{className:'print-only'},title('Follow these steps'),outline(lesson,true))),
    h('aside',{className:'side-stack','aria-label':'Lesson materials and finish check'},
      h('section',{className:'card check'},title('Before you leave'),p(lesson.turnIn)),
      card(title('Get ready'),h('ul',{className:'materials'},lesson.materials.map(value=>h('li',{},value)))),
      ...(lesson.resources.some(item=>!item.teacherOnly)?[card(title('Open what you need'),resources(lesson))]:[]))),
    details('No device or supplies? Your backup plan',p(lesson.fallback),paperView(lesson)),
    projectHubPromo(lesson),
    details('Work safely',p(lesson.safety)));
}
function teachingFigure(visual) {
  const url='assets/teaching/'+visual.file;
  return h('figure',{className:'teaching-figure'},h('a',{href:url,target:'_blank',rel:'noopener','aria-label':'Enlarge: '+visual.title},
    h('img',{src:url,alt:visual.title,loading:'lazy'})),h('figcaption',{},p(visual.caption),link('Enlarge image',url,{target:'_blank',rel:'noopener'})));
}
function lessonGoal(lesson, showExample = true) {
  const example = showExample ? finishedVisualFor(lesson) : null;
  const room = teacher ? boundRoomForLesson(lesson) : null;
  const when = classroomTiming(lesson, room ? readRoomPlace(room)?.plannedDate : '');
  const goal = h('div', {className:'goal-details'}, title('Today’s goal'),p(lesson.goal, 'goal'),
    smallTitle('What we’re doing'),p(lesson.activity),smallTitle('Why we’re doing it'),p(lesson.purpose),
    when ? p([h('strong',{},when.label + ' · '),when.text],'muted') : null,
    showExample ? [smallTitle('What to show your teacher'),p(lesson.turnIn)] : null);
  return h('div', {className:example?'goal-and-example':'table-brief'}, goal,
    example ? h('div', {className:'finish-example'}, h('h2', {}, 'What yours could look like'),
      actionFigure(example, 'finished-figure', true)) : null);
}

function actionFigure(visual, className = '', eager = false) {
  if (!visual) return null;
  const zoom = h('button', {type:'button', className:'picture-zoom',
    'aria-label':'Enlarge picture: '+visual.title, 'aria-haspopup':'dialog'},
    h('img', {src:browserPictureUrl(visual), alt:visual.alt, loading:eager?'eager':'lazy', decoding:'async'}),
    h('span', {className:'zoom-label', 'aria-hidden':'true'}, 'Enlarge'));
  zoom.addEventListener('click', () => {
    const close = button('Close picture', 'close-step-picture');
    const scale = h('button', {type:'button', 'aria-pressed':'false'}, 'View at full size');
    const picture = h('div', {className:'picture-scroll', tabindex:'0', 'aria-label':visual.title},
      h('img', {src:browserPictureUrl(visual), alt:visual.alt}));
    const viewer = h('dialog', {className:'picture-viewer', 'aria-labelledby':'enlarged-title'},
      h('div', {className:'picture-viewer-header'}, h('h2', {id:'enlarged-title'}, visual.title), close),
      scale, picture, p(visual.caption));
    scale.addEventListener('click', () => {
      const full = picture.classList.toggle('natural-size');
      scale.setAttribute('aria-pressed', String(full));
      scale.textContent = full ? 'Fit picture to screen' : 'View at full size';
      if (!full) picture.scrollTo(0, 0);
    });
    close.addEventListener('click', () => viewer.close());
    viewer.addEventListener('close', () => { viewer.remove(); zoom.focus(); }, {once:true});
    document.body.append(viewer);
    viewer.showModal();
    close.focus();
  });
  const figure = h('figure', {className:'action-figure '+className}, zoom, h('figcaption', {}, visual.caption));
  if (!visual.reference) return figure;
  return h('div', {className:'step-examples'}, figure, actionFigure(visual.reference, className, eager));
}
function teacherView(lesson) {
  const gradeTarget=lesson.adapt?.['grade'+lesson.grade];
  const skillVisual=classroomTeachingVisual(lesson.ref);
  const stepVisuals = stepVisualsFor(lesson);
  return h('div',{},h('div',{className:'button-row'},link('Open class screen →',classroomLessonPath(lesson),{className:'primary-link'}),button('Copy student link','copy-link')),
    currentStepPanel(lesson),
    h('div',{className:'teacher-grid'},
      card(title('1. Prepare the room'),list(lesson.prep),smallTitle('Supplies'),list(lesson.materials),lesson.prepRequired?p(lesson.prepRequired,'notice'):null,smallTitle('Safety'),p(lesson.safety)),
      card(title('2. Introduce the challenge'),p(lesson.intro,'read-aloud'),gradeTarget?p(`Grade ${lesson.grade} focus: ${gradeTarget}`):null,
        lesson.adapt?.support?p('Support: '+lesson.adapt.support):null,lesson.adapt?.stretch?p('Stretch: '+lesson.adapt.stretch):null,
        lesson.bladeGuide ? [
          smallTitle('Power company binder and presentation'),
          resources(lesson, KIDWIND_BINDER),
          details('Other classroom links and materials',resources(lesson,lesson.resources.filter(item=>!KIDWIND_BINDER.some(b=>b.url===item.url))))
        ] : details('Classroom links and materials',resources(lesson)),details('Introduce CIRC HQ itself',p(CLASSROOM_INTRO))),
      lesson.bladeGuide ? h('section',{className:'card wide', id:'blade-guide'},title(lesson.bladeGuide.title),actionFigure(lesson.bladeGuide.picture,'teacher-step-figure'),list(lesson.bladeGuide.directions)) : null,
      skillVisual?h('section',{className:'card wide'},title(skillVisual.title),teachingFigure(skillVisual)):null,
      classGallery(lesson,'card wide'),
      h('section',{className:'card wide'},title(`3. Full lesson guide · ${lesson.minutes} minutes`),lesson.steps.map((item,index)=>h('section',{className:'teacher-step'},
        h('h3',{},h('span',{},`${index+1}. ${item.label}`),h('span',{className:'timing'},`${item.minutes} min`)),
        actionFigure(stepVisuals[index], 'teacher-step-figure'), list(item.directions),
        item.teacherDirections?.length?h('div',{className:'teacher-cue'},h('strong',{},'Your cue'),list(item.teacherDirections)):null))),
      h('section',{className:'card check wide'},title('4. Check the work and reset'),p(lesson.turnIn),p(lesson.success),
        lesson.cleanup?.length?details('Cleanup directions',list(lesson.cleanup)):null,details('If something does not work',p(lesson.fallback),paperView(lesson))),
      card(title('Teaching notes'),details('See the student screen controls',teachingFigure(CLASS_SCREEN_VISUAL)),list(lesson.teacherNotes??[]),smallTitle('Ready early?'),p(lesson.extension),p('Record what this class actually finished in your existing private teaching record. Repeat this visit if needed; opening a lesson does not mark it taught.','muted'),link('Open teacher dashboard','index.html?view=teacher')),
      h('section',{className:'card wide screen-only'},p('Same lesson, same directions','eyebrow'),title('Matching Teams post'),
        p('This text is ready to copy. Use the existing class’s CIRC channel and update a matching post instead of duplicating it. Copying does not publish anything.'),
        localPreview?p('Preview lesson links work only on this computer. Use the published lesson link for Teams.','notice'):null,
        h('label',{for:'post-text',className:'sr-only'},'Matching class post'),h('textarea',{id:'post-text',className:'post-text',readonly:true,value:classroomPost(lesson,location.href)}),
        h('div',{className:'button-row'},button('Copy post text','copy-post')),
        p('For Grade 5, post the visit actually being taught, not the entire winter route. Update the next post and guide together when your teaching plan changes.','muted')),
      projectHubPromo(lesson, 'wide')));
}
function paperView(lesson) {
  const paper=lesson.paperPath;if(!paper)return null;
  const pictures=paperStepVisuals[lesson.ref]??[];
  return h('div',{},smallTitle(paper.title??'Paper steps'),p(paper.note),p(paper.goal),
    h('ol',{className:'paper-directions'},paper.directions.map((direction,i)=>h('li',{},p(direction),actionFigure(pictures[i],'paper-example')))),
    smallTitle('What to show your teacher'),p(paper.evidence),paper.data?h('div',{},p(paper.data.label),p(paper.data.unit),
    h('div',{className:'table-wrap'},h('table',{},h('thead',{},h('tr',{},paper.data.columns.map(value=>h('th',{},value)))),h('tbody',{},paper.data.rows.map(row=>h('tr',{},row.map(value=>h('td',{},value)))))))):null);
}
function renderStep(focus=false) {
  stopTimer();const lesson=selection.lesson,item=lesson.steps[currentStep];
  document.querySelector('#step-card').replaceChildren(
    h('div',{className:'step-count'},h('strong',{},`STEP ${currentStep+1} OF ${lesson.steps.length}`),h('span',{},`${item.minutes} minutes · Follow your teacher`)),
    h('div',{className:'progress','aria-hidden':true},h('span',{style:`width:${(currentStep+1)/lesson.steps.length*100}%`})),
    h('h2',{id:'step-title',tabindex:'-1'},item.label),
    actionFigure(stepVisualsFor(lesson)[currentStep], 'student-step-figure', true),
    h('ol',{className:'directions'},item.directions.map(value=>h('li',{},value))),
    item.teacherDirections?.length ? details(teacher?'Your teaching cue':'What to demonstrate', list(item.teacherDirections)) : null,
    ...(lesson.ref==='classroom:tank-kickoff'&&currentStep===1&&!stepVisualsFor(lesson)[currentStep]?[exampleView()]:[]),
    h('div',{className:'timer screen-only'},h('output',{id:'timer','aria-label':'Time remaining'},`${item.minutes}:00`),button('Start timer','timer-toggle'),h('span',{},'Optional timer on this screen')));
  remaining=item.minutes*60;
  const previous=document.querySelector('#previous'),next=document.querySelector('#next');
  previous.disabled=currentStep===0;next.disabled=currentStep===lesson.steps.length-1;next.textContent=next.disabled?'Last step':'Next step →';
  previous.onclick=()=>moveStep(-1);next.onclick=()=>moveStep(1);document.querySelector('#timer-toggle').onclick=toggleTimer;
  if(focus)document.querySelector('#step-title').focus();
}
function exampleView(){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 580 160');svg.setAttribute('role','img');svg.setAttribute('aria-label','A pencil tray with a raised edge and a space for a pencil.');
  const add=(tag,attrs,text)=>{const node=document.createElementNS(ns,tag);for(const [key,val]of Object.entries(attrs))node.setAttribute(key,val);if(text)node.textContent=text;svg.append(node);};
  add('path',{d:'M95 65 300 65 340 125 65 125Z',fill:'#deecfc',stroke:'#175fb5','stroke-width':'4'});
  add('path',{d:'M65 125V111L95 52H300L340 111V125M95 52V65M300 52V65',fill:'none',stroke:'#175fb5','stroke-width':'4'});
  add('path',{d:'m135 92 125 0',stroke:'#e2a229','stroke-width':'10'});
  add('path',{d:'m325 70 70-25 M220 108 150 30',stroke:'#15364f','stroke-width':'2'});
  add('text',{x:'400',y:'45','font-size':'21',fill:'#15364f'},'raised edge');add('text',{x:'377',y:'148','font-size':'21',fill:'#15364f'},'pencil space');
  return h('figure',{className:'example'},svg,h('figcaption',{className:'muted'},'An example to explain the idea, not a design you have to copy.'));
}
function stopTimer(){clearInterval(timerId);timerId=null;running=false;if(hubTimerId){clearInterval(hubTimerId);hubTimerId=null;}}
function toggleTimer(){
  if(running){remaining=Math.max(0,Math.ceil((deadline-performance.now())/1000));stopTimer();document.querySelector('#timer-toggle').textContent='Resume timer';return;}
  if(remaining===0)remaining=selection.lesson.steps[currentStep].minutes*60;
  deadline=performance.now()+remaining*1000;running=true;document.querySelector('#timer-toggle').textContent='Pause';
  timerId=setInterval(()=>{remaining=Math.max(0,Math.ceil((deadline-performance.now())/1000));document.querySelector('#timer').textContent=`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')}`;if(!remaining){stopTimer();document.querySelector('#timer-toggle').textContent='Restart timer';document.querySelector('#status').textContent='Time is up. Check with your teacher before moving on.';}},250);
}
function moveStep(delta){
  const lesson=selection.lesson;
  currentStep=Math.max(0,Math.min(lesson.steps.length-1,currentStep+delta));
  history.replaceState(null,'',location.pathname+location.search+'#step='+(currentStep+1));
  renderStep(true);
  try {
    const room=boundRoomForLesson(lesson);
    if(!room)return;
    saveRoomPlace(room,{...readRoomPlace(room),step:currentStep+1});
    document.querySelector('#guide-link').href=withRoomContext(classroomLessonPath(lesson,!teacher)+'#step='+(currentStep+1));
  } catch {
    const status=document.querySelector('#status'); status.classList.remove('sr-only');
    status.textContent='This step opened, but this browser could not save it for your class.';
  }
}
function navigate(grade,visit,option){
  location.href=selection.playbook?classroomPlaybookPath(grade,visit,teacher,option,selection.playbook):classroomPath(grade,visit,teacher);
}
async function copyText(text,message){try{await navigator.clipboard.writeText(text);document.querySelector('#status').textContent=message;}catch{const area=document.querySelector('#post-text');if(area){area.focus();area.select();document.querySelector('#status').textContent='Select Copy from your device menu to copy the highlighted text.';}else{document.querySelector('#status').textContent='Open the class screen and copy its address from your browser.';}}}
window.addEventListener('hashchange',render);window.addEventListener('pagehide',stopTimer);render();
