import { CLASSROOM_INTRO, TANK_INTRO, basketVisit, classroomSelection, classroomPath,
  classroomPlaybookPath, classroomLessonPath, classroomPost, classroomTeachingVisual, CLASS_SCREEN_VISUAL } from './model/classroom-lessons.js';
import { buildStudentLink, getPlaybook, KIDWIND_BINDER, KIDWIND_EVENT } from './model/playbooks.js';
import { browserPictureUrl, stepVisualsFor, finishedVisualFor } from './model/step-visuals.js';
import { openingStepVisuals } from './model/opening-step-visuals.js';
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
let selection = classroomSelection(location.search), currentStep = 0, timerId = null, remaining = 0, deadline = 0, running = false;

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
function yearEntry() {
  document.title=`CIRC HQ | ${teacher?'Choose a teaching guide':'Choose your lesson'}`;
  const playbook = selection.playbook;
  const alternate = getPlaybook(playbook === 'a' ? 'b' : 'a');
  const page = teacher ? 'classroom-guide.html' : 'classroom.html';
  const requested=Number(new URLSearchParams(location.search).get('grade'));
  const initialGrade=[5,6].includes(requested)?requested:null;
  const replayOrigin = teacher ? '?from=guide' : '';
  const lastClass = playbook === 'a' ? h('section', {className:'last-class', 'aria-labelledby':'last-class-heading'},
    h('h2', {id:'last-class-heading'}, 'Last class with Mr. Macek'),
    h('div', {className:'last-class-links'},
      h('article', {'data-last-grade':'5'}, h('h3', {},
        link('Grade 5 · Spot the AI change', 'real-or-fake.html'+replayOrigin)),
        p('Look at two photos. Point to one change, then check the original together.')),
      h('article', {'data-last-grade':'6'}, h('h3', {},
        link('Grade 6 · Wright brothers airplane basket challenge', 'wright-flyer.html'+replayOrigin)),
        p('Last week, teams built a Wright brothers airplane or tried their own design. The baskets held craft sticks, chopsticks, cardboard, foil and felt. Teams joined parts with pipe cleaners or used the supervised hot-glue station.')))) : null;
  const grade=h('select',{id:'grade',required:true},h('option',{value:'',selected:initialGrade===null},'Choose a grade'),gradeOptions(initialGrade));
  const visit=h('select',{id:'visit',required:true,disabled:true},h('option',{value:''},'Choose your grade first'));
  const open=h('button',{type:'submit',className:'lesson-action',disabled:true},teacher?'Open guide →':'Open lesson →');
  const fields=h('form',{className:'chooser year-entry-fields','aria-label':`Choose a ${selection.playbookName} lesson`},
    h('label',{},'Grade',grade),h('label',{className:'visit-label'},'Lesson',visit),open);
  const tableOpen = h('button', {type:'submit', className:'table-choice', value:'table', disabled:true}, 'Open table view');
  if (!teacher) fields.append(tableOpen);
  const preview=h('section',{className:'chooser-preview','aria-label':'Lesson preview'});
  const tankStarts = playbook === 'a' ? h('nav', {className:'tank-starts', 'aria-label':'Grade 6 CIRC Tank'},
    h('strong', {}, 'Grade 6 CIRC Tank'),
    link('Brainstorm your invention', classroomPlaybookPath(6, 10, teacher)),
    link('Start your first idea', classroomPlaybookPath(6, 7, teacher)),
    link('Start Basket Build', classroomPath(6, basketVisit, teacher))) : null;
  const windBinder = h('nav', {className:'tank-starts', 'aria-label':'Grade 5 KidWind binder'},
    h('strong', {}, 'Grade 5 KidWind'), h('span', {}, KIDWIND_EVENT),
    ...KIDWIND_BINDER.filter(item=>teacher || !item.teacherOnly).map(item=>link(item.label,item.url,{target:'_blank',rel:'noopener'})));
  root.replaceChildren(h('section',{className:'intro year-entry'},p(`${selection.playbookName} · ${selection.playbookYear}`,'eyebrow'),
    h('h1',{},teacher?'Pick the teaching guide':'Pick your lesson'),
    p(teacher?'Choose the grade and the lesson your class is ready for.':'Choose your grade and the lesson your teacher gives you.','goal'),fields,preview,tankStarts,windBinder,
    h('nav', {className:'table-quick-links', 'aria-label':'Table projects'}, link('3D tic-tac-toe table', boardPath()), link('Table walkthrough', 'walkthrough.html#table-computers')),
    h('p',{className:'muted'},link(`Open ${alternate.name} · ${alternate.year}`,buildStudentLink({playbook:alternate.id},page)))));
  if (lastClass) fields.before(lastClass);
  if (teacher) {
    const book = getPlaybook(playbook);
    const yearGuide = link(`Download ${book.name} · full teaching guide (PDF)`,
      `assets/guides/CIRC-Playbook-${playbook.toUpperCase()}.pdf`, {className:'resource-link'});
    root.append(card(title(`${book.name} from first visit to final reflection`), yearGuide,
        p(`${selection.lessons.length} numbered class meetings for each grade. Choose the meeting each class has reached.`),
        book.id === 'b' ? p('Use the meeting order to plan next year. Exact class dates depend on the 2027-28 school calendar and rotation.') : null,
        ...(book.id === 'b' ? [p(book.summary)] : []),
      ...(book.stationHold ? [details('October station rotation', p(book.stationHold),
        link('Station teaching guide (PDF)', 'assets/guides/CIRC-Station-Week-Teacher-Guide.pdf'))] : [])));
  }
  const book=getPlaybook(playbook);
  if(book.openingRotations?.length){
    root.append(card(title('Before A1: opening rotations'),
      ...book.openingRotations.map((rotation,index)=>details(`Opening rotation ${index+1} · ${rotation.title}`,
        smallTitle('Today’s goal'),p(rotation.goal),smallTitle('What to show your teacher'),p(rotation.evidence),
        actionFigure(openingStepVisuals[index].at(-1),'opening-finish'),smallTitle('Materials'),p(rotation.materials),
        h('ol',{className:'outline'},rotation.blocks.map(([minutes,directions],i)=>h('li',{},
          h('strong',{},`${minutes} min · ${openingStepVisuals[index][i].title}`),p(directions),actionFigure(openingStepVisuals[index][i],'outline-step-figure'))))))));
  }
  function populateLessons(){
    const chosen=Number(grade.value);
    for (const recent of lastClass?.querySelectorAll('[data-last-grade]') ?? []) {
      recent.hidden = Boolean(chosen) && Number(recent.dataset.lastGrade) !== chosen;
    }
    if (tankStarts) tankStarts.hidden = chosen !== 6;
    windBinder.hidden = chosen !== 5;
    const choices=chosen?classroomSelection(new URLSearchParams({playbook,grade:chosen})).lessons:[];
    const linkedMeeting = selection.explicitMeeting ? selection.meeting : null;
    visit.replaceChildren(h('option',{value:''},chosen?'Choose a lesson':'Choose your grade first'),...lessonOptions(choices,linkedMeeting));
    visit.disabled=!chosen;
    showPreview();
  }
  function pickedCurriculum() {
    const meeting = Number(visit.value) || (selection.explicitMeeting ? selection.meeting : null);
    return {playbook, grade:Number(grade.value)||null, meeting, option:meeting === selection.meeting ? selection.option : null};
  }
  function showPreview(){
    const curriculum = pickedCurriculum();
    document.querySelector('#guide-link').href = buildStudentLink(curriculum, teacher ? 'classroom.html' : 'classroom-guide.html');
    open.disabled=!visit.value;
    tableOpen.disabled=!visit.value;
    preview.hidden = !grade.value;
    if (preview.hidden) { preview.replaceChildren(); return; }
    const exampleNumber=playbook==='a'?4:1;
    const chosen=Boolean(visit.value);
    const lesson=classroomSelection(buildStudentLink({...curriculum,meeting:curriculum.meeting ?? exampleNumber},'')).lesson;
    preview.replaceChildren(h('div',{},h('h2',{},chosen?'Your lesson preview':'Inside a lesson'),
      h('p',{},h('strong',{},lesson.title)),p(lesson.goal)),
      actionFigure(finishedVisualFor(lesson),'chooser-preview-figure'));
  }
  populateLessons();
  grade.addEventListener('change',populateLessons);
  visit.addEventListener('change',showPreview);
  fields.addEventListener('submit',event=>{
    event.preventDefault();
    if (!grade.value || !visit.value) return;
    const href=buildStudentLink(pickedCurriculum(),page);
    location.href = event.submitter === tableOpen ? href + '&table=1' : href;
  });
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
  if (!teacher && params.get('project') === 'tic-tac-toe') { renderTable(); return; }
  const annual=Boolean(selection.playbook);
  document.querySelector('.brand').href=buildStudentLink({playbook:selection.playbook},'classroom.html');
  const requestedGrade=new URLSearchParams(location.search).get('grade');
  if(annual&&(!['5','6'].includes(requestedGrade)||!selection.explicitMeeting)){yearEntry();return;}
  const lesson=selection.lesson, requested=Number(new URLSearchParams(location.hash.slice(1)).get('step')??1);
  if (!teacher && params.get('table') === '1') { renderTable(lesson); return; }
  currentStep=Number.isInteger(requested)&&requested>=1&&requested<=lesson.steps.length?requested-1:0;
  document.title=`CIRC HQ | ${teacher?'Teacher guide: ':''}${lesson.title}`;
  document.querySelector('#guide-link').href=classroomLessonPath(lesson,!teacher);
  root.replaceChildren(h('section',{className:'intro'},
    h('div',{className:'badges'},h('span',{className:'badge'},`Grade ${lesson.grade}`),h('span',{className:'badge teal'},`${annual?`${selection.playbookName} · ${lesson.playbook.toUpperCase()}${lesson.meeting}`:`Visit ${lesson.visit}`} · ${lesson.minutes} minutes`)),
    p(teacher?'Ready to teach':'Learn together','eyebrow'),h('h1',{},lesson.title),
    h('div',{className:'table-quick-links screen-only'},link('Open table view',tablePath(lesson))),lessonGoal(lesson)),
    teacher?teacherView(lesson):studentView(lesson),chooser(),route());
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
  }else renderStep();
}
function boardPath() {
  return 'classroom.html?project=tic-tac-toe';
}

function tablePath(lesson) {
  return classroomLessonPath(lesson) + '&table=1';
}

function renderTable(lesson = null) {
  const checkpoints = lesson ? tableCheckpoints(lesson, stepVisualsFor(lesson)) : boardChallenge.checkpoints;
  const name = lesson?.title ?? boardChallenge.title;
  const address = lesson ? tablePath(lesson) : boardPath();
  const chooserUrl = buildStudentLink({playbook:lesson?.playbook ?? 'a', grade:lesson?.grade}, 'classroom.html');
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
      h('nav', {className:'table-links','aria-label':'Project views'}, link('Choose another lesson',chooserUrl),
        lesson ? link('Full lesson',classroomLessonPath(lesson)) : link('Teacher walkthrough','walkthrough.html#table-computers'))),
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

function studentView(lesson) {
  return h('div',{},h('div',{className:'layout'},h('div',{},
    h('section',{id:'step-card',className:'card step-card','aria-label':'Current lesson step'}),
    h('div',{className:'step-actions screen-only'},button('← Back','previous'),button('Next step →','next',lesson.playbook?'lesson-action':'primary')),
    details('What is CIRC HQ?',p(CLASSROOM_INTRO),lesson.ref==='classroom:tank-kickoff'?p(TANK_INTRO):null),
    lesson.bladeGuide ? details(lesson.bladeGuide.title, actionFigure(lesson.bladeGuide.picture), list(lesson.bladeGuide.directions)) : null,
    details(`All ${lesson.steps.length} steps at a glance`,outline(lesson)),
    h('section',{className:'print-only'},title('Follow these steps'),outline(lesson,true))),
    h('aside',{className:'side-stack','aria-label':'Lesson materials and finish check'},
      h('section',{className:'card check'},title('Before you leave'),p(lesson.turnIn)),
      card(title('Get ready'),h('ul',{className:'materials'},lesson.materials.map(value=>h('li',{},value)))),
      ...(lesson.resources.some(item=>!item.teacherOnly)?[card(title('Open what you need'),resources(lesson))]:[]))),
    details('No device or supplies? Your backup plan',p(lesson.fallback),paperView(lesson)),
    details('Work safely',p(lesson.safety)));
}
function teachingFigure(visual) {
  const url='assets/teaching/'+visual.file;
  return h('figure',{className:'teaching-figure'},h('a',{href:url,target:'_blank',rel:'noopener','aria-label':'Enlarge: '+visual.title},
    h('img',{src:url,alt:visual.title,loading:'lazy'})),h('figcaption',{},p(visual.caption),link('Enlarge image',url,{target:'_blank',rel:'noopener'})));
}
function lessonGoal(lesson) {
  const example = finishedVisualFor(lesson);
  const goal = h('div', {className:'goal-details'}, h('h2', {}, 'Today’s goal'),
    p(lesson.goal, 'goal'), h('h3', {}, 'What to show your teacher'), p(lesson.turnIn));
  return h('div', {className:'goal-and-example'}, goal,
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
      h('section',{className:'card wide'},title(`3. Teach the ${lesson.minutes}-minute lesson`),lesson.steps.map((item,index)=>h('section',{className:'teacher-step'},
        h('h3',{},h('span',{},`${index+1}. ${item.label}`),h('span',{className:'timing'},`${item.minutes} min`)),
        actionFigure(stepVisuals[index], 'teacher-step-figure'), list(item.directions),
        item.teacherDirections?.length?h('div',{className:'teacher-cue'},h('strong',{},'Your cue'),list(item.teacherDirections)):null))),
      h('section',{className:'card check wide'},title('4. Check the work and reset'),p(lesson.turnIn),p(lesson.success),
        lesson.cleanup?.length?details('Cleanup directions',list(lesson.cleanup)):null,details('If something does not work',p(lesson.fallback),paperView(lesson))),
      card(title('Teaching notes'),details('See the student screen controls',teachingFigure(CLASS_SCREEN_VISUAL)),list(lesson.teacherNotes??[]),smallTitle('Ready early?'),p(lesson.extension),p('Record what this class actually finished in your existing private teaching record. Repeat this visit if needed; opening a lesson does not mark it taught.','muted'),link('Open full CIRC HQ','index.html')),
      h('section',{className:'card wide screen-only'},p('Same lesson, same directions','eyebrow'),title('Matching Teams post'),
        p('This text is ready to copy. Use the existing class’s CIRC channel and update a matching post instead of duplicating it. Copying does not publish anything.'),
        localPreview?p('Preview lesson links work only on this computer. Use the published lesson link for Teams.','notice'):null,
        h('label',{for:'post-text',className:'sr-only'},'Matching class post'),h('textarea',{id:'post-text',className:'post-text',readonly:true,value:classroomPost(lesson,location.href)}),
        h('div',{className:'button-row'},button('Copy post text','copy-post')),
        p('For Grade 5, post the visit actually being taught, not the entire winter route. Update the next post and guide together when your teaching plan changes.','muted'))));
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
    h('ul',{className:'directions'},item.directions.map(value=>h('li',{},value))),
    item.teacherDirections?.length ? details('What to demonstrate', list(item.teacherDirections)) : null,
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
function stopTimer(){clearInterval(timerId);timerId=null;running=false;}
function toggleTimer(){
  if(running){remaining=Math.max(0,Math.ceil((deadline-performance.now())/1000));stopTimer();document.querySelector('#timer-toggle').textContent='Resume timer';return;}
  if(remaining===0)remaining=selection.lesson.steps[currentStep].minutes*60;
  deadline=performance.now()+remaining*1000;running=true;document.querySelector('#timer-toggle').textContent='Pause';
  timerId=setInterval(()=>{remaining=Math.max(0,Math.ceil((deadline-performance.now())/1000));document.querySelector('#timer').textContent=`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')}`;if(!remaining){stopTimer();document.querySelector('#timer-toggle').textContent='Restart timer';document.querySelector('#status').textContent='Time is up. Check with your teacher before moving on.';}},250);
}
function moveStep(delta){currentStep=Math.max(0,Math.min(selection.lesson.steps.length-1,currentStep+delta));history.replaceState(null,'',`${location.pathname}${location.search}#step=${currentStep+1}`);renderStep(true);}
function navigate(grade,visit,option){
  location.href=selection.playbook?classroomPlaybookPath(grade,visit,teacher,option,selection.playbook):classroomPath(grade,visit,teacher);
}
async function copyText(text,message){try{await navigator.clipboard.writeText(text);document.querySelector('#status').textContent=message;}catch{const area=document.querySelector('#post-text');if(area){area.focus();area.select();document.querySelector('#status').textContent='Select Copy from your device menu to copy the highlighted text.';}else{document.querySelector('#status').textContent='Open the class screen and copy its address from your browser.';}}}
window.addEventListener('hashchange',render);window.addEventListener('pagehide',stopTimer);render();
