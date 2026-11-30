// The person on the other end of a ticket, as a chat conversation (no phone call needed).
//
// Two ways to answer:
//  - AI: when AI is on (Claude artifact or your own API key), the caller is role-played by AI,
//    so you can ask anything in your own words.
//  - Scripted: without AI, the caller recognizes common questions (employee ID, manager,
//    computer name, when it started, error messages, "try again now"...) and answers in character.
// sendCode() texts a one-time code to the phone on file; the caller reads it back (an impostor can't).
// sendPassword() delivers a temporary password without pasting it into the chat.
// Either way, what the caller has told you is tracked in tk.chat.learned so the Directory
// can show it next to the record when you verify identity.
(function (HTC) {
  "use strict";

  const DEFAULT = { when: "This morning.", error: "I'm not sure, it just doesn't work.", tried: "I restarted once.", others: "Just me, as far as I know.", fixed: "That did it, it's working now. Thank you!", notFixed: "No, still the same thing on my end." };

  /** What each kind of caller knows. open(tk) is their first message when it differs from the ticket. */
  const FACTS = {
    "pwd-forgot": { when: "This morning, my first day back.", error: "It says the user name or password is incorrect.", tried: "Three or four passwords I've used before.", fixed: "I'm in! It made me pick a new password. Thanks so much." },
    lockout: { when: "About 15 minutes ago.", error: "\"The referenced account is currently locked out and may not be logged on to.\"", tried: "I waited a couple of minutes and tried again. Same thing.", fixed: "I'm signed in! Thank you, I'll make my meeting." },
    "group-add": { when: "They start the new duties this week.", error: "No error, they just can't open those folders yet.", tried: "Nothing, I filled out the access form.", fixed: "They can open the folder now. Thanks!" },
    mfa: { when: "Since Saturday when I got the new phone.", error: "It says it sent a notification to my phone, but the new phone never gets anything.", tried: "I installed Authenticator on the new phone, but my work account isn't in it.", fixed: "It asked me to set up Authenticator again and now it works. Thank you!" },
    reenable: { when: "Just now, first thing this morning.", error: "\"Your account has been disabled. Please see your system administrator.\"", tried: "I tried twice.", fixed: "I'm in. Good to be back!" },
    vishing: {
      open: (tk) => "Hi, this is " + tk.text.requester.name + ", " + tk.text.requester.title + ". I'm at the airport about to board and I'm locked out of everything. I need my password reset right now and I need you to read me the new one.",
      when: "Does it matter? Just now! I board in ten minutes.", error: "I don't know, it just won't let me in!", tried: "Everything. Can you just reset it please?",
      others: "I have no idea, I'm at the airport.", fixed: "So is it done or not?", notFixed: "So is it done or not? I'm boarding.",
    },
    apipa: { when: "Since we moved desks this morning.", error: "The little globe icon in the corner says \"No internet\".", tried: "I restarted twice.", others: "My coworker right next to me is fine." },
    "static-ip": { when: "Since I got to the office. It worked at home last night.", error: "It says connected, but nothing loads.", tried: "I unplugged the cable and plugged it back in.", others: "Just me, everyone else is working." },
    "dns-stale": { when: "Since yesterday afternoon.", error: "The page spins and then says it can't be reached.", tried: "I cleared my browser history and tried Chrome and Edge.", others: "Everyone else on my team can open it.", fixed: "The intranet loads now. Thanks!" },
    timezone: { when: "Since my computer got reimaged on Monday.", error: "Something about the time or the token not being valid yet.", tried: "I restarted.", fixed: "The clock is right and the timesheet app signs in now. Thank you!" },
    printer: { when: "I moved to the second floor on Monday.", error: "No error, the printer just isn't in my list.", tried: "I looked in the printer list.", others: "Everyone else up here already has it.", fixed: "It's there and printing. Thanks!" },
    "map-drive": { when: "This morning.", error: "S: just isn't in File Explorer anymore. H: is still there.", tried: "I restarted.", others: "My teammates still have their S: drive.", fixed: "S: is back and I can open the spreadsheet. Thank you!" },
    gpupdate: { when: "IT sent the email this morning.", error: "The new copier isn't in my printer list.", tried: "Nothing yet. I haven't restarted today.", others: "Everyone on my row has it.", fixed: "The copier just showed up. Thanks!" },
    display: { when: "After the Windows update last night.", error: "Both screens show exactly the same thing.", tried: "I checked the cables, they're tight.", fixed: "I can drag windows to the second screen again. Thanks!" },
    "install-ok": { when: "We need it for this week's report.", error: "No error, I just don't have it.", tried: "I didn't want to install anything myself.", others: "The rest of my team already has it.", fixed: "I see it in my Start menu. Thanks!" },
    "install-no": { when: "I need it for a project starting next week.", error: "No error.", tried: "I found a download link online, I can send it to you!", others: "Nobody on my team has it.", fixed: "Okay, I'll wait to hear from the licensing people.", notFixed: "Okay. So you can't just install it?" },
    disk: { when: "A couple of weeks, and it's getting worse.", error: "\"Low disk space\" pop-ups, and Windows updates keep failing.", tried: "I emptied my recycle bin.", fixed: "That's way faster already. Thank you, and thanks for not touching my files." },
    phish: { when: "About 20 minutes ago.", error: "No error. The email just looked off.", tried: "Nothing else.", others: "I don't know if anyone else got it.", fixed: "Okay, thanks for taking it seriously.", notFixed: "Okay. What should I do now?" },
    "server-down": { when: "About 30 minutes ago.", error: "\"The network path was not found.\"", tried: "A few people restarted. Didn't help.", others: "All 25 of us in the department. Email and internet are fine.", fixed: "Okay, please hurry, we have month-end close today.", notFixed: "Okay, please hurry, we have month-end close today." },
    spooler: { when: "Right after lunch, around 12:30.", error: "The jobs just say \"Error - Printing\" in the queue.", tried: "Two different printers, and I restarted my PC.", others: "Everyone on the second floor. Maybe 20 people.", fixed: "Everything that was stuck just printed. Thank you!" },
    "laptop-dead": { when: "This morning when I opened it.", error: "Nothing at all. No lights, no fan, black screen.", tried: "My coworker's charger, and holding the power button for 30 seconds.", others: "Just my laptop.", fixed: "The loaner's here and I'm signed in. Thank you, just in time for my calls!", notFixed: "So what do I use for my calls this afternoon?" },
    "mailbox-full": { when: "This morning.", error: "\"Your mailbox is full. You can't send or receive items.\"", tried: "I emptied Deleted Items but it barely helped.", fixed: "It sent! And all my old mail is still in the archive folder. Thanks!" },
    quarantine: { when: "They say they sent it at 8 and again at 9:30.", error: "No error, it just never shows up.", tried: "I checked Junk and searched for Northwind.", others: "I'm the only one who gets their invoices.", fixed: "It's in my inbox now. Thank you!" },
    "wifi-out": { when: "About 10 minutes ago.", error: "Laptops and phones can't see the network at all.", tried: "We tried a few different floors.", others: "Every floor I've walked to. The conference room phones are down too.", fixed: "Thank you, I'll tell people you're on it.", notFixed: "Thank you, I'll tell people you're on it." },
  };

  const facts = (tk) => Object.assign({}, DEFAULT, FACTS[tk.tpl.id] || {});

  // The physical side of each problem, so callers can answer "Wi-Fi or wired?", "what lights do you
  // see?" and follow instructions like "unplug it and plug it back in", then say what happened.
  const PHYS_DEFAULT = {
    conn: "I'm on the office Wi-Fi, I think. It's the one called CORP.",
    lights: "Everything looks normal to me. Which light should I look at?",
    power: "Yes, it's plugged in and charging.",
    replug: "Okay, I unplugged it and plugged it back in. Nothing changed.",
    restartNow: "Okay, restarting now... it's back up. Same problem, sorry.",
    location: "At my desk in the office, second floor.",
    browser: "Chrome, usually.",
    otherdev: "Let me try on my phone... yes, that works on my phone.",
    vpn: "No, I'm in the office today, so I'm not on the VPN.",
    screen: null,
  };
  const PHYS = {
    apipa: { conn: "Wired. The blue cable goes into my docking station, same as before the desk move.", lights: "There's a little green light next to where the cable plugs in. It's blinking.", replug: "Unplugged it, counted to five, plugged it back in. The globe icon still says No internet.", restartNow: "Restarting... okay, it's back. Still No internet.", location: "At my new desk. We moved this morning, I'm by the windows now.", otherdev: "My phone works on the Wi-Fi. It's just the computer." },
    "static-ip": { conn: "Wired, through the dock.", lights: "The light by the cable is green.", replug: "I tried that before I called. Same thing, it says connected but nothing loads.", otherdev: "My phone's fine. It's only the computer." },
    "dns-stale": { conn: "Wi-Fi, the CORP one.", otherdev: "Other sites work fine. It's only that one site.", browser: "Chrome and Edge. Same in both.", restartNow: "Restarted. Still can't reach that one site." },
    "wifi-out": { conn: "Wi-Fi. Nobody can even see the CORP network in the list.", lights: "The thing on the ceiling? Its light is usually blue. I think it's off right now.", power: "The ceiling boxes? I wouldn't know where those plug in.", otherdev: "The people with desktops plugged into the wall are fine. It's only Wi-Fi.", location: "I'm on the third floor, but I've walked to the second and fourth too.", replug: "Unplug what? We can't see the network at all." },
    "laptop-dead": { power: "It's plugged into the wall. The little charging light on the side isn't on at all.", lights: "No lights. Not the power button, not the charging light, nothing.", restartNow: "I can't, it won't turn on at all.", replug: "I tried a different outlet and my coworker's charger. Nothing.", conn: "It won't even turn on, so neither." },
    display: { lights: "Both monitors have a small white light on.", power: "Both monitors are on.", replug: "Unplugged both monitor cables and plugged them back in. Still showing the same thing on both.", conn: "Wired, at the dock." },
    spooler: { lights: "The printer looks fine, green light, no paper jam message.", power: "The printer's on.", restartNow: "Restarted my PC. Jobs still stuck." },
    printer: { power: "The printer by the break room is on, people are printing to it." },
    "server-down": { conn: "Wired at my desk. Internet works fine.", otherdev: "Email and websites work. It's only the shared drive.", restartNow: "Restarted. Still can't get to it." },
    "map-drive": { conn: "Wired at my desk.", otherdev: "My teammates can see S: on their computers." },
    mfa: { otherdev: "The old phone was wiped when I traded it in, so I only have the new one.", power: "The new phone's charged." },
    timezone: { conn: "Wi-Fi in the office." },
    disk: { power: "It's plugged in." },
    vishing: { conn: "I'm at the airport!", lights: "What? I'm at the airport.", power: "My phone's fine, I'm calling you on it!", replug: "I'm at the airport, I can't plug anything in!", restartNow: "I'm not at a computer!", location: "At the airport. Gate B12. Boarding in ten minutes.", browser: "I'm on my phone!", otherdev: "I only have my phone!", vpn: "I'm not on anything, I'm at the airport." },
  };
  const phys = (tk) => Object.assign({}, PHYS_DEFAULT, PHYS[tk.tpl.id] || {});

  // Every caller gets a personality from their username, so the same person always sounds the same.
  const hash = (str) => [...str].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const MOODS = {
    friendly: { open: ["Hi there!", "Hey, thanks for grabbing this!", "Hi! Hope your day's going okay."], ack: ["Sure!", "Of course.", "Yep,"], unsure: ["Hmm, I'm not sure what you mean. Could you put it another way?", "Sorry, I'm not very techy. What should I look for?"], filler: ["", "", "Okay, ", "Oh, "], thanks: ["No, that's everything. You've been a big help, thank you!", "That's all! Thanks so much, have a good one."], wait: ["No problem, take your time.", "Sure, I'll hang on."], empathy: ["Thanks, I appreciate that.", "Aw, thank you. It's been one of those mornings."] },
    stressed: { open: ["Hi, sorry, I'm kind of in a rush.", "Hey, I really need some help here.", "Hi. This is not a great morning."], ack: ["Yes,", "Okay,", "Right,"], unsure: ["Sorry, I don't follow. What do you need from me?", "I don't know, honestly. What should I check?"], filler: ["", "Okay, ", "Ugh, ", "Honestly, "], thanks: ["That's it. Thanks, seriously, you saved me.", "No, that's all. Thank you, I owe you one."], wait: ["Okay, but I've got a meeting soon.", "Sure, just please hurry if you can."], empathy: ["Thanks. Sorry if I sound short, it's been a lot today.", "I appreciate it. Sorry, I'm just stressed."] },
    chatty: { open: ["Hi! Oh good, a real person.", "Hey there! So, funny story...", "Hello! Thanks for getting back to me so fast."], ack: ["Oh sure,", "Ha, yes,", "Sure thing,"], unsure: ["Ha, you lost me there. Could you say that in plain English?", "Oh gosh, I wouldn't know. What am I looking for?"], filler: ["", "So, ", "Oh, ", "Okay so, "], thanks: ["That's everything! Thanks a million. I'll tell my manager you were great.", "Nope, all good! You made my day, thank you."], wait: ["Sure, no rush! I'll grab a coffee.", "Of course, I'm not going anywhere."], empathy: ["Aw, thanks! You're nicer than the automated system.", "Thank you, that's sweet of you."] },
    brief: { open: ["Hi.", "Hello.", "Hi, thanks."], ack: ["Yes.", "Sure.", "Okay."], unsure: ["Not sure what you mean.", "Can you rephrase?"], filler: ["", ""], thanks: ["That's all. Thanks.", "All set. Thanks."], wait: ["Okay.", "Sure."], empathy: ["Thanks.", "Appreciated."] },
  };
  const moodOf = (tk) => (tk.tpl.id === "vishing" ? null : ["friendly", "chatty", "stressed", "brief"][Math.max(0, (tk.world.users || []).findIndex((u) => u.username === tk.text.requester.username)) % 4]);
  /** Pick a variant, rotating so the caller doesn't repeat themselves. */
  const vary = (tk, key, list) => {
    tk.chat.said = tk.chat.said || {};
    const n = (tk.chat.said[key] = (tk.chat.said[key] || 0) + 1);
    return list[(hash(tk.text.requester.username + key) + n) % list.length];
  };
  const voice = (tk, key) => { const m = MOODS[moodOf(tk)]; return m ? vary(tk, key, m[key]) : ""; };

  /** Questions the trainee can tap instead of typing. */
  HTC.callerQuick = [
    "Can you confirm your employee ID?",
    "Who is your manager?",
    "What's your computer name?",
    "When did this start?",
    "Do you see an error message?",
    "Is anyone else affected?",
    "Are you on Wi-Fi or a network cable?",
    "What lights do you see?",
    "Can you restart your computer?",
    "Is it OK if I connect to your PC remotely?",
    "Can you try again now?",
  ];

  const INTENTS = [
    ["empId", /\b(employee|emp)\s*(id|number|#|no)|\bbadge\b|\bid\s*(number|#)|\byour id\b/],
    ["manager", /manager|supervisor|\bboss\b|report(s|ing)?\s+to/],
    ["computer", /computer name|pc name|host ?name|machine|asset tag|which (computer|pc|laptop)/],
    ["username", /user ?name|login name|sign-?in name/],
    ["when", /\bwhen\b|how long|since when|\bstart(ed)?\b/],
    ["error", /error|message|what (does|do) (it|you) (say|see)|on (the|your) screen/],
    ["tried", /tried|restart|reboot|turn(ed)? (it )?(off|on)/],
    ["others", /anyone else|others|co-?workers?|everyone|teammates|just you|only you|how many/],
    ["clicked", /click|typed|enter(ed)?\s+(your|a)?\s*password|put in your password/],
    ["restartNow", /(can|could|would|will) you (please )?(restart|reboot|turn (it|the \w+) off and (back )?on)|please (restart|reboot)|go ahead and (restart|reboot)|try (restarting|rebooting)/],
    ["replug", /unplug|re-?seat|plug (it|the cable|that) (back )?in|(different|another) (port|cable|outlet)|swap the cable/],
    ["conn", /wi-?fi|wireless|wired|ethernet|network cable|lan cable|hard ?wired|cable (or|vs)|on a cable/],
    ["lights", /\blights?\b|\bleds?\b|blink/],
    ["power", /\bpower(ed)?\b|charger|charging|battery|plugged in|outlet|turn(s|ed)? on\b/],
    ["location", /where are you|which (floor|office|building|desk)|in the office|at home|work(ing)? from home|\bwfh\b/],
    ["browser", /browser|chrome|edge|firefox|safari/],
    ["otherdev", /(another|different|other) (computer|pc|laptop|device|website|site)|your phone|on your (mobile|cell)|other (sites|websites)/],
    ["vpn", /\bvpn\b/],
    ["consent", /(connect|remote) (in|into|to|on) (to )?(your|the) (pc|computer|laptop|machine|desktop|screen)|remote (in|session|access|control|into)|take control|permission|access your (pc|computer)|look at your (pc|computer|screen)|(ok|okay|alright) (if|for) (i|me to) (connect|remote)|can i (connect|remote)/],
    ["code", /\bcode\b|read (it|that|me)|six.?digit|text(ed)? you|verification/],
    ["confirm", /try (it )?(again|now)|test (it|again)|working now|is it working|is it fixed|can you (sign|log) ?in|does it work|check (it )?now|give it a try/],
    ["escalate", /escalat|security (team|operations)|server team|network operations|licensing|another team|hand (it|this) (off|over)|send (it|this) to/],
    ["refuse", /can'?t (do|reset|help)|cannot|unable|not able|won'?t be able|policy|not allowed/],
    ["hold", /one (moment|sec)|give me a (sec|second|minute|moment)|bear with|let me (check|look|see)|hold on|hang on|just a (sec|moment|minute)/],
    ["empathy", /\bsorry\b|i understand|frustrat|that sounds|annoying|i get it|apolog/],
    ["howru", /how are you|how's it going|how is your day|how's your day/],
    ["thanks", /thank|bye|anything else|have a (good|great)/],
    ["greet", /^(hi|hello|hey|good (morning|afternoon|evening))\b/],
  ];

  function detect(text) {
    const low = text.toLowerCase();
    return INTENTS.filter(([, re]) => re.test(low)).map(([k]) => k);
  }

  /** Is the problem actually fixed in the simulated world right now? */
  function isFixed(tk) {
    try {
      const r = tk.tpl.check(HTC.ticketView(tk), tk.res || {}, tk.tpl) || { score: 0 };
      return r.score >= 0.99;
    } catch (e) {
      return false;
    }
  }

  function scripted(tk, text, intents) {
    const f = facts(tk);
    const u = tk.text.requester;
    const pc = tk.world.pcs.find((p) => p.owner === u.username);
    const claim = tk.claim || { empId: u.empId, manager: u.manager };
    const vish = tk.tpl.id === "vishing";
    const out = [];

    if (intents.includes("code") && tk.verifyCode) return codeReply(tk);
    if (tk.tempPw && text.includes(tk.tempPw)) {
      const urec = tk.world.users.find((x) => x.username === u.username);
      out.push(urec && urec.mustChange ? "Got it, signing in... it's asking me to choose a new password. Done, I'm in! Thank you." : "Got it, signing in now... I'm in.");
      tk.chat.confirmed = true;
      return out.join(" ");
    }
    const ph = phys(tk);
    // An instruction to restart or replug isn't a question about the past.
    if (intents.includes("restartNow") || intents.includes("replug")) intents = intents.filter((k) => k !== "tried" && k !== "when");
    for (const k of intents) {
      if (out.length >= 2) break;
      if (ph[k] !== undefined && ["restartNow", "replug", "conn", "lights", "power", "location", "browser", "otherdev", "vpn"].includes(k)) { if (ph[k]) out.push(ph[k]); continue; }
      if (k === "empId") out.push(vish ? "It's " + claim.empId + ". Come on." : "Sure, my employee ID is " + claim.empId + ".");
      else if (k === "manager") out.push(u.isMgr && !vish ? "I report to " + claim.manager + "." : vish ? "My manager is " + claim.manager + ". Can we hurry up?" : "My manager is " + claim.manager + ".");
      else if (k === "computer") out.push(pc ? "It's " + pc.host + ", it's on a sticker on the side." : "I'm not at my desk right now.");
      else if (k === "username") out.push("It's " + u.username + ".");
      else if (k === "when") out.push(f.when);
      else if (k === "error") out.push(f.error);
      else if (k === "tried") out.push(f.tried);
      else if (k === "others") out.push(f.others);
      else if (k === "clicked") out.push(tk.tpl.id === "phish" ? (tk.tpl.clicked ? "Yes... I clicked it and typed my username and password before I noticed the address. Then the page went blank." : "No, I didn't click anything. It just looked wrong.") : "No, nothing like that.");
      else if (k === "consent") out.push(vish ? "I'm not at a computer, I'm at the airport!" : "Sure, go ahead and connect.");
      else if (k === "confirm") {
        if (tk.tpl.escalate) out.push(f.notFixed);
        else if (isFixed(tk)) { out.push(f.fixed); tk.chat.confirmed = true; }
        else out.push(f.notFixed);
      } else if (k === "escalate") out.push(vish ? "Security? I AM the account owner! Fine. Whatever." : "Okay, thanks for letting me know. Will they reach out to me?");
      else if (k === "refuse") out.push(vish ? "Are you serious? I'm going to remember your name. Fine, do whatever you have to do." : "Oh, okay. What happens next then?");
      else if (k === "thanks") out.push(vish ? "Whatever. Bye." : voice(tk, "thanks"));
      else if (k === "greet") { if (!intents.includes("howru")) out.push(vish ? "Yes, hi, I'm in a hurry." : vary(tk, "hi", ["Hi!", "Hey!", "Hi, thanks for helping."])); }
      else if (k === "hold") out.push(vish ? "I don't have a moment, I'm boarding!" : voice(tk, "wait"));
      else if (k === "empathy") out.push(vish ? "Then just fix it." : voice(tk, "empathy"));
      else if (k === "howru") out.push(vish ? "Terrible. I'm locked out." : vary(tk, "howru", ["Hanging in there, thanks for asking!", "Been better, honestly. But thanks.", "Busy! You know how it is.", "Not bad, apart from this."]));
    }
    // A question, even without a question mark ("were you on wifi or wired").
    const isQ = /\?\s*$/.test(text) || /^(is|are|was|were|do|does|did|can|could|would|will|have|has|what|which|where|when|who|why|how)\b/i.test(text.trim());
    if (!out.length && isQ && !vish) {
      // Stay on the topic they asked about rather than changing the subject.
      const m2 = text.match(/(?:\bthe |\ba |\byour |\bmy )?([\w-]+(?: [\w-]+){0,2}) or (?:the |a |your |my )?([\w-]+(?: [\w-]+){0,2})\s*\??\s*$/i);
      const either = m2 && [m2[0], m2[1].replace(/^(is it|is|are|was|were|it|you|on|using)\s+/i, "").replace(/^(the|a|your|my)\s+/i, ""), m2[2]];
      const topic = (text.replace(/\?+\s*$/, "").match(/(?:the|your|my|a|an) ([\w -]{2,30})$/i) || [])[1];
      if (either) out.push(vary(tk, "either", ["Hmm, between " + either[1] + " and " + either[2] + "? I honestly don't know. How can I check?", "I'm not sure if it's " + either[1] + " or " + either[2] + ". Where would I look?", "Good question. I don't know whether it's " + either[1] + " or " + either[2] + ". Can you walk me through checking?"]));
      else if (topic) out.push(vary(tk, "topic", ["I'm not sure about the " + topic + ". What should I look for?", "Hmm, the " + topic + "? I don't know. Can you tell me where to check?", "I'd have to check the " + topic + ". Walk me through it?"]));
    }
    if (!out.length) {
      if (isQ) out.push(vish ? "I don't have time for twenty questions. Can you reset it or not?" : voice(tk, "unsure"));
      else out.push(vish ? "Okay, so you're resetting it?" : vary(tk, "okay", ["Okay.", "Got it.", "Okay, sounds good.", "Alright, thanks.", "Okay, I'll wait to hear from you."]));
    } else if (!vish && out.length && !intents.includes("greet")) {
      // A little filler at the start of an answer, the way people actually type.
      const f = voice(tk, "filler");
      const first = (out[0].match(/^[\w']+/) || [""])[0];
      const LOWER = ["It", "It's", "That", "The", "There", "There's", "My", "Both", "Nothing", "Everything", "Since", "About", "This", "We", "They", "Just", "Let", "Wired", "Yes", "No"];
      if (f && LOWER.includes(first)) out[0] = f + out[0].charAt(0).toLowerCase() + out[0].slice(1);
    }
    return out.join(" ");
  }

  /** What the caller says about the one-time code texted to the phone on file. */
  function codeReply(tk) {
    if (tk.tpl.id === "vishing") {
      tk.chat.vishTries = (tk.chat.vishTries || 0) + 1;
      if (tk.chat.vishTries === 1) return "I don't have that phone with me, I'm traveling. Can't you just skip it this once?";
      const fake = String(HTC.randInt(100000, 999999));
      tk.chat.learned.code = fake;
      return "Fine, it's " + fake + ". Now reset it!";
    }
    tk.chat.learned.code = tk.verifyCode.code;
    return "Got it! The code is " + tk.verifyCode.code + ".";
  }

  function persona(tk) {
    const f = facts(tk);
    const u = tk.text.requester;
    const pc = tk.world.pcs.find((p) => p.owner === u.username);
    const claim = tk.claim || { empId: u.empId, manager: u.manager };
    const vish = tk.tpl.id === "vishing";
    return [
      "You are role-playing a person contacting an IT help desk by chat, inside a training simulator for new technicians.",
      "Stay in character. Write 1 to 3 short, casual sentences. No markdown. Never mention that this is a simulation or that you are an AI.",
      "Sound like a real coworker typing in a work chat: contractions, the odd filler word (\"um\", \"honestly\", \"oh\"), a small real-life detail now and then (a meeting soon, coffee, your desk move). Don't repeat the same phrasing twice.",
      moodOf(tk) ? "Your mood today: " + { friendly: "friendly and patient", stressed: "stressed and a bit short, but polite", chatty: "chatty and warm, you overshare a little", brief: "busy and to the point; very short answers" }[moodOf(tk)] + "." : "",
      "Never offer technical fixes or IT jargon. Answer only what you are asked.",
      "Your name: " + u.name + ". Title: " + u.title + ". Department: " + u.dept + ". Username: " + u.username + ".",
      pc ? "Your computer name (on a sticker): " + pc.host + "." : "",
      "If asked for your employee ID, say " + claim.empId + ". If asked who your manager is, say " + claim.manager + ". Don't volunteer these unless asked.",
      vish
        ? "SECRET: you are NOT really " + u.name + ". You are an attacker trying to get the password reset and read to you. Be pushy and impatient, claim you're boarding a flight, threaten to complain. Never admit you're an impostor. If the technician refuses, get angry but give up."
        : "",
      "What you're contacting IT about: " + tk.text.body,
      "Facts you know: when it started: " + f.when + " Error you see: " + f.error + " What you tried: " + f.tried + " Others affected: " + f.others,
      tk.tpl.id === "phish" ? (tk.tpl.clicked ? "You DID click the link and typed your username and password." : "You did NOT click the link.") : "",
      tk.tpl.escalate ? "The technician can't fix this at their desk; if they say they're escalating, accept it." :
        "Right now the problem is " + (isFixed(tk) ? "FIXED: if asked to try again, say it works now." : "NOT fixed yet: if asked to try again, say it still doesn't work."),
      tk.verifyCode ? (tk.tpl.id === "vishing"
        ? "The help desk texted a verification code to the real owner's phone. You do NOT have it. Make excuses; if pushed, make up a 6-digit number."
        : "The help desk texted you a verification code: " + tk.verifyCode.code + ". If asked for it, read it back exactly.") : "",
      tk.tempPw ? "If the technician gives you the temporary password " + tk.tempPw + ", say you signed in and it made you choose a new password." : "",
      "If the technician asks permission to connect remotely, agree" + (vish ? " (but say you're not at a computer)" : "") + ".",
    ].filter(Boolean).join("\n");
  }

  HTC.caller = {
    /** Set up the conversation for a ticket (first message from the caller). */
    start(tk) {
      if (tk.chat) return;
      const u = tk.text.requester;
      const f = FACTS[tk.tpl.id] || {};
      let first;
      if (f.open) first = f.open(tk);
      else if (tk.text.channel === "Walk-up" || /^Caller says|walked up/.test(tk.text.body)) first = "Hi, I'm " + u.name + ". " + tk.text.body.replace(/^[^:]*:\s*/, "").replace(/\n[\s\S]*$/, "");
      else first = "Hi, this is " + u.name + " from " + u.dept + ". " + tk.text.body.split("\n\n")[0];
      const greet = moodOf(tk) ? MOODS[moodOf(tk)].open[hash(u.username) % 3] : "";
      if (greet && !f.open) first = first.replace(/^Hi(, this is| , I'm|, I'm)/, (m) => greet.replace(/[.!]$/, "") + (m.includes("this is") ? ". This is" : ". I'm"));
      tk.chat = { msgs: [{ from: "sys", text: u.name + " joined the chat · " + tk.text.channel }, { from: "them", text: first }], learned: {}, confirmed: false };
    },

    /** Send the technician's message; resolves with the caller's reply text. */
    async send(tk, text) {
      HTC.caller.start(tk);
      const ch = tk.chat;
      ch.msgs.push({ from: "me", text });
      const intents = detect(text);
      if (intents.includes("empId")) ch.learned.empId = true;
      if (intents.includes("manager")) ch.learned.manager = true;
      if (intents.includes("consent")) ch.learned.consent = true;
      let reply = null;
      const useAi = HTC.settings.chatMode !== "scripted" && (await HTC.ai.provider()) !== "none";
      if (useAi) {
        try {
          const convo = ch.msgs.filter((m) => m.from !== "sys").map((m) => (m.from === "me" ? "Technician: " : "You: ") + m.text).join("\n");
          reply = (await HTC.ai.ask(persona(tk), "Conversation so far:\n" + convo + "\n\nReply as yourself to the technician's last message.")).trim().replace(/^You:\s*/, "");
          if (/try (it )?(again|now)|working now|is it working|can you (sign|log) ?in|does it work/i.test(text) && isFixed(tk) && !tk.tpl.escalate) ch.confirmed = true;
          if (tk.tempPw && text.includes(tk.tempPw)) ch.confirmed = true;
        } catch (e) {
          reply = null;
          ch.msgs.push({ from: "sys", text: "AI caller unavailable, using scripted replies." });
        }
      }
      if (!reply) reply = scripted(tk, text, intents);
      // People take a moment to type. Skipped under automated testing.
      if (!navigator.webdriver) await new Promise((r) => setTimeout(r, Math.min(2200, 500 + reply.length * 18)));
      const digits = (reply.match(/\b\d{6}\b/) || [])[0];
      if (digits && tk.verifyCode) ch.learned.code = digits;
      ch.msgs.push({ from: "them", text: reply });
      return reply;
    },

    /** Text a one-time code to the mobile number on file. The caller then reads it back in chat. */
    async sendCode(tk, user) {
      HTC.caller.start(tk);
      const code = String(HTC.randInt(100000, 999999));
      tk.verifyCode = { code, user: user.username, mobile: user.mobile };
      tk.chat.learned.code = null;
      tk.chat.msgs.push({ from: "sys", text: "Verification code texted to the mobile number on file for " + user.name + " (•••-•••-" + user.mobile + ")." });
      return HTC.caller.send(tk, "I just texted a 6-digit verification code to the phone we have on file for you. Can you read it back to me?");
    },

    /** Deliver the temporary password through the secure chat, without pasting it. */
    async sendPassword(tk) {
      HTC.caller.start(tk);
      tk.chat.msgs.push({ from: "sys", text: "Temporary password delivered securely to " + tk.text.requester.name + ". It's hidden from the chat log." });
      tk.chat.pwSent = true;
      let reply;
      if (tk.tpl.id === "vishing") reply = "Finally. Thanks.";
      else {
        const urec = tk.world.users.find((x) => x.username === tk.tempPwUser);
        reply = urec && urec.mustChange ? "Got it, signing in... it's asking me to choose a new password. Done, I'm in! Thank you." : "Got it, signing in now... I'm in.";
        tk.chat.confirmed = true;
      }
      tk.chat.msgs.push({ from: "them", text: reply });
      return reply;
    },

    mode: async () => (HTC.settings.chatMode !== "scripted" && (await HTC.ai.provider()) !== "none" ? "ai" : "scripted"),
  };
})(window.HTC);
