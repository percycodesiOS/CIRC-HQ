// New Playbook A and B lessons. Same shape as the year-route lessons, so the
// existing runner, timers and student directions work without changes.
// Class meetings, not calendar dates. No student records.
function freeze(value) { if (value && typeof value === "object") { Object.values(value).forEach(freeze); Object.freeze(value); } return value; }

function lesson({ id, title, objective, materials, safety, teacherContext, fastFinish, resources, steps }) {
  return {
    id, title, label: title, objective, summary: objective,
    materials, safety, teacherContext, fastFinish, gradeBand: "5-6", supplies: materials,
    ...(resources ? { resources } : {}),
    steps: steps.map(([slug, label, kind, minutes, directions, teacherDirections]) => ({
      id: `p02-${id}-${slug}`, label, kind, minutes, directions, teacherDirections
    }))
  };
}

const DEVICE_CLEANUP = ["save", "Save and shut", "cleanup", 4, [
  "Check that your work saved.",
  "Close the lid with two hands.",
  "Put the laptop back in its slot and plug it in."
], ["Count the cart before the class leaves."]];

const TABLE_CLEANUP = ["cleanup", "Reset together", "cleanup", 3, [
  "Return tools and reusable pieces.",
  "Put unfinished work in the class tray.",
  "Clear your table and floor."
], ["Call tool returns first. Count scissors back before the line forms."]];

// KidWind: one teacher-run station, one fixed load, one measurement for all four
// visits: centimeters the cup rises in 10 seconds, capped at 20 cm. Adapted from
// KidWind's MacGyver Windmills activity. The four 35-minute visits are a CIRC
// adaptation, not an official KidWind plan. Parts depend on what is on hand.
const KIDWIND_CLEANUP = ["cleanup", "Reset the station", "cleanup", 3, [
  "Fan off first.",
  "Rotor sets go flat in your team folder.",
  "Cup and load pieces go back in the station tray."
], ["Unplug the fan. Check that every station part is back."]];

const KIDWIND_SAFETY = "Only the teacher runs the fan and prepares any holes with pointed tools. Stay out of the rotor's spin path. Fan off before anyone touches blades, the cup or the string. Blades are paper or cardstock only. Shaft ends are blunt.";
const KIDWIND_MATERIALS = [
  "One teacher-run test station, built and piloted first from parts on hand",
  "One guarded fan at one fixed setting, with tape marks and a ruler",
  "A smooth, blunt shaft turning in a larger straw or tube, with a cork or foam hub",
  "String on a fixed spool, one small cup and the same load pieces every trial",
  "Cardstock or index cards, reusable blade supports, tape and student scissors",
  "A marked blade-angle example, timer, shallow catch tray, team folders and record sheets",
  "Printed practice data table for the no-fan paper path"
];
const KIDWIND_TEST_RULE = "Test rule: cup starts at the start line with the recorded load. Fan on for 10 seconds. Record centimeters lifted, 0 to 20. Stop early at the 20 cm mark so the cup never winds into the shaft. Fan off before any change or reset. Fan setting, distance, cup, load, shaft and spool never change.";
const KIDWIND_BASIS = "Adapted from KidWind's MacGyver Windmills activity. The four 35-minute visits are a CIRC adaptation, not an official KidWind lesson. No purchase, owned equipment or competition is implied.";

const KIDWIND_ELECTRICAL_MATERIALS = [
  "Teacher-assembled and checked wind turbine generator and guarded fan",
  "Teacher-checked meter, lead tips, compatible known resistor or load, and marked station positions",
  "Paper or cardstock blades, approved hub parts, tape, ruler and team recording sheet",
  "Teacher-selected low-voltage DC practice circuit and a printed meter diagram"
];
const KIDWIND_ELECTRICAL_SAFETY = "Use only the verified low-voltage classroom setup. The teacher checks the meter setting, lead tip ports and connections. Never measure a wall outlet. Stay clear of the blades. The teacher runs the fan and stops it before anyone adjusts the blades or changes the setup.";
const KIDWIND_MATCHED_TEST = "For the initial and final trials, use the same fan setting, fan and turbine positions, rotor size rule, electrical load and reading interval. Stop the fan before a swap. Check the actual generator and meter mode before comparing results.";

const KIDWIND_SLIDE_LIMIT = ["Use 25 visible words maximum across the entire PowerPoint.", "Count all titles, labels and captions together."];
function electricWindLesson({ liftVisit, ...details }) {
  return lesson({
    ...details,
    materials: KIDWIND_ELECTRICAL_MATERIALS,
    safety: KIDWIND_ELECTRICAL_SAFETY,
    resources: [
      {
        label: "Mechanical lift and paper alternative",
        url: `classroom.html?grade=5&visit=${liftVisit}`,
        description: "This activity measures lift in centimeters. Follow it only when your teacher chooses that path."
      },
      {
        label: "KidWind power reference",
        url: "https://kidwind.org/performance-calculator/",
        description: "Teacher reference for measuring voltage across a known load and calculating trial power.",
        teacherOnly: true
      }
    ]
  });
}

const MAKEY_MATERIALS = [
  "Teacher-approved Makey Makey, USB data cable and school device with an approved visual feedback activity",
  "Sturdy cardboard with an adult-prepared opening, foil or conductive tape and clip leads",
  "Large tokens, a blunt conductive tool with a comfortable insulated grip, pencil and test sheet"
];
const MAKEY_SAFETY = "An adult makes the board cuts and checks the foil and tool for sharp edges. Use only the board's approved USB connection. Disconnect USB before changing leads. No person is part of the circuit.";
const MAKEY_RESOURCES = [
  { label: "Open the Operation game station", url: "operation.html", description: "Start the station, touch the foil rim with the tool and lift it to reset the cue." },
  { label: "Makey Makey maker guide", url: "https://makeymakey.com/blogs/how-to-instructions/makey-makey-operation-guide-by-josh-burker", description: "Teacher reference for the retrieval game circuit.", teacherOnly: true }
];
const MAKEY_STATION = [
  "Open the Operation game station and start it.",
  "Touch the foil rim with the tool to see the contact cue.",
  "Lift the tool clear to rearm the station."
];
const MAKEY_WIRING = "With USB disconnected, clip one lead from SPACE to the foil rim and another from EARTH to the blunt conductive tool. Check the clips and reconnect USB. A rim touch should trigger the station. Lifting the tool should return it to ready.";

const METER_SAFETY = "Students use the black lead in COM and the red lead in V/Ω for voltage, continuity and resistance. Remove all batteries before checking continuity or resistance. Use only the teacher-checked single AA holder and loose parts. Only the teacher moves a lead to the current jack for the separate resistor circuit. Never connect a meter set to current across a battery. Keep clips apart at the battery and never test an outlet.";
const CAD_MATERIALS = ["Teacher-approved Tinkercad Classroom access if available", "Millimeter grid paper, rulers, pencils, tape and thin card", "A 20 mm wide card token per pair", "Class trays for labeled prototypes"];
const CAD_SAFETY = "Use only the classroom workspace the teacher has approved. Keep personal names out of model titles. Work on paper and card when access is unavailable. Cut card with classroom scissors and keep the walking area clear.";
const CAD_PREP = "Open the approved workspace before class if available. Model the tools using the teacher's screen as needed. Every team can build and check the same dimensions on grid paper and card without a login or printer.";
const CAD_RESOURCES = [{ label: "Join your teacher's Tinkercad class", url: "https://www.tinkercad.com/joinclass", description: "Open this only when your teacher gives you the approved classroom code. Use the teacher station or card plan if your class is working offline." }];
export const PLAYBOOK_LESSONS = freeze([
  lesson({
    id: "b-meter-voltage", title: "Multimeter 1: Read a battery", objective: "I can set up a meter for DC voltage and record a reading with its unit.",
    materials: ["The red DOYLE DM900 and its two leads", "One AA in a holder with marked contacts", "Insulated alligator clip leads or teacher-approved probe tips", "Other classroom meters after the teacher checks their labels"],
    safety: METER_SAFETY, teacherContext: ["Pilot the test points, DC range and expected polarity on this exact meter. Teacher checks the jacks before each pair measures. Use one supervised station and swap roles if equipment is limited."],
    fastFinish: "Explain the difference between the label on the cell and the value you actually read.",
    steps: [
      ["start","Name the quantity","ready",3,["Find the plus and minus marks on the holder.","Predict the voltage of one cell. Label your number as a prediction."],["Keep the cell in its holder."]],
      ["identify","Meet our DOYLE DM900","work",4,["Trace black to COM and red to V/Ω on the photo.","The dial points to Ω/CAP. The display is blank.","Find V with a solid line above a dashed line. Watch the teacher select DC volts."],["Point out MODE and the two empty current sockets. Match labels on any black classroom meter before handing it to a pair."]],
      ["demo","Watch the leads","work",5,["Watch black touch the holder’s − contact and red touch +.","Each alligator clip or metal tip touches just one end of the holder.","Read the number and unit aloud. V means volts. Trade jobs with your partner."],["Use DC volts. Fit clips to the holder with the cell removed, keep their metal jaws apart, then insert the cell."]],
      ["measure","Take two turns","work",10,["One partner places the lead tips on the marked points. One partner reads the unit.","Record the display, then swap jobs and repeat. Ask for a check if the screen shows something unexpected."],["Check meter mode and ports first. With one meter, issue diagram roles during the rotation."]],
      ["compare","Explain a reading","work",7,["Practice example: 1.48 V means 1.48 volts. Keep example and measured numbers on different lines.","Grade 5: compare your reading with the cell label.","Grade 6: predict the sign when the lead tips switch places. Watch the teacher demonstrate."],["Record actual results only when measured. Accept an annotated diagram from a practice group."]],
      ["clear","Return the meter","cleanup",3,["Lift the lead tips, switch the meter off and return the holder to its tray."],["Count leads and holders."]],
      ["exit","Read back your result","exit",3,["Name the unit and show which two points you measured, or point them out on the practice diagram."],["Check each pair can distinguish the setting from the reading."]]
    ]
  }),
  lesson({
    id: "b-meter-path", title: "Multimeter 2: Trace a disconnected path", objective: "I can find a break with alligator clips, read resistance in ohms and trace the path of current through a meter.",
    materials: ["DOYLE DM900 and checked classroom meters", "Insulated alligator clip leads and detached wire loops", "Loose 100 Ω resistor for the student tables", "Teacher demo only: one AA in a holder and a separate 1 kΩ resistor"],
    safety: METER_SAFETY, teacherContext: ["Keep the student wire loops and loose resistors completely disconnected from power. On the DM900 use the Ω/CAP position and MODE to select the sound-wave symbol for continuity or Ω for resistance.", "Pilot the separate teacher-only current circuit with one AA and a 1 kΩ resistor. Use intact insulated leads and a checked fused µA/mA input. If those parts are unavailable, trace the diagram and treat 1.5 mA as a prediction."],
    fastFinish: "Sketch where you would move one lead tip next if a longer wire path stayed open.",
    steps: [
      ["verify","Check power is removed","ready",3,["Show the teacher the disconnected wire loop and loose resistor.","Say where each lead goes before using the meter."],["Inspect each station before selecting continuity or ohms."]],
      ["predict","Mark open and closed","work",4,["Draw a joined wire path and a path with one clip removed.","Predict which one connects the two marked ends."],["Show a real gap without using a power source."]],
      ["demo","Listen for continuity","work",4,["Keep the battery out. Black stays in COM and red in V/Ω.","Clip the meter to both ends of the joined wire path. Listen for the beep.","Release the middle clip. The beep stops and the DOYLE shows OL. Reconnect it and listen again."],["With every battery removed, select Ω/CAP, then press MODE until the sound-wave symbol appears. A black classroom meter may show an open path differently."]],
      ["trace","Find the break","work",10,["Test the two marked ends in continuity mode. Record open or connected.","Remove one clip and repeat. Switch partners, restore the clip and recheck."],["Use paper path cards when a station is busy."]],
      ["ohms","Measure a loose part","work",8,["Switch to ohms with the teacher and touch one lead tip to each end of a detached resistor.","Grade 5: label your result in ohms.","Grade 6: compare your result with the label. Example: 99 ohms is 1 ohm below 100."],["Keep fingers off exposed contacts during the reading. If a trial cannot be completed, mark it pending."]],
      ["clear","Return loose parts","cleanup",3,["Switch the meter off and return the leads, clips and resistor."],["Count small parts and collect the cards."]],
      ["exit","Trace the current","exit",3,["At the teacher’s demo, follow battery + to red µA/mA, through the meter and out black COM.","Follow the wire through the 1 kΩ resistor back to battery −.","A 1.5 V cell and 1 kΩ resistor predict about 1.5 mA.","Read the actual number and mA aloud. Milliamps tell how much current flows."],["Teacher only: remove the AA, move red to fused µA/mA, turn the dial to mA and use MODE to show DC. Clip the series loop shown; the resistor must stay in the loop. Insert the AA briefly to read. Remove the AA, disconnect clips, return red to V/Ω and switch the meter off."]]
    ]
  }),
  lesson({
    id: "b-cad-layout", title: "Tinkercad 1: Lay out an arcade gate", objective: "I can build a measured base and plan a straight path for a 20 mm token.",
    materials: CAD_MATERIALS, safety: CAD_SAFETY, resources: CAD_RESOURCES, teacherContext: [CAD_PREP,"Use the same card token for all three visits. Save the model under a table code or keep its paper plan in the class tray."],
    fastFinish: "Draw another route inside the same footprint and explain how you would test it.",
    steps: [
      ["start","Meet the player","ready",3,["Try sliding the 20 mm card token across a table.","What would make a gate easy for a new player to use?"],["Hand out one token and ruler per pair."]],
      ["plan","Draw the footprint","work",4,["Mark a rectangle 60 mm long and 40 mm wide.","Draw an arrow showing the direction of travel."],["Show millimeters on the ruler."]],
      ["demo","Watch the workplane","work",5,["Watch a box become a 60 by 40 by 3 mm base.","Look from the top, then orbit to see its height."],["Demonstrate using an approved workspace, or show the same three dimensions with card layers."]],
      ["make","Size the base","work",10,["Make the base and place two rail shapes, or draw the footprint and fold two card rails.","Grade 5: use a dimension card.","Grade 6: center the route with the ruler tool or a measured grid."],["Keep the token separate from the model."]],
      ["check","Measure the opening","work",7,["Show a partner the base length, width and height.","Mark where you will measure between the inside edges of the rails next time."],["Save a top view or collect the dimensioned drawing."]],
      ["reset","Save and reset","cleanup",3,["Save under your table code in the approved workspace, or put the labeled drawing in the class tray.","Return the ruler and token."],["Check the model opens or the physical plan is filed."]],
      ["exit","Name a dimension","exit",3,["Explain how to find the width a player actually gets between the rails."],["Listen for inside edge to inside edge."]]
    ]
  }),
  lesson({
    id: "b-cad-clearance", title: "Tinkercad 2: Align and check the fit", objective: "I can align two rails and leave a measured clearance for a token.",
    materials: CAD_MATERIALS, safety: CAD_SAFETY, resources: CAD_RESOURCES, teacherContext: [CAD_PREP,"Have a spare 60 by 40 mm card base for a team whose saved model is unavailable. Add a 22 mm wide gauge strip per team."],
    fastFinish: "Predict whether a 23 mm token will pass a 22 mm opening and explain why.",
    steps: [
      ["open","Recover your layout","ready",3,["Find your model or paper plan. Check the 60 by 40 mm footprint."],["Offer the common replacement base when needed."]],
      ["predict","Work out the gap","work",4,["Our token is 20 mm wide. A 22 mm gap leaves 2 mm of total clearance.","Draw how that looks with the token centered."],["Use the token and gauge for a physical comparison."]],
      ["demo","Duplicate and align","work",5,["Watch one rail become two matching rails.","Watch the second rail move until the inside gap is 22 mm."],["Demonstrate duplicate, align and a ruler reading, or move card rails on grid paper."]],
      ["build","Place both rails","work",10,["Size each rail to 45 by 4 by 6 mm. Place them parallel.","Grade 5: test both ends with the gauge.","Grade 6: center the rails and calculate each outside margin."],["On a 40 mm base, 4 + 22 + 4 = 30 mm leaves 5 mm on each side when centered."]],
      ["check","Compare both ends","work",7,["Measure the entry gap and the exit gap.","Show the two results to another pair and adjust one rail if they differ."],["In CAD use the ruler or gauge box. On paper use a measured strip. No printer is required."]],
      ["reset","Keep the dimensions","cleanup",3,["Save the model or file the measured paper prototype. Return the rulers and gauges."],["Keep evidence of both readings."]],
      ["exit","Explain clearance","exit",3,["A centered 20 mm token sits in a 22 mm gap. Explain the space on each side."],["Listen for total versus per-side clearance."]]
    ]
  }),
  lesson({
    id: "b-cad-revise", title: "Tinkercad 3: Test and revise the gate", objective: "I can test an arcade gate, change one feature and defend my redesign with evidence.",
    materials: CAD_MATERIALS, safety: CAD_SAFETY, resources: CAD_RESOURCES, teacherContext: [CAD_PREP,"Prepare spare card rails and 20 mm tokens. A printer is optional. Use a card copy of the measured design for a physical passage test; an on-screen clearance check tests geometry only."],
    fastFinish: "Write one instruction that would let another team repeat your test fairly.",
    steps: [
      ["start","Choose a test","ready",3,["Find the two gap measurements from last time.","Choose a physical card test or an on-screen geometry check and name it."],["Have teams stay with the same check before and after the change."]],
      ["record","Set the rule","work",4,["Physical test: slide the same token three times and record each pass or catch.","Digital test: compare the same 20 mm gauge with the gap at entry, middle and exit."],["Model a simple three-row record."]],
      ["baseline","Test version one","work",6,["Carry out your chosen check and record all three results.","Ask a partner where the path is easiest or tightest."],["Use the same starting orientation every time."]],
      ["revise","Change one feature","work",9,["Revise one feature in Tinkercad or on your card gate, such as entry width or rail position.","Grade 5: circle what changed. Grade 6: record the before and after dimensions and predict the effect."],["Keep the remaining dimensions and test method fixed."]],
      ["repeat","Retest and compare","work",7,["Repeat the three checks. Compare the two sets.","Practice example: 2 of 3 passes became 3 of 3.","Report your own results."],["If using CAD only, report fit at three positions. Avoid claims about friction or physical play."]],
      ["reset","Save the two versions","cleanup",3,["Keep the original and revision, or label both on your drawing. Return supplies."],["Save the project for Demo Day if the class chooses it."]],
      ["exit","Give your design pitch","exit",3,["Name your change, one test result and what you would try next."],["Accept a short oral, written or drawn explanation."]]
    ]
  }),
  electricWindLesson({
    id: "kidwind-electric-baseline",
    title: "KidWind Lab 1: Make the meter move",
    objective: "I can explain where the electricity comes from and use a multimeter to read voltage.",
    liftVisit: 4,
    teacherContext: [
      "Preassemble the station. Pilot the exact generator, safe meter mode, load and fan procedure before class. Set out two tested rotors that differ in just one feature, such as blade angle. Make the meter display easy for the class to see.",
      "Switch students through two fast jobs: predict or tally, then read or point to the meter. Only the teacher starts the fan and handles rotor swaps.",
      "Demonstrate voltage on a teacher-checked low-voltage DC circuit: black probe in COM, red in the voltage jack labeled V, select DC volts for this source, then put the probes across the two test points. Verify the actual labels on the device. Do not use the current jack or a wall outlet. For the turbine at the station, use the meter mode verified for its generator output.",
      "The two opening readings are a hook and practice only. Save three matched initial trials for the next visit. If the electrical setup is unavailable, use the meter diagram or the separately labeled lift path."
    ],
    fastFinish: "Draw a meter in the right place to read voltage across the load. Ask a partner to check it.",
    steps: [
      ["predict", "Vote for a rotor", "ready", 2, ["Which rotor will give the higher voltage reading? Vote for rotor A or B.", "Tell a partner which blade feature changed."], ["Show the two ready-made rotors and take a quick vote. Keep the kit assembled."]],
      ["hook", "Watch the meter", "work", 3, ["Write down both readings. Which rotor had the higher voltage?", "Tell a partner whether the number matched your prediction."], ["Run both short demos with the same fan setting, distance and load. Turn the fan off for the swap. Label both numbers as practice readings."]],
      ["energy", "Follow the energy", "work", 5, ["Point to the fan, blades, generator and load. Draw arrows to show how wind gets the generator turning."], ["Connect moving air, motion, generator and electrical energy. Name voltage as the reading you will measure."]],
      ["meter-setup", "Find the meter settings", "work", 6, ["Find COM and V on the red DOYLE. Trace black to COM and red to V/Ω.","Watch the teacher select DC volts for the practice circuit.","Trace the two contacts on opposite ends of the load in the diagram."], ["The photo shows the dial at Ω and no reading. Check the real dial and leads before measuring. Read the actual display and its unit."]],
      ["meter", "Take a voltage reading", "work", 11, ["With your teacher, put one metal tip on each marked point.", "Say the number and unit shown. Swap reader and recorder roles so your partner can take a reading."], ["Use a teacher-checked low-voltage DC circuit, such as an AA cell in a holder with marked test points. Rotate student turns. For paper practice, have students point to both test points and the volts label."]],
      ["explain", "Show what you know", "exit", 5, ["On your sketch, circle the generator and mark the two places to read voltage.", "Explain what the meter number tells you."], ["Accept a labeled drawing, pointing, or a spoken explanation. Keep demo and paper practice separate from baseline evidence."]],
      ["reset", "Pack up the station", "cleanup", 3, ["Put the sketch in your folder. Leave the equipment for the teacher to reset."], ["Switch off and reset the equipment. Save station rules for the next contact."]]
    ]
  }),
  electricWindLesson({
    id: "kidwind-electric-change",
    title: "KidWind Lab 2: Test a baseline and change one thing",
    objective: "I can measure a fair starting point and build one deliberate change to my turbine blades.",
    liftVisit: 5,
    teacherContext: [KIDWIND_MATCHED_TEST, "Reserve station turns after timing a pilot. Teams waiting for their turn can draw and predict, but keep the original rotor intact until its baseline is recorded. Track any unfinished readings for a makeup with the original rotor."],
    fastFinish: "Sketch an alternate blade idea. Save it for a different investigation so today's test changes just one thing.",
    steps: [
      ["ready", "Set the test rules", "ready", 4, ["Get your record sheet. Name one thing you will keep the same between tests."], ["Post the fan, station, load and reading rules from the pilot."]],
      ["original", "Check your rotor", "work", 3, ["Label your original rotor as the first design. Bring it to the station when called."], ["Set the station rotation. Inspect the rotor before any spin."]],
      ["initial", "Take three readings", "work", 9, ["Record three voltage readings and the known load. Write a missed reading as pending."], ["Use staggered turns and time each reading the same way. Store originals intact if a baseline is incomplete."]],
      ["plan", "Choose a single change", "work", 4, ["Pick one approved blade feature to change. Draw the before and after and predict what it will do."], ["Look for one isolated change that fits the station's size and material rules."]],
      ["build", "Build your revised set", "work", 11, ["Build the changed blade set from your drawing. Label both sets so you can tell them apart."], ["Inspect size, mounting and balance before any future spin. Keep the fan off at worktables."]],
      ["report", "Show your plan", "exit", 2, ["Point to your starting readings or mark what is pending.", "Name your one change and why you tried it."], ["Check the recorded load and make a list of teams needing a makeup."]],
      ["reset", "Store both designs", "cleanup", 2, ["Put both sets and your record sheet in your team tray."], ["Keep the original sets available for pending readings."]]
    ]
  }),
  electricWindLesson({
    id: "kidwind-electric-final",
    title: "KidWind Lab 3: Run the final test",
    objective: "I can retest my changed blades under the same conditions and compare electrical power.",
    liftVisit: 6,
    teacherContext: [KIDWIND_MATCHED_TEST, "Measure voltage across the known load. At the matched station, calculate each trial's power with P = V² / R, where V is measured voltage and R is the resistance in ohms. Average the three power results. Keep the raw readings; do not substitute an average voltage into the formula."],
    fastFinish: "Find the largest and smallest power reading in a set and explain why both belong in the record.",
    steps: [
      ["ready", "Get your starting record", "ready", 2, ["Find your original rotor and your sheet of first readings."], ["Lay out the baseline rules and note any team with missing readings."]],
      ["rules", "Check what must match", "work", 2, ["Compare today's setup with your starting record. Name what will stay the same."], ["Use the documented baseline settings. Do not pair readings taken under different conditions."]],
      ["roles", "Give everyone a job", "transition", 5, ["Choose a reader, recorder or checker. Get your changed blades and confirm the one feature you changed."], ["Rotate the roles so students get practice reading as well as recording."]],
      ["station", "Check the changed rotor", "work", 3, ["Bring the revised set when your team is called. Show your one change before testing."], ["Inspect the changed rotor and verify the fixed test settings before turning the fan on."]],
      ["trials", "Take final readings", "work", 15, ["Record three voltages across the same load. Note any reading you still owe."], ["Run called turns at the checked station. Finish matched baseline gaps before treating a set as complete."]],
      ["compare", "Calculate and compare", "exit", 5, ["With your teacher, calculate the power of each voltage reading using the known resistance.", "Average the three power values.", "Say what changed and what still varies."], ["Check both the raw data and calculations. Compare three initial and three final power values when complete."]],
      ["reset", "Save the evidence", "cleanup", 3, ["Store both blade sets and your sheet. Mark any missing trials for next class."], ["Switch off and prepare a short makeup list without posting student names."]]
    ]
  }),
  electricWindLesson({
    id: "kidwind-electric-explain",
    title: "KidWind Lab 4: Explain what the wind taught us",
    objective: "I can explain how my blade change affected electrical output using my team's measurements.",
    liftVisit: 7,
    teacherContext: [KIDWIND_MATCHED_TEST, "Hold round-robin makeup turns while other teams compare. Keep raw readings and trial power values. Give each student a chance to explain the generator, the change, their own testing role, and the evidence. Accept a drawing, pointing, writing or speech."],
    fastFinish: "Suggest the next single-feature test. Name the reading that would help you decide whether it worked.",
    steps: [
      ["review", "Name your question", "ready", 5, ["Get both blade sets and your record sheet.", "Say what you changed and what you were trying to find out."], ["Have teams check their missing readings before station turns begin."]],
      ["makeup", "Finish missing trials", "work", 10, ["Take a station turn if you owe a reading.", "While you wait, check your numbers with a partner and open the starter PowerPoint."], ["Run the round-robin on the same documented station. Leave unavailable readings pending rather than filling them in."]],
      ["check", "Review the evidence", "work", 4, ["Match the starting and final conditions. Check whether all three readings in each set are ready."], ["Help teams separate observed measurements from paper practice."]],
      ["compare", "Compare the results", "work", 5, ["Check each trial's power value. Compare the two averages when both sets are complete.", "Point out one result that varied."], ["Keep incomplete comparisons marked pending."]],
      ["prepare", "Choose evidence to share", "work", 3, ["Build your team PowerPoint with your logo, blade sketches and measured results with units.", "Compare mean power in watts only if both sets are complete.", ...KIDWIND_SLIDE_LIMIT], ["Use the binder as speaking notes. Check the word count across all slides. Teams with missing readings label results pending."]],
      ["explain", "Explain your evidence", "exit", 5, ["Present the PowerPoint to another team.", "Use visuals to explain aloud what turned the generator, what changed and what your measurements show.", "Each person contributes a testing role or piece of evidence."], ["Pair teams to present at the same time. Offer pointing, a communication device or a partner voice. Check individual understanding and keep classroom records private."]],
      ["reset", "Reset for the next group", "cleanup", 3, ["Return materials and store your team's record. Tell your teacher if anything is still pending."], ["Switch off and take down the station. Retain pending evidence for makeups."]]
    ]
  }),
  lesson({
    id: "makey-circuit-build",
    title: "Makey Makey Operation 1: Build the game",
    objective: "I can make an original retrieval game that shows when the tool touches the rim.",
    materials: MAKEY_MATERIALS,
    safety: MAKEY_SAFETY,
    teacherContext: [
      "Pilot one actual board, data cable, school device and approved input activity before teaching. Choose a visible cue and an optional quiet sound. Verify the model's input and Earth connections and check three touches and three separated positions.",
      MAKEY_WIRING,
      "Use one verified shared test station if boards are scarce. Teams design original games without needing a station at every table. The classroom paper simulation uses a partner to mark contact and is labeled separately."
    ],
    resources: MAKEY_RESOURCES,
    fastFinish: "Draw a new large token and write a short challenge that fits your game theme.",
    steps: [
      ["ask", "Try the Operation game", "ready", 4, [...MAKEY_STATION, "Lift a token out of the opening without touching the rim."], ["Show a working input and a separated position, or identify the paper demo as a simulation."]],
      ["plan", "Draw your own game", "work", 5, ["Invent a theme. Sketch one opening, the large token, the tool, the rim and the feedback."], ["Invite students to name one design choice for a player's hands or eyesight, such as a larger piece or a wider grip."]],
      ["build", "Build one opening", "work", 9, ["Attach foil to your adult-prepared opening. Set your tool, token and board in place."], ["Check the foil rim, tool and opening for sharp edges."]],
      ["prepare", "Get ready to test", "work", 4, ["Share builder, tester, recorder and connector jobs. Ask your teacher to check the game setup."], ["Disconnect USB before leads are changed and verify the connectors before reconnecting. A paper team chooses a partner to mark contact."]],
      ["check", "Check touch and no touch", "work", 9, ["Try three rim touches and three clear positions. Record which show the cue.", "Compare one result with another team."], ["Rotate teams through the verified station, or have partners mark simulated contacts on the paper version."]],
      ["report", "Explain the cue", "exit", 2, ["Show your sketch and six checks. Finish this sentence: the cue appears when ___."], ["Accept pointing, speech or writing. Help each team name one thing to improve."]],
      ["save", "Store the game pieces", "cleanup", 2, ["Save your board, sketch and test sheet. Return reusable tool parts."], ["Disconnect USB and return leads to the station tray."]]
    ]
  }),
  lesson({
    id: "makey-circuit-retest",
    title: "Makey Makey Operation 2: Improve the game",
    objective: "I can use a fair before-and-after test to make my game easier to play.",
    materials: MAKEY_MATERIALS,
    safety: MAKEY_SAFETY,
    resources: MAKEY_RESOURCES,
    teacherContext: [
      "Use the checked setup and original board. Offer adaptations such as a wider opening, a larger easy-to-pick-up token, a broader grip or a cue players can see as well as hear. Use one change for the measured comparison.",
      "Use the same attempt rules, measured outcome and input setup for the three baseline and three repeat attempts. Keep feedback from a player other than the builder. On paper, use the same marker and clearly label both sets as a simulation."
    ],
    fastFinish: "Make a short sign explaining how another player can choose between two grip or token options.",
    steps: [
      ["reset", "Check the cue", "ready", 4, [...MAKEY_STATION, "Pick a player need, like a bigger opening or easier grip."], ["Use the checked setup or the previously labeled paper simulation. Brief teams on a consistent test rule."]],
      ["before", "Try the original game", "work", 7, ["Try the game three times. Count touches or successful retrievals the same way each time."], ["Keep the test rule and record sheet consistent for each team."]],
      ["improve", "Make one improvement", "work", 9, ["Change one thing that will help another player. Write what will stay the same."], ["Adults make any new knife cuts. Disconnect USB before changes to leads and recheck the setup afterwards."]],
      ["test", "Retest three times", "work", 7, ["Repeat the same three attempts. Record the results like you did before."], ["Check that both sets use the same outcome and rules."]],
      ["feedback", "Ask another player", "work", 2, ["Ask someone who did not build the game how the change felt."], ["Ask for one specific accessibility comment."]],
      ["explain", "Show both results", "exit", 3, ["Show both sets of results. Explain what you changed and how it helped or did not help."], ["Accept a spoken, drawn or written explanation. A ready team can show the game at Innovation Share."]],
      ["cleanup", "Save the game", "cleanup", 3, ["Put the two sets of results with your board. Return the tokens and tool."], ["Disconnect the board and store shared leads and devices."]]
    ]
  }),
  lesson({
    id: "tank-operation-materials",
    title: "Tank 11: Build a Makey Makey Operation game",
    objective: "I can make a working retrieval game from reused material and explain how my choice helps a player.",
    materials: [...MAKEY_MATERIALS, "Two clean offcuts to compare, masking tape and the team's CIRC Tank folder"],
    safety: MAKEY_SAFETY,
    resources: MAKEY_RESOURCES,
    teacherContext: [MAKEY_WIRING, "Keep the team's existing Tank invention in its crate. Use a small separate game board to practice selecting materials. Bring the evidence back to the invention before its pitch."],
    fastFinish: "Try a different blunt grip and explain a tradeoff between control and comfort.",
    steps: [
      ["demo", "Try the contact cue", "ready", 4, [...MAKEY_STATION, "Lift a large token out without touching the rim. Explain why a touch can signal a mistake."], ["Pilot the station, then demonstrate a rim touch and a clean retrieval."]],
      ["choose", "Choose your material", "work", 5, ["Compare two offcuts for stiffness, grip or waste. Pick one for your board or handle.", "Record who it helps and why."], ["Offer two adult-prepared openings and let teams choose one."]],
      ["build", "Build a retrieval board", "work", 10, ["Build a board with a foil rim, a large token and a blunt tool.", "Draw the path from SPACE through the rim and tool to EARTH when they touch."], ["Rotate builder, connector and recorder roles. Check the circuit before restoring USB power."]],
      ["verify", "Check touch and clear", "work", 7, ["Make three deliberate rim touches. Lift the tool fully between tests.", "Make three clear attempts without touching the rim. Record the cue for all six checks."], ["If a clear tool still triggers the cue, check for touching clips or foil with USB disconnected."]],
      ["retrieve", "Try a retrieval", "work", 4, ["Watch a partner try one retrieval. Record where your material helped or hindered the player."], ["Use one verified station while the other teams sketch and compare materials."]],
      ["evidence", "Connect it to CIRC Tank", "exit", 3, ["File your circuit drawing and six checks.", "Which material choice will you carry back to your Tank invention?"], ["Accept labeled sketches or a spoken explanation with the team's recorded checks."]],
      ["store", "Store the board", "cleanup", 2, ["Label your game and save its pieces for next class. Return the tool and leads."], ["Disconnect USB and collect reusable boards separately from student prototypes."]]
    ]
  }),
  lesson({
    id: "tank-operation-package",
    title: "Tank 12: Package and playtest Makey Makey Operation",
    objective: "I can help a new player use my game independently and improve the directions from a real playtest.",
    materials: [...MAKEY_MATERIALS, "Saved game board, index card, marker and the team's CIRC Tank folder"],
    safety: MAKEY_SAFETY,
    resources: MAKEY_RESOURCES,
    teacherContext: [MAKEY_WIRING, "Pair two teams at each checked station. Each team watches another group use its card without coaching. Return teams to their original Tank invention at the end."],
    fastFinish: "Ask another reader to explain your revised card using only the pictures.",
    steps: [
      ["reset", "Set up your game", "ready", 4, [...MAKEY_STATION, "Check that your large token can be lifted clear without a cue."], ["Confirm the station is ready before swapping teams."]],
      ["label", "Make a player card", "work", 7, ["Name your game. Draw how to hold the tool, lift the token and reset after a touch.", "Put a start arrow where a first-time player should look."], ["A player should be able to follow the pictures without hearing the designers explain them."]],
      ["swap", "Swap and watch", "work", 6, ["Give another team the game and card. Stay quiet while a new player tries three retrievals.", "Record clean pickups and where the player pauses or asks for help."], ["Keep the same large token, tool and start position for the repeat test."]],
      ["revise", "Change one direction", "work", 6, ["Ask what was unclear. Change one picture, word or label based on what you saw."], ["Help teams distinguish a control failure from a confusing direction."]],
      ["retest", "Try the revised card", "work", 6, ["Run three more attempts under the same rules. Record clean pickups and requests for help.", "Explain whether the revision helped. Practice may also affect a repeat player's results."], ["A fresh reader can give additional feedback after the matched attempts."]],
      ["transfer", "Finish your Tank label", "exit", 4, ["Save both cards and the results.", "Add a name and one use instruction to your Tank invention for its pitch."], ["Return the game and the original invention to their own labeled storage."]],
      ["store", "Reset the station", "cleanup", 2, ["Collect the tool and token. Return the leads, board and materials."], ["Disconnect USB and count the reusable electronics."]]
    ]
  }),
  lesson({
    id: "circ-station-rotation",
    title: "CIRC build stations: explore, make, improve",
    objective: "I can try a MYnecraft feature, help build one shared project part, and explain what I checked.",
    materials: [
      "MYnecraft devices with existing worlds preserved and a way to keep downloaded saves",
      "One prepared teacher-supervised ChompSaw station, its exact manual, approved clean cardboard blanks and pre-cut alternatives",
      "Groups of four, a smaller final group as needed, coded work trays and a private individual tool-turn checklist",
      "Existing EC model, checked measurements, cardboard, paper, rulers, pencils, suitable scissors and tape/tabs",
      "Teacher-selected paint and craft supplies for the model, four colored cardboard SV logos, two flags and two flagpoles",
      "Teacher-selected materials and size guides for an Eddie's cave model, bird-nest model and E/C bubble letters"
    ],
    safety: "Only the called group approaches the teacher-supervised ChompSaw; one child has a supported turn at a time. Follow the exact machine manual, teacher demonstration and school procedure. Use approved clean paper/cardboard no thicker than 3 mm, with no tape or glue in the cut line. Plexiglass, PC casing, metal and electronics stay out of this station. Power off between cuts and whenever the teacher must attend elsewhere; one adult does not supervise the saw and hot glue at the same time. Pre-cut pieces, suitable scissors or a partner-assist role are complete participation options. Cave and nest work are models for review, not approval for animal use, outdoor placement or changes to an enclosure.",
    teacherContext: [
      "This week's 35-minute lesson repeats for each incoming class across the five-day cycle. Different cycle days are different classes, not five visits by the same children. Preserve each class's actual progress.",
      "Open MYnecraft using the school-approved classroom link: https://percycodesios.github.io/CyberGrader.io/game/mynecraft.html . Keep the separate primary MYnecraft site and each student's existing world unchanged.",
      "Use groups of four, with the last group smaller when needed. Plan up to seven called groups: 3 minutes of MYnecraft, seven 4-minute teacher-station windows, and 4 minutes to save and reset. Seven groups is capacity planning, not a verified roster. Skip empty group calls without inventing students.",
      "Only groups rotate through the ChompSaw demonstration. Other groups continue MYnecraft or their assigned project job; this is not a five-station carousel. Give each group one bounded job, its size or fit limit, approved materials, a tray and a done check before opening the tool station.",
      "Within each group window, demonstrate the exact machine and offer each child one brief supported practice turn before returning the group to its work. Four minutes includes demonstration, individual turns and reset and is a planning target, not proof that four beginners can finish. Pilot the actual pace. Never shorten safety checks or rush a cut to match the timer.",
      "Use the existing private class checklist to record actual practice, a chosen assist/no-saw role, or a turn still needed. Give unfinished turns priority at the next contact; never count a demonstration or a group turn as an individual cut. Keep names and this checklist out of the public lesson.",
      "Station 1 - ChompSaw demo and practice: call the group, show the approved operation, support one child at a time and check the reset. Other members observe from the designated place. Use a clear, flat worktop and clean cardboard no thicker than 3 mm. Wait about ten seconds for full speed, keep tape/glue out of the cut line and power off between cuts. Follow the full exact manual at https://learn.chompshop.com/learn-chompsaw and school procedure; prepare small practice blanks and pre-cut backup pieces.",
      "Station 2 - EC model: assign one contribution from paint, roof, doors/windows, four colored cardboard SV logos for the front, the entrance overhang, or two flags and two flagpoles. Check the actual space before cutting or attaching. Teacher chooses dimensions, logo reference, colors, paint, drying area, attachments and flag/pole materials from available stock. Nobody removes another group's work.",
      "Station 3 - Eddie's cave: sketch and make a freestanding model with an opening and stable base, sized to the teacher's checked space. Teacher chooses dimensions, materials and finish. Keep the existing habitat, rocks, technology and attached work unchanged. No animal fit, enclosure installation or permanent attachment is assumed.",
      "Station 4 - Bird Nest: make a model with a base and sides from supplied craft materials. Check that it keeps its shape when its tray is moved. Teacher chooses its size, materials and display location. Do not collect or disturb a wild nest, use an animal to test it, or install it outdoors.",
      "Station 5 - E/C bubble letters: sketch thick, rounded E and C outlines, check the teacher-selected size, then make and finish readable letters. Teacher chooses whether letters are separate or joined, their material, colors and mounting. A traceable template or pre-cut letters is a full participation route.",
      "I Spy stays an optional idea on the teacher's board. It is not an open or required station until the teacher chooses its objects, location and directions. Do not invent a hunt, object list or prize.",
      "Grade 5 support: offer a template, one measured dimension and a spoken or drawn explanation. Grade 6 stretch: record two useful dimensions, compare fit before and after a change, and explain the choice. Both grades share the same design goal; do not grade cutting speed or motor skill.",
      "Before class, inspect the real model and stock, identify independent jobs, arrange drying/storage space, and prepare the tool station under the existing manual. Inspect a finished contribution before placement. Timer completion never proves physical completion, individual tool practice or suitability for animal use."
    ],
    fastFinish: "Check one part's fit, finish or readability with a partner. Improve or explain one choice, then leave a clear next step in the coded tray. Continue a teacher-approved MYnecraft task if directed; do not start I Spy or add unapproved model features.",
    steps: [
      ["explore", "Start in MYnecraft", "ready", 3, [
        "Open MYnecraft. Keep your saved world. Choose Creative. On computers, use Auto or Keyboard and mouse controls.",
        "On touch screens, use Auto or Touch controls. Press PLAY AS. Pick a block from the bar.",
        "Point at the top or side of a nearby block. Right-click to add your block.",
        "On a touch screen, tap PLACE. Show your partner your added block.",
        "Keep working on your assigned build until called. Do not choose Reset World or Load World."
      ], [
        "Before class, open the game on a school device. Demonstrate these same steps and check that placing one block works. Keep the existing world; do not reset or load over it. Computers use Auto or Keyboard and mouse controls. Touch-screen PLACE needs a touch screen, not a mouse click. Point at an existing nearby block face, then place the new block against it.",
        "Demonstrate movement: W, A, S and D or arrow keys; drag to look. On touch screens, use the movement stick and drag to look. Show Menu to pause and Save to keep the current build.",
        "Confirm group numbers and one clear project job for each group. The final group may have fewer than four children. The cardboard model, cave, nest and letters are physical projects. MYnecraft is the block-building task, not a working saw, circuit, animal habitat or physics test."
      ]],
      ...Array.from({ length: 7 }, (_, index) => [
        `group-${index + 1}`, `Group ${index + 1} at the tool`, "work", 4, [
          `Group ${index + 1}: go when called. Watch the demonstration and take your brief turn as directed.`,
          "Everyone else: continue MYnecraft or your assigned project. Do not switch project stations.",
          "Measure or sketch, make one part, and check its fit, strength or readability. Ask before attaching it.",
          "After your turn, return to your group's job. Your teacher records any turn still needed.",
          "Use the pre-cut pieces or an assist role if needed."
        ], [
          `Call group ${index + 1} if present. Demonstrate the approved operation, then support one child's brief practice turn at a time. Check the station before another turn.`,
          "Record each actual turn or alternative role privately. Four minutes is a target; pause or adjust the plan instead of rushing. Keep any missed individual turn on the next-contact list.",
          "Other groups keep their approved independent project or MYnecraft task. Stop the saw before helping elsewhere. Approve fitting and placement separately."
        ]
      ]),
      ["save-reset", "Save and reset", "cleanup", 3, [
        "In MYnecraft, press Save. Use the same device and browser next time.",
        "Press Menu. Open Save, download or load a world. Press Download Save.",
        "Find the .json file in Downloads. Show your teacher before closing the game.",
        "Put your project in its coded tray. Return tools and clear scraps.",
        "Leave drying work where directed."
      ], [
        "Watch each MYnecraft user press Save and find the downloaded .json file. If saving fails, keep the game open and use Download Save. A download on this device is not an upload to Teams or a copy on another device. Keep backups in the approved school location.",
        "Secure the saw using its manual, count tools and check stored or drying work. Inspect contributions before any permanent placement."
      ]],
      ["handoff", "Share the next step", "exit", 1, [
        "Tell your teacher: We made ___. We checked ___. Next it needs ___."
      ], [
        "Reconcile the private individual-turn list and each group's actual progress. Preserve needed practice for the next contact; no student or project is marked complete from elapsed time."
      ]]
    ]
  }),
  lesson({
    id: "circuit-rescue-build",
    title: "Circuit Rescue 1: Build the game",
    objective: "I can explain an open and closed circuit and build a game that signals a touch.",
    materials: ["Six reusable circuit trays for 27 students in teams of four or five", "Per tray: covered switched 2-AA holder, two AA cells, active buzzer rated for 3 V, three insulated clip leads and a blunt conductive tool with insulated grip", "Team cardboard board, continuous foil rim, tape, large card tokens and diagram", "Teacher-tested spare circuit and pre-cut board openings"],
    safety: "Use only teacher-checked 3 V battery circuits. Power off before changing connections. Keep the buzzer in series; never join battery terminals directly. No person is part of the circuit. Teacher prepares openings and covers sharp edges. Stop for heat or damaged parts. No coin cells, mains, student soldering or shock feature.",
    teacherContext: [
      "Regular CIRC class over two or three class contacts, about two to three full five-day rotations. Each class starts at its own stage. A week does not give the same class five visits.",
      "Pilot one matched set first: three contacts sound and three separated positions stay silent. Check volume at the actual 3 V supply. Run one table's sound test at a time if needed.",
      "Six team sets are reused between classes; retain each class's labeled cardboard boards and paper records. Do not buy electronics for every student. Arduino and Raspberry Pi demonstrations are optional teacher extensions, not prerequisites.",
      "Circuit: battery positive to buzzer positive; buzzer negative to one continuous foil rim; conductive tool to battery negative. Tool touching rim closes the loop. Keep all other exposed connections apart. A teacher checks before power.",
      "For multiple openings, use a continuous foil sheet with folded rims or a tested metal-to-metal bridge. Ordinary tape adhesive is an insulator; overlapped taped foil may not conduct.",
      "Support: offer one large pre-cut opening and a picture diagram. Stretch: label the switch and explain why a passive buzzer is unsuitable for a plain DC circuit. No parts yet: build a paper model and have a partner say buzz on contact; label it a simulation.",
      "Maker background: Adafruit Low-Tech Buzzing Operation Game. Source link is in the README and teacher master. This classroom adaptation requires the exact component instructions and a teacher pilot."
    ],
    fastFinish: "Make an interchangeable challenge card. Explain how its answer links to one large removable token.",
    steps: [
      ["ready", "Watch the touch", "ready", 3, ["Watch the tool touch the foil rim.", "Say what changed when the sound began."], ["Show a checked working circuit, or explicitly label a paper simulation."]],
      ["safe", "Trace and check", "safety", 5, ["Trace battery, buzzer, rim, tool and back to the battery.", "Point to the gap when the tool is away.", "Switch off before touching connections."], ["Demonstrate open/closed and the off switch. Nobody connects battery ends directly."]],
      ["plan", "Plan one opening", "work", 4, ["Draw one large opening and its token.", "Mark where the foil rim and tool will touch."], ["Approve one opening first; adult makes any knife cut."]],
      ["build", "Build and connect", "work", 13, ["Make the cardboard board from approved pieces.", "Fold foil around the opening and tape loose edges.", "Connect with power off and ask for the teacher check."], ["Use six table trays. Rotate builder, circuit tracer, tester and recorder. Clip to exposed metal, not through tape."]],
      ["check", "Three on and three off", "work", 5, ["After approval, try three rim touches.", "Try three positions away from the rim.", "Record sound or silence each time."], ["Call brief tests table by table. Save a failed test as evidence and park an unsafe set."]],
      ["reset", "Save and return", "cleanup", 3, ["Switch off. Return reusable electronics to their tray.", "Save the board with class and team codes.", "Count the tools."], ["Disconnect and inspect packs; keep boards separate between classes."]],
      ["exit", "Explain the switch", "exit", 2, ["Say or point: the circuit closes when ___."], ["Accept a diagram or spoken answer. Record the class's actual stage."]]
    ]
  }),
  lesson({
    id: "circuit-rescue-test",
    title: "Circuit Rescue 2: Test and improve",
    objective: "I can compare repeated trials, change one feature and use evidence to decide whether it helped.",
    materials: ["Saved team game boards and six reusable, teacher-checked 3 V circuit trays", "Same large token and retrieval tool for each before/after test", "Record sheet, pencil, ruler, cardboard and tape"],
    safety: "Power off before changing connections or the board. Teacher checks each reconnect. Keep buzzer in series and all other exposed connections apart. Stop for heat or damaged parts. Use blunt tools and low-volume, brief tests; the game never shocks anyone.",
    teacherContext: [
      "Second class contact. Retrieve this class's boards; electronics are shared with every class. Start with the three-on/three-off check.",
      "Fair test: one attempt removes the same token from the same starting spot. Keep the player, hand, tool and time limit the same before/after unless one of those is the explicitly selected design variable. Count separate rim contacts; lift away before another contact counts.",
      "Run three baseline trials, change only opening size or grip, then run three comparison trials. Rotate roles after the before/after pair so player changes do not confuse the comparison.",
      "Use larger openings, supported grip or a partner operating while another traces and records. A paper contact simulation is valid design practice but is not a verified electrical test.",
      "A class can finish the two-contact core today. The third contact is for wider user testing, access improvements or unfinished work. This unit does not automatically advance the annual playbook."
    ],
    fastFinish: "Compare the total contacts in each set of three trials, then explain one limitation in your comparison.",
    steps: [
      ["ready", "Retrieve and check", "ready", 4, ["Find your coded board and record sheet.", "Power stays off until the teacher checks it."], ["Confirm that the class has built the board; otherwise continue visit 1."]],
      ["rule", "Choose a fair rule", "work", 4, ["Name the token, start position, player and time limit.", "Keep the rule the same for all trials."], ["Use a short pilot to choose a workable limit; 20 seconds is a starting estimate."]],
      ["baseline", "Run three trials", "work", 7, ["Count separate rim touches on each attempt.", "Record all three results, including a failed attempt."], ["Stagger sound checks. Watch for ambiguous continuous contact; define it once."]],
      ["change", "Change one thing", "work", 7, ["Switch off.", "Change opening size or grip, not both.", "Predict what will happen."], ["Adults handle cuts. Write the one variable; keep the rest unchanged."]],
      ["retest", "Repeat three trials", "work", 7, ["Repeat with the same player and rule.", "Compare the two sets of results."], ["Check wiring again before power. Accept results that do not improve."]],
      ["reset", "Save and reset", "cleanup", 4, ["Power off and return all reusable electronics.", "Store your board and evidence together."], ["Count six sets and the shared spares before the next class."]],
      ["exit", "Keep or undo", "exit", 2, ["We would keep or undo the change because our results show ___."], ["Check an evidence-based reason, not a claim that fewer contacts always proves a better design."]]
    ]
  }),
  lesson({
    id: "circuit-rescue-share",
    title: "Circuit Rescue 3: Make it work for someone else",
    objective: "I can use another player's feedback to improve access and explain my circuit with evidence.",
    materials: ["Saved boards and records, six reusable checked 3 V circuit trays", "Large tokens, cardboard, tape and feedback cards", "Optional teacher-prepared math challenge cards"],
    safety: "Use the same checked 3 V circuit and power-off rules. Teacher checks reconnections and handles cuts. No shock feature, sharp probe, mains or battery short circuit. Choose quiet paper play if sound is uncomfortable.",
    teacherContext: [
      "Optional third class contact makes a three-rotation unit. Use it for unfinished build/testing or user feedback; do not count it as five daily visits.",
      "This is user feedback, not a controlled before/after experiment across different players. Let users choose a larger opening, supported grip or a nonmoving role.",
      "If math is included, use a teacher-selected skill and checked answer cards. Math is optional; successful circuit explanation and design evidence remain the core goal.",
      "An optional Arduino teacher demonstration may count contacts after its exact model and input/driver wiring are checked. No circuit here connects directly to a GPIO pin. A Raspberry Pi is not required.",
      "Return the shared electronics at the end. Cardboard boards or paper designs may go home under the teacher's normal practice; individual take-home electronics require a separate quantity and budget decision."
    ],
    fastFinish: "Draw the same circuit as symbols and label the place where the tool acts as a switch.",
    steps: [
      ["ready", "Check your game", "ready", 4, ["Retrieve your board and evidence.", "Get a teacher circuit check before power."], ["Prioritize teams with unfinished tests. Use the paper path if parts are unavailable."]],
      ["explain", "Teach a partner", "work", 4, ["Explain the goal and show where the circuit opens.", "Show the off switch."], ["Keep a one-minute explanation for each game."]],
      ["user", "Watch a new player", "work", 8, ["Let another team try the game.", "Ask what was clear and what was difficult.", "Record their feedback without arguing."], ["Pair teams to avoid queues. Call sound tests as needed."]],
      ["improve", "Improve access", "work", 8, ["Switch off and improve one difficulty.", "Use a bigger token, opening, label or supported grip."], ["Keep the change useful to the observed user; do not require speed or fine motor accuracy to earn credit."]],
      ["share", "Show the evidence", "work", 5, ["Show the circuit path, a result and the change.", "Say what still needs testing."], ["Accept speaking, pointing, drawing or a short written explanation."]],
      ["reset", "Return the class set", "cleanup", 4, ["Power off. Return packs, buzzers, leads and tools.", "Store the board or follow the teacher's take-home direction."], ["Count the reusable set. Remove batteries for storage according to their instructions."]],
      ["exit", "One design lesson", "exit", 2, ["Finish: our user's feedback changed ___."], ["Record completion from evidence, not from elapsed time."]]
    ]
  }),
  lesson({
    id: "kidwind-lift",
    title: "KidWind 1: Make the wind do work",
    objective: "I can build blades that turn wind into work and measure how far they lift a load.",
    materials: KIDWIND_MATERIALS,
    safety: KIDWIND_SAFETY,
    teacherContext: [
      "Grade 5 only, first of four KidWind visits. Grade 6 runs CIRC Tank in the same weeks.",
      "Before the unit, build and pilot one working station. Teams make rotor sets and share that one station.",
      KIDWIND_TEST_RULE,
      KIDWIND_BASIS
    ],
    fastFinish: "Cut a spare set of blades in a new shape and label what you would test next.",
    steps: [
      ["ready", "Get ready", "ready", 2, ["Sit with your team.", "Read the goal: I can make the wind do work."], ["Say the goal. Show the station lifting the cup once."]],
      ["connect", "Tell your partner", "transition", 1, ["Tell your partner one place you feel strong wind."], ["Take one or two answers. Link wind to pushing."]],
      ["safety", "Station safety", "safety", 5, ["Watch the cup rise from the start line.", "Stay out of the spin path.", "Only the teacher turns the fan on or off."], ["Show the start line, the 20 cm mark and the stand-back line."]],
      ["build", "Build a rotor set", "work", 14, ["Cut three blades from cardstock.", "Tape each blade to a blade support.", "Set each blade at the same angle as the example."], ["Check that every blade is secure before it goes to the station."]],
      ["test", "Test at the station", "work", 8, ["Your team gets one 10 second trial.", "Watch the cup rise.", "Record the centimeters lifted."], ["Call teams in order. Write each result on the class chart."]],
      KIDWIND_CLEANUP,
      ["exit", "Show your result", "exit", 2, ["Say how many centimeters your blades lifted the cup.", "Name one thing you might change."], ["Accept a spoken answer or pointing at the chart."]]
    ]
  }),
  lesson({
    id: "kidwind-variable",
    title: "KidWind 2: Change one thing",
    objective: "I can change one thing about my blades and keep everything else the same.",
    materials: KIDWIND_MATERIALS,
    safety: KIDWIND_SAFETY,
    teacherContext: [
      "Grade 5 only, second KidWind visit. Teams need their Set A rotor from last time.",
      "One station: each team gets one Set A trial and one Set B trial. These are first results. Visit 3 repeats trials.",
      KIDWIND_TEST_RULE,
      KIDWIND_BASIS
    ],
    fastFinish: "Predict which change would help most next time and write why.",
    steps: [
      ["ready", "Get ready", "ready", 2, ["Find your team folder and your Set A rotor.", "Read the goal: change one thing only."], ["Say the goal. Check that every team has Set A."]],
      ["chart", "Read the chart", "transition", 1, ["Look at last time's class chart."], ["Point to the highest and lowest results in centimeters."]],
      ["demo", "Watch a fair test", "work", 4, ["Watch the teacher change only the blade angle.", "Notice what stays the same."], ["Name what stays the same: fan, distance, cup, load, shaft, spool."]],
      ["build", "Build Set B", "work", 12, ["Pick one thing to change: number, size, angle or shape.", "Keep everything else the same as Set A.", "Write the one change on your record sheet."], ["Ask each team to name its one change before it tests."]],
      ["test", "Test A and B", "work", 11, ["Test Set A once.", "Test Set B once.", "Record centimeters lifted for each trial."], ["Run both trials for a team back to back. Fan off for each swap."]],
      KIDWIND_CLEANUP,
      ["exit", "Share", "exit", 2, ["Tell the class which set lifted the cup higher and by how many centimeters."], ["Add each team's change to the class chart. Call them first results."]]
    ]
  }),
  lesson({
    id: "kidwind-best",
    title: "KidWind 3: Build the best set",
    objective: "I can use class evidence to build a better set of blades.",
    materials: KIDWIND_MATERIALS,
    safety: KIDWIND_SAFETY,
    teacherContext: [
      "Grade 5 only, third KidWind visit. The class chart is the evidence for today's design.",
      "Each team runs three trials in a row without changing the rotor. If the pilot shows this does not fit one station, run two and say so.",
      KIDWIND_TEST_RULE,
      KIDWIND_BASIS
    ],
    fastFinish: "Test one blade angle change on your best set and record it separately.",
    steps: [
      ["ready", "Get ready", "ready", 2, ["Sit with your team.", "Read the goal: use evidence to build better."], ["Say the goal. Put the class chart on the screen."]],
      ["connect", "Find your records", "transition", 1, ["Find your Set A and Set B results."], ["Hand out folders if needed."]],
      ["chart", "Read the class chart", "work", 5, ["Look for the sets that lifted the cup highest.", "What did those blades have in common?"], ["Circle the top three results. Ask what they share."]],
      ["build", "Build your best set", "work", 12, ["Use the evidence to design one best set.", "Say which chart result supports your choice."], ["Listen for evidence, not favorites."]],
      ["test", "Repeat fair trials", "work", 10, ["Run two or three 10-second trials, as your teacher directs.", "Record every result in centimeters, even the low ones."], ["Keep the fan, distance, cup and load the same for every team."]],
      KIDWIND_CLEANUP,
      ["exit", "Compare", "exit", 2, ["Compare your best set with your first set, in centimeters."], ["Accept a number and a reason."]]
    ]
  }),
  lesson({
    id: "kidwind-share",
    title: "KidWind 4: Tell what the wind taught us",
    objective: "I can explain what we changed, what happened, and the proof.",
    materials: [...KIDWIND_MATERIALS, "Three picture prompt cards: what we changed, what happened, our proof"],
    safety: KIDWIND_SAFETY,
    teacherContext: [
      "Grade 5 only, last KidWind visit. It works after a winter break with a short recap.",
      "Close with: in the innovation studio you will test your own idea the same way.",
      KIDWIND_TEST_RULE,
      KIDWIND_BASIS
    ],
    fastFinish: "Draw a bar chart of your three trials from last time.",
    steps: [
      ["ready", "Get ready", "ready", 2, ["Quick recap: what did our blades do?"], ["Recap the chart in one minute for classes back from break."]],
      ["connect", "Find your records", "transition", 1, ["Get your folder and your best set."], ["Hand out the picture prompt cards."]],
      ["test", "Final test", "work", 8, ["Run your best set for one 10 second trial.", "Record the centimeters lifted."], ["Run the station in team order."]],
      ["plan", "Plan your talk", "work", 12, ["Build your team PowerPoint with your logo and labeled blade sketches.", "Make a chart or comparison with real lift results in centimeters.", ...KIDWIND_SLIDE_LIMIT, "Rehearse a 30 to 45 second talk about the change and the evidence."], ["Check the word count across all slides and make sure the measurements match the binder."]],
      ["share", "Share your talk", "work", 7, ["Present your PowerPoint to another team.", "Point to both designs and the real lift results while you explain the change aloud.", "Listen to their evidence and ask one question."], ["Pair teams. Time each talk. Let partners share the speaking or support a student using a communication device."]],
      KIDWIND_CLEANUP,
      ["exit", "Show your result", "exit", 2, ["Say one thing the wind taught you."], ["Accept a spoken answer."]]
    ]
  }),
  lesson({
    id: "studio-retest",
    title: "Innovation Studio 2: Change one thing and retest",
    objective: "I can change one part of my design, run the same test, and decide to keep or undo it.",
    materials: ["Your studio model from last time", "Before and after record sheet", "Leftover maker bin", "Small tray per team", "Test tools from last time"],
    safety: "Use teacher-approved materials only. The teacher manages any knife cuts or hot glue. Keep the test the same as last time.",
    teacherContext: [
      "Grade 5 only, second studio meeting. It continues the Fix, Remix, or Invent Studio from last time.",
      "More support: offer two change ideas on cards and let the team pick one.",
      "More challenge: ask the team to predict the result before retesting and explain any surprise.",
      "No-tech path: teams draw the change and act out the test, then decide keep or undo with reasons."
    ],
    fastFinish: "Write the next change you would try and why.",
    steps: [
      ["ready", "Get ready", "ready", 2, ["Get your model and record sheet.", "Read the goal: one change, same test."], ["Hand out models from the class crate."]],
      ["connect", "Find your baseline", "transition", 1, ["Find last time's test result."], ["Check every team has a baseline number or note."]],
      ["read", "Read your baseline", "work", 4, ["Look at last time's test result.", "Pick the one part that held you back."], ["Ask: which part failed first?"]],
      ["change", "Make one change", "work", 12, ["Change one part only.", "Keep the test the same."], ["Open the teacher station for cuts or glue at set times."]],
      ["test", "Retest", "work", 8, ["Run the same test again.", "Record the new result next to the old one."], ["Watch that the test really is the same."]],
      ["decide", "Keep or undo", "work", 3, ["Did the change help?", "Keep it or undo it. Write why."], ["Accept keep or undo. Both are good engineering."]],
      TABLE_CLEANUP,
      ["exit", "Show your result", "exit", 2, ["Show your before and after results to the teacher."], ["Look for two results side by side."]]
    ]
  }),
  lesson({
    id: "innovation-share",
    title: "Innovation Share",
    objective: "I can show my problem, process, evidence and next step to my classmates.",
    materials: ["Studio models", "Team folders with KidWind and challenge records", "Label cards", "Existing display surfaces", "Pencils"],
    safety: "Keep walkways clear during the gallery walk. Touch other models only when invited.",
    teacherContext: [
      "Grade 5 only. Adapted from the CIRC Showcase Builder for one in-class period. No outside visitors are assumed.",
      "More support: provide sentence starters on the four label cards.",
      "More challenge: add one chart or number to the evidence label.",
      "No-tech or quiet path: a student can share by pointing to labels or by a written card instead of talking."
    ],
    fastFinish: "Write a kind, specific comment for one more exhibit.",
    steps: [
      ["ready", "Get ready", "ready", 2, ["Get your model and folder.", "Read the goal: show four parts."], ["Show the four label cards."]],
      ["connect", "Find your work", "transition", 1, ["Find one record from KidWind or a challenge."], ["Help teams find records in folders."]],
      ["demo", "Watch an exhibit", "work", 4, ["See the four parts: problem, process, evidence, next step."], ["Model one exhibit quickly with a sample."]],
      ["build", "Build your exhibit", "work", 12, ["Set out your model.", "Add one record as evidence.", "Write four short labels."], ["Check each exhibit has all four labels."]],
      ["tour", "Gallery walk", "work", 10, ["Visit two exhibits.", "Leave one kind, specific comment."], ["Rotate groups on a signal."]],
      ["takehome", "Take home decision", "cleanup", 4, ["Decide: take home, class sample, or recycle.", "Empty your crate cell."], ["Crates should be empty by the end of today."]],
      ["exit", "Reflect", "exit", 2, ["Name one thing you would change next time."], ["Accept a spoken or written answer."]]
    ]
  }),
  lesson({
    id: "tinker-move",
    title: "Tinkercad 1: Move, turn, size",
    objective: "I can place shapes in Tinkercad and control their size, height and turn.",
    materials: ["Cart laptops, charged", "Tinkercad Classroom class code, nicknames only", "Projected teacher demo", "Grid paper and rulers for the no-device path"],
    safety: "Join with the class code and a nickname only. No personal email. Use initials, not full names, on anything shown or printed.",
    teacherContext: [
      "Confirm Tinkercad approval and teacher access before this unit. If access is not approved, run the grid paper version of the same six visits.",
      "Grade 5: follow each step as written. Try the challenge only if finished.",
      "Grade 6: do the challenge: make the base a different shape.",
      "No-device path: draw a name plate to exact millimeter size on grid paper and cut it from card."
    ],
    fastFinish: "Make the base a different shape and keep the letters sitting on it.",
    steps: [
      ["signin", "Sign in", "ready", 4, ["Get your laptop.", "Join the class with the code and your nickname."], ["Write the class code on the board. Nobody signs in for a student."]],
      ["connect", "Tell your partner", "transition", 2, ["Tell your partner something you have seen that was 3D printed."], ["Take one or two answers."]],
      ["demo", "Watch the handles", "work", 4, ["Watch the teacher drag a box.", "See how to size, lift and turn it."], ["Show the white handles, the black lift arrow and the curved turn arrow."]],
      ["make", "Make a name plate", "work", 14, ["Drag a box for the base.", "Add letters with your initials or nickname.", "Size the letters to fit the base."], ["Circulate. Ask students to show you the side view."]],
      ["check", "Check it", "work", 4, ["Look from the side.", "Letters sit on the base, not floating or sunk.", "Show a partner your side view on screen."], ["Fix one floating plate with the class watching."]],
      DEVICE_CLEANUP,
      ["exit", "Tell how", "exit", 3, ["Tell a partner how you kept the letters on the base."], ["Accept a spoken answer. Laptops are already put away."]]
    ]
  }),
  lesson({
    id: "tinker-holes",
    title: "Tinkercad 2: Holes and group",
    objective: "I can use a hole shape and group to make a keychain tag with a working hole.",
    materials: ["Cart laptops, charged", "Tinkercad Classroom class code", "Projected teacher demo", "Card, hole punch and grid paper for the no-device path"],
    safety: "Nicknames or initials only. Laptops stay on the table.",
    teacherContext: [
      "Second of six Tinkercad visits.",
      "Grade 5: make the tag and the working hole.",
      "Grade 6: add a raised letter that is grouped with the tag.",
      "No-device path: draw the tag to size, punch a clean hole, and join two card layers."
    ],
    fastFinish: "Add a raised letter and group it with the tag.",
    steps: [
      ["signin", "Sign in", "ready", 4, ["Get your laptop.", "Open Tinkercad with the class code."], ["Help one table at a time."]],
      ["connect", "Recap", "transition", 1, ["Show a partner how to lift a shape."], ["Listen for the black lift arrow."]],
      ["demo", "Watch a hole", "work", 4, ["Watch a cylinder turn into a hole.", "Watch Group cut it out."], ["Show the preview from below so the hole is clear."]],
      ["make", "Make a tag", "work", 14, ["Make a box for your keychain tag.", "Set a cylinder to Hole and push it through a corner.", "Select both and choose Group."], ["Ask: can you see through it yet?"]],
      ["check", "Check the hole", "work", 5, ["Can you see through the hole?", "If not, push it all the way through.", "Show a partner the hole from underneath."], ["Fix one hole that stops halfway."]],
      DEVICE_CLEANUP,
      ["exit", "Tell how", "exit", 3, ["Tell a partner how you made the hole go all the way through."], ["Accept a spoken answer. Laptops are already put away."]]
    ]
  }),
  lesson({
    id: "tinker-mirror",
    title: "Tinkercad 3: Align and mirror",
    objective: "I can use duplicate, mirror and align to make both sides of a model match.",
    materials: ["Cart laptops, charged", "Tinkercad Classroom class code", "Projected teacher demo", "Folded grid paper for the no-device path"],
    safety: "Nicknames or initials only. Laptops stay on the table.",
    teacherContext: [
      "Third of six Tinkercad visits.",
      "Grade 5: build one half, then mirror and align it.",
      "Grade 6: add initials that stay readable after mirroring.",
      "No-device path: draw one half on folded grid paper, cut, and open to check both sides match."
    ],
    fastFinish: "Add your initials and check that they read the right way.",
    steps: [
      ["signin", "Sign in", "ready", 4, ["Get your laptop.", "Open Tinkercad with the class code."], ["Help one table at a time."]],
      ["connect", "Recap", "transition", 1, ["Tell a partner what Group does."], ["Listen for joining shapes into one."]],
      ["demo", "Watch mirror", "work", 4, ["Watch one half become two with Mirror.", "Watch Align line them up."], ["Show duplicate, mirror, then align, in that order."]],
      ["make", "Build a matching model", "work", 15, ["Build one half of a trophy or rocket.", "Duplicate it, then Mirror it.", "Use Align to line both halves up."], ["Ask students to explain which way they mirrored."]],
      ["check", "Check both sides", "work", 4, ["Do both sides match?", "Fix one side if they do not.", "Show a partner both sides on screen."], ["Check from the front view."]],
      DEVICE_CLEANUP,
      ["exit", "Name the tool", "exit", 3, ["Name the tool that helped your two sides match."], ["Accept a spoken answer. Laptops are already put away."]]
    ]
  }),
  lesson({
    id: "tinker-ramp",
    title: "Tinkercad 4: Design a skate park piece",
    objective: "I can design a skate park piece that fits the size rule and has a flat bottom.",
    materials: ["Cart laptops, charged", "Tinkercad Classroom class code", "One printed test ramp if a printer is ready", "Test boards or finger boards if approved, cardboard boards otherwise", "Rulers and size rule card: 80 by 60 by 40 millimeters"],
    safety: "Nicknames or initials only. Test boards stay on tables.",
    teacherContext: [
      "Fourth of six Tinkercad visits. Print and measure one test ramp before this visit if a printer is available.",
      "Grade 5: pick one piece and meet the size rule.",
      "Grade 6: add a grip texture or logo and still meet the size rule.",
      "No-device path: draw the piece on millimeter grid paper at 1:1 and build it in thin cardboard."
    ],
    fastFinish: "Add a grip texture or a small logo without breaking the size rule.",
    steps: [
      ["signin", "Sign in", "ready", 4, ["Get your laptop.", "Open Tinkercad with the class code."], ["Hold up the test ramp."]],
      ["connect", "Measure a board", "transition", 1, ["Hold a test board. How wide is it?"], ["A finger board is about 26 millimeters wide."]],
      ["demo", "Watch the size rule", "work", 4, ["No piece bigger than 80 by 60 by 40 millimeters.", "Flat bottom, at least 40 millimeters wide."], ["Show where Tinkercad shows the size numbers."]],
      ["make", "Design your piece", "work", 15, ["Choose a kicker ramp, quarter pipe, grind box or rail.", "Start from a wedge or a box.", "Check your size with the numbers."], ["Circulate with the size rule card."]],
      ["check", "Teacher check", "work", 4, ["Show the flat bottom and the size.", "Fix anything flagged."], ["Flag size and flat bottom only. Write a short note."]],
      DEVICE_CLEANUP,
      ["exit", "Show your result", "exit", 3, ["Tell a partner which piece you made and its size."], ["Accept a spoken answer."]]
    ]
  }),
  lesson({
    id: "tinker-export",
    title: "Tinkercad 5: Fix, export, queue",
    objective: "I can fix my design, export it, and put it in the class print folder with a clear name.",
    materials: ["Cart laptops, charged", "Tinkercad Classroom class code", "Class print folder the teacher set up", "File name pattern on the board: table number and piece"],
    safety: "Nicknames or initials only in file names.",
    teacherContext: [
      "Fifth of six Tinkercad visits. Printing happens between this visit and the next.",
      "Print cap: measure one print first, then print in queue order up to what the printer can finish. One piece per team is a simple rule.",
      "Grade 5: fix and export one piece. Grade 6: design a second piece that connects to the first.",
      "No-device path: fix the paper drawing and cut the final cardboard piece at 1:1."
    ],
    fastFinish: "Design a second piece that connects to your first.",
    steps: [
      ["signin", "Sign in", "ready", 4, ["Get your laptop.", "Open your skate park piece."], ["Hand back teacher notes from last time."]],
      ["connect", "Read your note", "transition", 1, ["Read the teacher note about your design."], ["Answer questions about notes quickly."]],
      ["fix", "Fix flagged parts", "work", 12, ["Fix what the note says.", "Check the size and flat bottom again."], ["Check fixes before export."]],
      ["export", "Export", "work", 7, ["Choose Export, then STL.", "Name the file with your table number and piece."], ["Show the export button on the projector."]],
      ["queue", "Queue it", "work", 4, ["Put your file in the class print folder.", "Check that your file name is there.", "Remember your file label and folder."], ["Watch the folder fill. Help anyone missing."]],
      DEVICE_CLEANUP,
      ["exit", "Tell the teacher", "exit", 3, ["Tell the teacher your file label and where you saved it."], ["Check the folder yourself later. Laptops are already put away."]]
    ]
  }),
  lesson({
    id: "tinker-pitch",
    title: "Tinkercad 6: Build day and pitch",
    objective: "I can assemble our table's skate park, test it, and pitch what we made.",
    materials: ["Printed pieces so far, laid out by table", "Thin cardboard and tape for any piece not printed", "Size gauge", "Park base sheet per table", "Test boards"],
    safety: "Pieces stay on the tables. Cardboard cuts use student scissors only.",
    teacherContext: [
      "Last of six Tinkercad visits. Every student tests and pitches, printed or not.",
      "Grade 5: pitch in 30 to 45 seconds with a partner: what it is and what was hard.",
      "Grade 6: give a 60 second pitch that adds what you would change and why.",
      "Build any unprinted piece in thin cardboard at 1:1 from the same millimeter numbers."
    ],
    fastFinish: "Add one connecting piece in cardboard so two pieces flow together.",
    steps: [
      ["ready", "Get ready", "ready", 2, ["Find your table's pieces.", "Read the goal: build, test, pitch."], ["Lay out printed pieces by table before class."]],
      ["connect", "Plan the park", "transition", 1, ["Decide where each piece goes."], ["Hand out base sheets."]],
      ["build", "Build the park", "work", 10, ["Place your table's pieces on the base sheet.", "Use cardboard for any piece not printed."], ["Help cardboard builders match the numbers."]],
      ["test", "Test with a board", "work", 6, ["Roll a board over each piece.", "Fix one thing that catches."], ["Watch for pieces that tip."]],
      ["pitch", "Pitch", "work", 8, ["Give your pitch.", "Say what it is, what was hard, and what you would change."], ["Call tables in order and keep time."]],
      ["cleanup", "Take home rule", "cleanup", 5, ["Follow the take home rule for printed pieces.", "Recycle cardboard scraps."], ["Say the take home rule clearly before cleanup."]],
      ["exit", "Show your result", "exit", 3, ["Name one skill you used from all six visits."], ["Accept a spoken answer."]]
    ]
  }),
  lesson({
    id: "reflect-reset",
    title: "Reflect, reset, take home",
    objective: "I can look back at my year of work, name what I learned, and take my work home.",
    materials: ["Student work and records from the year", "Optional scrap paper and pencils for sketching", "Teacher inventory sheet for reusable sets", "Bags or folders for take home"],
    safety: "Carry models with two hands. Keep walkways clear.",
    teacherContext: [
      "Last meeting of the year. Everything goes home or gets recycled. Reusable sets get counted.",
      "Grade 5: invite students to point out something learned and one change they would try.",
      "Grade 6: invite students to give the next class a tip and show the part that supports it.",
      "Students may point, talk, or sketch. The closing share is optional."
    ],
    fastFinish: "Help count one reusable set on the inventory sheet.",
    steps: [
      ["ready", "Get ready", "ready", 2, ["Find your work from this year.", "Read the goal: look back and take it home."], ["Have work trays out before class."]],
      ["connect", "Tell your partner", "transition", 1, ["Tell a partner your favorite CIRC day."], ["Take one or two answers."]],
      ["layout", "Lay out your year", "work", 8, ["Lay out your records, models and files.", "Find one piece you are proud of."], ["Help students find missing pieces."]],
      ["reflect", "Look back at your work", "work", 10, ["Point to a part that taught you something.", "Think of one change you would try. You can say it, point, or sketch."], ["Invite students to show the feature or explain it in their own words."]],
      ["share", "Share one thing", "work", 6, ["Share your proud piece with a partner."], ["Pair students who have not talked yet."]],
      ["cleanup", "Take it home", "cleanup", 6, ["Pack your work to take home.", "Help count the reusable sets."], ["Collect the inventory sheet."]],
      ["exit", "If you want to share", "exit", 2, ["If you want, show your teacher the part you picked or say one thing you would try next."], ["Invite a short spoken or pointing checkout. Students may finish packing instead."]]
    ]
  }),
  lesson({
    id: "catch-up",
    title: "Catch up and finish",
    objective: "I can find my missing work, finish it, and show it is done.",
    materials: ["Class record of missed meetings", "Materials from the missed lessons", "Team folders and class trays", "Board list of catch-up jobs"],
    safety: "Use only the materials for your catch-up job. The teacher runs any cutting or glue station.",
    teacherContext: [
      "Flex and buffer time. Use the class record to choose, never the date alone.",
      "A class that missed a core meeting does that meeting first. Never start a multi-meeting unit in a flex slot.",
      "Grade 5 and grade 6: same routine. Students pick one job from the board.",
      "No-tech path: students who have nothing missing help a teammate or improve one record sheet."
    ],
    fastFinish: "Help a teammate finish, or improve one label or record.",
    steps: [
      ["ready", "Check your list", "ready", 3, ["Look at the board.", "Find your missing piece of work."], ["Post the catch-up jobs on the board before class."]],
      ["connect", "Tell your partner", "transition", 1, ["Tell a partner what you will finish today."], ["Listen for a clear, small job."]],
      ["choose", "Pick your job", "work", 4, ["Finish, redo a test, or help a teammate.", "Tell the teacher your pick."], ["Write picks on a sticky note per table."]],
      ["make", "Catch up", "work", 16, ["Work on your one job.", "Ask for help early."], ["Visit students with the most missing first."]],
      ["check", "Check it", "work", 4, ["Show your finished piece to a partner or the teacher."], ["Mark the class record, not a public list."]],
      ["cleanup", "Reset together", "cleanup", 5, ["Return tools and materials.", "Put finished work in the right tray.", "Clear your table."], ["Check trays for the next class."]],
      ["exit", "Show your result", "exit", 2, ["Say what you finished today."], ["Accept a spoken answer."]]
    ]
  }),
  lesson({
    id: "b-welcome",
    title: "Welcome to CIRC",
    objective: "I can find my way around CIRC and help set our trust and respect rules.",
    materials: ["Room map on the board", "Chart paper for trust and respect", "Markers", "Ten index cards per table for the quick build"],
    safety: "Walk in the room. Keep bags and chairs out of walkways.",
    teacherContext: [
      "First meeting of the year. Build routines and belonging before content.",
      "Grade 5: new to CIRC. Show every tray and the door line slowly.",
      "Grade 6: returning. Ask them to explain one routine to the room.",
      "No-tech or quiet path: students can add a sticky note instead of speaking."
    ],
    fastFinish: "Improve your tower once more and explain what changed.",
    steps: [
      ["ready", "Find your seat", "ready", 3, ["Find your seat.", "Read the goal on the board."], ["Greet at the door. Point to seats."]],
      ["connect", "Meet a partner", "transition", 2, ["Tell a partner one thing you like to make."], ["Model a short answer first."]],
      ["tour", "How CIRC works", "work", 6, ["Look at our room map.", "Find the trays, tools and the door line."], ["Walk the room map on the screen."]],
      ["rules", "Trust and respect", "work", 8, ["With your table, write what trust looks like here.", "Do the same for respect."], ["Collect ideas onto one class chart."]],
      ["build", "Quick build", "work", 9, ["Build the tallest tower you can with ten cards.", "Test it. Improve it once."], ["Point out one improvement you see."]],
      TABLE_CLEANUP.map((part, index) => index === 3 ? 4 : part),
      ["exit", "Show your result", "exit", 3, ["Say one rule you will keep in CIRC."], ["Accept a spoken or written answer."]]
    ]
  }),
  lesson({
    id: "b-library-launch",
    title: "Library launch: find it and ask a question",
    objective: "I can use call numbers or shelf signs to find a book and write a question it could answer.",
    materials: ["Library shelves and signs", "Existing library catalog on a teacher device", "Call number cards", "Question slips and pencils", "Existing checkout system, if checkout runs today"],
    safety: "Walk between shelves. Put books back where you found them or on the return cart.",
    teacherContext: [
      "Library and information literacy. Checkout is conditional on the real schedule.",
      "Grade 5: find one book with a partner using shelf signs.",
      "Grade 6: find two books on one topic and compare which answers the question better.",
      "No-tech path: use printed call number cards and shelf signs only."
    ],
    fastFinish: "Find a second book that could answer the same question.",
    steps: [
      ["ready", "Get ready", "ready", 3, ["Sit with a partner.", "Read the goal: find it and ask."], ["Show a call number on the screen."]],
      ["connect", "Tell your partner", "transition", 2, ["Tell a partner about a book you liked."], ["Take one or two answers."]],
      ["demo", "How books are found", "work", 5, ["Watch how a call number points to a shelf."], ["Walk to one shelf and find a book live."]],
      ["find", "Find it", "work", 10, ["Pick a topic you are curious about.", "Use shelf signs or the catalog to find one book.", "Write its call number."], ["Help pairs read the signs."]],
      ["ask", "Ask a question", "work", 8, ["Write one question the book could answer.", "Check out the book if checkout runs today."], ["Run checkout only if it fits today's schedule."]],
      ["cleanup", "Reset together", "cleanup", 4, ["Return books you are not keeping.", "Push in chairs."], ["Check the shelves you used."]],
      ["exit", "Show your result", "exit", 3, ["Read your question to a partner."], ["Collect question slips."]]
    ]
  }),
  lesson({
    id: "b-factcard-research",
    title: "Fact card 1: Find and check a source",
    objective: "I can find three facts in a source I checked and write them in my own words.",
    materials: ["Library books or teacher-chosen websites", "Source check card: who made it, when, can I check it", "Fact sheet with three boxes and a source line", "Pencils"],
    safety: "Use only teacher-listed sites. No sign-ups or downloads.",
    teacherContext: [
      "Library and digital literacy. Students choose a topic they are into, then check the source before taking facts.",
      "Grade 5: use one book or one listed site. Copy the title and author.",
      "Grade 6: compare two sources and explain which is more trustworthy.",
      "No-tech path: books only, same fact sheet."
    ],
    fastFinish: "Find a fourth fact and check it in a second source.",
    steps: [
      ["ready", "Get ready", "ready", 3, ["Get your fact sheet.", "Read the goal: three checked facts."], ["Show the source check card."]],
      ["connect", "Tell your partner", "transition", 1, ["Tell a partner your topic."], ["Help anyone stuck pick a topic."]],
      ["check", "Check a source", "work", 5, ["Look at two sources the teacher shows.", "Which one would you trust? Why?"], ["Compare a strong source and a weak one."]],
      ["find", "Find three facts", "work", 14, ["Find three facts in one checked source.", "Write each fact in your own words."], ["Ask students to read a fact aloud without looking."]],
      ["cite", "Write the source", "work", 5, ["Write the title, the author or site, and the date."], ["Check source lines on three sheets."]],
      ["cleanup", "Save your notes", "cleanup", 4, ["Put your fact sheet in the class folder.", "Return books and devices."], ["Collect sheets for next time."]],
      ["exit", "Show your result", "exit", 3, ["Point to one fact you wrote in your own words."], ["Accept pointing or reading aloud."]]
    ]
  }),
  lesson({
    id: "b-factcard-design",
    title: "Fact card 2: Design it and share",
    objective: "I can design a clear fact card with my three facts and source, then share it with my teacher.",
    materials: ["Existing school devices on the cart", "School Canva through resources.svsd.net", "Fact sheets from last time", "Paper and markers for the fallback"],
    safety: "Use school Canva only. No new accounts, purchases or downloads. Share only with the teacher.",
    teacherContext: [
      "Digital literacy. Same rule as the Canva logo visits: it is turned in when you can open it from your school account. A name in Share alone is not enough.",
      "Grade 5: two colors, one font, three facts and the source line.",
      "Grade 6: explain one design choice that makes the card easier to read.",
      "If Canva or sign-in fails: make the card on paper with the same checklist."
    ],
    fastFinish: "Add a small picture or icon that matches one fact.",
    steps: [
      ["signin", "Sign in", "ready", 4, ["Get your device.", "Open resources.svsd.net, then Canva.", "Sign in with your school account."], ["Help one table at a time. Switch sign-in problems to paper."]],
      ["look", "Read a good card", "work", 3, ["Look at a fact card shown small.", "What makes it easy to read?"], ["Listen for big title, few colors, short lines."]],
      ["make", "Design your card", "work", 14, ["Start a blank design or a simple template.", "Add your three facts and your source line.", "Use two colors and one clear font."], ["No purchases. Skip anything marked with a crown."]],
      ["check", "Partner check", "work", 4, ["Trade screens. Can your partner read it from a step back?", "Fix one thing."], ["Ask what they fixed."]],
      ["share", "Share with teacher", "cleanup", 4, ["Choose Share.", "Add your CIRC teacher's school account.", "It is turned in when your teacher can open it."], ["Keep public and link sharing unchanged.", "Check that you can open it from your school account."]],
      ["devices", "Devices back", "cleanup", 3, ["Close Canva.", "Put your device back on the cart and plug it in."], ["Count the cart."]],
      ["exit", "Show your result", "exit", 3, ["Tell a partner which fact is most surprising."], ["Paper cards go in the class tray."]]
    ]
  }),
  lesson({
    id: "b-ai-check",
    title: "Check the AI answer",
    objective: "I can check claims in an AI-style answer against a trusted source and fix what is wrong.",
    materials: ["Printed AI answer cards the teacher prepared", "Library books or teacher-listed sites", "Highlighters or colored pencils", "Pencils"],
    safety: "No student AI accounts. Students read printed answers only.",
    teacherContext: [
      "Library and information literacy, including checking AI answers. Prepare cards ahead with a mix of right and wrong claims.",
      "Grade 5: check two claims with a partner.",
      "Grade 6: check every claim and explain why the wrong one might sound right.",
      "No-tech path: the whole lesson runs on paper with books."
    ],
    fastFinish: "Write one question you would ask an AI tool so the answer is easier to check.",
    steps: [
      ["ready", "Get ready", "ready", 3, ["Get your AI answer card.", "Read the goal: check, then fix."], ["Hand out cards and highlighters."]],
      ["connect", "Tell your partner", "transition", 1, ["Tell a partner a time something online was wrong."], ["Take one answer."]],
      ["demo", "Watch a check", "work", 5, ["AI tools can sound sure and still be wrong.", "Watch the teacher check one claim."], ["Check one claim live in a book or listed site."]],
      ["check", "Check the claims", "work", 13, ["Read your AI answer card.", "Find each claim in a book or checked source.", "Mark it: matches, wrong, or cannot find."], ["Ask: where did you find that?"]],
      ["fix", "Fix the answer", "work", 6, ["Rewrite one wrong claim correctly.", "Add where you found it."], ["Look for a source on every fix."]],
      ["cleanup", "Reset together", "cleanup", 4, ["Return books.", "Put your card in the class folder."], ["Collect cards."]],
      ["exit", "Show your result", "exit", 3, ["Read your fixed claim and its source."], ["Accept reading aloud or pointing."]]
    ]
  }),
  lesson({
    id: "b-code-sequence",
    title: "Code 1: Draw with a sequence",
    objective: "I can put code blocks in order to show pictures in the order I planned.",
    materials: ["Cart laptops, charged", "MakeCode for micro:bit in the browser, simulator only, if approved", "5 by 5 grid cards and pencils for the no-device path"],
    safety: "Use only the MakeCode link the teacher gives. No sign-in is needed for the simulator.",
    teacherContext: [
      "Computer science. The simulator needs no hardware. Confirm the site is allowed on student laptops before this block.",
      "Grade 5: two pictures in order.",
      "Grade 6: three pictures with a pause, and predict the result before running.",
      "No-device path: students write the steps on 5 by 5 grid cards and a partner runs them."
    ],
    fastFinish: "Add a third picture and a pause between each.",
    steps: [
      ["signin", "Open MakeCode", "ready", 4, ["Get your laptop.", "Open the MakeCode link on the board."], ["Show the link big on the screen."]],
      ["connect", "Tell your partner", "transition", 1, ["Tell a partner a set of steps you follow every day."], ["Link steps to order."]],
      ["demo", "Watch the blocks", "work", 4, ["Watch blocks snap together in order.", "Watch the simulator run them."], ["Swap two blocks to show order matters."]],
      ["make", "Draw with code", "work", 14, ["Use show leds to make a picture.", "Add a second picture after it.", "Run it in the simulator."], ["Ask students to say the order out loud."]],
      ["check", "Check the order", "work", 4, ["Does it show in the order you planned?", "Swap two blocks and watch what changes."], ["Point out one good bug fix."]],
      ["save", "Save and shut", "cleanup", 5, ["Name your project with your initials.", "Close the lid with two hands.", "Put the laptop back and plug it in."], ["Count the cart."]],
      ["exit", "Show your result", "exit", 3, ["Tell a partner what your pictures show, in order."], ["Accept a spoken answer."]]
    ]
  }),
  lesson({
    id: "b-code-loops",
    title: "Code 2: Loops make it move",
    objective: "I can use a loop to repeat pictures and make an animation.",
    materials: ["Cart laptops, charged", "MakeCode for micro:bit in the browser, simulator only, if approved", "Grid cards for the no-device path"],
    safety: "Use only the MakeCode link the teacher gives.",
    teacherContext: [
      "Computer science. Loops and debugging.",
      "Grade 5: three pictures in a forever loop.",
      "Grade 6: use a repeat loop with a set count and explain the difference from forever.",
      "No-device path: flip-book grid cards run by a partner, repeated three times."
    ],
    fastFinish: "Change the pause to speed up or slow down the animation.",
    steps: [
      ["signin", "Open MakeCode", "ready", 4, ["Get your laptop.", "Open the MakeCode link."], ["Show the link big on the screen."]],
      ["connect", "Recap", "transition", 1, ["Tell a partner why order matters."], ["Listen for one clear answer."]],
      ["demo", "Watch a loop", "work", 4, ["Watch forever repeat the same steps."], ["Show forever, then repeat 3 times."]],
      ["make", "Make it move", "work", 14, ["Make three pictures that change a little.", "Put them in a forever loop.", "Add a pause between them."], ["Ask: what repeats, and what changes?"]],
      ["debug", "Debug", "work", 4, ["Find one thing that looks wrong.", "Fix it and run again.", "Show your animation to a partner."], ["Celebrate one found bug."]],
      ["save", "Save and shut", "cleanup", 5, ["Name your project with your initials.", "Close the lid with two hands.", "Put the laptop back and plug it in."], ["Count the cart."]],
      ["exit", "Tell what repeats", "exit", 3, ["Tell a partner what repeats in your code."], ["Accept a spoken answer. Laptops are already put away."]]
    ]
  }),
  lesson({
    id: "b-code-conditions",
    title: "Code 3: If this, then that",
    objective: "I can make a program react differently when different buttons are pressed.",
    materials: ["Cart laptops, charged", "MakeCode for micro:bit in the browser, simulator only, if approved", "Paper if-then cards for the no-device path"],
    safety: "Use only the MakeCode link the teacher gives.",
    teacherContext: [
      "Computer science. Events and conditions, then testing a partner's program.",
      "Grade 5: button A and button B show different pictures.",
      "Grade 6: add a condition with if and else, and test every path.",
      "No-device path: partners play if-then card games that follow the same rules."
    ],
    fastFinish: "Add a shake event with its own picture.",
    steps: [
      ["signin", "Open MakeCode", "ready", 4, ["Get your laptop.", "Open the MakeCode link."], ["Show the link big on the screen."]],
      ["connect", "Recap", "transition", 1, ["Tell a partner what a loop does."], ["Listen for repeat."]],
      ["demo", "Watch a button", "work", 4, ["Watch on button A pressed change the picture."], ["Click A and B in the simulator."]],
      ["make", "Make it react", "work", 14, ["Show one picture when A is pressed.", "Show another when B is pressed.", "Test both buttons in the simulator."], ["Ask: what should happen if nobody presses?"]],
      ["test", "Trade and test", "work", 4, ["Test a partner's program.", "Tell them one bug or one win."], ["Model kind, specific feedback."]],
      ["save", "Save and shut", "cleanup", 5, ["Name your project with your initials.", "Close the lid with two hands.", "Put the laptop back and plug it in."], ["Count the cart."]],
      ["exit", "Show your result", "exit", 3, ["Say what happens when A is pressed."], ["Accept a spoken answer."]]
    ]
  })
]);

export function getPlaybookLessonDefinition(id) { return PLAYBOOK_LESSONS.find(item => item.id === id) ?? null; }
