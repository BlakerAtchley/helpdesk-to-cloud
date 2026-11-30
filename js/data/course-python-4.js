// Draft 8: Python in more depth. Fills gaps in the early units (types and conversion, comparisons
// and logic, elif, range, while/break/continue, list methods, parameters and return values) and
// adds a unit on regular expressions, tuples and sets, and classes before the capstones.
// Each part's `answer` is the whole program so far. Load after the other Python files.
(function (HTC) {
  "use strict";
  const C = String.raw;
  const ex = (code, out) => `<div class="example">${code}${out ? "\n<span class=\"d\"># output:</span>\n<span class=\"g\">" + out + "</span>" : ""}</div>`;
  const tbl = (rows) => `<table>${rows.map(([a, b]) => `<tr><td><code>${a}</code></td><td>${b}</td></tr>`).join("")}</table>`;
  const course = HTC.data.courses.python;
  if (!course || course.units.some((u) => u.items.some((i) => i.id === "py-a1"))) return;
  const insertAfter = (id, items) => { for (const u of course.units) { const i = u.items.findIndex((x) => x.id === id); if (i >= 0) { u.items.splice(i + 1, 0, ...items); return; } } };

  // ---------------------------------------------------------------- Unit 1 additions
  const types = (() => {
    const a1 = C`hostname = "web01"
cpu = 87
load = 0.75
online = True
print(type(hostname), type(cpu), type(load), type(online))
`;
    const a2 = a1 + C`ram_gb = 16
disk_gb = 512.5
total = ram_gb + disk_gb
print(total, type(total))
`;
    const a3 = a2 + C`is_ok = cpu < 90
print(is_ok, type(is_ok))
`;
    return { id: "py-a1", kind: "lesson", title: "Types: text, numbers and True/False", minutes: 10, obj: "PCEP 1.2 data types",
      learn: `<p>Every value in Python has a <strong>type</strong>. The type decides what you can do with it: you can add two numbers, but not a number and a sentence.</p>
${tbl([["str", "a string: text in quotes, like \"web01\" or '10.0.0.5'"], ["int", "an integer: a whole number, like 87 or -3"], ["float", "a decimal number, like 0.75 or 512.5"], ["bool", "a Boolean: exactly True or False (capital T and F, no quotes)"]])}
${ex('print(type("web01"))\nprint(type(87))\nprint(type(0.75))\nprint(type(True))', "&lt;class 'str'&gt;\n&lt;class 'int'&gt;\n&lt;class 'float'&gt;\n&lt;class 'bool'&gt;")}
<p><code>type(x)</code> tells you what something is. Mixing an int and a float gives a float. A comparison like <code>cpu &lt; 90</code> gives a bool.</p>
<p>Why it matters in IT: data from files, forms and APIs arrives as <strong>text</strong>, even when it looks like a number. Knowing the type is the first step to fixing "why won't this add up?".</p>`,
      starter: "# Part 1: make the four variables and print their types\n",
      parts: [
        { task: "Make <code>hostname</code> (the text <code>web01</code>), <code>cpu</code> (the whole number 87), <code>load</code> (0.75) and <code>online</code> (True). Print the <code>type()</code> of all four on one line.", tests: C`assert hostname == "web01" and cpu == 87 and load == 0.75 and online is True, "Check the four values: 'web01', 87, 0.75, True"
assert "<class 'str'>" in __out__ and "<class 'bool'>" in __out__, "Print type(...) of each one"`, hints: ["print(type(hostname), type(cpu), type(load), type(online))"], answer: a1 },
        { task: "Make <code>ram_gb = 16</code> and <code>disk_gb = 512.5</code>, add them into <code>total</code>, and print <code>total</code> and its type. Which type wins?", tests: C`assert total == 528.5, "total should be 528.5"
assert "float" in __out__, "Print type(total): int + float gives a float"`, hints: ["total = ram_gb + disk_gb", "print(total, type(total))"], answer: a2 },
        { task: "Make <code>is_ok</code> = whether <code>cpu</code> is below 90, and print it with its type.", tests: C`assert is_ok is True, "is_ok should be True (87 < 90)"
assert "<class 'bool'>" in __out__.split("\n")[-2] or "bool" in __out__, "Print type(is_ok)"`, hints: ["is_ok = cpu < 90"], answer: a3 },
      ] };
  })();
  const convert = (() => {
    const a1 = C`free_text = "42"
free = int(free_text)
print(free + 8)
`;
    const a2 = a1 + C`label = "Free GB: " + str(free)
print(label)
`;
    const a3 = a2 + C`ratio = float("0.35")
print(ratio * 100, "percent")
`;
    return { id: "py-a2", kind: "lesson", title: "Converting between types", minutes: 10, obj: "PCEP 1.2 type conversion",
      learn: `<p>Numbers read from a file or typed by a user are <strong>text</strong>. Python won't guess what you mean:</p>
${ex('print("42" + "8")     # two strings: joined, not added\nprint(int("42") + 8)  # convert first, then add', "428\n50")}
${tbl([["int(\"42\")", "text to a whole number (fails on \"4.2\" or \"abc\")"], ["float(\"0.35\")", "text to a decimal"], ["str(42)", "anything to text, so you can join it with +"], ["bool(0)", "0, empty text and empty lists are False; most other things are True"]])}
<p>Joining text and a number with <code>+</code> is an error (<code>TypeError: can only concatenate str</code>). Convert the number with <code>str()</code>, or use an f-string, which converts for you.</p>`,
      starter: 'free_text = "42"   # read from a disk report: it is text\n',
      parts: [
        { task: "Convert <code>free_text</code> into a whole number called <code>free</code>, then print <code>free + 8</code> (should print 50, not 428).", tests: C`assert free == 42 and isinstance(free, int), "free should be the int 42"
assert "50" in __out__, "print(free + 8) should show 50"`, hints: ["free = int(free_text)"], answer: a1 },
        { task: "Make <code>label</code> = the text <code>Free GB: </code> joined with <code>free</code> using <code>+</code>, and print it.", tests: C`assert label == "Free GB: 42", "label should be 'Free GB: 42'"
assert "str(" in __src__, "Use str() to turn the number into text before joining"`, hints: ["\"Free GB: \" + str(free)"], answer: a2 },
        { task: "Convert the text <code>\"0.35\"</code> into a decimal <code>ratio</code>, then print <code>ratio * 100</code> followed by the word <code>percent</code>.", tests: C`assert abs(ratio - 0.35) < 1e-9, "ratio should be 0.35"
assert "percent" in __out__ and "35" in __out__, "print(ratio * 100, \"percent\")"`, hints: ["ratio = float(\"0.35\")"], answer: a3 },
      ] };
  })();
  insertAfter("py-02", [types]);
  insertAfter("py-03", [convert]);

  // ---------------------------------------------------------------- Unit 2 additions
  const logic = (() => {
    const a1 = C`cpu = 92
disk_free = 8
print(cpu > 90)
print(disk_free <= 10)
print(cpu == 92, cpu != 92)
`;
    const a2 = a1 + C`alert = cpu > 90 and disk_free < 10
print(alert)
`;
    const a3 = a2 + C`weekend = False
on_call = True
page_me = alert and (on_call or not weekend)
print(page_me)
`;
    return { id: "py-a3", kind: "lesson", title: "Comparisons and logic: and, or, not", minutes: 10, obj: "PCEP 1.4 comparison and logical operators",
      learn: `<p>A <strong>comparison</strong> asks a yes/no question and answers <code>True</code> or <code>False</code>:</p>
${tbl([["==", "equal to (two = signs; one = means assign)"], ["!=", "not equal to"], ["&gt;  &lt;", "greater than, less than"], ["&gt;=  &lt;=", "at least, at most"]])}
<p>Combine answers with <strong>logical operators</strong>:</p>
${tbl([["a and b", "True only if both are True"], ["a or b", "True if at least one is True"], ["not a", "flips True and False"]])}
${ex('cpu = 92\ndisk_free = 8\nprint(cpu > 90 and disk_free < 10)\nprint(cpu > 95 or disk_free < 10)\nprint(not cpu > 90)', "True\nTrue\nFalse")}
<p>Use brackets to make the order clear, the same as in maths.</p>`,
      starter: "cpu = 92\ndisk_free = 8\n",
      parts: [
        { task: "Print three comparisons: is <code>cpu</code> over 90? Is <code>disk_free</code> at most 10? Then on one line, is <code>cpu</code> equal to 92, and is it not equal to 92?", tests: C`assert __out__.split() [:4] == ["True", "True", "True", "False"], "Expected True, True, then True False"`, hints: ["print(cpu > 90)", "print(disk_free <= 10)", "print(cpu == 92, cpu != 92)"], answer: a1 },
        { task: "Make <code>alert</code>: True when CPU is over 90 <strong>and</strong> free disk is under 10. Print it.", tests: C`assert alert is True, "alert should be True"
assert " and " in __src__, "Use and"`, hints: ["alert = cpu > 90 and disk_free < 10"], answer: a2 },
        { task: "Make <code>weekend = False</code> and <code>on_call = True</code>. Make <code>page_me</code>: the alert is on <strong>and</strong> (you're on call <strong>or</strong> it's <strong>not</strong> the weekend). Print it.", tests: C`assert page_me is True, "page_me should be True"
assert " or " in __src__ and "not " in __src__, "Use or and not"`, hints: ["page_me = alert and (on_call or not weekend)"], answer: a3 },
      ] };
  })();
  const elif = (() => {
    const a1 = C`score = 76
if score >= 90:
    print("P1")
elif score >= 70:
    print("P2")
else:
    print("P3")
`;
    const a2 = a1 + C`def priority(score):
    if score >= 90:
        return "P1"
    elif score >= 70:
        return "P2"
    elif score >= 40:
        return "P3"
    else:
        return "P4"
print(priority(95), priority(70), priority(41), priority(5))
`;
    const a3 = a2 + C`for s in [12, 88, 91, 40]:
    print(s, priority(s))
`;
    return { id: "py-a4", kind: "lesson", title: "More than two choices: elif and else", minutes: 10, obj: "PCEP 3.1 conditional execution",
      learn: `<p><code>if</code> picks between doing something or not. For several options, chain <code>elif</code> ("else if"); <code>else</code> catches everything left.</p>
${ex('score = 76\nif score >= 90:\n    print("P1")\nelif score >= 70:\n    print("P2")\nelse:\n    print("P3")', "P2")}
<ul><li>Python checks from the top and runs <strong>only the first</strong> block whose test is True, then skips the rest.</li><li>So order matters: put the strictest test first.</li><li>The colon <code>:</code> and the 4-space indent mark what belongs to each branch.</li></ul>`,
      starter: "score = 76   # an impact score from 0 to 100\n",
      parts: [
        { task: "Print <code>P1</code> if score is 90 or more, <code>P2</code> if 70 or more, otherwise <code>P3</code>.", tests: C`assert __out__.strip().splitlines()[0] == "P2", "With score 76 the first line printed should be P2"
assert "elif" in __src__ and "else" in __src__, "Use if, elif and else"`, hints: ["if score >= 90: ... elif score >= 70: ... else: ..."], answer: a1 },
        { task: "Write a function <code>priority(score)</code> that <strong>returns</strong> P1 (90+), P2 (70+), P3 (40+) or P4. Print <code>priority(95), priority(70), priority(41), priority(5)</code>.", tests: C`assert [priority(x) for x in (95, 90, 70, 69, 40, 39, 0)] == ["P1","P1","P2","P3","P3","P4","P4"], "Check the boundaries: 90 is P1, 70 is P2, 40 is P3"`, hints: ["def priority(score):\n    if score >= 90:\n        return \"P1\"\n    elif ..."], answer: a2 },
        { task: "Loop over <code>[12, 88, 91, 40]</code> and print each score with its priority.", tests: C`assert "91 P1" in __out__ and "12 P4" in __out__, "Print each score and priority(score)"`, hints: ["for s in [12, 88, 91, 40]:\n    print(s, priority(s))"], answer: a3 },
      ] };
  })();
  const ranges = (() => {
    const a1 = C`for i in range(5):
    print("Ping", i)
`;
    const a2 = a1 + C`for n in range(1, 6):
    print("ws-" + str(n).zfill(3))
`;
    const a3 = a2 + C`total = 0
for gb in range(10, 51, 10):
    total = total + gb
print(total)
`;
    return { id: "py-a5", kind: "lesson", title: "Counting loops with range()", minutes: 10, obj: "PCEP 3.2 loops and range",
      learn: `<p><code>range()</code> makes a sequence of numbers for a loop to walk through.</p>
${tbl([["range(5)", "0, 1, 2, 3, 4: starts at 0 and stops <strong>before</strong> 5"], ["range(1, 6)", "1 to 5: start, then stop (not included)"], ["range(10, 51, 10)", "10, 20, 30, 40, 50: the third number is the step"]])}
${ex('for i in range(3):\n    print("Attempt", i)', "Attempt 0\nAttempt 1\nAttempt 2")}
<p><code>str(n).zfill(3)</code> pads a number with zeros: 7 becomes "007". Handy for computer names like ws-007.</p>`,
      starter: "",
      parts: [
        { task: "Print <code>Ping 0</code> to <code>Ping 4</code> with a loop over <code>range(5)</code>.", tests: C`assert all(("Ping %d" % i) in __out__ for i in range(5)) and "Ping 5" not in __out__, "Print Ping 0 through Ping 4"
assert "range(5)" in __src__, "Use range(5)"`, hints: ["for i in range(5):\n    print(\"Ping\", i)"], answer: a1 },
        { task: "Print the computer names <code>ws-001</code> to <code>ws-005</code> using <code>range(1, 6)</code>.", tests: C`assert all(("ws-00%d" % i) in __out__ for i in range(1, 6)), "Print ws-001 to ws-005"`, hints: ["\"ws-\" + str(n).zfill(3)"], answer: a2 },
        { task: "Add up 10, 20, 30, 40 and 50 with <code>range(10, 51, 10)</code> into <code>total</code>, and print it.", tests: C`assert total == 150, "total should be 150"`, hints: ["total = 0, then total = total + gb inside the loop"], answer: a3 },
      ] };
  })();
  const whiles = (() => {
    const a1 = C`attempts = 0
while attempts < 3:
    attempts = attempts + 1
    print("Login attempt", attempts)
`;
    const a2 = a1 + C`servers = ["web01", "db01", "fs01", "bk01"]
for name in servers:
    if name == "fs01":
        print("Found", name)
        break
`;
    const a3 = a2 + C`for name in servers:
    if name.startswith("db"):
        continue
    print("Patching", name)
`;
    return { id: "py-a6", kind: "lesson", title: "while loops, break and continue", minutes: 12, obj: "PCEP 3.2 while, break, continue",
      learn: `<p>A <code>for</code> loop walks through a list. A <code>while</code> loop repeats <strong>as long as</strong> a test is True: useful for retries.</p>
${ex('attempts = 0\nwhile attempts &lt; 3:\n    attempts = attempts + 1\n    print("Try", attempts)', "Try 1\nTry 2\nTry 3")}
<p>Make sure something inside changes the test, or the loop never ends (press Stop if it does).</p>
${tbl([["break", "leave the loop now (you found what you needed)"], ["continue", "skip the rest of this round and go to the next item"]])}`,
      starter: "",
      parts: [
        { task: "Make <code>attempts = 0</code>. While it's below 3, add 1 and print <code>Login attempt</code> with the number.", tests: C`assert attempts == 3, "attempts should end at 3"
assert "Login attempt 3" in __out__ and "while" in __src__, "Use a while loop and print each attempt"`, hints: ["while attempts < 3:\n    attempts = attempts + 1\n    print(\"Login attempt\", attempts)"], answer: a1 },
        { task: "Make <code>servers = [\"web01\", \"db01\", \"fs01\", \"bk01\"]</code>. Loop through it; when you reach <code>fs01</code>, print <code>Found fs01</code> and <code>break</code>.", tests: C`assert "Found fs01" in __out__ and "break" in __src__, "Print Found fs01 and break"`, hints: ["if name == \"fs01\": print(...) then break"], answer: a2 },
        { task: "Loop again: skip anything starting with <code>db</code> using <code>continue</code>, and print <code>Patching NAME</code> for the rest.", tests: C`assert "Patching web01" in __out__ and "Patching bk01" in __out__ and "Patching db01" not in __out__, "Skip db01 with continue"
assert "continue" in __src__, "Use continue"`, hints: ["if name.startswith(\"db\"):\n    continue"], answer: a3 },
      ] };
  })();
  const listsMore = (() => {
    const a1 = C`queue = ["INC-101", "INC-102"]
queue.append("INC-103")
print(queue, len(queue))
`;
    const a2 = a1 + C`queue.remove("INC-101")
print("INC-101" in queue, "INC-103" in queue)
`;
    const a3 = a2 + C`queue.insert(0, "INC-099")
first = queue.pop(0)
print(first, queue)
`;
    const a4 = a3 + C`scores = [72, 95, 88, 61]
scores.sort()
print(scores, scores[-1], max(scores), sum(scores) / len(scores))
`;
    return { id: "py-a7", kind: "lesson", title: "More list skills: add, remove, find, sort", minutes: 12, obj: "PCEP 2.3 list methods",
      learn: `<p>Lists change as work happens: tickets arrive and get closed. These are the list tools you'll use most:</p>
${tbl([["queue.append(x)", "add x to the end"], ["queue.insert(0, x)", "add x at position 0 (the front)"], ["queue.remove(x)", "remove the first x (error if it isn't there)"], ["queue.pop(0)", "take out and return the item at position 0"], ["x in queue", "True if x is in the list"], ["len(queue)", "how many items"], ["scores.sort()", "sort the list in place, smallest first"], ["max(), min(), sum()", "biggest, smallest, total"]])}
${ex('queue = ["INC-101"]\nqueue.append("INC-102")\nprint(queue, len(queue))', "['INC-101', 'INC-102'] 2")}`,
      starter: 'queue = ["INC-101", "INC-102"]\n',
      parts: [
        { task: "Add <code>INC-103</code> to the end of <code>queue</code>, then print the queue and its length.", tests: C`assert queue[-1] == "INC-103" or "INC-103" in queue, "append INC-103"
assert "3" in __out__, "print len(queue)"`, hints: ["queue.append(\"INC-103\")"], answer: a1 },
        { task: "Remove <code>INC-101</code>, then print whether INC-101 is still in the queue and whether INC-103 is.", tests: C`assert "INC-101" not in queue, "remove INC-101"
assert "False True" in __out__, "print(\"INC-101\" in queue, \"INC-103\" in queue)"`, hints: ["queue.remove(\"INC-101\")"], answer: a2 },
        { task: "Insert <code>INC-099</code> at the front, then <code>pop(0)</code> it into <code>first</code>. Print <code>first</code> and the queue.", tests: C`assert first == "INC-099" and queue == ["INC-102", "INC-103"], "first should be INC-099 and the queue back to INC-102, INC-103"`, hints: ["queue.insert(0, \"INC-099\")", "first = queue.pop(0)"], answer: a3 },
        { task: "Make <code>scores = [72, 95, 88, 61]</code>, sort it, and print the list, the last item, <code>max()</code> and the average.", tests: C`assert scores == [61, 72, 88, 95], "Sort scores"
assert "79.0" in __out__, "Average = sum(scores) / len(scores) = 79.0"`, hints: ["scores.sort()", "sum(scores) / len(scores)"], answer: a4 },
      ] };
  })();
  const funcs = (() => {
    const a1 = C`def greet(name, team="Service Desk"):
    return "Hi " + name + ", this is the " + team + "."
print(greet("Dana"))
print(greet("Dana", "Network Team"))
`;
    const a2 = a1 + C`def disk_status(free_gb, total_gb):
    pct = round(free_gb / total_gb * 100)
    status = "LOW" if pct < 15 else "OK"
    return pct, status
pct, status = disk_status(12, 100)
print(pct, status)
`;
    const a3 = a2 + C`def shout(text):
    print(text.upper())
result = shout("reboot")
print(result)
`;
    return { id: "py-a8", kind: "lesson", title: "Functions in depth: parameters and return", minutes: 12, obj: "PCEP 4.1-4.2 functions",
      learn: `<p>A function's <strong>parameters</strong> are the inputs named in its brackets. A parameter with <code>=</code> has a <strong>default</strong>, used when you leave it out.</p>
${ex('def greet(name, team="Service Desk"):\n    return "Hi " + name + ", this is the " + team + "."\nprint(greet("Dana"))', "Hi Dana, this is the Service Desk.")}
<p><code>return</code> hands a value back to whoever called the function, so they can store or use it. <code>print</code> only shows it on the screen. A function with no <code>return</code> gives back <code>None</code>.</p>
<p>Return several values separated by commas and unpack them: <code>pct, status = disk_status(12, 100)</code>.</p>
<p><code>A if test else B</code> is a one-line if: A when the test is True, otherwise B.</p>`,
      starter: "",
      parts: [
        { task: "Write <code>greet(name, team=\"Service Desk\")</code> that <strong>returns</strong> <code>Hi NAME, this is the TEAM.</code> Print it with just a name, then with a team too.", tests: C`assert greet("Dana") == "Hi Dana, this is the Service Desk.", "greet('Dana') should use the default team"
assert greet("Lee", "Network Team") == "Hi Lee, this is the Network Team.", "the team parameter should override the default"`, hints: ["def greet(name, team=\"Service Desk\"):\n    return \"Hi \" + name + \", this is the \" + team + \".\""], answer: a1 },
        { task: "Write <code>disk_status(free_gb, total_gb)</code> returning two values: the free percentage (rounded) and <code>LOW</code> if under 15 else <code>OK</code>. Unpack <code>disk_status(12, 100)</code> into <code>pct, status</code> and print them.", tests: C`assert disk_status(12, 100) == (12, "LOW") and disk_status(50, 100) == (50, "OK"), "Return (percent, status)"
assert pct == 12 and status == "LOW", "Unpack into pct, status"`, hints: ["return pct, status", "pct, status = disk_status(12, 100)"], answer: a2 },
        { task: "Write <code>shout(text)</code> that only <strong>prints</strong> the text in capitals (no return). Store <code>shout(\"reboot\")</code> in <code>result</code> and print <code>result</code>. What do you get?", tests: C`assert result is None, "A function without return gives None"
assert "REBOOT" in __out__ and "None" in __out__, "Print result to see None"`, hints: ["def shout(text):\n    print(text.upper())"], answer: a3 },
      ] };
  })();
  insertAfter("py-05", [logic, elif]);
  insertAfter("py-07", [ranges, whiles, listsMore]);
  insertAfter("py-08", [funcs]);

  // ---------------------------------------------------------------- New unit: patterns, collections and classes
  const LOG = "Nov 28 06:40:17 web01 sshd[2290]: Failed password for root from 203.0.113.45 port 40122\nNov 28 07:15:09 web01 sshd[2402]: Failed password for root from 198.51.100.7 port 55300\nNov 28 08:01:44 web01 sshd[2510]: Accepted password for jlee from 10.40.12.31 port 50210\nNov 28 08:30:02 web01 sshd[2588]: Failed password for jlee from 10.40.12.31 port 50388\n";
  const regex = (() => {
    const a1 = C`import re
log = open("auth.log").read()
ips = re.findall(r"\d+\.\d+\.\d+\.\d+", log)
print(ips)
`;
    const a2 = a1 + C`failed = re.findall(r"Failed password for (\w+) from ([\d.]+)", log)
print(failed)
`;
    const a3 = a2 + C`def valid_ticket(t):
    return re.fullmatch(r"INC-\d{6}", t) is not None
print(valid_ticket("INC-004410"), valid_ticket("INC-44"), valid_ticket("REQ-004410"))
`;
    return { id: "py-a9", kind: "lesson", title: "Finding patterns with re", minutes: 14, obj: "Python for security analysts · log parsing",
      learn: `<p>A <strong>regular expression</strong> (regex) describes a <em>pattern</em> of text, like "four groups of digits separated by dots". The <code>re</code> module finds every match in a log in one line.</p>
${tbl([["\\d", "any digit 0-9"], ["\\w", "a letter, digit or underscore"], ["+", "one or more of the thing before it"], ["\\.", "a real dot (a plain . means any character)"], ["{6}", "exactly 6 of the thing before it"], ["( )", "a group: capture just this part"]])}
${ex('import re\ntext = "from 203.0.113.45 port 40122"\nprint(re.findall(r"\\d+\\.\\d+\\.\\d+\\.\\d+", text))', "['203.0.113.45']")}
${tbl([["re.findall(p, text)", "a list of every match (or of tuples, if the pattern has groups)"], ["re.search(p, text)", "the first match, or None"], ["re.fullmatch(p, text)", "only if the whole text matches: good for validation"]])}
<p>Write patterns as raw strings, <code>r"..."</code>, so Python leaves the backslashes alone.</p>`,
      files: { "auth.log": LOG },
      starter: "import re\nlog = open(\"auth.log\").read()\n",
      parts: [
        { task: "Use <code>re.findall</code> to get every IPv4 address in <code>log</code> into <code>ips</code>, and print it.", tests: C`assert ips == ["203.0.113.45", "198.51.100.7", "10.40.12.31", "10.40.12.31"], "ips should list the 4 addresses in order"`, hints: ["r\"\\d+\\.\\d+\\.\\d+\\.\\d+\""], answer: a1 },
        { task: "With two groups, capture the <strong>username</strong> and <strong>IP</strong> from every <code>Failed password for USER from IP</code> line into <code>failed</code>, and print it.", tests: C`assert failed == [("root", "203.0.113.45"), ("root", "198.51.100.7"), ("jlee", "10.40.12.31")], "failed should be a list of (user, ip) tuples"`, hints: ["r\"Failed password for (\\w+) from ([\\d.]+)\""], answer: a2 },
        { task: "Write <code>valid_ticket(t)</code>: True only if the whole text is <code>INC-</code> followed by exactly 6 digits. Print it for INC-004410, INC-44 and REQ-004410.", tests: C`assert valid_ticket("INC-004410") and not valid_ticket("INC-44") and not valid_ticket("REQ-004410") and not valid_ticket("INC-0044101"), "Use re.fullmatch with \\d{6}"`, hints: ["re.fullmatch(r\"INC-\\d{6}\", t) is not None"], answer: a3 },
      ] };
  })();
  const collections = (() => {
    const a1 = C`server = ("web01", "10.40.0.10", 443)
name, ip, port = server
print(name, ip, port)
`;
    const a2 = a1 + C`seen = ["10.0.0.5", "10.0.0.9", "10.0.0.5", "10.0.0.7", "10.0.0.9"]
unique = set(seen)
print(len(seen), len(unique), sorted(unique))
`;
    const a3 = a2 + C`approved = {"chrome", "teams", "office"}
installed = {"chrome", "teams", "office", "utorrent", "steam"}
unapproved = installed - approved
print(sorted(unapproved))
`;
    return { id: "py-a10", kind: "lesson", title: "Tuples and sets", minutes: 12, obj: "PCEP 2.3 tuples · sets",
      learn: `<p>Two more containers:</p>
${tbl([["(\"web01\", \"10.40.0.10\", 443)", "a <strong>tuple</strong>: like a list, but it can't be changed. Good for fixed records"], ["name, ip, port = server", "<strong>unpack</strong> a tuple into separate variables"], ["{\"chrome\", \"teams\"}", "a <strong>set</strong>: no duplicates, no order"], ["set(a_list)", "remove duplicates from a list"], ["a - b", "items in set a that aren't in b"], ["a &amp; b,  a | b", "in both; in either"]])}
${ex('seen = ["10.0.0.5", "10.0.0.5", "10.0.0.7"]\nprint(set(seen))', "{'10.0.0.5', '10.0.0.7'}")}
<p>Sets are perfect for questions like "which installed apps aren't on the approved list?"</p>`,
      starter: "",
      parts: [
        { task: "Make the tuple <code>server = (\"web01\", \"10.40.0.10\", 443)</code>, unpack it into <code>name, ip, port</code> and print them.", tests: C`assert isinstance(server, tuple) and (name, ip, port) == ("web01", "10.40.0.10", 443), "Unpack the tuple into name, ip, port"`, hints: ["name, ip, port = server"], answer: a1 },
        { task: "From <code>seen = [\"10.0.0.5\", \"10.0.0.9\", \"10.0.0.5\", \"10.0.0.7\", \"10.0.0.9\"]</code>, make <code>unique</code> with <code>set()</code>. Print both lengths and the sorted unique addresses.", tests: C`assert unique == {"10.0.0.5", "10.0.0.9", "10.0.0.7"}, "unique = set(seen)"
assert "5 3" in __out__, "print(len(seen), len(unique), ...)"`, hints: ["unique = set(seen)"], answer: a2 },
        { task: "Make <code>approved</code> and <code>installed</code> sets as shown in the lesson idea (approved: chrome, teams, office; installed adds utorrent and steam). Make <code>unapproved</code> = installed minus approved and print it sorted.", tests: C`assert unapproved == {"utorrent", "steam"}, "unapproved = installed - approved"`, hints: ["unapproved = installed - approved"], answer: a3 },
      ] };
  })();
  const classes = (() => {
    const a1 = C`class Ticket:
    def __init__(self, number, user, priority):
        self.number = number
        self.user = user
        self.priority = priority
        self.status = "Open"

t = Ticket("INC-1001", "dlee", "P2")
print(t.number, t.user, t.priority, t.status)
`;
    const a2 = C`class Ticket:
    def __init__(self, number, user, priority):
        self.number = number
        self.user = user
        self.priority = priority
        self.status = "Open"

    def close(self, note):
        self.status = "Closed"
        self.note = note

    def summary(self):
        return self.number + " [" + self.priority + "] " + self.user + ": " + self.status

t = Ticket("INC-1001", "dlee", "P2")
t.close("Reset password")
print(t.summary())
`;
    const a3 = a2 + C`queue = [Ticket("INC-1002", "mgarcia", "P1"), Ticket("INC-1003", "pkim", "P3"), Ticket("INC-1004", "jlee", "P1")]
queue[1].close("Printer driver reinstalled")
open_p1 = [x.number for x in queue if x.priority == "P1" and x.status == "Open"]
print(open_p1)
`;
    return { id: "py-a11", kind: "lesson", title: "Classes: modelling a ticket", minutes: 15, obj: "PCAP object-oriented programming",
      learn: `<p>A <strong>class</strong> is a blueprint for your own type of object. Each object made from it has its own data (<strong>attributes</strong>) and things it can do (<strong>methods</strong>).</p>
${ex('class Ticket:\n    def __init__(self, number, user):\n        self.number = number\n        self.user = user\n        self.status = "Open"\n\n    def close(self):\n        self.status = "Closed"\n\nt = Ticket("INC-1001", "dlee")\nt.close()\nprint(t.number, t.status)', "INC-1001 Closed")}
${tbl([["class Ticket:", "start the blueprint (class names use CapitalWords)"], ["__init__", "runs automatically when you make a new object; sets it up"], ["self", "the object itself. self.status means \"this ticket's status\""], ["Ticket(\"INC-1001\", \"dlee\")", "make a new object"], ["t.close()", "call a method on that object"]])}
<p>Almost every Python library you'll use (Azure SDK, requests, datetime) hands you objects like this.</p>`,
      starter: "",
      parts: [
        { task: "Write a class <code>Ticket</code> whose <code>__init__</code> takes <code>number, user, priority</code>, stores them, and sets <code>status</code> to <code>Open</code>. Make <code>t = Ticket(\"INC-1001\", \"dlee\", \"P2\")</code> and print its four attributes.", tests: C`x = Ticket("INC-9", "u", "P4")
assert (x.number, x.user, x.priority, x.status) == ("INC-9", "u", "P4", "Open"), "Store number, user, priority and status = 'Open'"`, hints: ["def __init__(self, number, user, priority):\n    self.number = number\n    ..."], answer: a1 },
        { task: "Add a method <code>close(self, note)</code> that sets status to <code>Closed</code> and stores the note, and <code>summary(self)</code> that returns <code>INC-1001 [P2] dlee: Closed</code>. Close <code>t</code> and print its summary.", tests: C`x = Ticket("INC-9", "u", "P4"); x.close("done")
assert x.status == "Closed" and x.note == "done", "close() should set status and note"
assert x.summary() == "INC-9 [P4] u: Closed", "summary() format: NUMBER [PRIORITY] USER: STATUS"`, hints: ["def close(self, note):\n    self.status = \"Closed\"\n    self.note = note"], answer: a2 },
        { task: "Make a <code>queue</code> of three tickets (INC-1002 mgarcia P1, INC-1003 pkim P3, INC-1004 jlee P1), close the second, and build <code>open_p1</code>: the numbers of open P1 tickets. Print it.", tests: C`assert open_p1 == ["INC-1002", "INC-1004"], "open_p1 should be ['INC-1002', 'INC-1004']"`, hints: ["[x.number for x in queue if x.priority == \"P1\" and x.status == \"Open\"]"], answer: a3 },
      ] };
  })();
  const capstoneIdx = course.units.findIndex((u) => u.items.some((i) => i.id === "py-30"));
  course.units.splice(capstoneIdx, 0, {
    title: "Unit 0: Patterns, collections and classes",
    items: [regex, collections, classes,
      { id: "py-ra", kind: "recap", title: "Recap: patterns, collections and classes", minutes: 4, obj: "Theory check for this unit", questions: [
        { q: "In a regex, \\d+ matches…", a: ["One or more digits", "Exactly one d", "Any character", "A decimal point"], c: 0, why: "\\d is a digit, + means one or more." },
        { q: "Why write patterns as r\"...\"?", a: ["So backslashes are kept as typed", "To make them run faster", "So they're case-insensitive", "It's required for findall"], c: 0, why: "Raw strings stop Python treating \\d as an escape." },
        { q: "set([1, 1, 2]) gives…", a: ["{1, 2}", "[1, 1, 2]", "{1, 1, 2}", "An error"], c: 0, why: "Sets drop duplicates." },
        { q: "What is self in a method?", a: ["The object the method was called on", "The class name", "A keyword for return", "The first argument you pass"], c: 0, why: "t.close() passes t as self." },
        { q: "When does __init__ run?", a: ["When you create a new object", "When the program ends", "When you print the object", "Never on its own"], c: 0, why: "Ticket(...) calls __init__." },
      ] },
      (() => {
        const p1 = C`import re
class Alert:
    def __init__(self, user, ip):
        self.user = user
        self.ip = ip
        self.internal = ip.startswith("10.")

log = open("auth.log").read()
alerts = [Alert(u, ip) for u, ip in re.findall(r"Failed password for (\w+) from ([\d.]+)", log)]
print(len(alerts))
`;
        const p2 = p1 + C`external_ips = sorted({a.ip for a in alerts if not a.internal})
print(external_ips)
`;
        const p3 = p2 + C`report = []
for ip in external_ips:
    users = sorted({a.user for a in alerts if a.ip == ip})
    report.append(ip + " tried: " + ", ".join(users))
print("\n".join(report))
`;
        return { id: "py-pa", kind: "project", title: "Project: Brute-force triage", minutes: 20, obj: "Uses re, sets and classes",
          brief: `<p><strong>SOC request:</strong> "Give me the outside IPs that failed SSH logins on web01, and which accounts each one tried." Turn the log into <code>Alert</code> objects, find the external IPs with a set, and write a short report.</p>`,
          files: { "auth.log": LOG },
          starter: "import re\n",
          parts: [
            { task: "Write class <code>Alert(user, ip)</code> that also sets <code>internal</code> = True when the IP starts with <code>10.</code>. Use <code>re.findall</code> on <code>auth.log</code> to build <code>alerts</code>, one per failed login. Print how many.", tests: C`assert len(alerts) == 3 and alerts[0].user == "root" and alerts[2].internal is True, "3 alerts; the jlee one (10.40.12.31) is internal"`, hints: ["[Alert(u, ip) for u, ip in re.findall(...)]"], answer: p1 },
            { task: "Make <code>external_ips</code>: the sorted unique IPs of alerts that are not internal. Print it.", tests: C`assert external_ips == ["198.51.100.7", "203.0.113.45"], "Two external IPs, sorted"`, hints: ["sorted({a.ip for a in alerts if not a.internal})"], answer: p2 },
            { task: "Build <code>report</code>: one line per external IP, <code>IP tried: user1, user2</code>, and print the lines.", tests: C`assert "203.0.113.45 tried: root" in __out__ and "198.51.100.7 tried: root" in __out__, "One line per IP with the users it tried"`, hints: ["\", \".join(users)"], answer: p3 },
          ] };
      })(),
    ],
  });
  course.units.forEach((u, i) => { u.title = u.title.replace(/^Unit \d+:/, "Unit " + (i + 1) + ":"); });
})(window.HTC);
