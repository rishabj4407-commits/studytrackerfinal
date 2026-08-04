import { db } from "@/lib/db";
import { getEffectiveTodayDate } from "@/lib/backlog";

// Offline motivation quotes engine. Every line here is original —
// written for this app, not sourced or attributed to anyone — so it
// ships fully offline with zero licensing/attribution concerns.
// 250+ lines, grouped loosely by theme for readability.

export const QUOTES: string[] = [
  // Consistency
  "Small steps, repeated daily, outrun sudden bursts of effort.",
  "Discipline is choosing what you want most over what you want now.",
  "One chapter a day is a finished syllabus by exam time.",
  "You don't need a perfect plan — you need today's task done.",
  "Consistency beats intensity when the goal is months away.",
  "Show up on the boring days. Those are the ones that count.",
  "The syllabus doesn't care how you feel today. Start anyway.",
  "A streak isn't broken by one slow day — only by giving up.",
  "Progress hides inside repetition. Trust the process.",
  "Every revision round makes the next one faster.",
  "Momentum is built in minutes, not motivation.",
  "The habit matters more than the mood.",
  "Study like today is ordinary — that's how exams get won.",
  "Do the unglamorous work. It compounds.",
  "Small wins, stacked daily, become an unbeatable record.",
  "Same time, same chair, same focus — rituals remove decisions.",
  "The plan works if you work the plan.",
  "Nobody feels like studying every day. Show up anyway.",
  "Discipline now buys freedom later — on exam day and after.",
  "A day skipped is easy to justify and hard to get back.",

  // Focus
  "One task, fully done, beats five tasks half-finished.",
  "Close the extra tabs. Open the one chapter that matters.",
  "Focus is a decision you make every few minutes, not once.",
  "Depth beats speed when you're trying to actually understand something.",
  "Give this hour your full attention — the next one can wait its turn.",
  "Distraction feels productive. It rarely is.",
  "Protect your focused hours like they're worth more than gold — they are.",
  "A quiet room and a clear task is all you need right now.",
  "Single-task. Multitasking just means doing everything slowly.",
  "The phone can wait. The chapter can't wait forever.",
  "Attention is the scarcest resource you have — spend it wisely.",
  "Finish this problem before you check anything else.",
  "Deep work today saves panicked work later.",
  "Turn off notifications before you turn on focus.",
  "One tab, one topic, one task — that's the whole method.",
  "The next 25 minutes matter more than the next 25 notifications.",

  // Resilience / setbacks
  "A missed day doesn't erase the ones before it.",
  "Backlogs happen. Clearing them is still just one task at a time.",
  "You're allowed a bad study day. You're not allowed to quit.",
  "Every topper has a pile of mistakes behind them — that's normal.",
  "The comeback after a slump is where real growth happens.",
  "A low mock score is information, not a verdict.",
  "Tired and behind is still further than not trying.",
  "Setbacks are part of the syllabus too.",
  "You don't have to feel ready. You just have to begin.",
  "Falling behind schedule isn't failure — staying behind is the choice to avoid.",
  "The exam doesn't know about your bad week. Neither should your plan.",
  "Recovering from a slip is a skill. Practice it kindly.",
  "One rough test doesn't define the whole attempt.",
  "Restarting after a break is still starting.",
  "The backlog looks bigger in your head than it is on paper — open the list.",
  "Every attempt teaches you something the last one couldn't.",

  // Exam-specific / CA-relevant
  "Every formula you drill today is a mark you don't lose in the exam hall.",
  "Practice problems now so exam day feels like revision, not discovery.",
  "The examiner rewards clarity — practice writing answers, not just solving them.",
  "Past papers are the closest thing to a preview you'll get.",
  "Time yourself in practice. The real exam won't wait for you to warm up.",
  "Weak topics deserve more attention than favorite ones.",
  "A well-organized answer sheet earns marks a rushed one loses.",
  "Understand the concept once; you'll recall it under pressure forever.",
  "Revision isn't re-reading — it's re-testing yourself.",
  "The chapters you avoid are usually the ones worth the most marks.",
  "Mock tests are practice for staying calm, not just for scoring.",
  "Formulas fade without use. Solve, don't just memorize.",
  "Every past attempt's mistakes are this attempt's shortcuts.",
  "Working notes beat perfect notes — write to remember, not to impress.",
  "Standard costing, GST rates, audit checklists — the details are the marks.",
  "A practical problem solved by hand sticks longer than one just read.",
  "Read the question twice. Half of exam marks are lost to misreading it once.",
  "Presentation earns marks that knowledge alone sometimes doesn't.",
  "The provisions you find boring are usually the ones tested most.",
  "Attempt every question you can — a partial answer still earns partial marks.",
  "Case studies reward the student who read the fact pattern carefully.",
  "Cross off what you've mastered so backlog feels smaller, not bigger.",

  // Mindset
  "You're not behind everyone else's timeline — you're on yours.",
  "Confidence is built from evidence, and evidence comes from reps.",
  "The goal isn't to feel motivated. It's to act anyway.",
  "Comparing your chapter one to someone else's chapter ten helps no one.",
  "You are allowed to be a beginner at something and still finish strong.",
  "Doubt is loud, but it isn't in charge of your schedule.",
  "The version of you at the exam is built by today's version of you.",
  "Trust the plan you made on a clear-headed day, not the panic of a bad one.",
  "Effort compounds quietly, then shows up all at once on results day.",
  "You don't need to feel like a topper. You need to act like one, today.",
  "Nobody feels fully ready. Everyone who passes started anyway.",
  "The work is the same whether you feel confident or not — so start.",
  "Your only real competition is who you were last week.",
  "Confidence follows competence — put in the reps first.",
  "You can be nervous and prepared at the same time.",
  "Self-doubt is just untested confidence. Test it with one more practice set.",
  "The exam measures preparation, not worth. Prepare, and let the rest follow.",

  // Rest / balance
  "Rest isn't the opposite of discipline — it's part of it.",
  "A tired brain doesn't retain much. Sleep is a study strategy.",
  "Short breaks make long study sessions sustainable.",
  "Burnout doesn't finish syllabi faster. Pace yourself.",
  "Ten focused minutes beat sixty distracted ones.",
  "Taking a real break lets you come back and actually concentrate.",
  "You can't pour from an empty cup — recharge before the next chapter.",
  "A walk between sessions often unblocks the next hour of work.",
  "Study hard, but let yourself actually rest when you do.",
  "Sleep before a big study day is still studying — it's when the brain files things away.",
  "A five-minute stretch break resets focus better than five more minutes of staring.",
  "Eating properly is part of exam prep, not a distraction from it.",
  "Rest guilt-free — a recovered mind studies faster than a depleted one.",

  // Time / planning
  "A realistic plan you follow beats an ambitious one you abandon.",
  "Today's task list doesn't need to be long — it needs to be done.",
  "Plan tomorrow tonight, so morning-you doesn't have to decide anything.",
  "The best study schedule is the one you'll actually stick to.",
  "Block the hour before you need the motivation to fill it.",
  "A five-minute plan saves an hour of wandering.",
  "Break the big syllabus into small, doable days.",
  "You don't need more hours — you need better-used ones.",
  "Review what worked this week before planning the next one.",
  "Buffer days aren't wasted days — they're what makes a plan survivable.",
  "A schedule with breathing room gets followed. A packed one gets abandoned.",
  "Plan around your energy, not just the clock — hard topics when you're sharpest.",

  // Encouragement / general
  "Future you is counting on today's effort.",
  "This chapter, this hour, this page — that's the whole job right now.",
  "You've prepared for harder things than this before.",
  "Every expert once stared at this same syllabus, confused. They kept going.",
  "The work you don't see — quiet, daily effort — is what actually wins.",
  "You are capable of more consistency than you're giving yourself credit for.",
  "Nobody sees the hours of practice, only the result. Put in the hours anyway.",
  "This is the season of effort. The results come later.",
  "You get to decide what today's version of trying looks like.",
  "Keep going. The syllabus is long, but so is your capacity to learn it.",
  "One more page. One more problem. One more small win.",
  "You're closer to done than you were yesterday.",
  "The finish line doesn't move — your distance to it does, with every session.",
  "Progress you can't see yet is still progress.",
  "Show up for yourself the way you'd show up for someone you were coaching.",
  "The exam is a single day. The preparation is who you become before it.",
  "Choose the harder, better option today — future exam-day-you will thank you.",
  "You don't have to want to study. You just have to open the book.",
  "Small, boring, repeated effort is the actual secret. There isn't another one.",
  "Today's task is the only one that matters right now.",

  // Procrastination / getting started
  "Starting is the hardest rep of the session — do that one first.",
  "You don't have to feel like starting. You just have to start.",
  "The first five minutes are the only hard part. Momentum does the rest.",
  "Waiting for the 'right mood' has cost more syllabi than bad planning ever has.",
  "Open the book before you decide whether you feel like it.",
  "Perfect conditions for studying don't exist. Good-enough conditions do.",
  "The task you're avoiding is usually the one worth doing first.",
  "One page now beats ten pages 'later.'",
  "Motivation shows up after you start, not before.",

  // Group study / collaboration
  "Explaining a concept to someone else is the fastest way to find the gaps in it.",
  "A study partner who keeps you honest is worth more than one who just keeps you company.",
  "Teach it, don't just read it — teaching exposes what you don't actually know.",
  "Compare notes, not scores — everyone's path through the syllabus looks different.",

  // Note-making / active recall
  "Rewriting notes isn't revision. Testing yourself on them is.",
  "A blank page and a closed book reveal what you actually remember.",
  "Flashcards you make yourself teach you twice — once writing, once recalling.",
  "Summarize a chapter in five lines and you'll find out what you really understood.",
  "The margin note you write today is the shortcut you'll thank yourself for later.",

  // Mock tests / practice
  "Treat every mock test like the real exam — the habits you build there travel with you.",
  "A mock test's real value is the review after, not the score during.",
  "Time pressure in practice is a gift — it trains the calm you'll need for real.",
  "Wrong answers in practice are cheaper than wrong answers in the exam hall.",
  "Simulate the real conditions in practice, and the real thing feels familiar.",

  // Self-belief / confidence building
  "You don't need permission to believe you can do this. Just evidence — go build some.",
  "Every solved problem is proof, not just practice.",
  "Belief follows proof. Go collect some today.",
  "You are one focused session away from feeling more ready than you do right now.",
  "Doubt shrinks every time you finish something you said you'd finish.",

  // Distraction management
  "Put the phone in another room before you open the book, not after.",
  "A five-second urge to check your phone passes faster than you think — wait it out.",
  "Silence isn't empty. It's where concentration lives.",
  "The best productivity tool is a closed door.",
  "You control the room you study in more than you think — make it boring on purpose.",

  // Long-term vision
  "The certificate at the end doesn't ask how you felt on any single day — just that you kept going.",
  "This attempt is one chapter in a much longer story you're writing.",
  "Years from now, this will be the season you look back on and say 'that's when I built it.'",
  "The person who qualifies isn't the one who never struggled — it's the one who kept showing up.",
  "Every senior professional once sat exactly where you're sitting now.",

  // Patience / long syllabus
  "A long syllabus rewards patience more than panic.",
  "You don't have to see the whole staircase — just take the next step.",
  "Big goals get reached through boring, repeatable days. There's no shortcut worth taking.",
  "The syllabus feels endless until you look back at how much you've already covered.",
  "Patience isn't passive — it's choosing to keep working without demanding instant results.",

  // Small wins / celebration
  "Finishing one chapter deserves a real moment of acknowledgment, not just a mental checkbox.",
  "Celebrate the small win today — it's fuel for tomorrow's session.",
  "A completed task list, even a short one, is still a good day's work.",
  "Notice the progress, not just the distance still ahead.",
  "Every checked box is proof the plan is working.",

  // Night before / exam morning
  "The night before isn't for cramming — it's for confidence and rest.",
  "Trust the hours you already put in. Tonight is for calm, not new material.",
  "Walk into the exam hall having already done the hard part — the preparation.",
  "Nerves before an exam mean you care. Let them sharpen you, not shrink you.",
  "You've solved harder problems in practice than anything today can throw at you.",

  // Post-attempt / reflection
  "However today's paper went, tomorrow's preparation still matters.",
  "One paper doesn't define the whole exam — keep your head in the next one.",
  "Reflect on what worked this attempt, and carry it into the next chapter.",
  "Every attempt, result aside, teaches you something about how you prepare best.",

  // Subject-flavored
  "Ledgers balance when effort does — keep the debits and credits of your day in check.",
  "Audit teaches attention to detail. Apply the same care to your own revision.",
  "Tax law changes; the habit of checking the latest provisions doesn't have to.",
  "A costing problem solved twice is understood once, and remembered for good.",
  "Financial management rewards the student who practices the calculations, not just the theory.",

  // Miscellaneous encouragement
  "You're allowed to go slowly. You're not allowed to stop.",
  "The syllabus doesn't shrink by worrying about it — only by working through it.",
  "Today doesn't have to be perfect. It just has to be better than avoiding it.",
  "A clear task list turns a heavy day into a doable one.",
  "You've already survived every hard study day so far. That's a perfect record.",
  "Some days you study with energy. Other days you study anyway. Both count.",
  "The version of this exam you're scared of shrinks with every practice session.",
  "Discipline is a muscle — the more you use it, the less it costs you.",
  "You are building a habit today that will outlast this exam.",
  "One honest hour of focused work is worth three distracted ones.",

  // Environment / rituals
  "A clean desk won't guarantee focus, but a cluttered one will guarantee distraction.",
  "The same study spot, session after session, teaches your brain to switch on faster there.",
  "Good lighting and a full water bottle remove two excuses before you even start.",
  "A five-minute tidy-up before you sit down is five minutes well spent.",
  "Studying in the same order each day turns effort into habit.",

  // Accountability
  "Tell someone your target for today — it's harder to quietly skip a promise you said out loud.",
  "Track it, don't just intend it — what gets measured tends to get done.",
  "Check tomorrow's plan against today's actual results, honestly.",
  "A streak you can see is easier to protect than one you only remember.",

  // Spaced repetition / revision cycles
  "Revisit old chapters before you forget them, not after.",
  "Spaced revision beats one long cram — little and often wins the long game.",
  "The second and third pass through a topic are where it actually sticks.",
  "Forgetting is normal. Scheduled revision is how you outpace it.",
  "A topic reviewed a week later is worth more than the same hour spent re-reading it today.",

  // Handling comparison
  "Someone else's pace was never the assignment. Yours is.",
  "Scrolling through everyone else's 'productive day' rarely produces one of your own.",
  "Compare this week's you to last week's you — that's the only fair contest.",
  "Someone always looks further ahead. Someone always looks further behind. Stay in your own lane.",

  // Physical / anxiety management
  "A few slow breaths before you start can settle more than five more minutes of scrolling.",
  "Exam nerves are just energy without a job yet — give it one: the next question.",
  "Shoulders down, jaw unclenched, next question — reset physically, then mentally.",
  "Your body remembers calm from practice. Let it lead on exam day.",

  // The "why"
  "Remember why you started when the how feels hard today.",
  "This effort is for a future that's worth building carefully.",
  "The goal behind the goal — independence, pride, opportunity — is still there on the hard days.",
  "You're not just studying for a exam. You're building the person who passes it.",

  // Perfectionism / imperfect action
  "Done and imperfect beats perfect and never finished.",
  "A messy first attempt at a problem is still progress over a blank page.",
  "Perfectionism often just looks like procrastination in nicer clothes.",
  "Good enough today, refined tomorrow — that's how real progress moves.",

  // Family / personal pride
  "Someone is proud of the effort you put in on days nobody's watching.",
  "The quiet hours you put in today are what future-you will be grateful for.",
  "You're allowed to want this for yourself, not just for anyone else.",

  // Using the tracker itself
  "A task marked done here is a promise kept to yourself.",
  "Watching the backlog shrink, one task at a time, is its own kind of motivation.",
  "Every day you open this and log something real is a day you chose progress.",
  "The tracker doesn't judge a slow week — it just shows you where to pick back up.",

  // Closing set
  "Today's effort doesn't need witnesses to count.",
  "You get to choose, again, right now, to do the next small thing well.",
  "The work in front of you is smaller than the fear behind it. Start there.",
  "However today goes, showing up was still the right call.",
  "Ten more minutes of focus is always available, even on a tired day.",
  "The plan survives contact with a bad day only if you pick it back up tomorrow.",
  "Every subject you dread becomes ordinary with enough calm repetition.",
  "You're not starting from zero — you're starting from everything you've already done.",
];

let lastRandomIndex = -1;

/** Manual random pick, avoiding an immediate repeat. Kept for any
 * future "shuffle" affordance, though the Dashboard now uses the
 * deterministic daily quote below. */
export function getRandomQuote(): string {
  if (QUOTES.length === 0) return "";
  if (QUOTES.length === 1) return QUOTES[0];
  let index = Math.floor(Math.random() * QUOTES.length);
  while (index === lastRandomIndex) {
    index = Math.floor(Math.random() * QUOTES.length);
  }
  lastRandomIndex = index;
  return QUOTES[index];
}

function shuffledIndices(length: number): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * One quote per calendar day, persisted in settings so it's stable
 * across refreshes/reopens on the same day. Draws from a shuffled
 * "deck" of all quote indices; once the deck is empty (every quote
 * has been shown once), it reshuffles a fresh deck — so nothing
 * repeats until the full set has cycled through.
 */
export async function getDailyQuote(): Promise<string> {
  if (QUOTES.length === 0) return "";

  const today = getEffectiveTodayDate();
  const settings = await db.settings.get("app-settings");

  if (settings?.quoteLastDate === today && settings.quoteLastIndex !== null && settings.quoteLastIndex !== undefined) {
    return QUOTES[settings.quoteLastIndex] ?? QUOTES[0];
  }

  let deck = settings?.quoteDeckRemaining ?? [];
  if (!deck || deck.length === 0) {
    deck = shuffledIndices(QUOTES.length);
  }

  const [chosenIndex, ...rest] = deck;

  await db.settings.update("app-settings", {
    quoteDeckRemaining: rest,
    quoteLastDate: today,
    quoteLastIndex: chosenIndex,
  });

  return QUOTES[chosenIndex] ?? QUOTES[0];
}
