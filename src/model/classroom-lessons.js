// A small classroom entrance over the existing curriculum. No accounts,
// schedule, student data, browser storage or network requests belong here.
import { buildStudentLink, getLessonForRef, getMeeting, getPlaybook, listMeetings, parseStudentLink, resolveMeeting } from './playbooks.js';
import { handoutForRef } from './lesson-finder.js';
import { stepVisualsFor } from './step-visuals.js';

export const CLASSROOM_INTRO = 'CIRC HQ is our home for creating, investigating, reading and learning, and solving problems together. Here you will find today’s goal, one step at a time, and the materials you need. Follow the step your teacher is showing.';
export const CLASS_SCREEN_VISUAL = {
  file:'student-controls.webp', title:'How to run the class screen',
  caption:'Actual student screen from B6. Point to the current step, use Start timer if helpful, and select Next step when the class is ready. Back revisits a step.'
};
export function classroomTeachingVisual(ref) {
  if (ref==='year:b-meter-voltage' || ref==='year:kidwind-electric-baseline') return {file:'meter-voltage.webp',title:'Show the two voltage contacts',caption:'Before students measure, point to COM and V on the actual meter. Trace the leads to opposite ends of the single AA holder. The display in this diagram is a practice example.'};
  if (ref==='year:b-meter-path') return {file:'meter-continuity.webp',title:'Compare a joined wire, a gap and a resistor',caption:'Remove all power. Let students predict the joined and open readings, check both in continuity mode, then switch to ohms for the loose resistor.'};
  if (ref.startsWith('year:b-cad-')) return {file:'arcade-gate.webp',title:'Measure the gate from the inside edges',caption:'Point out the 20 mm token and the 22 mm opening. Ask a partner to check the opening at both ends of the rails. A centered token leaves 1 mm on each side.'};
  if (ref.startsWith('year:makey-circuit-') || ref.startsWith('year:tank-operation-')) return {file:'operation-feedback.webp',title:'Show what a clean lift and a rim touch do',caption:'These are actual station screens from keyboard practice. Trace SPACE to the rim and EARTH to the retrieval tool. A held touch counts once. Release and repeat to check the board in class.'};
  if (ref.startsWith('year:kidwind-electric-')) return {file:'wind-electric.webp',title:'Show where the voltage is read',caption:'Trace the two points on opposite ends of the known resistor. For each real trial, calculate power from that voltage and the recorded resistance before finding the mean.'};
  if (['year:kidwind-lift','year:kidwind-variable','year:kidwind-best','year:kidwind-share'].includes(ref)) return {file:'wind-lift.webp',title:'Set the same start line each trial',caption:'Point to the fixed cup load, start line and 20 cm stop. Students measure lift over 10 seconds. Switch the fan off before a team changes or resets anything.'};
  if (ref.startsWith('year:tinker-')) return {file:'skate-park.webp',title:'Check the size of a park piece',caption:'Show length, width and height in the size box. Compare the drawing with the student model. Before testing, check that the base is flat and at least 40 mm wide.'};
  if (ref==='classroom:tank-kickoff' || ref==='year:tank-notice') return {file:'tank-sketch.webp',title:'Model a labeled idea sketch',caption:'This example comes from the actual first-idea lesson. Point to the raised edge, identify who it helps, and explain how you would test whether the pencil stays put.'};
  return null;
}
// Real classroom photos of finished student work. Each photo shows the build only: no students, names or faces.
const classPhoto = (number, title, alt, caption) => ({ src:`assets/teaching/class-board-${number}.webp`, title, alt, caption });
const CARDBOARD_CLASS_GALLERY = {
  title:'Real boards from our class',
  note:'Students built these 3D tic-tac-toe boards with slots, plastic screws and brackets. Tap a photo to make it bigger. What would you try on yours?',
  photos:[
    classPhoto(1,'Plain cardboard board, corner view','A plain brown cardboard 3D tic-tac-toe board standing on a white table, seen from one corner. Two upright pieces cross two flat pieces, with orange plastic screws at the joins.','Four slotted pieces slide together. Orange screws hold the joins tight.'),
    classPhoto(2,'Plain cardboard board, front view','The same plain cardboard board seen from the front. The crossing pieces make a tic-tac-toe grid shape that stands by itself.','Look for the tic-tac-toe grid. It stands up by itself.'),
    classPhoto(3,'Red box board, corner view','A 3D tic-tac-toe board cut from a red printed box, standing on a wooden table. Orange plastic brackets and blue screws hold the pieces where they cross.','This team reused a printed box and added orange brackets where the pieces cross.'),
    classPhoto(4,'Red box board, bracket side','The red box board turned to show three orange brackets with blue screws along one side.','Brackets on this side keep the walls straight.'),
    classPhoto(5,'Red box board, front view','The red box board seen from the front. Two upright pieces and two flat pieces make a tic-tac-toe grid with open spaces.','From the front you can see every space in the grid.'),
    classPhoto(6,'Red box board, standing tall','The red box board standing by itself in the middle of a wooden table with nothing holding it up.','It stands with no hands. That is the test for a strong join.'),
    classPhoto(7,'Red box board, lying flat','The red box board lying on its side on a wooden table, showing the crossing walls and brackets from above.','Lay it down and look from above. You can see how the pieces cross.')
  ]
};
export function classroomClassGallery(ref) {
  return ref==='year:circ-cardboard' ? CARDBOARD_CLASS_GALLERY : null;
}
export const TANK_INTRO = 'CIRC Tank is our invention project. Notice a small problem, design an idea that helps someone, test it, and improve it. Today is only the beginning: brainstorm, make one labeled sketch, and give Mr. Macek a 30-second elevator pitch.';

const step = (label, minutes, directions, teacherDirections = []) => ({ label, minutes, directions, teacherDirections });
const kickoff = {
  ref: 'classroom:tank-kickoff', title: 'CIRC Tank: your first idea', goal: 'I can explain a problem, sketch one idea that helps, and pitch it in 30 seconds.',
  materials: ['One sheet of paper', 'Pencil', 'Optional crayons or colored pencils'],
  prep: ['Have one sheet of paper and a pencil ready per student. Plain paper works if you cannot print.', 'Open this lesson before students arrive. Draw a simple pencil-tray example or use the example on the screen.', 'Plan to hear pitches while students sketch. At 30 seconds each, 30 students need 15 minutes before transitions; do not leave all pitches for the last five minutes.'],
  safety: 'Choose a small, practical problem. Do not make a classmate the problem or use anyone’s private information.',
  turnIn: 'Hand Mr. Macek ONE labeled sketch with your name and class, and deliver your 30-second pitch to him before dismissal.',
  success: 'I can name who needs help, describe the problem, point to the part of my sketch that helps, and explain my idea in 30 seconds.',
  fallback: 'Use plain paper. Draw, point to labels and explain your idea to Mr. Macek. No device, account, survey or video is needed.',
  extension: 'Improve a label or rehearse your pitch quietly. Keep the same single sketch.',
  intro: 'Welcome to CIRC Tank. Think about a small problem you notice at school, at home, or in something you enjoy. Today, you get to be the person who comes up with a way to make it better. Your idea can be a new invention or an improvement to something that already exists. It does not need to be expensive, complicated, or perfect. It needs to help someone with a real problem. By the end of class, I want to see a labeled sketch and hear your 30-second elevator pitch. Tell me who you want to help, what the problem is, and how your idea could work. Today is your starting point. I want to hear your thinking.',
  teacherNotes: ['The interest survey is for another visit. No essay, second sketch, finished build or purchase is due today.', 'Rehearse with a partner, but each student speaks to Mr. Macek. Keep any private pitch checklist off the projected screen.', 'If a student needs help starting, offer: pencils roll away, a book will not stay open, or game pieces get mixed up.'],
  resources: [{ label: 'One-page idea sheet (PDF)', url: 'assets/guides/CIRC-Tank-First-Idea.pdf', description: 'One sketch and a short pitch frame. Plain paper is also fine.' }],
  steps: [
    step('Welcome to CIRC Tank', 3, [TANK_INTRO, 'By the end: one labeled sketch and a 30-second pitch to Mr. Macek.'], ['Read the introduction. Point to the two finish requirements.']),
    step('Watch one simple example', 3, ['Problem: pencils roll off a desk.', 'Idea: a small tray with a raised edge. The edge keeps pencils on the desk.', 'Example pitch: “Students lose pencils when they roll off their desks. My idea is a small tray with a raised edge. It gives the pencil a place to stay, so students can keep working. I would test whether it stays in place when the desk is bumped.”'], ['Sketch a rectangle and label “raised edge” and “pencil space.” Explain how the label connects to the problem.']),
    step('Brainstorm, then choose', 5, ['Think of a few small problems at school, at home, or in something you enjoy.', 'Choose ONE problem. Who needs help? When does it happen?', 'Tell a partner: “I want to help ___ when ___.”'], ['Circulate and help students narrow a big idea to one useful job.']),
    step('Make ONE labeled sketch', 16, ['Draw your idea. Label the important parts and show how it helps.', 'Prepare: “My idea helps ___. The problem is ___. My idea works by ___.”', 'Mr. Macek will hear individual 30-second pitches while everyone works. Be ready when he comes to you.'], ['Start individual pitches now. Continue through the next work block. Quietly track who you have heard; keep transitions short.']),
    step('Finish your pitch and labels', 5, ['If you have not pitched to Mr. Macek yet, let him know now.', 'Check: can someone understand how your idea helps from the labels?', 'Practice quietly with a partner while waiting.'], ['Finish remaining pitches. Give one specific next step, not a new assignment.']),
    step('Hand in and reset', 3, ['Put your name and class on the sketch. Hand it to Mr. Macek.', 'Return supplies and clear your table.', 'Your first idea is a starting point. We will test and improve ideas in later classes.'], ['Collect sketches by class. Note unfinished individual pitches privately so no student is silently missed.'])
  ]
};
const quickDraw = {
  ref: 'classroom:quick-draw', title: 'Quick Draw: can AI recognize your sketch?', goal: 'I can use specific details and explain what I notice about how AI recognizes patterns.',
  materials: ['School device, when available', 'Pencil and paper for notes or the paper option'],
  prep: ['Open Quick Draw on a school device before class and check that it loads and makes guesses.', 'Project one demonstration round. Keep volume low enough for instruction.', 'If the website is blocked, use the complete paper activity below. Do not spend class resetting student accounts.'],
  safety: 'Draw the prompted objects only. Leave out names and personal information. Follow your teacher’s device directions.',
  turnIn: 'Share one example of a detail that helped recognition and one change you would try. Use the observation sheet if your teacher asks for a written response.',
  success: 'I can compare a recognized drawing with a missed drawing and point to a specific detail instead of only saying “it was good.”',
  fallback: 'Paper version: partners take turns drawing a simple object without words, while the other guesses. Add one detail, try again and explain what changed. These are human guesses; do not call them AI results.',
  extension: 'Try drawing the same kind of object with fewer lines. Explain which details you kept and why.',
  intro: 'Today we are investigating, not competing for the best artwork. We will see what an AI guesses as we draw, then use specific examples to explain which details seemed to help. It can get things wrong. A missed guess gives us something to investigate.',
  teacherNotes: ['Use the existing Quick Draw CIRC post; do not make a duplicate.', 'Ask “Which detail changed the guess?” Avoid treating a correct guess as proof that the computer understands an object the way a person does.'],
  resources: [
    { label: 'Open Google Quick Draw', url: 'https://quickdraw.withgoogle.com/', description: 'Use when your teacher starts the drawing activity. No new account is needed for this lesson.' },
    { label: 'Observation sheet (PDF)', url: 'assets/guides/CIRC-Quick-Draw-Observations.pdf', description: 'Optional short response, with a complete paper alternative.' }
  ],
  steps: [
    step('Notice the goal', 3, ['Today we investigate which drawing details help a guess.', 'You do not have to be an artist. Use the prompted objects and keep personal information out.'], ['Read the introduction and state that observations matter more than a score.']),
    step('Watch and predict', 5, ['Watch Mr. Macek draw one prompted object.', 'Before the next line, predict a detail that might help.', 'Notice whether the guess changes.'], ['Demonstrate one round. If blocked, switch to the paper version immediately.']),
    step('Try a round', 10, ['Open Quick Draw and choose “Let’s Draw!”', 'Read each prompt and sketch before time runs out.', 'Watch the guesses change as you add details.'], ['Circulate and check that students can see the prompts. No ranking or fastest-finisher requirement.']),
    step('Compare two examples', 8, ['Choose a drawing it recognized and a drawing it missed. If none was missed, compare a quick guess with a slower one.', 'Point to a detail that seemed to help.', 'Explain one change you would try.'], ['Ask for a visible detail as evidence. Offer the observation sheet or a spoken response.']),
    step('Share what you noticed', 6, ['Tell a partner: “I noticed ___ when I added ___.”', 'Listen for something similar or different in your partner’s example.', 'Share one observation with the class when invited.'], ['Hear examples from several students, including a missed guess.']),
    step('Close and reset', 3, ['Close the activity when asked and return your device.', 'Be ready to explain one useful detail and one change you would try.', 'Leave your workspace ready for the next class.'], ['Collect observations only if assigned; record what this class actually completed.'])
  ]
};

const basketBuild = {
  ref: 'classroom:basket-build',
  title: 'Basket Build: make something useful',
  goal: 'Build something another team can use. Show what it does and how each teammate helped.',
  materials: ['One team basket with chopsticks and felt', 'Cardboard scraps and tape', 'At the stations: cardboard cutters, ChompSaw and hot glue'],
  prep: ['Set out a basket per group with felt, chopsticks, tape and a few pre-cut cardboard pieces. Save a spare chopstick or tape roll for testing.', 'Open only the tool station you can supervise. With one adult, run the hot glue and ChompSaw stations at different times. Groups can keep building with tape at their tables.'],
  safety: 'Wait for Mr. Macek’s cutter demonstration and permission. Use the ChompSaw only for cardboard at the back station. Use hot glue only at an open, supervised station. Leave the nozzle and fresh glue alone while the joint cools.',
  turnIn: 'Show Mr. Macek one working build. Let someone try its job. Each teammate names one thing another teammate did that helped.',
  success: 'A classmate can use our build. We can show what happened in a test, what we changed and who helped make it work.',
  fallback: 'Use the basket card or listen to the directions. Whole chopsticks, felt and tape are enough to make a carrier. Use pre-cut cardboard if a station is closed.',
  extension: 'Ask a second tester to try the same job. Which version is easier to use?',
  intro: 'Here’s your basket. Who could you help with what’s inside? By the end of class, someone at the next table should be able to pick up your invention and use it. I’m looking for two things: a build that does a job, and evidence that you built it together.',
  teacherNotes: ['During building, ask different students to show a part they made or tested. Listen for one idea from each person.', 'During the table-to-table demos, check three things: the user can do the job, the team can explain its test or fix, and everyone can identify a teammate’s contribution. Visit teams as they test so every group gets seen.'],
  resources: [{ label: 'Basket Build table card (PDF)', url: 'assets/guides/CIRC-Basket-Build.pdf', description: 'One printable card per basket. Includes the challenge, starter ideas and team check.' }],
  steps: [
    step('Choose one useful job', 5, [
      'Look in your basket. Each person offers an idea. Pick one together: “We can help ___ do ___.”',
      'Need a start? A felt sling could carry a tape roll. A pencil dock could stop a pencil rolling. A sign stand could hold a cardboard message upright. Your own idea is welcome.'
    ], ['Hold up the basket. Ask, “How could I tell yours works just by trying it?”']),
    step('Watch the tool demo and plan', 5, [
      'Watch Mr. Macek show the cardboard cutters. Wait for permission before using a cutter or visiting a station.',
      'Choose a test you can actually run. Share out the first jobs so everyone gets to make or test a part.'
    ], ['Demonstrate the tools you will open. Point out the hot glue station, the ChompSaw at the back for cardboard and the tape at each table.']),
    step('Build it together', 14, [
      'Arrange the pieces first. Try the fit with tape. Take the joint to the open hot glue station if it needs a firmer hold.',
      'Switch jobs partway through. Everyone should get a turn making, joining or testing a part.'
    ], ['Circulate during building. Ask someone new at each table to show a choice they helped make.']),
    step('Swap, test and improve', 7, [
      'Ask a neighbor to try the job with your build. Watch what holds, slips or tips.',
      'Change one thing based on what you saw. Let the tester try again.'
    ], ['For a sling, carry a tape roll across the table. For a dock, gently tilt the base with a spare chopstick on it. For a stand, let go and see whether the sign stays upright.']),
    step('Show it and reset', 4, [
      'Give a 30-second demo at your table: “It helps ___ do ___. Watch. After our test, we changed ___.”',
      'Each person points out one thing a teammate did that helped. Then put your build where Mr. Macek asks and return the tools and scraps.'
    ], ['Pair tables so demos happen at the same time. Have partners trade turns, then reset the stations.'])
  ]
};

// Short, student-facing explanations keyed to each actual classroom activity.
const lessonBriefs = {
  "classroom:quick-draw": ["Sketch an object, listen to the AI’s guesses and try changing one detail.", "A wrong guess can show which clues the AI recognizes and which ones it misses."],
  "classroom:tank-kickoff": ["Pick someone to help, draw one labeled idea and give a 30-second pitch.", "Explaining who needs your idea helps you decide what it actually has to do."],
  "classroom:basket-build": ["Build something from the basket, trade it with another table and improve one part.", "Watching someone else try your build reveals problems you might miss when you use it yourself."],
  "year:kidwind-lift": ["Make a rotor and measure how far it lifts the same load in ten seconds.", "The height shows how much lifting the spinning blades can do in the time allowed."],
  "year:kidwind-variable": ["Change one blade feature and compare how far the same cup rises in the same time.", "Keeping the cup and wind the same helps you tell whether the new blade feature made a difference."],
  "year:kidwind-best": ["Use your earlier lift measurements to choose a blade set and run it again.", "A design that lifts well more than once gives you stronger evidence for choosing it."],
  "year:kidwind-share": ["Show the two blade designs and present their measured lift to another team.", "Your measurements let listeners check whether the change helped the rotor lift the load."],
  "year:kidwind-electric-baseline": ["Trace the path from the spinning blades to the generator and read the meter in volts.", "Seeing blades spin tells you they are moving. The meter gives you evidence that the generator produces electricity."],
  "year:kidwind-electric-change": ["Record three starting readings, then change just one blade feature for set B.", "Three tries show how much the readings vary before you judge your new blades."],
  "year:kidwind-electric-final": ["Run set B three times and compare its average power with set A under the same conditions.", "Keeping the wind and electrical load steady makes the two sets of blades fair to compare."],
  "year:kidwind-electric-explain": ["Show your two rotors and present the real readings, units and next test in your team’s PowerPoint.", "Another team can use your measurements to check the reason you kept or changed a blade design."],
  "year:tank-notice": ["Watch someone do a small task and describe the part that gives them trouble.", "Seeing where a task gets hard gives your invention a specific job."],
  "year:tank-listen": ["Ask a possible user a question and revise your problem sentence using their answer.", "Their answer can show you something you guessed wrong about what they need."],
  "year:tank-options": ["Compare possible improvements to something people use and sketch a small test for one idea.", "Looking at several ideas helps you choose a feature worth building first."],
  "year:tank-plan": ["Label the parts of your first version and decide which job you can test.", "A small plan lets your team try the most important part before using up its materials."],
  "year:tank-joins": ["Make a sample of the trickiest connection or moving part and try it on its own.", "Finding a weak joint now saves you from taking the whole model apart later."],
  "year:tank-prototype": ["Build a rough version that can demonstrate the main job of your invention.", "A model you can handle helps you spot problems a drawing can hide."],
  "year:tank-test-plan": ["Choose one job for your invention and write a test another team could repeat.", "Clear test rules let two teams check the same claim and compare what happened."],
  "year:tank-testing": ["Run the same test three times and record what happens each time.", "Several tries help you tell whether your invention works regularly or just worked once."],
  "year:tank-revision": ["Change one feature that caused trouble, then repeat the original test.", "Repeating the test shows whether that particular fix helped."],
  "year:tank-user-test": ["Let someone try your invention while you watch where they hesitate.", "A first-time user can reveal a confusing feature even when the designer knows exactly how it works."],
  "year:tank-materials": ["Try two materials for the same part and choose the one that works with less waste.", "Testing small samples helps you save material without giving up the strength your user needs."],
  "year:tank-brand-package": ["Give your invention a name and make a package another team can open and use.", "A useful package protects the invention and helps a new user figure out what is inside."],
  "year:tank-operation-materials": ["Build a retrieval game from reused materials and test what happens when its tool touches the rim.", "Trying the opening and rim helps you see how a material choice affects the person playing."],
  "year:tank-operation-package": ["Watch a new player try your game, then improve a clue or instruction based on what you see.", "Clear directions let a new player get started without the designer standing beside them."],
  "year:tank-pitch": ["Demonstrate your invention and explain one test that changed your design.", "An audience can judge your idea more easily when it sees the feature and the evidence behind it."],
  "year:tank-rehearse": ["Practice your demonstration with another group and use a question to improve it.", "A practice audience shows you which part of your explanation needs another look."],
  "year:tank-showcase": ["Show someone how your invention works and listen to what they notice when they try it.", "A visitor’s experience helps you tell which changes mattered to the person using your design."],
  "year:circ-neuro": ["Draw crossing lines, round their corners and find a book you want to explore.", "Rounding a crossing changes the shapes your eye follows. Practicing checkout helps you find your next book on your own."],
  "year:circ-canva-template": ["Change a logo template’s shapes, colors and name to represent your own brand.", "A clear symbol helps people recognize what you make even when your logo looks tiny."],
  "year:circ-logo-jingle": ["Pair your logo with a short slogan and try singing or speaking it in rhythm.", "A rhythm people can repeat helps them remember your message after the logo disappears."],
  "year:circ-cardboard": ["Try several ways to join scraps of cardboard and see which one holds.", "Testing a joint on a scrap helps you build something sturdy before you spend time decorating it."],
  "year:circ-packaging": ["Build a package around a test item, let someone open it and repair a weak spot.", "A package has to protect what is inside and still let someone get it out."],
  "year:circ-resin-plan": ["Arrange a dry mock-up and check the size before planning a small casting.", "Moving pieces on a dry layout lets you fix the fit before any material hardens."],
  "year:catch-up": ["Find an unfinished part of your project, finish it and show that it works.", "Checking the unfinished part now gives you a usable project to share or continue next time."],
  "year:studio-retest": ["Change one part of a design and run the same test you used before.", "A fair second test tells you whether to keep the change or put the old part back."],
  "year:innovation-share": ["Demonstrate one change you made and show what happened when you tested it.", "A classmate who sees your test can give you a useful idea for the next version."],
  "year:makey-circuit-build": ["Make a retrieval game and check the signal when its tool touches the rim.", "The game makes a closed circuit easy to recognize because players get feedback when the parts touch."],
  "year:makey-circuit-retest": ["Change one feature of the game and let another player try the same move.", "Comparing both attempts shows whether the change actually made the game easier to use."],
  "year:tinker-move": ["Move, turn and resize shapes on a Tinkercad workplane or the class paper grid.", "Controlling the size and position of each part helps you build pieces that fit together."],
  "year:tinker-holes": ["Cut a hole in a model tag by placing a hole shape and grouping the pieces.", "Checking the opening shows whether a real ring could pass through your design."],
  "year:tinker-mirror": ["Make a copy of a shape, flip it and line up both halves.", "Mirroring and lining up parts saves you from guessing whether the two sides match."],
  "year:tinker-ramp": ["Design a skate park piece with a flat bottom and check it against the size limit.", "A piece needs to rest steadily and fit beside the other teams’ pieces in the park."],
  "year:tinker-export": ["Check the model for printing and save the finished file with a clear name.", "The right file and a recognizable name help your teacher print the version you tested."],
  "year:tinker-pitch": ["Fit the skate park pieces together, test a route and demonstrate one design choice.", "Trying the whole route reveals gaps or bumps that a single piece cannot show."],
  "year:reflect-reset": ["Pick a piece of work, show what changed and get your materials ready to go home.", "Naming a change you figured out helps you use that skill on a new project."],
  "year:b-welcome": ["Explore the classroom and help choose routines for sharing tools and ideas.", "Knowing where things belong and how to ask for a turn helps everyone take part."],
  "year:setup-devices": ["Set up your laptop and find the class workspace, file storage and printer.", "Knowing how to find and save your own file leaves more class time for making things."],
  "year:b-library-launch": ["Use a shelf sign or call number to find a book and ask a question it might answer.", "A useful question gives you a reason to open a book and decide whether it can help."],
  "year:b-factcard-research": ["Check who made a source, then collect three facts in your own words.", "Checking the source helps you avoid passing along a claim just because it sounds right."],
  "year:b-factcard-design": ["Lay out three facts on a card and show readers where they came from.", "A clear layout helps a reader find a fact and follow it back to the source."],
  "year:b-meter-voltage": ["Set the meter to DC volts and read the voltage across the class battery.", "A reading with its unit lets someone else understand exactly what you measured."],
  "year:b-meter-path": ["With power disconnected, use the meter and clips to trace a path and look for a break.", "Checking one section at a time helps you find the break without guessing which part failed."],
  "year:b-ai-check": ["Compare a claim from an AI-style answer with a trusted source and correct any mistake.", "An answer can sound confident even when it is wrong. Checking the claim helps you decide what to use."],
  "year:b-code-sequence": ["Arrange code blocks so the pictures appear in your planned order.", "A computer runs the instructions in sequence, so moving one block can change the story."],
  "year:b-code-loops": ["Use a loop to repeat a picture sequence and watch the animation.", "A loop lets you repeat a movement without writing every instruction again."],
  "year:b-code-conditions": ["Make buttons trigger different actions and test each one.", "A condition lets the same program respond differently to a player’s choice."],
  "year:b-cad-layout": ["Lay out a measured base with a straight path for the arcade token.", "Starting with the real token size gives you a path it can actually travel."],
  "year:b-cad-clearance": ["Align two rails and measure the spare space around the token.", "A little extra space lets the token pass without scraping or getting stuck."],
  "year:b-cad-revise": ["Test the arcade gate, change one feature and try the same token again.", "Repeating the run tells you whether the redesign fixed the place where the token stuck."],
  "catalog:5": ["Fold paper into a bridge across a gap and add the same small weights one at a time.", "The load test lets you see how a fold can make the same sheet of paper stronger."],
  "catalog:6": ["Compare conditions in outdoor spots and choose a place for a class activity.", "Two places close together can feel different. Your observations help you pick a spot that suits the job."],
  "catalog:7": ["Build a model seed and test one way it could travel away from its starting place.", "The way a seed is shaped helps explain how it can reach a new growing place."],
  "catalog:8": ["Build a lander around a test passenger, drop it from the set height and check the landing.", "A fair drop test shows which parts help protect something fragile when it hits the ground."],
  "catalog:9": ["Build a paper circuit that lights an LED to send a signal.", "A light can carry a message only when the circuit works and the viewer knows what the light means."],
  "catalog:12": ["Make cardboard furniture for a model user and let a partner try it.", "Testing reach and fit helps you build for the person who will use the furniture."],
  "catalog:14": ["Give a teammate exact movement commands, then fix the first one that sends them off course.", "Following the commands literally shows why a computer needs clear instructions in the right order."],
  "catalog:15": ["Write a route for a token through a maze and try it from the same starting square.", "Testing each command helps you find where the route first goes wrong."],
  "catalog:16": ["Agree on two signals, encode a message and ask a partner to decode it.", "Even two states can carry information when the sender and receiver share the same code."],
  "catalog:18": ["Make a series of slightly different pictures and play them in order.", "Small changes from one picture to the next can make a still drawing seem to move."],
  "catalog:19": ["Build a device that sorts model cargo by a property such as size and try mixed pieces.", "Trying different pieces shows whether the sorter uses the property you chose reliably."],
  "catalog:20": ["Put known inputs into a hidden system and use its responses to explain how it might work.", "You can learn about a system you cannot open by changing one input and watching the result."],
  "catalog:21": ["Send a coded message, change one part and see whether the receiver can catch the error.", "An extra check helps people spot a damaged message before they act on it."],
  "catalog:22": ["Choose a barrier, make a small fix and invite someone to try the task again.", "Watching a person use your fix shows whether it actually makes the task easier to reach, see or do."],
  "catalog:23": ["Build a hand-operated grabber and try lifting an object beyond your usual reach.", "Testing the grip shows whether your tool helps someone move an object without dropping it."],
  "catalog:25": ["Turn a clean discarded object into a tool for a particular person and job.", "A reused material can solve a real problem when its shape and strength fit the job."],
  "catalog:26": ["Build a gravity-fed path and check how water reaches each growing spot.", "Watching where water pools or leaks helps you deliver it to more plants evenly."],
  "catalog:27": ["Run water through a model landscape and test one way to slow or redirect it.", "Seeing where soil washes away helps you choose where a barrier or absorbing surface might help."],
  "catalog:28": ["Program a sensor to give an alert when a chosen condition changes, then try it.", "Testing the trigger helps you make an alert that goes off when it is useful."],
  "catalog:29": ["Aim mirrors to send a light beam through checkpoints and onto a target.", "Adjusting one mirror helps you predict where the reflected light will go next."],
  "catalog:30": ["Build a model structure and run the same shake test before and after a change.", "A repeatable shake shows which part keeps the structure steady when the base moves."],
  "catalog:34": ["Choose a fix, a remix or a new invention, then test whether it does its job.", "Testing a small version helps you decide where your next bit of building time will count."],
  "catalog:36": ["Host your demonstration, watch a visitor try it and reset it for the next person.", "Several visitors give you more chances to see which part of your project is clear or confusing."],
};

const classroomActivities = new Map([kickoff, quickDraw, basketBuild].map(lesson => [lesson.ref, lesson]));
const refs = {
  6: ['classroom:tank-kickoff', 'year:tank-listen', 'year:tank-options', 'year:tank-plan', 'year:tank-joins', 'year:tank-prototype', 'year:tank-test-plan', 'year:tank-testing', 'year:tank-revision', 'year:tank-user-test', 'year:tank-materials', 'year:tank-brand-package', 'year:tank-pitch', 'year:tank-rehearse', 'year:tank-showcase', basketBuild.ref],
  5: ['classroom:quick-draw', 'catalog:8', 'catalog:12', 'year:kidwind-lift', 'year:kidwind-variable', 'year:kidwind-best', 'year:kidwind-share', 'catalog:14', 'catalog:19', 'catalog:23', 'catalog:25', 'catalog:22', 'catalog:18', 'catalog:34', 'year:studio-retest', 'year:innovation-share']
};
export const basketVisit = refs[6].indexOf(basketBuild.ref) + 1;
export function classroomPath(grade, visit = grade === 5 ? 1 : basketVisit, teacher = false) {
  return `${teacher ? 'classroom-guide' : 'classroom'}.html?grade=${grade === 5 ? 5 : 6}&visit=${Math.max(1, Math.trunc(Number(visit)) || 1)}`;
}

const activePlaybook = 'a';

export function classroomPlaybookPath(grade, meeting = 1, teacher = false, option = null, playbook = activePlaybook) {
  const flexOption = option === 'on-track' && getMeeting(playbook, meeting)?.kind === 'flex' ? option : null;
  return buildStudentLink({ playbook, meeting, grade: grade === 5 ? 5 : 6, option: flexOption }, teacher ? 'classroom-guide.html' : 'classroom.html');
}

export function classroomLessonPath(lesson, teacher = false) {
  return lesson.playbook
    ? classroomPlaybookPath(lesson.grade, lesson.meeting, teacher, lesson.option, lesson.playbook)
    : classroomPath(lesson.grade, lesson.visit, teacher);
}

// Keep approximate curriculum timing separate from a teacher-entered local date.
export function classroomTiming(lesson, plannedDate = '') {
  if (typeof plannedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(plannedDate)) {
    const date = new Date(plannedDate + 'T12:00:00Z');
    if (Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === plannedDate) {
      const label = new Intl.DateTimeFormat('en-US', {month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}).format(date);
      return {label:'Planned class date', text:label};
    }
  }
  if (!lesson?.season) return null;
  const window = lesson.season.startsWith('Late fall. Teacher places') ? 'Late fall, around December' : lesson.season;
  return {label:'Approximate date', text:window + ' (curriculum window)'};
}

export function classroomStartPath(lesson, teacher = false) {
  return buildStudentLink({playbook:lesson?.playbook ?? activePlaybook},teacher ? 'classroom-guide.html' : 'classroom.html');
}

function toClassroomLesson(source, grade, visit) {
  const lesson = structuredClone(source);
  if (lesson.ref.startsWith('year:kidwind-')) {
    lesson.bladeGuide = {
      title: 'KidWind blade cheat sheet',
      picture: stepVisualsFor({ ref: 'year:kidwind-lift' })[3],
      directions: [
        'Materials: choose cardstock, an index card or a clean file folder. Cut every blade in the set from the same sheet. Use the kit supports and tape.',
        'First set: trace one rounded rectangle three times. Match the lengths, tape each to its support in the same place, and space them evenly around the hub. Tilt all three the same way, like the picture.',
        'Before the fan starts: with the power off, turn the rotor gently by hand. It should clear the stand all the way around. Re-seat any loose blade before a trial.',
        'Next set: try a different tilt. Keep the material, shape, blade count, fan setting and distance the same. For a later test, change just the width or material instead.',
        lesson.ref.startsWith('year:kidwind-electric-')
          ? 'Electric station: keep the same resistor. Read DC volts across it. To compare power, calculate V × V ÷ resistance for each of three trials, then average the three powers.'
          : 'Lift station: keep the same cup and load. Measure how many centimeters it rises in 10 seconds from the same starting line.'
      ]
    };
  }
  const handout = handoutForRef(lesson.ref);
  lesson.resources ??= [];
  if (handout) lesson.resources.push(
    { label: 'This lesson: student directions (PDF)', url: handout.files.pdf, description: 'The matching directions from the existing CIRC HQ curriculum.' },
    { label: 'Editable response sheet (Word)', url: handout.files.docx, description: 'Use only if your teacher asks. Paper or a spoken response may be used as directed.' }
  );
  const [activity, purpose] = lessonBriefs[lesson.ref];
  return { ...lesson, grade, visit, activity, purpose, minutes: lesson.steps.reduce((sum, item) => sum + item.minutes, 0),
    intro: lesson.intro ?? `Today our goal is: ${lesson.goal} We will work one step at a time. At the end, be ready to show: ${lesson.turnIn}` };
}

export function classroomLessons(grade) {
  const chosen = grade === 5 ? 5 : 6;
  return refs[chosen].map((ref, i) => {
    const source = classroomActivities.get(ref) ?? getLessonForRef(ref);
    if (!source) throw new Error(`Missing classroom lesson: ${ref}`);
    return toClassroomLesson(source, chosen, i + 1);
  });
}

function playbookSelection(params, grade, playbook) {
  const selected = parseStudentLink(new URLSearchParams({
    playbook: playbook.id,
    meeting: params.get('meeting') ?? '',
    option: params.get('option') ?? ''
  }).toString());
  const meeting = selected.meeting ?? 1;
  const lessons = listMeetings(playbook.id).map(({ number, kind, unit, season, note }) => {
    const option = number === meeting && kind === 'flex' ? selected.option : null;
    const resolved = resolveMeeting(playbook.id, number, { grade, option });
    if (!resolved?.lesson) throw new Error(`Missing ${playbook.name} meeting ${number} for Grade ${grade}`);
    // Keep the approved current-year kickoff. The B curriculum keeps its existing lesson data.
    const source = playbook.id === activePlaybook && grade === 6 && resolved.lesson.ref === 'year:tank-notice' ? kickoff : resolved.lesson;
    const choices = kind === 'flex' ? resolved.choices : [];
    return { ...toClassroomLesson(source, grade, number), playbook: playbook.id, meeting: number, option, kind, unit, season, note, choices };
  });
  const lesson = lessons.find(item => item.meeting === meeting);
  return { playbook: playbook.id, playbookName: playbook.name, playbookYear: playbook.year,
    grade, visit: meeting, meeting, explicitMeeting: selected.meeting !== null,
    option: lesson.option, choices: lesson.choices, lessons, lesson };
}

export function classroomSelection(search = '') {
  const params = new URLSearchParams(search);
  const grade = params.get('grade') === '5' ? 5 : 6;
  const playbook = getPlaybook(params.get('playbook'));
  if (playbook) return playbookSelection(params, grade, playbook);
  const lessons = classroomLessons(grade);
  const raw = Number(params.get('visit') ?? (grade === 5 ? 1 : basketVisit));
  const visit = Number.isInteger(raw) && raw >= 1 && raw <= lessons.length ? raw : 1;
  return { grade, visit, lessons, lesson: lessons[visit - 1] };
}
export function classroomPost(lesson, base = 'https://percycodesios.github.io/CIRC-HQ/') {
  return `${lesson.title}\n\nToday’s goal: ${lesson.goal}\n\nOpen our class lesson: ${new URL(classroomLessonPath(lesson), base).href}\nFollow the step your teacher is showing.\n\n${lesson.steps.map((item, i) => `Step ${i + 1}: ${item.label}\n${item.directions.join(' ')}`).join('\n\n')}\n\nFinish check: ${lesson.turnIn}\n\nIf the device or website is unavailable: ${lesson.fallback}\n\n${lesson.safety}`;
}
