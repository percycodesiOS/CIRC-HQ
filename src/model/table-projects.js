// Each picture index refers to the matching illustration in the existing lesson.
// The two physical or spoken checks let a table decide when to move on.
const projects = {
  'year:circ-neuro': [
    [2, 'Let one wandering line cross another on your artwork. Round the sharp corners where they meet.', 'Trace a crossing with your finger. Does the corner curve smoothly?'],
    [4, 'Trade artwork with a partner and find a shape in each other’s drawing. Choose a library book you want to explore.', 'Show your partner one rounded crossing and the book you picked.']],
  'year:circ-canva-template': [
    [2, 'Choose a Canva logo template. Change the name, colors and symbol to fit a brand you invent.', 'Can your partner tell what your brand does from its symbol?'],
    [3, 'Shrink the logo on screen. Simplify the shape or enlarge the name until both are easy to recognize.', 'Ask a new viewer to read the small version.']],
  'year:circ-logo-jingle': [
    [2, 'Open your logo and say a short slogan aloud. Try two rhythms and pick the one that fits your brand.', 'Can a partner repeat your line after hearing it once?'],
    [4, 'Use the class sound tools to pair the jingle with your logo. Play it back and adjust the words, rhythm or volume.', 'Can a listener hear the brand name clearly?']],
  'year:circ-cardboard': [
    [2, 'Watch the cutter demo. Try a slot, a folded tab and a taped join on scrap cardboard. Pull each gently.', 'Which join stays together when you lift it?'],
    [3, 'Use your strongest joint to build a small sign or shape. Stand it up, let go and change the foot if it tips.', 'Can another builder set it down and have it stand on its own?']],
  'year:circ-packaging': [
    [3, 'Fold scrap material around the classroom test item. Give it a snug space, cushioning and a way to open the package.', 'Can a teammate lift the package without the item sliding out?'],
    [4, 'Let another team open, close and test your package the way your teacher demonstrated. Improve one weak spot.', 'Can the next team open it and find the item protected?']],
  'catalog:5': [
    [3, 'Span the gap between the two supports with your paper bridge. Try a folded beam or an arch.', 'Does the bridge clear the gap without a hand holding it up?'],
    [4, 'Add the same small weights one at a time in the center. Change one fold and try the same load again.', 'Which version carries more before it sags?']],
  'catalog:8': [
    [3, 'Build a capsule around the test passenger. Add cushioning or legs and keep the passenger inside.', 'When you gently tilt it, does the passenger stay put?'],
    [4, 'Use the class drop zone and release height. Check the landing, change one part and repeat.', 'Can a partner see how the second landing differs?']],
  'catalog:12': [
    [3, 'Choose a model user. Build one piece of cardboard furniture sized for that user.', 'Can your model user reach or use the important part?'],
    [4, 'Let a partner move the user through the furniture. Change the part that tips, snags or blocks the path.', 'Can your partner use it without holding the furniture steady?']],
  'year:catch-up': [
    [3, 'Bring out the project your table wants to finish. Point to one unfinished part, then give everyone a job on it.', 'Can everyone show what they added or fixed?'],
    [4, 'Try the project the way its user would. Improve one detail, try again and put it in its class storage spot.', 'Can someone else tell what works now?']],
  'year:circ-resin-plan': [
    [3, 'Design a small casting with dry sample materials only. Arrange the shape, color and details inside the example outline.', 'Does everything fit inside the mold with room around the edges?'],
    [4, 'Let a partner inspect the dry layout. Move one detail so the shape will be easy to see.', 'Can your partner point to the feature you changed?']],
  'year:kidwind-electric-baseline': [
    [3, 'With the fan off, inspect the rotor and teacher-prepared meter station. Trace the energy path and find the DC volts setting.', 'Can your partner point to the leads across the load before the teacher starts the fan?'],
    [4, 'At the prepared station, let the rotor spin and read the voltage across the fixed resistor. Swap who watches and who reads.', 'Can both partners point to a real meter reading and say its unit?']],
  'year:kidwind-electric-change': [
    [2, 'Run the same rotor at the prepared station three times. Keep the fan, distance and resistor fixed. Call each reading to the teacher or team recorder.', 'Have you compared three real readings from the same setup?'],
    [4, 'With the fan off, change only one blade feature for Set B. Compare the two sets side by side.', 'Can a partner point to the single change and the parts you kept alike?']],
  'year:kidwind-electric-final': [
    [3, 'Compare your starting rotor with the changed set. With the fan off, mount the revised set at the same distance and load.', 'Can a partner point out the one intentional difference?'],
    [4, 'Run three trials at the teacher-prepared station. Read the real voltage aloud and use the known resistance to compare mean power with your first set.', 'Do both sets have three comparable trials before you pick a winner?']],
  'year:kidwind-electric-explain': [
    [2, 'Set your two rotors beside the class trial results. Check that each set used the same fan conditions and electrical load.', 'Can your team name the one blade feature that changed?'],
    [5, 'Present your PowerPoint to another team. Show the real electrical results with units and use your voice to explain the blade change and the evidence.', 'Can listeners point to your real measurements? Did you count at most 25 visible words across the whole deck, including titles and labels?']],
  'catalog:14': [
    [3, 'Lay out a short sequence of movement commands. One teammate follows them literally along the class grid.', 'Does the robot reach the intended square?'],
    [4, 'Change the first command that sends the robot off course. Switch roles and run the sequence from its original start.', 'Can the second robot reach the goal using the same commands?']],
  'catalog:19': [
    [3, 'Build a sorter that separates your mixed cargo using one property such as size. Give each group a landing area.', 'Does one sample of each kind go to the intended place?'],
    [4, 'Run the whole batch. Change the part that caused a mix-up and send the same pieces through again.', 'Are fewer pieces in the wrong place on your second run?']],
  'catalog:23': [
    [3, 'Build one shared gripping part for the class target. Try its motion on the stand.', 'Can the grip open and close without anyone forcing it?'],
    [4, 'Move the test item with the grip. Change the contact surface or linkage and let a teammate try.', 'Can your teammate pick up and release the item with control?']],
  'catalog:25': [
    [3, 'Choose a clean discarded material. Turn it into something with a new use for someone at your table.', 'Can your partner point out the part that gives it its new job?'],
    [4, 'Hand your invention to another builder. Watch them try the job, strengthen a weak spot and try again.', 'Does it do the same job twice?']],
  'year:makey-circuit-build': [
    [2, 'Make one opening for your Operation game and line its rim with foil. Use the teacher-prepared Makey Makey station.', 'Is the rim exposed where the retrieval tool can touch it?'],
    [4, 'Connect SPACE to the rim and EARTH to the tool as demonstrated. Try a deliberate rim touch, then lift the object cleanly.', 'Does the rim touch trigger feedback while the clean lift stays quiet?']],
  'year:makey-circuit-retest': [
    [2, 'Play the original game at the prepared station. Find one spot that sticks, signals unexpectedly or feels too easy. Change that spot.', 'Can a partner see exactly one design change?'],
    [3, 'Try three retrievals with the improved opening, then let a new player try. Include a deliberate rim touch to check the cue.', 'Can a player tell a clean lift from a rim touch?']],
  'catalog:34': [
    [3, 'Pick a classroom object to fix or remix. Give it one job and try that job before changing anything.', 'Can both partners point to the same problem?'],
    [5, 'Change one part. Repeat the same test and let someone else try the new version.', 'What can the new version do more reliably?']],
  'year:studio-retest': [
    [3, 'Find the version you already tested. Choose one weak feature and change just that part.', 'Can a teammate identify what stayed the same?'],
    [4, 'Repeat the original test with the changed version. Decide together whether to keep the change or undo it.', 'Can you show the result that decided it?']],
  'year:innovation-share': [
    [3, 'Set out your invention where a visitor can try it. Arrange the original and improved version if you have both.', 'Can a visitor find the starting point without a long explanation?'],
    [4, 'Trade places with a visitor. Let them try the invention, then show the part you changed after testing.', 'Can the visitor explain what changed?']],
  'catalog:26': [
    [3, 'Arrange a dry model that carries water past the root zone and back to the collection point. Keep water away from electronics.', 'Can a teammate trace the whole route with a finger?'],
    [4, 'Use the teacher-approved small water test. Find a leak or slow spot, adjust it and repeat with the same amount.', 'Does the water reach the root zone and return to the tray?']],
  'year:tinker-move': [
    [3, 'On the Tinkercad workplane, size a flat base and add a raised name or symbol that touches it.', 'Orbit the model. Is every raised part on the base?'],
    [4, 'Have a partner find the move, rotate and size handles. Use one handle to improve the model and save your design.', 'Can your partner identify what changed from two views?']],
  'year:tinker-holes': [
    [3, 'Size a tag on the workplane. Move a hole shape through the tag, leaving a solid rim, then group the shapes.', 'Can you see through the opening from above?'],
    [4, 'Orbit and look from below. If the cut stops partway or breaks the edge, undo, adjust and regroup.', 'Can a partner trace a complete solid ring around the hole?']],
  'year:tinker-mirror': [
    [3, 'Build one side of a model, duplicate it and mirror the copy. Align both sides around the center.', 'Do the matching ends face opposite ways?'],
    [4, 'Inspect from above and from the side. Nudge or align the copy until both halves match.', 'Can a partner point to matching features across the center?']],
  'year:tinker-ramp': [
    [3, 'Choose a ramp, rail or platform for a model skate park. Size it for the class board and give it a flat base at least 40 mm wide.', 'Does your model meet the base width when you measure it on screen?'],
    [4, 'Orbit from the board’s approach. Fix a steep entry, unsupported feature or narrow landing before the teacher check.', 'Can your partner trace a rideable route onto and off the piece?']],
  'year:tinker-export': [
    [2, 'Open your park piece and fix the part flagged at the last check. Inspect the flat base and joined features.', 'Can a partner point to the repaired area from two views?'],
    [3, 'Use the class export and queue procedure after the teacher check. Verify the part name and approved export in the queue.', 'Can your teammate identify the correct saved model and export?']],
  'year:tinker-pitch': [
    [2, 'Arrange the available park pieces so a board can travel between them. Try the ride slowly.', 'Can your partner travel a whole route without picking up the board?'],
    [3, 'Move a troublesome piece, test the route again and demonstrate your favorite feature to another team.', 'Can the visitor ride the improved route?']],
  'catalog:6': [
    [3, 'At the teacher-approved outdoor stations, compare two nearby zones. Point out a difference in sun, shade or shelter.', 'Can both partners find the same two places again?'],
    [4, 'Use the same tool and method in both spots. Arrange or point to the two locations on a shared map and compare readings aloud.', 'Which location differs, and what did the instrument actually read?']],
  'year:reflect-reset': [
    [2, 'Set out one project you enjoyed and find the part that took a second try. Show it to your table.', 'Can everyone point to one real choice they made?'],
    [4, 'Trade stories about what worked. Sort reusable pieces and take-home work with your teacher.', 'Can your partner explain one thing you discovered while making it?']],
  'year:b-welcome': [
    [4, 'Introduce yourselves, share the materials and build a small freestanding shape together. Give everyone a turn adding a part.', 'Can the shape stand after every builder lets go?'],
    [5, 'Let another teammate move or improve one piece. Return shared supplies to the places your teacher showed.', 'Can each person name one thing a teammate contributed?']],
  'year:setup-devices': [
    [1, 'Follow the teacher’s approved laptop settings. Take turns finding the left and right click actions and the display controls.', 'Can your teammate find the same controls independently?'],
    [4, 'Find the school Teams and cloud status icons. Practice identifying a ready device and returning it to the right spot.', 'Can each partner show where to check the device status?']],
  'year:b-library-launch': [
    [3, 'Choose a topic and use the shelf signs or catalog to find a matching book. Swap who leads the search.', 'Can your partner find the book’s shelf again?'],
    [4, 'Open to a page that makes you curious. Ask each other a question about something on that page.', 'Can your teammate point to what sparked the question?']],
  'year:b-factcard-research': [
    [2, 'Pick your topic and open a class-approved source. Find who made it and what the page can tell you.', 'Can a partner locate the author or organization?'],
    [3, 'Find three facts for your future card. Explain them in your own words and bookmark the source on the class device.', 'Can a teammate reopen the source and find support for one fact?']],
  'year:b-factcard-design': [
    [2, 'Turn your three facts into a small digital card. Give the title, picture and source a place that is easy to find.', 'Can a partner quickly find the topic and source?'],
    [3, 'Let someone read the card at its usual size. Change one cluttered or hard-to-read part and save the design.', 'Can the reader explain one fact after looking at it?']],
  'year:b-meter-voltage': [
    [1, 'At the prepared low-voltage station, identify COM, the voltage port and DC volts. Use only the single AA holder your teacher provides.', 'Can your partner show the approved ports and setting before measuring?'],
    [3, 'Touch the two leads to opposite battery terminals as demonstrated. Swap roles and compare your readings aloud.', 'Can both partners say the actual number, sign and volts?']],
  'year:b-meter-path': [
    [2, 'Use the disconnected station. Confirm all power is removed with your teacher, then compare a joined path with a gap in continuity mode.', 'Can your partner hear or see the difference?'],
    [4, 'Trace the break. Switch to ohms as shown and measure the loose resistor. Compare the display with an open path.', 'Can you identify the gap and read the loose part’s resistance?']],
  'catalog:7': [
    [3, 'Build a seed traveler with a wing, a parachute or a clingy surface. Decide how the seed will travel.', 'Can a teammate predict how your model moves?'],
    [4, 'Try three releases at the same starting point. Change one feature, then try again under the same conditions.', 'Which version travels the way you intended?']],
  'catalog:9': [
    [2, 'Leave the holder disconnected. Lay out the LED and class resistor in one loop. Show your teacher before connecting power.', 'Can a partner trace the loop through both parts and back to the holder?'],
    [5, 'After the teacher check, close the switch to test your light. Open it again and adjust a loose contact with power removed.', 'Does the light respond when the switch closes and opens?']],
  'catalog:30': [
    [3, 'Build a model structure that fits the class platform. Choose where to put a wide base or braces.', 'Can it stand on the platform before shaking starts?'],
    [4, 'Use the teacher’s shake pattern. Watch the first weak spot, reinforce it and repeat the same test.', 'Can a partner see what held up longer?']],
  'year:kidwind-lift': [
    [3, 'With the fan off, build and balance a set of blades for the classroom rotor. Check that the cup starts at the class line.', 'Can your partner show the load, start line and stop mark?'],
    [4, 'Use the prepared fan station and fixed cup load. Test lift over the class interval, then switch off before touching or resetting the rotor.', 'How far did your own cup rise?']],
  'year:kidwind-variable': [
    [3, 'With the fan off, make Set B by changing only one blade feature. Lay Set A and Set B beside each other.', 'Can each partner name the single difference?'],
    [4, 'Try both sets from the same line with the same fan, cup load and test duration. Stop the fan before swapping.', 'Which set lifts farther under matching conditions?']],
  'year:kidwind-best': [
    [3, 'Choose the blade feature supported by your earlier trials. With the fan off, build your best rotor set.', 'Can a partner point to the earlier result behind that choice?'],
    [4, 'Run repeated trials at the same station using the same load, start line and test duration.', 'Can you describe a pattern across the lifts?']],
  'year:kidwind-share': [
    [2, 'Use your rotor and real class lift results. If your teacher calls for another trial, run it with matching settings.', 'Can you point to the actual lift that supports your claim?'],
    [4, 'Present your PowerPoint to another table. Show both rotor designs and real lift measurements in centimeters. Explain the change aloud.', 'Can listeners name the change and the measured result? Did you count at most 25 visible words across the whole deck, including titles and labels?']],
  'catalog:15': [
    [3, 'Build a command sequence to move your token from start to goal. Follow the turns from the token’s point of view.', 'Can your partner run the commands without your help?'],
    [5, 'Find the first turn that goes wrong. Change that command and rerun from the original start.', 'Does the token reach the goal using only the revised sequence?']],
  'catalog:16': [
    [2, 'Agree on the two safe on/off states for your beacon and build a shared code key. Try one symbol together.', 'Can a teammate decode the practice symbol?'],
    [4, 'Send a short message at the teacher-approved pace. Switch jobs and use the same key to decode the reply.', 'Do sender and receiver agree on the message?']],
  'catalog:20': [
    [3, 'Try one allowed action on the closed box. Repeat it and compare the output, keeping the box closed.', 'Can your partner repeat the same input and find the same output?'],
    [5, 'Use pieces or gestures to model what might be inside. Predict what the box will do on a new test and try it.', 'Did the result match your model’s prediction?']],
  'catalog:21': [
    [3, 'Build a short coded message with your table pieces. Agree on a check that lets a receiver notice one changed piece.', 'Can the receiver show how the original message passes the check?'],
    [5, 'Have a partner secretly change one piece. Give the message to a receiver and swap jobs.', 'Can the receiver detect the change without seeing the original?']],
  'year:b-ai-check': [
    [3, 'Pick a claim from the class example. Find evidence for or against it in an approved source.', 'Can a second reader find the passage or image you used?'],
    [4, 'Explain a correction in your own words. If you cannot verify a detail, say which detail is still uncertain.', 'Can a partner distinguish what you checked from what is still unknown?']],
  'catalog:27': [
    [3, 'Try the original rain tray. Build a barrier, channel or absorbent patch where water reaches the problem spot.', 'Can a teammate predict where the water will go?'],
    [4, 'Repeat with the same starting point and water amount. Adjust your rescue and test again.', 'Does less water reach the area you wanted to protect?']],
  'year:b-code-sequence': [
    [3, 'Open the class MakeCode activity. Arrange the blocks to draw your chosen pattern and run it in the simulator.', 'Can a teammate point to the block that draws one part of it?'],
    [4, 'Reorder or change one block. Predict the change and run the program again.', 'Does the simulator do what your team predicted?']],
  'year:b-code-loops': [
    [3, 'Make a short animation with a repeat block. Run it so your partner can see what repeats.', 'Can your partner point to the repeated action?'],
    [4, 'Change one repeat count, image or pause. Run the same program again and compare the motion.', 'Can another player see or count the difference?']],
  'year:b-code-conditions': [
    [3, 'Build a button rule in the class code activity. Choose a visible response and run it in the simulator.', 'Does the response appear when the chosen input happens?'],
    [4, 'Hand the controls to another teammate. Try the chosen input and a different one, then fix a response if needed.', 'Can the tester reliably trigger the intended reaction?']],
  'catalog:28': [
    [3, 'Build the class sensor program with a threshold and a visible alert. Start in the simulator or on the prepared device.', 'Can your partner point to the value that triggers the alert?'],
    [4, 'Test an input below, at and above your threshold. Adjust the rule and try the three values again.', 'Do the real responses match the rule?']],
  'year:b-cad-layout': [
    [3, 'Create a flat arcade gate base on the Tinkercad workplane. Place two rails for the 20 mm token.', 'Can a partner find the inside edges where the token passes?'],
    [4, 'Set the clear opening to 22 mm. Measure it at the entrance and exit, then center the token.', 'Is there about 1 mm on each side of the centered token?']],
  'year:b-cad-clearance': [
    [3, 'Recover your gate. Duplicate and align the rails on the base, leaving a passage for the 20 mm token.', 'Do both rails sit on the base facing the same direction?'],
    [4, 'Measure the clear opening at both ends. Adjust the rails until both ends give the intended 22 mm opening.', 'Can your partner find the same clearance at entrance and exit?']],
  'year:b-cad-revise': [
    [2, 'Test the token against the original gate model. Choose one fit problem, save the original and adjust one feature on a copy.', 'Can your partner point to the specific change?'],
    [4, 'Repeat the same fit test on the revised gate. Compare both versions from the same view.', 'Does the token clear both ends more reliably?']],
  'catalog:29': [
    [3, 'At the teacher-prepared light station, arrange mirrors to turn the beam toward the target. Keep the light below eye level.', 'Can you point to where the light hits the first mirror?'],
    [4, 'Trace the actual light path. Adjust the first mirror where the path misses, then repeat the test.', 'Does the beam reach the intended marks and target?']],
  'catalog:36': [
    [3, 'Set your project at a safe starting point and invite another team to try it. Show them the first move.', 'Can a visitor use the exhibit?'],
    [4, 'Switch hosts and visitors so everyone gets a turn. Restore the project and supplies for the next group.', 'Can the next host start the demo without rebuilding it?']],
  'classroom:quick-draw': [
    [2, 'Open the class drawing game. Try a prompt with a simple outline while your partner watches what the AI guesses.', 'Which feature did you draw just before the guess changed?'],
    [3, 'Swap artists and try another round. Compare one recognized sketch with one the AI missed.', 'Can you point to a feature that helped or confused the guesser?']],
  'catalog:22': [
    [3, 'Choose one access challenge from the class cards. Build a feature that makes the task easier for the intended user.', 'Can your partner find how to use the new feature?'],
    [4, 'Follow the same user scenario and watch for a snag. Change one detail and run the scenario again.', 'Can your partner demonstrate what is easier now?']],
  'catalog:18': [
    [3, 'Make a set of frames that move one feature a little at a time. Keep the rest of the image in the same place.', 'Can a partner put the frames into motion order?'],
    [4, 'Assemble the frames in the class device as demonstrated. Play the motion, adjust a jumpy frame and replay.', 'Can a viewer identify the movement?']],
  'classroom:tank-kickoff': [
    [2, 'Look around your table for a small, real problem. Pick someone the invention would help and use nearby pieces to show an idea.', 'Can your partner name the user and the problem?'],
    [3, 'Build or draw a quick mock-up. Point to the part that helps while a teammate tries using it.', 'Can the teammate tell how your idea would help?']],
  'year:tank-listen': [
    [2, 'Ask a partner about a small task that is tricky. Let them show you where it goes wrong.', 'Can you tell the problem back in words your partner agrees with?'],
    [3, 'Arrange simple pieces to show one possible fix. Invite your partner to change it so it fits their need.', 'Which feature came directly from listening to the user?']],
  'year:tank-options': [
    [2, 'Look at a product in the room or a picture from your teacher. Name it, who uses it and what you would change. Sketch three ways to help that person.', 'Which detail would work differently from the product you looked at?'],
    [3, 'Circle one idea. Point to the materials you need. Say what you will build first and how you will test it. For a pencil tray, tape on one cardboard edge, tilt the tray and see if the pencil stays.', 'Could a partner tell who it helps, what to build and what result would count as a success?']],
  'year:tank-plan': [
    [2, 'Lay out the parts for your first build. Point out where they join and which part must move or hold.', 'Can your partner describe the first assembly move?'],
    [3, 'Mock up the hardest connection before committing the materials. Reorder your parts if the connection needs room.', 'Can a teammate demonstrate the build order?']],
  'year:tank-joins': [
    [2, 'Use scrap materials to practice the trickiest join or moving piece in your invention.', 'Can each builder make or operate the joint once?'],
    [3, 'Try a second version and gently test both for the same job. Keep the version that best suits your invention.', 'Can a partner show what the stronger or smoother version does?']],
  'year:tank-prototype': [
    [3, 'Build a first version that does one useful job. Give each teammate a piece to assemble or connect.', 'Can the prototype do any part of its job yet?'],
    [4, 'Let a partner use the prototype. Find the first weak feature and make it easier to handle or test.', 'Can your partner demonstrate the main function?']],
  'year:tank-test-plan': [
    [2, 'Set up your invention for one repeatable test. Choose the starting position and what success will look like.', 'Can another builder set up the same starting conditions?'],
    [3, 'Run a practice trial. Give a partner the prototype and see if they can repeat the same test.', 'Do you both agree on what counts as success?']],
  'year:tank-testing': [
    [3, 'Run the agreed test on your prototype. Give each teammate a turn and observe the same feature each time.', 'Does everyone use the same start and success rule?'],
    [4, 'Compare the outcomes aloud and replay the test that showed a weakness. Point to the part you would change.', 'Can a teammate reproduce the weak spot?']],
  'year:tank-revision': [
    [3, 'Use your last test to choose one weak feature. Change just that part of the prototype.', 'Can your partner show what stayed the same?'],
    [4, 'Run the original test again and compare the result with the earlier version.', 'Can you demonstrate why to keep or undo the change?']],
  'year:tank-user-test': [
    [3, 'Give a new user your prototype. Tell them the job, then let them try it while your team watches.', 'Where did the user pause or need help?'],
    [4, 'Make one change based on what you saw. Invite the same user or another tester to try the task again.', 'Can the user get farther on their own?']],
  'year:tank-operation-materials': [
    [2, 'Choose a low-waste material for a retrieval board. Make an opening and cover its rim with foil.', 'Is there room for the object and retrieval tool inside the rim?'],
    [3, 'Use the prepared Makey Makey station. Try one rim touch and one clean retrieval, then swap players.', 'Does the cue sound only when the tool touches the rim?']],
  'year:tank-operation-package': [
    [2, 'Set out the game for a new player. Use simple picture clues or a short spoken introduction, then watch their first try.', 'Where does the player hesitate?'],
    [4, 'Change one clue or part of the setup and invite another player. Check both quiet retrieval and rim-contact feedback.', 'Can the new player start the game and recognize both outcomes?']],
  'year:tank-pitch': [
    [3, 'Hold up your prototype and practice showing the problem, the feature that helps and one real test.', 'Can your partner follow the demonstration without extra explanation?'],
    [4, 'Give the pitch to another teammate. Use their question to improve one part, then switch speakers.', 'Can the listener tell who the invention helps and how?']],
  'year:tank-rehearse': [
    [3, 'Set up the demo the way a visitor will see it. Give each teammate a speaking or demonstration job.', 'Can everyone take their turn without a cue from the teacher?'],
    [4, 'Invite another table to watch. Use one question they ask to improve your next run.', 'Can the second audience see the important feature work?']],
  'year:tank-showcase': [
    [3, 'Set up your invention for guests. Let a visitor try it and point out one feature you improved.', 'Can your visitor do the central task?'],
    [4, 'Trade roles and compare what different visitors noticed. Reset the display for the next group.', 'Can a teammate explain one change the team is proud of?']],
  'year:tank-notice': [
    [2, 'Look for a small task people struggle with. Have one teammate act it out while the others watch.', 'Can your team show exactly where the task gets tricky?'],
    [3, 'Use simple materials or a quick sketch to show a possible fix. Invite a partner to try the idea.', 'Can a partner identify the user and the feature that helps?']],
  'year:tank-materials': [
    [3, 'Compare two available materials for a part of your invention. Build a small sample with each.', 'Can a teammate compare them for the same job?'],
    [4, 'Test both samples the same way. Pick the material that does the job with less waste and show where offcuts can be reused.', 'Can the team explain which test decided the choice?']],
  'year:tank-brand-package': [
    [3, 'Give your invention a name and build a package that fits. Try a simple mark or picture that shows what is inside.', 'Can another team recognize the purpose of the package?'],
    [4, 'Let someone open, use and repack the invention. Fix one spot that snags or hides how it works.', 'Can the next person use the package independently?']],
  'classroom:basket-build': [
    [2, 'Choose a person and one job your invention will help them do. After the cutter demo, use the basket materials to build it together.', 'Can every builder point to a part they helped make?'],
    [3, 'Swap builds with another table. Watch them try the job, change one part and let them try again.', 'Can the other table show how the new version helps?']]
};

export function tableCheckpoints(lesson, pictures) {
  return projects[lesson.ref].map(([index, action, check]) => ({ picture: pictures[index], action, check }));
}

export const boardChallenge = {
  title: '3D tic-tac-toe',
  safety: 'Use the class materials and tools your teacher has shown you. For a digital board, test it on screen.',
  checkpoints: [
    { title: 'Build the board', action: 'Use your board from class or build a new one. Make three rows of three spaces on a flat base. Raise the grid a little so players can feel the edges.', check: 'Point to all nine spaces. Is there room to put a piece in every one?', picture: { src: 'assets/teaching/table-board.webp', alt: 'An angled model of a blue board with nine empty yellow-edged squares arranged in three rows and three columns.', title: 'Nine playable spaces', caption: 'Example build: a raised grid on a flat base.' } },
    { title: 'Make two teams of pieces', action: 'Try two shapes a player can tell apart by touch, such as an X and a ring. Fit one of each into a square, then make five of one and four of the other.', check: 'Can a partner pick up both shapes and move them without bumping the grid?', picture: { src: 'assets/teaching/table-pieces.webp', alt: 'A raised green X fits within one square and a coral ring fits within another, with space around their edges.', title: 'Two shapes that fit', caption: 'Example fit: leave space around each piece for fingers.' } },
    { title: 'Play it and change one thing', action: 'The player with five pieces starts. Take turns filling empty spaces. Three across, down or diagonally wins. A full board with no line is a draw. Swap sets for the next round. Change one thing that would make play easier.', check: 'Can another pair play a whole round on your version?', picture: { src: 'assets/teaching/table-play.webp', alt: 'A finished example round has three green X pieces across the back row. Coral rings fill two spaces in the next row.', title: 'A playable board', caption: 'Example round: three green X pieces make a winning line.' } }
  ]
};
