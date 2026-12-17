import { classroomPlaybookPath, classroomSelection, classroomPath, basketVisit } from './model/classroom-lessons.js';
import { buildStudentLink, parseStudentLink, getMeeting, getPlaybook, KIDWIND_BINDER, KIDWIND_EVENT } from './model/playbooks.js';
import { openingStepVisuals } from './model/opening-step-visuals.js';
import { browserPictureUrl } from './model/step-visuals.js';
import { listRooms, addRoom, selectRoom, readRoomPlace, clearActiveRoom, withRoomContext, saveRoomPlace } from './model/classroom-resume.js';

export function classroomEntryIntent(search = '', hash = '') {
  const params = new URLSearchParams(search);
  const grade = ['5', '6'].includes(params.get('grade')) ? Number(params.get('grade')) : null;
  const supplement = parseStudentLink(params.toString()).lesson;
  if (supplement) return {target:buildStudentLink({lesson:supplement,grade}, 'student.html')};
  if (params.has('hub') || params.has('project') || (!params.has('playbook') && params.has('visit'))) return null;
  const playbook = getPlaybook(params.get('playbook'))?.id ?? 'a';
  const meeting = Number(params.get('meeting'));
  const table = params.get('table') === '1';
  const step = Math.max(1, Math.trunc(Number(new URLSearchParams(hash.replace(/^#/, '')).get('step'))) || 1);
  if (Number.isInteger(meeting) && getMeeting(playbook, meeting)) {
    if (grade && params.get('playbook') === playbook) return null;
    return {grade, playbook, meeting, option:params.get('option') === 'on-track' ? 'on-track' : null, table, step};
  }
  if (table) return null;
  return {grade, playbook};
}

function urlFor(place, teacher, table = false) {
  const path = classroomPlaybookPath(place.grade, place.meeting, teacher, place.option, place.playbook);
  return path + (table && !teacher ? '&table=1' : '#step=' + place.step);
}

function bookLessons(grade, playbook, meeting, option) {
  const query = new URLSearchParams({grade:String(grade),playbook,meeting:String(meeting || 1)});
  if (option === 'on-track') query.set('option', option);
  return classroomSelection(query);
}

function dateLabel(value) {
  if (!value) return 'No teaching date set';
  const [year, month, day] = value.split('-').map(Number);
  return 'Approximate teaching date · '+new Intl.DateTimeFormat('en-US', {weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
    .format(new Date(Date.UTC(year,month-1,day)));
}

export function renderClassroomStart({root, h, teacher, intent, navigate = path => location.assign(path)}) {
  const el = (tag, attrs, ...kids) => h(tag, attrs, ...kids);
  const btn = (id, label, onClick, cls = '') => {
    const b = el('button', {type:'button',id,className:cls},label);
    b.addEventListener('click',onClick);
    return b;
  };
  const opt = (value, label) => el('option', {value},label);
  const lbl = (text, control) => el('label',{className:'start-label'}, text, control);
  const a = (label, href) => {
    const link = el('a',{href},label);
    if (href.startsWith('classroom') && href.includes('?')) link.addEventListener('click',clearActiveRoom);
    return link;
  };
  const focusHeading = () => root.querySelector('h1')?.focus();
  const next = (place, room, table = false) => {
    const lesson = bookLessons(place.grade,place.playbook,place.meeting,place.option).lesson;
    place = {...place,step:Math.min(Math.max(1,place.step || 1),lesson.steps.length)};
    if (room) selectRoom(room);
    else { try {clearActiveRoom();} catch { /* Anonymous links work without storage. */ } }
    const href = urlFor(place,teacher,table);
    navigate(room ? withRoomContext(href) : href);
  };
  let grade = intent.grade;
  let chosenId = null;
  // Entering the chooser ends the active lesson session. A deliberate Open starts a new one.
  try {clearActiveRoom();} catch { /* Anonymous links work without storage. */ }
  document.title = 'CIRC HQ | ' + (teacher ? 'Start a teaching guide' : 'Start class');
  function paint(focus = false) {
    document.body.dataset.startScreen = grade ? 'classes' : 'grades';
    document.querySelector('#guide-link').href = buildStudentLink({playbook:intent.playbook,grade,meeting:intent.meeting,option:intent.option},teacher ? 'classroom.html' : 'classroom-guide.html');
    const shell = el('section',{id:'classroom-start',className:'start-shell'});
    root.replaceChildren(shell);
    if (!grade) {
      shell.append(el('p',{className:'eyebrow'}, teacher ? 'CIRC HQ · Teacher guide' : 'CIRC HQ · Learn together'),
        el('h1',{tabindex:'-1'},'Choose your grade'),
        el('p',{className:'start-intro'},intent.meeting ? 'Your lesson link is ready. Choose the grade using it.' : 'Then choose your class to pick up where you left off.'));
      const group = el('div',{className:'grade-tiles'});
      for (const n of [5,6]) {
        const b = el('button',{type:'button','data-grade':n,'aria-label':'Grade '+n},
          el('span',{className:'grade-lead','aria-hidden':'true'},'Grade'), el('strong',{'aria-hidden':'true'},String(n)));
        b.addEventListener('click',() => {
          grade = n;
          if (intent.meeting) next({...intent,grade},null,intent.table);
          else paint(true);
        });
        group.append(b);
      }
      shell.append(group);
      if (focus) focusHeading();
      return;
    }
    if (intent.meeting) { next({...intent,grade},null,intent.table); return; }
    let rooms = [], storageWarning = '';
    try {rooms = listRooms(grade,{teacher});} catch {storageWarning='This device could not read its saved classes. Existing records are unchanged.';}
    function startingPlace(room) {
      const place = readRoomPlace(room);
      if (place.saved || intent.playbook === place.playbook) return place;
      return {...place, playbook:intent.playbook, meeting:getPlaybook(intent.playbook).nextMeeting,option:null,step:1};
    }
    let room = rooms.find(item => item.id === chosenId) ?? null;
    const roomList = el('select',{id:'room-select'},opt('','Choose a class'),rooms.map(item=>opt(item.id,item.label)));
    roomList.value = room?.id ?? '';
    const summary = el('div',{id:'room-place','aria-live':'polite'});
    const open = btn('open-room','Open class lesson',() => {
      if (!room) return;
      try {
        let place = startingPlace(room);
        place=saveRoomPlace(room,place);
        next(place,room);
      } catch {summary.replaceChildren(el('p',{role:'alert'},'This device could not open the saved class. Check browser storage and try again.'));}
    },'primary');
    const name = el('input',{id:'new-room-name',type:'text',required:true,maxlength:64,placeholder:'For example, Blue Table',autocomplete:'off'});
    const msg = el('p', {id:'room-message',role:'status',className:'start-note'});
    const addForm = el('form',{className:'room-add'},lbl('Class nickname',name),
      el('button',{type:'submit',id:'add-room'},'Add class'),msg);
    addForm.addEventListener('submit',e=>{
      e.preventDefault();
      const value = name.value.trim();
      if (!value) {msg.textContent='Enter a class nickname.';name.focus();return;}
      try {
        const added = addRoom(grade,value);
        if (!added) {msg.textContent='The class could not be added. Check the nickname or choose a class above.';return;}
        chosenId = added.id; paint();
        root.querySelector('#open-room')?.focus();
      } catch {msg.textContent='The class could not be saved. Check the nickname and browser storage, then try again.';}
    });
    const add = el('details',{className:'start-disclosure',open:!rooms.length},
      el('summary',{},rooms.length ? 'Add another class on this device' : 'Add the first class on this device'),
      el('p',{},'Use a group nickname. Leave student names out.'),addForm);
    shell.append(el('div',{className:'start-topline'},el('p',{className:'eyebrow'},'CIRC HQ · Grade '+grade),btn('change-grade','Change grade',()=>{grade=null;chosenId=null;paint(true);})),
      el('h1',{tabindex:'-1'},'Choose your class'),
      el('p',{className:'start-intro'},'Each class has its own saved lesson and step on this device.'),
      el('div',{className:'room-grid'},lbl('Grade '+grade+' classes',roomList),open),summary,add);
    const panel = teacher ? teacherPanel() : null;
    if (panel) shell.append(panel.view);
    const hubBase = teacher ? 'classroom-guide.html' : 'classroom.html';
    const hubCard = el('section',{className:'start-panel project-hub-quick','aria-labelledby':'project-hub-quick-title'},
      el('p',{className:'eyebrow'},teacher ? 'Teacher walkthrough & 1-page papers' : 'Finished Project 1? Need an easy paper?'),
      el('h2',{id:'project-hub-quick-title'},'Project #2 Run & Easy Papers'),
      el('p',{className:'start-hub-desc'},teacher
        ? 'Give finished students a second project run in 30 seconds, or project and print the 1-page PowerPoint, Essay, and Presentation walkthroughs.'
        : 'Done with Project 1? Start a second project run here, or use the easy 1-page layout for your PowerPoint, Short Essay, or Presentation.'),
      el('div',{className:'project-hub-grid'},
        a('Start Project #2 Run', hubBase+'?hub=project2&grade='+grade),
        a('PowerPoint (4 Slides)', hubBase+'?hub=powerpoint&grade='+grade),
        a('Short Essay (4 Boxes)', hubBase+'?hub=essay&grade='+grade),
        a('Presentation (45s Pitch)', hubBase+'?hub=presentation&grade='+grade)));
    shell.append(hubCard);
    const extras = el('details',{className:'start-disclosure'},el('summary',{},'Class resources'),
      grade === 5 ? el('section',{'aria-label':'Grade 5 KidWind binder'},el('h3',{},'Grade 5 KidWind'),
        el('p',{},KIDWIND_EVENT),el('ul',{},KIDWIND_BINDER.filter(item=>teacher || !item.teacherOnly).map(item=>el('li',{},a(item.label,item.url))))) : null,
      el('ul',{},grade === 6 ? [
        el('li',{},a('CIRC Tank: Build Day 1 (Start Here)','circ-tank.html'+(teacher?'?from=guide':''))),
        el('li',{},a('Brainstorm your invention',classroomPlaybookPath(6,10,teacher))),
        el('li',{},a('Start your first idea',classroomPlaybookPath(6,7,teacher))),
        el('li',{},a('Start Basket Build',classroomPath(6,basketVisit,teacher))),
        el('li',{},a('Wright brothers airplane basket challenge','wright-flyer.html'+(teacher?'?from=guide':'')))
      ] : el('li',{},a('Spot the AI change','real-or-fake.html'+(teacher?'?from=guide':''))),
      el('li',{},a('3D tic-tac-toe table','classroom.html?project=tic-tac-toe')),
      el('li',{},a('Table walkthrough','walkthrough.html#table-computers'))));
    extras.append(a('Browse all student lessons','student.html#browse'));
    if (intent.playbook === 'a') {
      const rotations=getPlaybook('a').openingRotations;
      for (const [i,r] of rotations.entries()) {
        extras.append(el('details',{className:'start-disclosure'},el('summary',{},'Opening rotation '+(i+1)+' · '+r.title),el('p',{},r.goal),
          el('p',{},r.evidence),el('p',{},r.materials),el('ol',{},r.blocks.map(([min,directions],j)=>{
            const visual=openingStepVisuals[i][j];
            return el('li',{},el('strong',{},min+' min · '+visual.title),el('p',{},directions),
              el('figure',{className:'outline-step-figure'},el('img',{src:browserPictureUrl(visual),alt:visual.alt,loading:'lazy'}),el('figcaption',{},visual.caption)));
          }))));
      }
    }
    if (teacher) {
      for (const id of ['a','b']) extras.append(a(getPlaybook(id).name+' · full teaching guide (PDF)','assets/guides/CIRC-Playbook-'+id.toUpperCase()+'.pdf'));
      extras.append(a('Import or manage my schedule','index.html?view=teacher'));
      extras.append(a('Station teaching guide (PDF)','assets/guides/CIRC-Station-Week-Teacher-Guide.pdf'));
    }
    shell.append(extras);
    function updateRoom() {
      room = rooms.find(item=>item.id === roomList.value) ?? null;
      chosenId = room?.id ?? null;
      open.disabled = !room;
      let place = null, warning = storageWarning;
      try {place = room ? startingPlace(room) : null;} catch {warning='This class record could not be read. It has been left untouched.';}
      open.disabled = !place;
      open.textContent = place?.saved ? 'Resume class' : 'Start class';
      if (warning) summary.replaceChildren(el('p',{role:'alert'},warning));
      else if (!place) summary.replaceChildren(el('p',{},rooms.length?'Select a class to see its place.':'There are no classes for this grade on this device yet.'));
      else {
        const {lesson} = bookLessons(grade,place.playbook,place.meeting,place.option);
        const step = Math.min(Math.max(1,place.step),lesson.steps.length);
        summary.replaceChildren(el('strong',{},(place.saved ? 'Saved lesson' : 'Suggested lesson')+' · '+place.playbook.toUpperCase()+place.meeting+' · '+lesson.title),
          el('p',{},'Step '+step+' of '+lesson.steps.length+' · '+lesson.steps[step-1].label),el('p',{},dateLabel(place.plannedDate)));
      }
      if (panel) panel.reset(place,Boolean(warning));
    }
    function teacherPanel() {
      const book = el('select',{id:'browse-playbook'},...['a','b'].map(id=>opt(id,getPlaybook(id).name+' · '+getPlaybook(id).year)));
      const meeting = el('select',{id:'browse-meeting'}),choice = el('select',{id:'browse-option'}),step = el('select',{id:'browse-step'});
      const date = el('input',{id:'browse-date',type:'date'});
      const choiceField = lbl('Flex lesson choice',choice);
      function value() {return {grade,playbook:book.value,meeting:Number(meeting.value),option:choiceField.hidden ? null : choice.value,step:Number(step.value),plannedDate:date.value};}
      const status = el('p',{role:'status',className:'start-note'});
      const save = btn('save-room','Save and open for this class',()=>{
        if (!room) return;
        try {
          const saved = saveRoomPlace(room,value());
          if (!saved) {status.textContent='The class position could not be saved on this device.';return;}
          next(saved,room);
        } catch {status.textContent='The class position could not be saved on this device.';}
      },'primary');
      const preview = btn('preview-lesson','Preview without saving',()=>next(value(),null));
      const view = el('section',{className:'start-panel','aria-labelledby':'picker-heading'},el('h2',{id:'picker-heading'},'Choose a lesson to teach'),
        el('p',{},'Preview any meeting, or select a class above to save its lesson, step and optional date.'),
        el('div',{className:'browse-grid'},lbl('Playbook',book),lbl('Meeting',meeting),choiceField,lbl('Step',step),lbl('Approximate teaching date (optional)',date)),
        el('div',{className:'start-actions'},save,preview),status);
      function populateMeetings(want=1) {
        const lessons = bookLessons(grade,book.value,1).lessons,groups = new Map();
        for (const lesson of lessons) {
          if (!groups.has(lesson.unit)) groups.set(lesson.unit,el('optgroup',{label:lesson.unit}));
          groups.get(lesson.unit).append(opt(lesson.meeting,book.value.toUpperCase()+lesson.meeting+' · '+lesson.title));
        }
        meeting.replaceChildren(...groups.values());meeting.value=String(want);
      }
      function populateChoice(want=null) {
        const {lesson} = bookLessons(grade,book.value,Number(meeting.value),want);
        choice.replaceChildren(...lesson.choices.map(item=>opt(item.id,item.label+' · '+item.title)));
        choiceField.hidden = !lesson.choices.length;
        if (!choiceField.hidden) choice.value=want === 'on-track' ? 'on-track' : 'catch-up';
      }
      function populateSteps(want=1) {
        const p = value();
        const {lesson} = bookLessons(grade,p.playbook,p.meeting,p.option);
        step.replaceChildren(...lesson.steps.map((item,i)=>opt(i+1,(i+1)+'. '+item.label)));
        step.value=String(Math.min(Math.max(1,want),lesson.steps.length));
      }
      book.addEventListener('change',()=>{populateMeetings();populateChoice();populateSteps();});
      meeting.addEventListener('change',()=>{populateChoice();populateSteps();});
      choice.addEventListener('change',()=>populateSteps());
      return {view,reset(place,blocked){book.value=place?.playbook ?? intent.playbook;date.value=place?.plannedDate ?? '';
        populateMeetings(place?.meeting);populateChoice(place?.option);populateSteps(place?.step);save.disabled=!room || blocked;status.textContent='';}};
    }
    roomList.addEventListener('change',updateRoom);
    updateRoom();
    if (focus) focusHeading();
  }
  paint();
}
