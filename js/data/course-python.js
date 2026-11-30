// Python course: from a first print() to small IT automation scripts.
// Each lesson: Learn (explanation + examples), then Practice (write code in the editor,
// run it in the terminal; tests check it). Projects combine several lessons.
// tests run after the learner's code in the same namespace. __out__ = printed output, __src__ = their code.
(function (HTC) {
  "use strict";
  const ex = (code, out) => `<div class="example">${code}${out ? "\n<span class=\"d\"># output:</span>\n<span class=\"g\">" + out + "</span>" : ""}</div>`;

  HTC.data.courses = HTC.data.courses || {};
  HTC.data.courses.python = {
    id: "python",
    title: "Python",
    sim: "python",
    units: [
      {
        title: "Unit 1: Your first programs",
        items: [
          {
            id: "py-01", kind: "lesson", title: "Hello, Python", minutes: 6,
            obj: "PCEP 1.1 · first programs",
            learn: `<p>A <strong>program</strong> is a list of instructions the computer follows from top to bottom. Python is popular in IT because it reads almost like English, and it's built into most Linux servers and Azure tools.</p>
<p>The first instruction everyone learns is <code>print()</code>. Whatever you put inside the brackets appears on the screen.</p>
${ex('print("Hello!")\nprint("Checking the servers...")', "Hello!\nChecking the servers...")}
<p>Text must be inside quotes. Text in quotes is called a <strong>string</strong>. Forget a quote or a bracket and Python shows a <code>SyntaxError</code>: that's normal, just fix the typo.</p>
<p>Lines starting with <code>#</code> are <strong>comments</strong>: notes for humans that Python ignores.</p>`,
            task: "Print exactly <code>Hello, IT world!</code>",
            starter: "# Write your first line of Python below, then press Run.\n",
            tests: 'assert "Hello, IT world!" in __out__, "Print exactly: Hello, IT world! (check the comma and the exclamation mark)"',
            hints: ["print( ) with your text inside.", "The text needs quotes: print(\"Hello, IT world!\")"],
            answer: 'print("Hello, IT world!")',
          },
          {
            id: "py-02", kind: "lesson", title: "Variables: giving things names", minutes: 8,
            obj: "PCEP 1.3 · variables",
            learn: `<p>A <strong>variable</strong> is a name that holds a value, like a labelled box. You create one with <code>=</code>.</p>
${ex('server = "web01"\ncpu = 87\nprint(server)\nprint(cpu)', "web01\n87")}
<ul><li>The name goes on the left, the value on the right.</li>
<li>Names use lowercase and underscores: <code>ticket_count</code>, not <code>Ticket Count</code>.</li>
<li>Text values need quotes. Numbers don't.</li>
<li>Printing a variable shows its value: <code>print(server)</code>, with no quotes around <code>server</code>.</li></ul>`,
            task: "Create a variable <code>technician</code> holding your first name (any text), and a variable <code>open_tickets</code> holding the number <code>3</code>. Print both.",
            starter: "# create your two variables here\n\n# then print them\n",
            tests: 'assert "technician" in globals(), "Create a variable named technician."\nassert isinstance(technician, str) and technician.strip(), "technician should be text in quotes, like \\"Sam\\"."\nassert "open_tickets" in globals(), "Create a variable named open_tickets."\nassert open_tickets == 3, "open_tickets should be the number 3 (no quotes)."\nassert technician in __out__ and "3" in __out__, "Print both variables."',
            hints: ["technician = \"Sam\" makes a text variable.", "open_tickets = 3, then print(technician) and print(open_tickets)."],
            answer: 'technician = "Sam"\nopen_tickets = 3\nprint(technician)\nprint(open_tickets)',
          },
          {
            id: "py-03", kind: "lesson", title: "Numbers and math", minutes: 8,
            obj: "PCEP 1.2 · operators",
            learn: `<p>Python is a calculator. <code>+</code> add, <code>-</code> subtract, <code>*</code> multiply, <code>/</code> divide.</p>
${ex('total_gb = 256\nused_gb = 200\nfree_gb = total_gb - used_gb\nprint(free_gb)\nprint(used_gb / total_gb * 100)', "56\n78.125")}
<ul><li>Whole numbers are <strong>integers</strong> (<code>56</code>). Numbers with a decimal point are <strong>floats</strong> (<code>78.125</code>).</li>
<li><code>//</code> divides and drops the remainder: <code>75 // 60</code> is <code>1</code>.</li>
<li><code>%</code> gives the remainder: <code>75 % 60</code> is <code>15</code>. Together they turn 75 minutes into 1 hour 15 minutes.</li>
<li><code>round(78.125, 1)</code> rounds to one decimal place: <code>78.1</code>.</li></ul>`,
            task: "A disk holds <code>total_gb = 256</code> and <code>used_gb = 230</code>. Make <code>free_gb</code> (the space left) and <code>percent_used</code> (used ÷ total × 100). Print both.",
            starter: "total_gb = 256\nused_gb = 230\n\n# work out free_gb and percent_used\n",
            tests: 'assert free_gb == 26, "free_gb should be total_gb - used_gb (26)."\nassert round(percent_used, 1) == 89.8, "percent_used should be used_gb / total_gb * 100 (about 89.8)."\nassert "26" in __out__, "Print free_gb."',
            hints: ["free_gb = total_gb - used_gb", "percent_used = used_gb / total_gb * 100"],
            answer: "total_gb = 256\nused_gb = 230\nfree_gb = total_gb - used_gb\npercent_used = used_gb / total_gb * 100\nprint(free_gb)\nprint(percent_used)",
          },
          {
            id: "py-04", kind: "lesson", title: "Putting values into text (f-strings)", minutes: 8,
            obj: "PCEP 1.4 · strings",
            learn: `<p>An <strong>f-string</strong> puts variables inside text. Put <code>f</code> before the opening quote and the variable name in curly braces <code>{ }</code>.</p>
${ex('host = "db01"\ncpu = 93\nprint(f"{host} CPU is at {cpu}%")', "db01 CPU is at 93%")}
<p>This is how scripts build readable alerts and reports. You can even do math inside the braces: <code>f"{free_gb * 1024} MB"</code>.</p>`,
            task: "Using <code>host</code> and <code>cpu</code>, print exactly <code>web01 CPU is at 93%</code> with an f-string.",
            starter: 'host = "web01"\ncpu = 93\n\n# print the alert with an f-string\n',
            tests: 'assert "web01 CPU is at 93%" in __out__, "Print exactly: web01 CPU is at 93%"\nassert "{" in __src__ and "f\\"" in __src__.replace("f\'", "f\\""), "Use an f-string: f\\"...{host}...\\""',
            hints: ["Start with print(f\"", "Inside: {host} CPU is at {cpu}%"],
            answer: 'host = "web01"\ncpu = 93\nprint(f"{host} CPU is at {cpu}%")',
          },
          {
            id: "py-r1", kind: "recap", title: "Recap: check what you learned", minutes: 3,
            obj: "Theory check for this unit",
            questions: [
              { q: "Which of these is a string?", a: ["\"web01\"", "web01", "42", "print"], c: 0, why: "Text in quotes is a string. web01 without quotes would be a variable name." },
              { q: "What is 75 // 60?", a: ["1", "1.25", "15", "60"], c: 0, why: "// divides and drops the remainder." },
              { q: "name = \"db01\"; print(f\"Host: {name}\") prints\u2026", a: ["Host: db01", "Host: {name}", "Host: name", "f\"Host: db01\""], c: 0, why: "An f-string swaps {name} for the variable's value." },
            ],
          },
          {
            id: "py-p1", kind: "project", title: "Project: Ticket time report", minutes: 10,
            obj: "Uses lessons 1 to 4",
            brief: `<p>Your help desk lead wants a quick summary printed for each closed ticket. The ticket details are already in variables. Print three lines, exactly like this:</p>
<div class="example">Ticket INC1042 for jlee
Issue: Printer offline
Time spent: 1 h 15 min</div>
<p>Work out the hours and minutes from <code>minutes_spent</code> with <code>//</code> and <code>%</code>, so the report stays right if the number changes.</p>`,
            starter: 'ticket_id = "INC1042"\nuser = "jlee"\nissue = "Printer offline"\nminutes_spent = 75\n\n# print the three report lines\n',
            tests: 'lines = [l.strip() for l in __out__.strip().splitlines()]\nassert len(lines) >= 3, "Print three lines."\nassert lines[0] == "Ticket INC1042 for jlee", "Line 1 should be: Ticket INC1042 for jlee"\nassert lines[1] == "Issue: Printer offline", "Line 2 should be: Issue: Printer offline"\nassert lines[2] == "Time spent: 1 h 15 min", "Line 3 should be: Time spent: 1 h 15 min"\nassert "//" in __src__ and "%" in __src__, "Work out hours with // and minutes with %."',
            hints: ["hours = minutes_spent // 60 and mins = minutes_spent % 60", "print(f\"Time spent: {hours} h {mins} min\")"],
            answer: 'ticket_id = "INC1042"\nuser = "jlee"\nissue = "Printer offline"\nminutes_spent = 75\n\nhours = minutes_spent // 60\nmins = minutes_spent % 60\nprint(f"Ticket {ticket_id} for {user}")\nprint(f"Issue: {issue}")\nprint(f"Time spent: {hours} h {mins} min")',
          },
        ],
      },
      {
        title: "Unit 2: Decisions, lists and loops",
        items: [
          {
            id: "py-05", kind: "lesson", title: "Making decisions with if", minutes: 10,
            obj: "PCEP 2.1 · conditions",
            learn: `<p><code>if</code> runs code only when something is true. <code>else</code> runs when it isn't.</p>
${ex('disk_free = 8\nif disk_free &lt; 10:\n    print("Low disk space")\nelse:\n    print("Disk OK")', "Low disk space")}
<ul><li>Comparisons: <code>&lt;</code> less than, <code>&gt;</code> greater than, <code>==</code> equal (two equals signs!), <code>!=</code> not equal.</li>
<li>The line ends with a colon <code>:</code>.</li>
<li>The code that belongs to the <code>if</code> is <strong>indented</strong> by 4 spaces. Python uses indentation instead of brackets, so it matters.</li>
<li><code>elif</code> ("else if") adds more checks in between.</li></ul>`,
            task: "If <code>cpu</code> is above <code>90</code>, print <code>ALERT</code>. Otherwise print <code>OK</code>. Use <code>if</code> and <code>else</code>.",
            starter: "cpu = 95\n\n# decide what to print\n",
            tests: 'assert "if" in __src__ and "else" in __src__, "Use both if and else."\nassert __out__.strip() == "ALERT", "With cpu = 95 the output should be just: ALERT"\nimport re as _re\n_o = []\nexec(_re.sub(r"cpu\\s*=\\s*95", "cpu = 40", __src__, count=1).replace("print(", "_o.append("), {"_o": _o})\nassert _o == ["OK"], "When cpu is 40, your code should print OK. Check your else."',
            hints: ["if cpu > 90:", "Indent print(\"ALERT\") under the if, then else: and an indented print(\"OK\")."],
            answer: 'cpu = 95\n\nif cpu > 90:\n    print("ALERT")\nelse:\n    print("OK")',
          },
          {
            id: "py-06", kind: "lesson", title: "Lists: many values in one place", minutes: 8,
            obj: "PCEP 3.1 · lists",
            learn: `<p>A <strong>list</strong> holds several values in order, inside square brackets.</p>
${ex('servers = ["web01", "db01"]\nprint(servers[0])\nservers.append("fs01")\nprint(len(servers))\nprint(servers)', "web01\n3\n['web01', 'db01', 'fs01']")}
<ul><li>Counting starts at <strong>0</strong>: <code>servers[0]</code> is the first item.</li>
<li><code>.append(x)</code> adds to the end. <code>len(list)</code> counts the items.</li>
<li><code>"db01" in servers</code> is <code>True</code> if it's in the list.</li></ul>`,
            task: "Add <code>\"bk01\"</code> to the end of <code>servers</code>, then print how many servers there are.",
            starter: 'servers = ["web01", "db01", "fs01"]\n\n# add bk01, then print the count\n',
            tests: 'assert servers == ["web01", "db01", "fs01", "bk01"], "servers should end with bk01: " + repr(servers)\nassert __out__.strip().splitlines()[-1].strip() == "4", "Print the count (4) with len()."',
            hints: ["servers.append(\"bk01\")", "print(len(servers))"],
            answer: 'servers = ["web01", "db01", "fs01"]\nservers.append("bk01")\nprint(len(servers))',
          },
          {
            id: "py-07", kind: "lesson", title: "Loops: do it for each one", minutes: 10,
            obj: "PCEP 2.2 · loops",
            learn: `<p>A <code>for</code> loop runs the same code once for each item in a list. This is where scripting saves hours: checking 3 servers or 3,000 is the same code.</p>
${ex('servers = ["web01", "db01"]\nfor name in servers:\n    print(f"Checking {name}")\nprint("Done")', "Checking web01\nChecking db01\nDone")}
<p><code>name</code> takes each value in turn. The indented lines repeat; the unindented <code>print("Done")</code> runs once at the end. <code>range(3)</code> gives 0, 1, 2 when you just need to repeat something.</p>`,
            task: "Loop over <code>servers</code> and print <code>ping web01</code>, <code>ping db01</code>, <code>ping fs01</code>, one per line.",
            starter: 'servers = ["web01", "db01", "fs01"]\n\n# loop here\n',
            tests: 'lines = [l.strip() for l in __out__.strip().splitlines()]\nassert lines == ["ping web01", "ping db01", "ping fs01"], "Expected three lines: ping web01, ping db01, ping fs01. Got: " + repr(lines)\nassert "for " in __src__, "Use a for loop."',
            hints: ["for name in servers:", "Inside the loop (indented): print(f\"ping {name}\")"],
            answer: 'servers = ["web01", "db01", "fs01"]\n\nfor name in servers:\n    print(f"ping {name}")',
          },
          {
            id: "py-08", kind: "lesson", title: "Functions: reusable tools", minutes: 10,
            obj: "PCEP 4.1 · functions · Network+ private addressing",
            learn: `<p>A <strong>function</strong> packages code under a name so you can reuse it. <code>def</code> starts it, the values it needs go in brackets (<strong>parameters</strong>), and <code>return</code> sends back an answer.</p>
${ex('def to_mb(gb):\n    return gb * 1024\n\nprint(to_mb(2))\nprint(to_mb(0.5))', "2048\n512.0")}
<p>Text has handy built-in functions too: <code>ip.startswith("10.")</code> is <code>True</code> if the text starts with <code>10.</code></p>
<p><code>or</code> combines two checks: true if either one is true. <code>and</code> needs both.</p>`,
            task: "Write <code>is_private(ip)</code> that returns <code>True</code> for addresses starting with <code>10.</code> or <code>192.168.</code>, and <code>False</code> otherwise.",
            starter: "def is_private(ip):\n    # return True or False\n    pass\n",
            tests: 'assert is_private("10.40.2.9") is True, "10.40.2.9 is private"\nassert is_private("192.168.1.5") is True, "192.168.1.5 is private"\nassert is_private("8.8.8.8") is False, "8.8.8.8 is public"\nassert is_private("100.10.1.1") is False, "100.10.1.1 is public: it starts with 10 but not with 10. (dot)"',
            hints: ["Use ip.startswith(\"10.\") and ip.startswith(\"192.168.\").", "return one or the other: return A or B"],
            answer: 'def is_private(ip):\n    return ip.startswith("10.") or ip.startswith("192.168.")',
          },
          {
            id: "py-09", kind: "lesson", title: "Dictionaries: look things up by name", minutes: 10,
            obj: "PCEP 3.3 · dictionaries",
            learn: `<p>A <strong>dictionary</strong> stores pairs: a <strong>key</strong> and its <strong>value</strong>, inside curly braces. It's how scripts store "this server has this much free space".</p>
${ex('free = {"web01": 42, "db01": 6}\nprint(free["db01"])\nfree["fs01"] = 3\nfor name, gb in free.items():\n    print(f"{name}: {gb} GB free")', "6\nweb01: 42 GB free\ndb01: 6 GB free\nfs01: 3 GB free")}
<p><code>.items()</code> gives you each key and value together in a loop. Azure, APIs and JSON files all use this same shape.</p>`,
            task: "Loop over <code>free</code> and print one line per server like <code>web01: 42 GB free</code>.",
            starter: 'free = {"web01": 42, "db01": 6, "fs01": 3}\n\n# print each server and its free space\n',
            tests: 'lines = [l.strip() for l in __out__.strip().splitlines()]\nassert lines == ["web01: 42 GB free", "db01: 6 GB free", "fs01: 3 GB free"], "Expected one line per server, like web01: 42 GB free. Got: " + repr(lines)',
            hints: ["for name, gb in free.items():", "print(f\"{name}: {gb} GB free\")"],
            answer: 'free = {"web01": 42, "db01": 6, "fs01": 3}\nfor name, gb in free.items():\n    print(f"{name}: {gb} GB free")',
          },
          {
            id: "py-r2", kind: "recap", title: "Recap: check what you learned", minutes: 3,
            obj: "Theory check for this unit",
            questions: [
              { q: "servers = [\"a\", \"b\", \"c\"]. What is servers[0]?", a: ["\"a\"", "\"b\"", "\"c\"", "3"], c: 0, why: "Counting starts at 0, so [0] is the first item." },
              { q: "What does == do?", a: ["Compares two values", "Stores a value in a variable", "Adds two numbers", "Ends an if statement"], c: 0, why: "= assigns, == compares." },
              { q: "free = {\"web01\": 42}. What is free[\"web01\"]?", a: ["42", "\"web01\"", "An error", "True"], c: 0, why: "A dictionary looks up the value stored under a key." },
            ],
          },
          {
            id: "py-p2", kind: "project", title: "Project: Low disk space alert", minutes: 15,
            obj: "Uses lessons 5 to 9 · cloud automation basics",
            brief: `<p>Every morning someone checks each server's free disk space by hand. Automate it.</p>
<ol><li>Write a function <code>low_disk(free, limit)</code>. <code>free</code> is a dictionary of server names and free GB. Return a <strong>list</strong> of the server names with less than <code>limit</code> GB free, in alphabetical order.</li>
<li>Call it on <code>free</code> with a limit of <code>10</code>, and for each server it returns print <code>ALERT: name has N GB free</code>.</li>
<li>If none are low, print <code>All servers OK</code>.</li></ol>
<p><code>sorted(my_list)</code> returns a list in alphabetical order.</p>`,
            starter: 'free = {"web01": 42, "db01": 6, "fs01": 3, "bk01": 120}\n\ndef low_disk(free, limit):\n    # return a sorted list of names with less than limit GB free\n    pass\n\n# use your function and print the alerts\n',
            tests: 'assert low_disk({"a": 1, "b": 50}, 10) == ["a"], "low_disk({\'a\': 1, \'b\': 50}, 10) should return [\'a\']"\nassert low_disk({"z": 2, "m": 5, "k": 90}, 10) == ["m", "z"], "Return the names sorted alphabetically."\nassert low_disk({"a": 50}, 10) == [], "Return an empty list when nothing is low."\nlines = [l.strip() for l in __out__.strip().splitlines()]\nassert lines == ["ALERT: db01 has 6 GB free", "ALERT: fs01 has 3 GB free"], "Expected two ALERT lines (db01 then fs01). Got: " + repr(lines)\nassert "All servers OK" in __src__, "Handle the case where nothing is low: print All servers OK."',
            hints: ["Inside the function: start with result = [], loop over free.items(), append names where gb < limit, return sorted(result).", "low = low_disk(free, 10); if low: loop and print alerts, else: print(\"All servers OK\")"],
            answer: 'free = {"web01": 42, "db01": 6, "fs01": 3, "bk01": 120}\n\ndef low_disk(free, limit):\n    result = []\n    for name, gb in free.items():\n        if gb < limit:\n            result.append(name)\n    return sorted(result)\n\nlow = low_disk(free, 10)\nif low:\n    for name in low:\n        print(f"ALERT: {name} has {free[name]} GB free")\nelse:\n    print("All servers OK")',
          },
        ],
      },
    ],
  };
})(window.HTC);
