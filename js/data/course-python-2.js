// Python course, units 3 to 8: text, files, errors, modules, data and two capstones.
// Most lessons have `parts`: small tasks done one at a time in the same main.py, each with its
// own tests. Each part's `answer` is the whole program so far, so "Show a solution" always runs.
// `files` are put in Python's working folder before every run (open("auth.log") works).
(function (HTC) {
  "use strict";
  const C = String.raw;
  const ex = (code, out) => `<div class="example">${code}${out ? "\n<span class=\"d\"># output:</span>\n<span class=\"g\">" + out + "</span>" : ""}</div>`;

  const AUTH_LOG = [
    "Nov 28 06:12:04 web01 sshd[2211]: Accepted publickey for student from 10.40.12.8 port 51122",
    "Nov 28 06:40:17 web01 sshd[2290]: Failed password for root from 203.0.113.45 port 40122",
    "Nov 28 06:40:19 web01 sshd[2290]: Failed password for root from 203.0.113.45 port 40122",
    "Nov 28 06:40:22 web01 sshd[2291]: Failed password for admin from 203.0.113.45 port 40131",
    "Nov 28 06:40:25 web01 sshd[2291]: Failed password for root from 203.0.113.45 port 40131",
    "Nov 28 07:02:51 web01 sudo: student : TTY=pts/0 ; PWD=/home/student ; USER=root ; COMMAND=/usr/bin/apt update",
    "Nov 28 07:15:09 web01 sshd[2402]: Failed password for root from 198.51.100.7 port 55300",
    "Nov 28 07:15:12 web01 sshd[2402]: Failed password for root from 198.51.100.7 port 55300",
    "Nov 28 08:01:44 web01 sshd[2510]: Accepted password for jlee from 10.40.12.31 port 50210",
    "Nov 28 08:30:02 web01 sshd[2588]: Failed password for jlee from 10.40.12.31 port 50388",
  ].join("\n") + "\n";
  const SERVERS_CSV = "name,os,role,free_gb\nweb01,Ubuntu 24.04,web,42\ndb01,Ubuntu 24.04,database,6\nfs01,Ubuntu 22.04,files,3\nbk01,Ubuntu 22.04,backup,120\n";
  const INVENTORY = JSON.stringify({ checked: "2026-11-29", devices: [
    { asset: "LT-1001", user: "jlee", os: "Windows 11", patched: "2026-11-20", encrypted: true },
    { asset: "LT-1002", user: "mgarcia", os: "Windows 11", patched: "2026-09-02", encrypted: true },
    { asset: "LT-1003", user: "smorgan", os: "Windows 10", patched: "2026-10-01", encrypted: false },
    { asset: "DT-2001", user: "frontdesk", os: "Windows 11", patched: "2026-11-25", encrypted: false },
    { asset: "LT-1004", user: "alopez", os: "macOS 15", patched: "2026-11-27", encrypted: true },
  ] }, null, 2) + "\n";

  const units = [
    // ------------------------------------------------------------------ Unit 3
    {
      title: "Unit 3: Strings and text",
      items: [
        (() => {
          const a1 = C`name = "  WEB01  "
clean = name.strip().lower()
print(clean)
`;
          const a2 = a1 + C`is_web = clean.startswith("web")
print(is_web)
`;
          const a3 = a2 + C`fqdn = clean + ".corp.local"
print(fqdn.replace(".local", ".com"))
`;
          return {
            id: "py-10", kind: "lesson", title: "Cleaning up text", minutes: 10,
            obj: "PCEP 2.4 string methods",
            learn: `<p>Text from users, files and other systems is messy: extra spaces, odd capitals. Strings come with <strong>methods</strong>, built-in tools you call with a dot:</p>
${ex('name = "  WEB01  "\nprint(name.strip())      # removes spaces at both ends\nprint(name.lower())      # all lowercase\nprint(name.strip().lower())', "WEB01\n  web01  \nweb01")}
<p>You can chain methods: each one returns a new string, and the next works on that.</p>
<table><tr><td><code>.upper()</code> / <code>.lower()</code></td><td>change case</td></tr><tr><td><code>.strip()</code></td><td>trim spaces and newlines</td></tr><tr><td><code>.replace(old, new)</code></td><td>swap text</td></tr><tr><td><code>.startswith(x)</code> / <code>.endswith(x)</code></td><td>True or False</td></tr></table>
<p>Strings never change in place. <code>name.lower()</code> gives you a new string; <code>name</code> is still the same unless you assign it again.</p>`,
            starter: 'name = "  WEB01  "\n\n',
            parts: [
              { task: "Make a variable <code>clean</code> that is <code>name</code> with the spaces removed and in lowercase, and print it.", tests: C`assert clean == "web01", "clean should be 'web01', got " + repr(clean)
assert "web01" in __out__, "Print clean."`, hints: ["Chain two methods: name.strip().lower()"], answer: a1 },
              { task: "Make <code>is_web</code>: <code>True</code> if <code>clean</code> starts with <code>web</code>. Print it.", tests: C`assert is_web is True, "is_web should be True"
assert "startswith" in __src__, "Use .startswith()"`, hints: ["clean.startswith(\"web\") gives True or False."], answer: a2 },
              { task: "Make <code>fqdn</code> = <code>clean</code> + <code>.corp.local</code>. Then print it with <code>.local</code> replaced by <code>.com</code>.", tests: C`assert fqdn == "web01.corp.local", "fqdn should be web01.corp.local, got " + repr(fqdn)
assert "web01.corp.com" in __out__, "Print fqdn.replace('.local', '.com')"`, hints: ["+ joins strings: clean + \".corp.local\"", "print(fqdn.replace(\".local\", \".com\"))"], answer: a3 },
            ],
          };
        })(),
        (() => {
          const a1 = C`ticket = "INC-004410"
kind = ticket[:3]
number = int(ticket[4:])
print(kind, number)
`;
          const a2 = a1 + C`mac = "00:0C:29:4A:1B:2C"
last = mac[-5:]
print(last)
`;
          const a3 = a2 + C`password = "Summer2026"
if len(password) < 12:
    print("Too short")
`;
          return {
            id: "py-11", kind: "lesson", title: "Slicing and length", minutes: 10,
            obj: "PCEP 2.4 indexing and slicing",
            learn: `<p>Each character in a string has a position number, an <strong>index</strong>, starting at 0. Negative numbers count from the end.</p>
${ex('ticket = "INC-004410"\nprint(ticket[0])     # first character\nprint(ticket[-1])    # last character\nprint(ticket[:3])    # from the start up to (not including) 3\nprint(ticket[4:])    # from 4 to the end', "I\n0\nINC\n004410")}
<p>A <strong>slice</strong> <code>[start:end]</code> takes a piece. Leave a side empty to mean "from the beginning" or "to the end". <code>len(x)</code> gives the length.</p>
<p><code>int("004410")</code> turns text into the number 4410 (the leading zeros go).</p>`,
            starter: 'ticket = "INC-004410"\n\n',
            parts: [
              { task: "Set <code>kind</code> to the first 3 characters of <code>ticket</code> and <code>number</code> to the part after the dash as a whole number. Print both.", tests: C`assert kind == "INC", "kind should be 'INC'"
assert number == 4410 and isinstance(number, int), "number should be the int 4410"
assert "INC 4410" in __out__, "print(kind, number)"`, hints: ["ticket[:3] and ticket[4:]", "Wrap the second slice in int( )."], answer: a1 },
              { task: "Add <code>mac = \"00:0C:29:4A:1B:2C\"</code> and set <code>last</code> to its last 5 characters. Print it.", tests: C`assert last == "1B:2C", "last should be '1B:2C', got " + repr(last)
assert "[-5:]" in __src__.replace(" ", ""), "Use a negative slice."`, hints: ["mac[-5:] starts 5 from the end."], answer: a2 },
              { task: "Add <code>password = \"Summer2026\"</code>. If it's shorter than 12 characters, print <code>Too short</code>.", tests: C`assert "len(" in __src__, "Use len()"
assert "Too short" in __out__, "Summer2026 has 10 characters, so print Too short."`, hints: ["if len(password) < 12:"], answer: a3 },
            ],
          };
        })(),
        (() => {
          const a1 = C`line = "Nov 28 06:40:17 web01 sshd[2290]: Failed password for root from 203.0.113.45 port 40122"
words = line.split()
user = words[8]
ip = words[10]
print(user, ip)
`;
          const a2 = a1 + C`row = "web01,Ubuntu 24.04,web,42"
parts = row.split(",")
print(parts[1])
`;
          const a3 = a2 + C`print(" | ".join(parts))
`;
          return {
            id: "py-12", kind: "lesson", title: "Splitting and joining", minutes: 10,
            obj: "PCEP 2.4 split and join · log parsing",
            learn: `<p><code>.split()</code> breaks a string into a <strong>list</strong> of words. With no argument it splits on any spaces; give it a character to split on that instead.</p>
${ex('line = "Failed password for root from 203.0.113.45"\nwords = line.split()\nprint(words)\nprint(words[5])\nprint("a,b,c".split(","))', "['Failed', 'password', 'for', 'root', 'from', '203.0.113.45']\n203.0.113.45\n['a', 'b', 'c']")}
<p>This is how you pull fields out of log lines: split, then pick the position you want. It's the Python version of <code>awk '{print $N}'</code> (but Python counts from 0).</p>
<p><code>.join()</code> goes the other way: <code>", ".join(["a", "b"])</code> gives <code>a, b</code>. The string you call it on goes between the items.</p>`,
            starter: 'line = "Nov 28 06:40:17 web01 sshd[2290]: Failed password for root from 203.0.113.45 port 40122"\n\n',
            parts: [
              { task: "Split <code>line</code> into <code>words</code>. Set <code>user</code> to the username (<code>root</code>) and <code>ip</code> to the IP address. Print both.", tests: C`assert user == "root", "user should be 'root', got " + repr(user)
assert ip == "203.0.113.45", "ip should be '203.0.113.45', got " + repr(ip)`, hints: ["Count from 0: Nov is 0, 28 is 1, the time is 2…", "user is words[8], ip is words[10]."], answer: a1 },
              { task: "Add <code>row = \"web01,Ubuntu 24.04,web,42\"</code>. Split it on commas into <code>parts</code> and print the operating system.", tests: C`assert parts == ["web01", "Ubuntu 24.04", "web", "42"], "parts should be the 4 comma-separated values"
assert "Ubuntu 24.04" in __out__, "Print parts[1]"`, hints: ["row.split(\",\")", "Splitting on commas keeps the space inside Ubuntu 24.04."], answer: a2 },
              { task: "Print <code>parts</code> joined with <code> | </code> between them.", tests: C`assert "web01 | Ubuntu 24.04 | web | 42" in __out__, "Expected: web01 | Ubuntu 24.04 | web | 42"`, hints: ["\" | \".join(parts)"], answer: a3 },
            ],
          };
        })(),
        (() => {
          const a1 = C`name = "db01"
cpu = 91
print(f"{name} is at {cpu}% CPU")
`;
          const a2 = a1 + C`used = 37.25
total = 40
pct = used / total * 100
print(f"Disk: {pct:.1f}% used")
`;
          const a3 = a2 + C`free = {"web01": 42, "db01": 6, "bk01": 120}
for server, gb in free.items():
    print(f"{server:<8}{gb:>5} GB")
`;
          return {
            id: "py-13", kind: "lesson", title: "Formatting output with f-strings", minutes: 10,
            obj: "PCEP 2.4 formatting",
            learn: `<p>An <strong>f-string</strong> has an <code>f</code> before the quote and drops values into <code>{ }</code>:</p>
${ex('name = "db01"\ncpu = 91\nprint(f"{name} is at {cpu}% CPU")', "db01 is at 91% CPU")}
<p>Add a format after a colon inside the braces:</p>
<table><tr><td><code>{pct:.1f}</code></td><td>1 decimal place: <code>93.1</code></td></tr><tr><td><code>{name:&lt;8}</code></td><td>left-aligned in 8 spaces</td></tr><tr><td><code>{gb:&gt;5}</code></td><td>right-aligned in 5 spaces</td></tr></table>
${ex('print(f"{\'web01\':<8}{42:>5} GB")\nprint(f"{\'bk01\':<8}{120:>5} GB")', "web01      42 GB\nbk01      120 GB")}
<p>Aligned columns make reports easy to scan, which matters when your report goes to a manager at 7 a.m.</p>`,
            starter: 'name = "db01"\ncpu = 91\n\n',
            parts: [
              { task: "Print <code>db01 is at 91% CPU</code> using an f-string with <code>name</code> and <code>cpu</code>.", tests: C`assert "db01 is at 91% CPU" in __out__, "Expected: db01 is at 91% CPU"
assert 'f"' in __src__ or "f'" in __src__, "Use an f-string"`, hints: ["print(f\"{name} is at {cpu}% CPU\")"], answer: a1 },
              { task: "Add <code>used = 37.25</code> and <code>total = 40</code>. Work out the percent used and print <code>Disk: 93.1% used</code> (1 decimal place).", tests: C`assert "Disk: 93.1% used" in __out__, "Expected: Disk: 93.1% used"
assert ":.1f" in __src__, "Use the :.1f format"`, hints: ["pct = used / total * 100", "f\"Disk: {pct:.1f}% used\""], answer: a2 },
              { task: "Add the dictionary <code>free = {\"web01\": 42, \"db01\": 6, \"bk01\": 120}</code> and print a table: name left-aligned in 8, GB right-aligned in 5, then <code> GB</code>.", tests: C`lines = __out__.splitlines()
assert "web01      42 GB" in lines, "Row should be exactly: 'web01      42 GB'"
assert "bk01      120 GB" in lines, "Row should be exactly: 'bk01      120 GB'"`, hints: ["for server, gb in free.items():", "f\"{server:<8}{gb:>5} GB\""], answer: a3 },
            ],
          };
        })(),
        {
          id: "py-r3", kind: "recap", title: "Recap: strings and text", minutes: 4,
          obj: "Theory check for this unit",
          questions: [
            { q: 'What is "  Hi ".strip().upper()?', a: ['"HI"', '"  HI "', '"hi"', '"Hi"'], c: 0, why: "strip removes the spaces, then upper capitalizes." },
            { q: 'ticket = "REQ-123". What is ticket[:3]?', a: ['"REQ"', '"REQ-"', '"123"', '"Q"'], c: 0, why: "[:3] = characters 0, 1 and 2." },
            { q: '"a b c".split() gives…', a: ["['a', 'b', 'c']", '"abc"', "('a', 'b', 'c')", "['a b c']"], c: 0, why: "split() returns a list of the words." },
            { q: 'f"{3.14159:.2f}" gives…', a: ['"3.14"', '"3.1"', '"3.14159"', '"3"'], c: 0, why: ".2f = 2 decimal places." },
            { q: 'After name = "WEB"; name.lower(), what is name?', a: ['"WEB"', '"web"', "None", "An error"], c: 0, why: "Strings don't change in place. You'd need name = name.lower()." },
          ],
        },
        (() => {
          const a1 = C`def make_username(full_name):
    words = full_name.strip().lower().split()
    return words[0][0] + words[-1]

print(make_username("Maria Garcia"))
`;
          const a2 = a1 + C`
hires = ["Maria Garcia", "James Lee", "Ana Maria Lopez"]
for person in hires:
    print(f"{person} -> {make_username(person)}")
`;
          const a3 = C`def make_username(full_name):
    words = full_name.strip().lower().split()
    return words[0][0] + words[-1]

def unique_username(full_name, taken):
    base = make_username(full_name)
    name = base
    n = 2
    while name in taken:
        name = base + str(n)
        n += 1
    return name

taken = ["jlee", "smorgan"]
hires = ["Maria Garcia", "James Lee", "Ana Maria Lopez"]
for person in hires:
    user = unique_username(person, taken)
    taken.append(user)
    print(f"{person} -> {user}")
`;
          return {
            id: "py-p3", kind: "project", title: "Project: Username generator", minutes: 15,
            obj: "Uses lessons 10 to 13 · identity and access basics",
            brief: `<p>HR sends new hires as full names. Your company's rule: username = first letter of the first name + the last name, all lowercase (<em>Maria Garcia</em> → <code>mgarcia</code>). Middle names are ignored. If a username is taken, add 2, then 3, and so on.</p>`,
            starter: "def make_username(full_name):\n    # first letter of the first name + last name, lowercase\n    pass\n\n",
            parts: [
              { task: "Finish <code>make_username(full_name)</code>. It should also ignore extra spaces and middle names: <code>\"  Ana Maria Lopez \"</code> → <code>alopez</code>.", tests: C`assert make_username("Maria Garcia") == "mgarcia", "make_username('Maria Garcia') should be 'mgarcia'"
assert make_username("JAMES LEE") == "jlee", "Make it lowercase."
assert make_username("  Ana Maria Lopez ") == "alopez", "Ignore extra spaces and middle names: should be 'alopez'"`, hints: ["Clean, lowercase and split: full_name.strip().lower().split()", "First letter of the first word is words[0][0]. The last name is words[-1]."], answer: a1 },
              { task: "Loop over <code>hires = [\"Maria Garcia\", \"James Lee\", \"Ana Maria Lopez\"]</code> and print each as <code>Maria Garcia -> mgarcia</code>.", tests: C`lines = [l.strip() for l in __out__.splitlines()]
assert "Maria Garcia -> mgarcia" in lines, "Expected the line: Maria Garcia -> mgarcia"
assert "Ana Maria Lopez -> alopez" in lines, "Expected the line: Ana Maria Lopez -> alopez"`, hints: ["for person in hires:", "print(f\"{person} -> {make_username(person)}\")"], answer: a2 },
              { task: "<code>jlee</code> is already taken. Write <code>unique_username(full_name, taken)</code> that adds 2, 3… until the name is free. Use it in your loop with <code>taken = [\"jlee\", \"smorgan\"]</code>, and add each new name to <code>taken</code>.", tests: C`assert unique_username("James Lee", ["jlee"]) == "jlee2", "James Lee with jlee taken should be jlee2"
assert unique_username("James Lee", ["jlee", "jlee2"]) == "jlee3", "With jlee and jlee2 taken: jlee3"
assert unique_username("Maria Garcia", []) == "mgarcia", "If it's free, keep it: mgarcia"
assert "James Lee -> jlee2" in __out__, "Your loop should print James Lee -> jlee2"`, hints: ["Start with name = base. While name in taken, try base + str(n) and add 1 to n.", "A while loop repeats as long as its condition is True."], answer: a3 },
            ],
          };
        })(),
      ],
    },
    // ------------------------------------------------------------------ Unit 4
    {
      title: "Unit 4: Files and CSV",
      items: [
        (() => {
          const a1 = C`with open("servers.txt") as f:
    text = f.read()
print(text)
`;
          const a2 = a1 + C`servers = text.splitlines()
print(len(servers))
`;
          const a3 = a2 + C`for name in servers:
    print("Checking", name)
`;
          return {
            id: "py-14", kind: "lesson", title: "Reading a file", minutes: 9,
            obj: "PCEP 4.x file I/O · automation basics",
            learn: `<p>Scripts usually read their input from files: lists of servers, logs, exports. <code>open()</code> opens a file and <code>with</code> makes sure it's closed again when you're done, even if something goes wrong.</p>
${ex('with open("servers.txt") as f:\n    text = f.read()\nprint(text)', "web01\ndb01\nfs01\nbk01")}
<p><code>.read()</code> gives the whole file as one string. <code>.splitlines()</code> turns it into a list, one item per line, without the newline characters.</p>
<p>The file tab <strong>servers.txt</strong> above the editor shows what's in it. You can also type <code>ls</code> and <code>cat servers.txt</code> in the terminal.</p>`,
            files: { "servers.txt": "web01\ndb01\nfs01\nbk01\n" },
            starter: "# servers.txt is in the same folder as main.py\n\n",
            parts: [
              { task: "Open <code>servers.txt</code> with <code>with</code>, read it into <code>text</code>, and print it.", tests: C`assert "with open(" in __src__.replace("  ", " "), "Use: with open(...) as f:"
assert "fs01" in text, "text should hold the file's contents"`, hints: ["with open(\"servers.txt\") as f:", "Inside it: text = f.read()"], answer: a1 },
              { task: "Turn <code>text</code> into a list called <code>servers</code> (one name per item) and print how many there are.", tests: C`assert servers == ["web01", "db01", "fs01", "bk01"], "servers should be the 4 names, got " + repr(servers)
assert "4" in __out__.split(), "Print len(servers)"`, hints: ["text.splitlines()", "print(len(servers))"], answer: a2 },
              { task: "Loop over <code>servers</code> and print <code>Checking</code> and the name for each.", tests: C`lines = [l.strip() for l in __out__.splitlines()]
assert "Checking web01" in lines and "Checking bk01" in lines, "Print Checking NAME for every server"`, hints: ["for name in servers:", "print(\"Checking\", name)"], answer: a3 },
            ],
          };
        })(),
        (() => {
          const a1 = C`with open("report.txt", "w") as f:
    f.write("Daily report\n")
`;
          const a2 = a1 + C`with open("report.txt", "a") as f:
    f.write("web01 OK\n")
`;
          const a3 = a2 + C`problems = ["db01 low disk", "fs01 low disk"]
with open("report.txt", "a") as f:
    for p in problems:
        f.write(p + "\n")
print(open("report.txt").read())
`;
          return {
            id: "py-15", kind: "lesson", title: "Writing files", minutes: 9,
            obj: "PCEP 4.x file I/O",
            learn: `<p>Open a file with a <strong>mode</strong> to write to it:</p>
<table><tr><td><code>"r"</code></td><td>read (the default)</td></tr><tr><td><code>"w"</code></td><td>write: creates the file, or <strong>erases</strong> it if it exists</td></tr><tr><td><code>"a"</code></td><td>append: adds to the end</td></tr></table>
${ex('with open("report.txt", "w") as f:\n    f.write("Daily report\\n")\nwith open("report.txt", "a") as f:\n    f.write("web01 OK\\n")')}
<p><code>.write()</code> doesn't add a line break for you: put <code>\\n</code> at the end of each line. Same idea as <code>&gt;</code> and <code>&gt;&gt;</code> in Linux.</p>
<p>After you press Run, type <code>cat report.txt</code> in the terminal to see the file your code made.</p>`,
            starter: "",
            parts: [
              { task: "Create <code>report.txt</code> containing the line <code>Daily report</code>.", tests: C`assert open("report.txt").read() == "Daily report\n", "report.txt should contain exactly 'Daily report' and a newline. Got: " + repr(open("report.txt").read())`, hints: ["Open with \"w\".", "f.write(\"Daily report\\n\")"], answer: a1 },
              { task: "Now append the line <code>web01 OK</code> without erasing the first line.", tests: C`assert open("report.txt").read().splitlines() == ["Daily report", "web01 OK"], "The file should have 2 lines: Daily report, then web01 OK. Got: " + repr(open("report.txt").read())`, hints: ["Open it again with \"a\" (append)."], answer: a2 },
              { task: "Append every item in <code>problems = [\"db01 low disk\", \"fs01 low disk\"]</code> as its own line, then print the whole file.", tests: C`lines = open("report.txt").read().splitlines()
assert lines == ["Daily report", "web01 OK", "db01 low disk", "fs01 low disk"], "Expected 4 lines in report.txt, got " + repr(lines)
assert "fs01 low disk" in __out__, "Print the file at the end."`, hints: ["Loop inside the with block: for p in problems: f.write(p + \"\\n\")"], answer: a3 },
            ],
          };
        })(),
        (() => {
          const a1 = C`import csv

with open("servers.csv") as f:
    rows = list(csv.DictReader(f))
print(len(rows))
`;
          const a2 = a1 + C`for row in rows:
    print(row["name"], row["role"])
`;
          const a3 = a2 + C`total = 0
for row in rows:
    total += int(row["free_gb"])
print(f"Total free: {total} GB")
`;
          return {
            id: "py-16", kind: "lesson", title: "CSV files", minutes: 10,
            obj: "PCEP 4.x · data from exports (Azure portal, Excel, AD)",
            learn: `<p><strong>CSV</strong> (comma-separated values) is the most common export format in IT: the Azure portal, Excel, Active Directory and most ticketing systems all export it. The first line is usually the column names.</p>
${ex("name,os,role,free_gb\nweb01,Ubuntu 24.04,web,42")}
<p>Python's <code>csv</code> module reads it for you. <code>csv.DictReader</code> turns each row into a dictionary keyed by the column names:</p>
${ex('import csv\nwith open("servers.csv") as f:\n    rows = list(csv.DictReader(f))\nprint(rows[0]["name"], rows[0]["free_gb"])', "web01 42")}
<p>Everything from a CSV is text: <code>"42"</code>, not <code>42</code>. Use <code>int()</code> before doing maths.</p>
<p><code>import</code> loads a <strong>module</strong>, a toolbox that comes with Python. Put imports at the top.</p>`,
            files: { "servers.csv": SERVERS_CSV },
            starter: "import csv\n\n",
            parts: [
              { task: "Read <code>servers.csv</code> into a list of dictionaries called <code>rows</code> and print how many rows there are.", tests: C`assert len(rows) == 4, "rows should have 4 servers, got " + str(len(rows))
assert rows[0]["name"] == "web01", "Use csv.DictReader so each row is a dictionary"`, hints: ["with open(\"servers.csv\") as f:", "rows = list(csv.DictReader(f))"], answer: a1 },
              { task: "Print each server's name and role, like <code>web01 web</code>.", tests: C`lines = [l.strip() for l in __out__.splitlines()]
assert "web01 web" in lines and "db01 database" in lines, "Print name and role for each row"`, hints: ["for row in rows: print(row[\"name\"], row[\"role\"])"], answer: a2 },
              { task: "Add up <code>free_gb</code> across all servers and print <code>Total free: 171 GB</code>.", tests: C`assert total == 171, "total should be 171, got " + repr(total)
assert "Total free: 171 GB" in __out__, "Print: Total free: 171 GB"`, hints: ["Start with total = 0.", "total += int(row[\"free_gb\"]) (it's text until you convert it)."], answer: a3 },
            ],
          };
        })(),
        (() => {
          const a1 = C`with open("auth.log") as f:
    lines = f.read().splitlines()

failed = 0
for line in lines:
    if "Failed" in line:
        failed += 1
print(failed)
`;
          const a2 = a1 + C`ips = []
for line in lines:
    if "Failed" in line:
        ips.append(line.split()[10])
print(ips)
`;
          const a3 = a2 + C`unique = sorted(set(ips))
print(unique)
`;
          return {
            id: "py-17", kind: "lesson", title: "Searching a log file", minutes: 10,
            obj: "CySA+ log analysis · Security+ 4.9",
            learn: `<p>Remember the brute-force alert from the Linux course? Here's the same investigation in Python, which scales to logs with millions of lines and lets you build reports.</p>
${ex('count = 0\nfor line in lines:\n    if "Failed" in line:\n        count += 1')}
<p><code>"Failed" in line</code> is True if the text appears anywhere in the line. Combine it with <code>split()</code> from lesson 12 to pull out the IP address.</p>
<h3>Unique values with set</h3>
<p>A <strong>set</strong> keeps one copy of each value. <code>set(["a", "b", "a"])</code> is <code>{"a", "b"}</code>. Wrap it in <code>sorted()</code> to get a tidy list back.</p>`,
            files: { "auth.log": AUTH_LOG },
            starter: 'with open("auth.log") as f:\n    lines = f.read().splitlines()\n\n',
            parts: [
              { task: "Count the lines containing <code>Failed</code> into <code>failed</code> and print it.", tests: C`assert failed == 7, "There are 7 Failed lines, got " + repr(failed)`, hints: ["failed = 0, then a for loop with an if inside.", "failed += 1 adds one."], answer: a1 },
              { task: "Build a list <code>ips</code> with the IP address from every Failed line (in order) and print it.", tests: C`assert len(ips) == 7, "ips should have 7 items (one per Failed line)"
assert ips.count("203.0.113.45") == 4, "203.0.113.45 should appear 4 times"
assert ips[-1] == "10.40.12.31", "The last failed login came from 10.40.12.31"`, hints: ["The IP is word 10 of each line: line.split()[10]", "ips.append(...) adds to the list."], answer: a2 },
              { task: "Make <code>unique</code>: the distinct IPs, sorted. Print it.", tests: C`assert unique == ["10.40.12.31", "198.51.100.7", "203.0.113.45"], "unique should be the 3 different IPs, sorted. Got " + repr(unique)`, hints: ["sorted(set(ips))"], answer: a3 },
            ],
          };
        })(),
        {
          id: "py-r4", kind: "recap", title: "Recap: files and CSV", minutes: 4,
          obj: "Theory check for this unit",
          questions: [
            { q: 'What does open("log.txt", "w") do if log.txt already exists?', a: ["Erases it and starts empty", "Adds to the end", "Raises an error", "Opens it read-only"], c: 0, why: '"w" truncates. Use "a" to append.' },
            { q: "Why use with open(...) as f:?", a: ["The file is closed automatically", "It's faster", "It reads the file twice", "It's required for CSV"], c: 0, why: "with closes the file at the end of the block, even after an error." },
            { q: 'row["free_gb"] from csv.DictReader is "42". What is row["free_gb"] + 1?', a: ["A TypeError", "43", '"421"', "42"], c: 0, why: "CSV values are text. Convert with int() first." },
            { q: "set([1, 2, 2, 3]) gives…", a: ["{1, 2, 3}", "[1, 2, 2, 3]", "3", "{2}"], c: 0, why: "Sets keep one copy of each value." },
          ],
        },
        (() => {
          const a1 = C`def count_failed(path):
    counts = {}
    with open(path) as f:
        for line in f:
            if "Failed" in line:
                ip = line.split()[10]
                counts[ip] = counts.get(ip, 0) + 1
    return counts

counts = count_failed("auth.log")
print(counts)
`;
          const a2 = a1 + C`
for ip in sorted(counts, key=counts.get, reverse=True):
    print(f"{ip}: {counts[ip]}")
`;
          const a3 = a1 + C`
with open("failed_report.txt", "w") as out:
    out.write("Failed logins by IP\n")
    for ip in sorted(counts, key=counts.get, reverse=True):
        line = f"{ip}: {counts[ip]}"
        print(line)
        out.write(line + "\n")
`;
          const a4 = a1 + C`
with open("failed_report.txt", "w") as out:
    out.write("Failed logins by IP\n")
    for ip in sorted(counts, key=counts.get, reverse=True):
        line = f"{ip}: {counts[ip]}"
        print(line)
        out.write(line + "\n")
    for ip in sorted(counts):
        if counts[ip] >= 3:
            out.write(f"BLOCK {ip}\n")
            print(f"BLOCK {ip}")
`;
          return {
            id: "py-p4", kind: "project", title: "Project: Failed-login report", minutes: 18,
            obj: "Uses lessons 14 to 17 · CySA+ log analysis · Security+ 4.9",
            brief: `<p>Security Operations wants a daily report from <code>auth.log</code>: how many failed logins came from each IP, worst first, saved to <code>failed_report.txt</code>, with a <code>BLOCK</code> line for any IP with 3 or more failures so the network team can add it to the firewall.</p>
<p>New trick: <code>counts.get(ip, 0)</code> returns the count, or 0 if the IP isn't in the dictionary yet. And <code>sorted(counts, key=counts.get, reverse=True)</code> sorts the keys by their value, biggest first.</p>`,
            files: { "auth.log": AUTH_LOG },
            starter: "def count_failed(path):\n    # return a dictionary: IP address -> number of failed logins\n    counts = {}\n    return counts\n\n",
            parts: [
              { task: "Finish <code>count_failed(path)</code> so it returns a dictionary of IP → number of failed logins. Store the result for <code>auth.log</code> in <code>counts</code>.", tests: C`r = count_failed("auth.log")
assert r.get("203.0.113.45") == 4, "203.0.113.45 should have 4. Got " + repr(r)
assert r.get("198.51.100.7") == 2 and r.get("10.40.12.31") == 1, "Expected 198.51.100.7: 2 and 10.40.12.31: 1. Got " + repr(r)
assert len(r) == 3, "Only Failed lines count: there are 3 IPs. Got " + repr(r)`, hints: ["Loop over the file's lines; skip lines without Failed.", "counts[ip] = counts.get(ip, 0) + 1"], answer: a1 },
              { task: "Print one line per IP, worst first: <code>203.0.113.45: 4</code>.", tests: C`lines = [l.strip() for l in __out__.splitlines() if ": " in l and not l.startswith("{")]
assert lines[:3] == ["203.0.113.45: 4", "198.51.100.7: 2", "10.40.12.31: 1"], "Expected the 3 lines worst first. Got " + repr(lines)`, hints: ["for ip in sorted(counts, key=counts.get, reverse=True):", "print(f\"{ip}: {counts[ip]}\")"], answer: a2 },
              { task: "Also write the report to <code>failed_report.txt</code>, starting with the header line <code>Failed logins by IP</code>.", tests: C`lines = open("failed_report.txt").read().splitlines()
assert lines[0] == "Failed logins by IP", "First line should be the header. Got " + repr(lines[:1])
assert lines[1:4] == ["203.0.113.45: 4", "198.51.100.7: 2", "10.40.12.31: 1"], "Then the 3 IP lines, worst first. Got " + repr(lines)`, hints: ["Open the report with \"w\" before the loop and write the header.", "Inside the loop, write each line plus \"\\n\"."], answer: a3 },
              { task: "Add a <code>BLOCK 203.0.113.45</code> line to the report (and print it) for every IP with 3 or more failures.", tests: C`text = open("failed_report.txt").read()
assert "BLOCK 203.0.113.45" in text, "The report should contain BLOCK 203.0.113.45"
assert "BLOCK 198.51.100.7" not in text, "198.51.100.7 only has 2 failures: don't block it"
assert "BLOCK 203.0.113.45" in __out__, "Print the BLOCK line too"`, hints: ["Another loop: if counts[ip] >= 3:", "Keep it inside the with block so the file is still open."], answer: a4 },
            ],
          };
        })(),
      ],
    },
    // ------------------------------------------------------------------ Unit 5
    {
      title: "Unit 5: Errors and debugging",
      items: [
        (() => {
          const a1 = C`servers = ["web01", "db01"]
print(servers[0])
`;
          const a2 = a1 + C`count = "5"
total = int(count) + 1
print(total)
`;
          const a3 = a2 + C`ports = {"ssh": 22}
print(ports.get("http", "unknown"))
`;
          return {
            id: "py-18", kind: "lesson", title: "Reading error messages", minutes: 10,
            obj: "PCEP 4.x exceptions · troubleshooting",
            learn: `<p>Errors aren't failures; they're Python telling you exactly what went wrong. Read the <strong>last line</strong> first: it names the error type and gives the reason.</p>
<table><tr><td><code>NameError</code></td><td>A name that doesn't exist (often a typo)</td></tr>
<tr><td><code>TypeError</code></td><td>Wrong kind of value, like <code>"5" + 1</code></td></tr>
<tr><td><code>ValueError</code></td><td>Right type, bad value, like <code>int("abc")</code></td></tr>
<tr><td><code>KeyError</code></td><td>A dictionary key that isn't there</td></tr>
<tr><td><code>IndexError</code></td><td>A list position that doesn't exist</td></tr>
<tr><td><code>FileNotFoundError</code></td><td>Opening a file that isn't there</td></tr></table>
<p>For dictionaries, <code>d.get(key, default)</code> returns the default instead of crashing when the key is missing.</p>
<p>Same habit as troubleshooting tickets: read the actual message before you guess.</p>`,
            starter: 'servers = ["web01", "db01"]\nprint(server[0])\n',
            parts: [
              { task: "Press <strong>Run</strong> and read the error. Then fix the code so it prints <code>web01</code>.", tests: C`assert "web01" in __out__, "It should print web01"`, hints: ["NameError: name 'server' is not defined. Look at the spelling.", "The list is called servers (with an s)."], answer: a1 },
              { task: "Add these two lines: <code>count = \"5\"</code> and <code>total = count + 1</code>. Run it, read the TypeError, and fix it so <code>total</code> is <code>6</code>. Print it.", tests: C`assert total == 6, "total should be 6, got " + repr(total)`, hints: ["You can't add text and a number.", "int(count) + 1"], answer: a2 },
              { task: "Add <code>ports = {\"ssh\": 22}</code>. Print the <code>http</code> port, but print <code>unknown</code> instead of crashing because it isn't there.", tests: C`assert "unknown" in __out__, "Print unknown for the missing key"
assert ".get(" in __src__, "Use .get(key, default)"`, hints: ["ports[\"http\"] raises KeyError.", "ports.get(\"http\", \"unknown\")"], answer: a3 },
            ],
          };
        })(),
        (() => {
          const a1 = C`value = "abc"
try:
    number = int(value)
except ValueError:
    print("Not a number")
`;
          const a2 = a1 + C`
def to_int(text):
    try:
        return int(text)
    except ValueError:
        return None
`;
          const a3 = a2 + C`
for p in ["8080", "http", "443"]:
    port = to_int(p)
    if port is None:
        print(f"Skipping {p}: not a number")
    else:
        print(f"Port {port} OK")
`;
          return {
            id: "py-19", kind: "lesson", title: "Handling errors with try", minutes: 10,
            obj: "PCEP 4.x try/except",
            learn: `<p>Some errors you can predict: users type words where numbers go, files go missing, servers don't answer. <code>try</code> / <code>except</code> lets your script handle them instead of crashing:</p>
${ex('try:\n    number = int("abc")\nexcept ValueError:\n    print("Not a number")', "Not a number")}
<p>Python runs the <code>try</code> block. If the named error happens, it jumps to <code>except</code>; otherwise it skips it.</p>
<div class="callout"><p style="margin:0">Always name the error you expect (<code>except ValueError:</code>). A bare <code>except:</code> catches everything, including your own typos, and hides real bugs.</p></div>
<p><code>None</code> is Python's "no value". Functions often return it to say "I couldn't do that".</p>`,
            starter: 'value = "abc"\n\n',
            parts: [
              { task: "Try to turn <code>value</code> into a number. If it fails with a <code>ValueError</code>, print <code>Not a number</code>.", tests: C`assert "Not a number" in __out__, "Print Not a number"
assert "except ValueError" in __src__, "Catch ValueError specifically"`, hints: ["try:\n    number = int(value)\nexcept ValueError:\n    print(\"Not a number\")"], answer: a1 },
              { task: "Write <code>to_int(text)</code>: return the number, or <code>None</code> if the text isn't a number.", tests: C`assert to_int("42") == 42, "to_int('42') should be 42"
assert to_int("http") is None, "to_int('http') should be None"
assert to_int(" 7 ") == 7, "int() ignores spaces, so to_int(' 7 ') is 7"`, hints: ["Put return int(text) inside try.", "In except ValueError: return None"], answer: a2 },
              { task: "Loop over <code>[\"8080\", \"http\", \"443\"]</code>. Print <code>Port 8080 OK</code> for numbers and <code>Skipping http: not a number</code> for the rest.", tests: C`lines = [l.strip() for l in __out__.splitlines()]
assert "Port 8080 OK" in lines and "Port 443 OK" in lines, "Print Port N OK for 8080 and 443"
assert "Skipping http: not a number" in lines, "Print Skipping http: not a number"`, hints: ["Call to_int(p) and check if the result is None.", "Use is None, not == None."], answer: a3 },
            ],
          };
        })(),
        (() => {
          const a1 = C`try:
    with open("missing.txt") as f:
        print(f.read())
except FileNotFoundError:
    print("No config found, using defaults")
`;
          const a2 = a1 + C`
def read_or_default(path, default):
    try:
        with open(path) as f:
            return f.read()
    except FileNotFoundError:
        return default

print(read_or_default("motd.txt", "Welcome"))
`;
          const a3 = a2 + C`
def check_port(port):
    if port < 1 or port > 65535:
        raise ValueError(f"Port {port} is out of range")
    return port

try:
    check_port(70000)
except ValueError as e:
    print(e)
`;
          return {
            id: "py-20", kind: "lesson", title: "Missing files and raising errors", minutes: 10,
            obj: "PCEP 4.x exceptions",
            learn: `<p>Opening a file that isn't there raises <code>FileNotFoundError</code>. Scripts that read config files should expect it:</p>
${ex('try:\n    with open("settings.txt") as f:\n        text = f.read()\nexcept FileNotFoundError:\n    text = ""')}
<h3>Raising your own errors</h3>
<p>Your functions can refuse bad input with <code>raise</code>. It stops the function and hands the error to whoever called it:</p>
${ex('def check_port(port):\n    if port < 1 or port > 65535:\n        raise ValueError(f"Port {port} is out of range")\n    return port')}
<p><code>except ValueError as e:</code> catches it and puts the error in <code>e</code>, so you can print the message.</p>`,
            files: { "motd.txt": "Authorized users only. Activity is monitored.\n" },
            starter: "",
            parts: [
              { task: "Try to open and print <code>missing.txt</code>. If it doesn't exist, print <code>No config found, using defaults</code>.", tests: C`assert "No config found, using defaults" in __out__, "Print the fallback message"
assert "FileNotFoundError" in __src__, "Catch FileNotFoundError"`, hints: ["Put the whole with open(...) block inside try:"], answer: a1 },
              { task: "Write <code>read_or_default(path, default)</code>: return the file's text, or <code>default</code> if it's missing. Print it for <code>motd.txt</code>.", tests: C`assert read_or_default("nope.txt", "x") == "x", "A missing file should return the default"
assert "Authorized users only" in read_or_default("motd.txt", "x"), "An existing file should return its text"
assert "Authorized users only" in __out__, "Print the result for motd.txt"`, hints: ["return f.read() inside try, return default inside except."], answer: a2 },
              { task: "Write <code>check_port(port)</code>: raise a <code>ValueError</code> if the port isn't between 1 and 65535, otherwise return it. Call it with <code>70000</code> inside try and print the error.", tests: C`assert check_port(443) == 443, "check_port(443) should return 443"
ok = False
try:
    check_port(0)
except ValueError:
    ok = True
assert ok, "check_port(0) should raise ValueError"
assert "70000" in __out__, "Print the error message for 70000"`, hints: ["if port < 1 or port > 65535: raise ValueError(...)", "except ValueError as e: print(e)"], answer: a3 },
            ],
          };
        })(),
        (() => {
          const a1 = C`def average(nums):
    total = 0
    for n in nums:
        total += n
    return total / len(nums)

print(average([80, 90, 100]))
`;
          const a2 = a1 + C`
assert average([2, 4]) == 3
`;
          const a3 = C`def average(nums):
    if not nums:
        return 0
    total = 0
    for n in nums:
        total += n
    return total / len(nums)

print(average([80, 90, 100]))

assert average([2, 4]) == 3
print(average([]))
`;
          return {
            id: "py-21", kind: "lesson", title: "Debugging", minutes: 10,
            obj: "Troubleshooting methodology · CompTIA 6-step process",
            learn: `<p>The worst bugs don't crash: they give the <em>wrong answer</em>. To find them:</p>
<ol><li>Run it with an input where you know the right answer.</li><li>Add <code>print()</code> lines to see the values as it runs.</li><li>Change one thing, run again.</li></ol>
<p>That's the CompTIA troubleshooting method you learned for help desk tickets, applied to code.</p>
<h3>assert</h3>
<p><code>assert</code> checks something is true and stops with an error if not. It's how the lesson tests work, and you can use it to test your own functions:</p>
${ex('assert average([2, 4]) == 3, "average is wrong"')}
<p>Also think about edge cases: what happens with an empty list?</p>`,
            starter: "def average(nums):\n    total = 0\n    for n in nums:\n        total += n\n    return total / (len(nums) - 1)\n\nprint(average([80, 90, 100]))\n",
            parts: [
              { task: "<code>average([80, 90, 100])</code> should be <code>90</code> but prints <code>135.0</code>. Find and fix the bug.", tests: C`assert average([80, 90, 100]) == 90, "average([80, 90, 100]) should be 90, got " + repr(average([80, 90, 100]))
assert average([5]) == 5, "average([5]) should be 5"`, hints: ["Add print(total, len(nums)) inside the function to see the values.", "An average divides by how many numbers there are, not one less."], answer: a1 },
              { task: "Add your own test under the function: <code>assert average([2, 4]) == 3</code>.", tests: C`assert "assert average(" in __src__, "Add an assert line that calls average"`, hints: ["assert average([2, 4]) == 3"], answer: a2 },
              { task: "<code>average([])</code> crashes with <code>ZeroDivisionError</code>. Make it return <code>0</code> for an empty list, and print <code>average([])</code>.", tests: C`assert average([]) == 0, "average([]) should be 0"
assert average([80, 90, 100]) == 90, "Keep the earlier fix"`, hints: ["An empty list counts as False: if not nums: return 0"], answer: a3 },
            ],
          };
        })(),
        {
          id: "py-r5", kind: "recap", title: "Recap: errors and debugging", minutes: 4,
          obj: "Theory check for this unit",
          questions: [
            { q: 'int("abc") raises…', a: ["ValueError", "TypeError", "NameError", "KeyError"], c: 0, why: "The type (string) is fine for int(), but the value can't be converted." },
            { q: "Where do you look first in a long error message?", a: ["The last line", "The first line", "The middle", "Your code's first line"], c: 0, why: "The last line has the error type and the reason." },
            { q: "Why avoid a bare except: with no error name?", a: ["It hides real bugs, even typos", "It's slower", "It doesn't work in Python 3", "It only catches ValueError"], c: 0, why: "Catch only the errors you expect." },
            { q: 'd = {"a": 1}. What does d.get("b", 0) return?', a: ["0", "KeyError", "None", "1"], c: 0, why: ".get returns the default when the key is missing." },
            { q: "What does raise ValueError(...) do in a function?", a: ["Stops it and sends the error to the caller", "Prints a warning and continues", "Returns None", "Restarts the function"], c: 0, why: "The caller can catch it with try/except." },
          ],
        },
        (() => {
          const a1 = C`def load_config(path):
    cfg = {}
    with open(path) as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            key, value = line.split("=", 1)
            cfg[key.strip()] = value.strip()
    return cfg

cfg = load_config("app.conf")
print(cfg)
`;
          const a2 = C`def load_config(path):
    cfg = {}
    try:
        with open(path) as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#"):
                    continue
                key, value = line.split("=", 1)
                cfg[key.strip()] = value.strip()
    except FileNotFoundError:
        print(f"WARNING: {path} not found, using defaults")
    return cfg

cfg = load_config("app.conf")
print(cfg)
`;
          const a3 = a2 + C`
def get_int(cfg, key, default):
    try:
        return int(cfg[key])
    except (KeyError, ValueError):
        print(f"WARNING: bad or missing {key}, using {default}")
        return default
`;
          const a4 = a3 + C`
port = get_int(cfg, "port", 80)
max_users = get_int(cfg, "max_users", 25)
print(f"port={port} max_users={max_users}")
`;
          return {
            id: "py-p5", kind: "project", title: "Project: Safe config loader", minutes: 18,
            obj: "Uses lessons 18 to 21 · defensive scripting",
            brief: `<p>An app on web01 reads its settings from <code>app.conf</code> (open its tab above the editor). Someone typed <code>max_users=fifty</code>, and the old loader crashed the app at 3 a.m.</p>
<p>Write a loader that never crashes: skip blank lines and <code># comments</code>, survive a missing file, and fall back to a default (with a warning) when a number is missing or invalid.</p>
<p>New trick: <code>line.split("=", 1)</code> splits only at the first <code>=</code>, and <code>key, value = ...</code> unpacks the two pieces into two variables. <code>continue</code> skips to the next loop round.</p>`,
            files: { "app.conf": "# web01 app settings\nhostname = web01\nport=8080\n\nmax_users=fifty\ndebug=true\n" },
            starter: "def load_config(path):\n    cfg = {}\n    # read key=value lines into cfg\n    return cfg\n\n",
            parts: [
              { task: "Finish <code>load_config(path)</code>: return a dictionary of <code>key → value</code> (both stripped of spaces), skipping blank lines and lines starting with <code>#</code>. Load <code>app.conf</code> into <code>cfg</code>.", tests: C`c = load_config("app.conf")
assert c.get("hostname") == "web01", "hostname should be 'web01' (strip the spaces). Got " + repr(c)
assert c.get("port") == "8080" and c.get("max_users") == "fifty", "Expected port '8080' and max_users 'fifty'. Got " + repr(c)
assert len(c) == 4, "Skip comments and blank lines: 4 settings. Got " + repr(c)`, hints: ["Strip each line; if it's empty or starts with #, continue.", "key, value = line.split(\"=\", 1), then strip both."], answer: a1 },
              { task: "Make a missing file return an empty dictionary and print a warning that starts with <code>WARNING:</code>.", tests: C`c = load_config("does-not-exist.conf")
assert c == {}, "A missing file should return {}"
assert "WARNING" in __src__, "Print a WARNING message"`, hints: ["Wrap the with block in try / except FileNotFoundError."], answer: a2 },
              { task: "Write <code>get_int(cfg, key, default)</code>: return the setting as a number, or <code>default</code> (and print a warning) if it's missing or not a number.", tests: C`assert get_int({"port": "8080"}, "port", 80) == 8080, "A good number should come back as an int"
assert get_int({"max_users": "fifty"}, "max_users", 25) == 25, "fifty isn't a number: return the default"
assert get_int({}, "port", 80) == 80, "A missing key should return the default"`, hints: ["try: return int(cfg[key])", "except (KeyError, ValueError): catches both kinds."], answer: a3 },
              { task: "Use it: get <code>port</code> (default 80) and <code>max_users</code> (default 25) and print <code>port=8080 max_users=25</code>.", tests: C`assert "port=8080 max_users=25" in __out__, "Expected: port=8080 max_users=25"`, hints: ["port = get_int(cfg, \"port\", 80)"], answer: a4 },
            ],
          };
        })(),
      ],
    },
    // ------------------------------------------------------------------ Unit 6
    {
      title: "Unit 6: Modules: math, datetime, ipaddress, pathlib",
      items: [
        (() => {
          const a1 = C`import math

total_gb = 1300
disk_size = 512
disks = math.ceil(total_gb / disk_size)
print(disks)
`;
          const a2 = a1 + C`
from statistics import mean
cpu = [42, 55, 61, 38, 90]
avg = mean(cpu)
print(f"Average CPU: {avg}%")
`;
          const a3 = a2 + C`
import random
team = ["jlee", "mgarcia", "smorgan"]
on_call = random.choice(team)
print("On call:", on_call)
`;
          return {
            id: "py-22", kind: "lesson", title: "Using modules", minutes: 9,
            obj: "PCEP 1.x modules · standard library",
            learn: `<p>Python comes with a huge <strong>standard library</strong>: modules for maths, dates, networks, files, the web. You load one with <code>import</code>:</p>
${ex('import math\nprint(math.ceil(2.1))    # round UP\nprint(math.floor(2.9))   # round DOWN', "3\n2")}
<p>Two styles:</p>
<ul><li><code>import math</code>, then <code>math.ceil(...)</code>: clear where each name comes from.</li><li><code>from statistics import mean</code>, then just <code>mean(...)</code>.</li></ul>
<p><code>math.ceil</code> is perfect for capacity planning: 2.1 disks' worth of data means you need 3 disks.</p>`,
            starter: "import math\n\n",
            parts: [
              { task: "You need to store <code>total_gb = 1300</code> on disks of <code>disk_size = 512</code> GB. Work out how many disks you need into <code>disks</code> and print it.", tests: C`assert disks == 3, "1300 / 512 = 2.54, so you need 3 disks. Got " + repr(disks)
assert "ceil" in __src__, "Use math.ceil"`, hints: ["math.ceil(total_gb / disk_size)"], answer: a1 },
              { task: "Import <code>mean</code> from <code>statistics</code> and print the average of <code>cpu = [42, 55, 61, 38, 90]</code> as <code>Average CPU: 57.2%</code>.", tests: C`assert avg == 57.2, "The mean should be 57.2"
assert "Average CPU: 57.2%" in __out__, "Print: Average CPU: 57.2%"`, hints: ["from statistics import mean", "avg = mean(cpu)"], answer: a2 },
              { task: "Pick a random on-call person from <code>team = [\"jlee\", \"mgarcia\", \"smorgan\"]</code> into <code>on_call</code> and print it.", tests: C`assert on_call in team, "on_call should be one of the team"
assert "random.choice" in __src__ or "choice(" in __src__, "Use random.choice"`, hints: ["import random, then random.choice(team)"], answer: a3 },
            ],
          };
        })(),
        (() => {
          const a1 = C`from datetime import date

today = date.today()
print(today.isoformat())
`;
          const a2 = a1 + C`
check = date(2026, 11, 29)
changed = date(2026, 8, 1)
age = (check - changed).days
print(f"Password age: {age} days")
`;
          const a3 = a2 + C`
if age > 90:
    print("Password expired")
`;
          const a4 = a3 + C`
backup_name = f"backup-{today.isoformat()}.tar.gz"
print(backup_name)
`;
          return {
            id: "py-23", kind: "lesson", title: "Dates and times", minutes: 10,
            obj: "Standard library: datetime · password and patch policies",
            learn: `<p>IT runs on dates: password ages, certificate expiry, patch deadlines, log times. The <code>datetime</code> module does date maths for you.</p>
${ex('from datetime import date\nchanged = date(2026, 8, 1)\ncheck = date(2026, 11, 29)\nprint((check - changed).days)\nprint(check.isoformat())', "120\n2026-11-29")}
<ul><li><code>date(year, month, day)</code> makes a date; <code>date.today()</code> is today.</li><li>Subtracting two dates gives a gap; <code>.days</code> is the number of days.</li><li><code>.isoformat()</code> gives <code>YYYY-MM-DD</code>, the same as <code>date +%F</code> in Linux, and it sorts correctly.</li><li><code>date.fromisoformat("2026-11-20")</code> turns text back into a date.</li></ul>`,
            starter: "from datetime import date\n\n",
            parts: [
              { task: "Set <code>today</code> to today's date and print it in <code>YYYY-MM-DD</code> form.", tests: C`import datetime as _dt
assert today == _dt.date.today(), "today should be date.today()"
assert today.isoformat() in __out__, "Print today.isoformat()"`, hints: ["today = date.today()", "print(today.isoformat())"], answer: a1 },
              { task: "With <code>check = date(2026, 11, 29)</code> and <code>changed = date(2026, 8, 1)</code>, work out <code>age</code> in days and print <code>Password age: 120 days</code>.", tests: C`assert age == 120, "age should be 120, got " + repr(age)
assert "Password age: 120 days" in __out__, "Print: Password age: 120 days"`, hints: ["(check - changed).days"], answer: a2 },
              { task: "Company policy is 90 days. If <code>age</code> is over 90, print <code>Password expired</code>.", tests: C`assert "Password expired" in __out__, "120 > 90, so print Password expired"
assert "90" in __src__, "Compare with 90"`, hints: ["if age > 90:"], answer: a3 },
              { task: "Build <code>backup_name</code> like <code>backup-2026-11-29.tar.gz</code> using today's date, and print it.", tests: C`import datetime as _dt
assert backup_name == "backup-" + _dt.date.today().isoformat() + ".tar.gz", "backup_name should be backup-<today>.tar.gz, got " + repr(backup_name)`, hints: ["f\"backup-{today.isoformat()}.tar.gz\""], answer: a4 },
            ],
          };
        })(),
        (() => {
          const a1 = C`import ipaddress

net = ipaddress.ip_network("10.40.12.0/24")
usable = len(list(net.hosts()))
print(net.num_addresses, usable)
`;
          const a2 = a1 + C`
ip = ipaddress.ip_address("10.40.12.20")
print(ip in net)
`;
          const a3 = a2 + C`
dns = ipaddress.ip_address("8.8.8.8")
print(dns.is_private)
`;
          const a4 = a3 + C`
subnets = [str(s) for s in net.subnets(new_prefix=26)]
print(subnets)
`;
          return {
            id: "py-24", kind: "lesson", title: "IP addresses with ipaddress", minutes: 10,
            obj: "CCNA 1.6 IPv4 subnetting · AZ-104 virtual network planning",
            learn: `<p>Subnetting from the CCNA course, but Python does the arithmetic. The <code>ipaddress</code> module understands networks and addresses:</p>
${ex('import ipaddress\nnet = ipaddress.ip_network("10.40.12.0/24")\nprint(net.netmask)\nprint(net.num_addresses)\nprint(ipaddress.ip_address("10.40.12.20") in net)', "255.255.255.0\n256\nTrue")}
<ul><li><code>net.hosts()</code> gives the usable host addresses (not the network or broadcast address).</li><li><code>ip in net</code> asks "is this address in that subnet?"</li><li><code>.is_private</code> is True for RFC 1918 ranges (10/8, 172.16/12, 192.168/16).</li><li><code>net.subnets(new_prefix=26)</code> splits the network into smaller ones.</li></ul>
<p>Azure virtual networks and subnets use exactly this CIDR notation, so scripts like these are how admins plan address space.</p>`,
            starter: "import ipaddress\n\n",
            parts: [
              { task: "Make <code>net</code> for <code>10.40.12.0/24</code>. Set <code>usable</code> to the number of usable host addresses and print the total addresses and <code>usable</code>.", tests: C`assert str(net) == "10.40.12.0/24", "net should be 10.40.12.0/24"
assert usable == 254, "A /24 has 254 usable hosts, got " + repr(usable)`, hints: ["ipaddress.ip_network(\"10.40.12.0/24\")", "len(list(net.hosts()))"], answer: a1 },
              { task: "Check whether <code>10.40.12.20</code> (web01) is in <code>net</code> and print the answer.", tests: C`assert ip == ipaddress.ip_address("10.40.12.20"), "ip should be the address 10.40.12.20"
assert "True" in __out__, "Print ip in net"`, hints: ["ip = ipaddress.ip_address(\"10.40.12.20\")", "print(ip in net)"], answer: a2 },
              { task: "Is <code>8.8.8.8</code> a private address? Store it in <code>dns</code> and print <code>dns.is_private</code>.", tests: C`assert dns.is_private is False, "8.8.8.8 is public"
assert "False" in __out__, "Print dns.is_private"`, hints: ["dns = ipaddress.ip_address(\"8.8.8.8\")"], answer: a3 },
              { task: "Split <code>net</code> into /26 subnets. Store them as a list of strings in <code>subnets</code> and print it.", tests: C`assert subnets == ["10.40.12.0/26", "10.40.12.64/26", "10.40.12.128/26", "10.40.12.192/26"], "Expected the four /26 subnets as strings. Got " + repr(subnets)`, hints: ["net.subnets(new_prefix=26)", "[str(s) for s in ...] turns each into a string (you'll see this pattern in Unit 7)."], answer: a4 },
            ],
          };
        })(),
        (() => {
          const a1 = C`from pathlib import Path

logs = Path("logs")
names = sorted(p.name for p in logs.glob("*.log"))
print(names)
`;
          const a2 = a1 + C`
text = Path("logs/app.log").read_text()
print(len(text.splitlines()))
`;
          const a3 = a2 + C`
archive = Path("archive")
archive.mkdir(exist_ok=True)
(archive / "summary.txt").write_text(f"{len(names)} log files\n")
print((archive / "summary.txt").read_text())
`;
          return {
            id: "py-25", kind: "lesson", title: "Files and folders with pathlib", minutes: 9,
            obj: "Standard library: pathlib · automation",
            learn: `<p><code>pathlib</code> treats file paths as objects, which makes folder work tidy:</p>
${ex('from pathlib import Path\nlogs = Path("logs")\nfor p in logs.glob("*.log"):\n    print(p.name)\nprint(Path("logs/app.log").read_text())')}
<ul><li><code>.glob("*.log")</code> finds matching files, like <code>find -name</code> in Linux.</li><li><code>.read_text()</code> / <code>.write_text(...)</code> read or write a whole file in one line.</li><li><code>.mkdir(exist_ok=True)</code> makes a folder (no error if it already exists).</li><li><code>/</code> joins paths: <code>Path("archive") / "summary.txt"</code>. It works on Windows and Linux alike.</li></ul>`,
            files: { "logs/app.log": "INFO started\nWARN slow query\nINFO stopped\n", "logs/web.log": "GET / 200\nGET /admin 403\n", "logs/notes.txt": "not a log\n" },
            starter: "from pathlib import Path\n\n",
            parts: [
              { task: "Find every <code>.log</code> file in the <code>logs</code> folder. Store their names, sorted, in <code>names</code> and print them.", tests: C`assert names == ["app.log", "web.log"], "names should be ['app.log', 'web.log'] (notes.txt isn't a .log). Got " + repr(names)`, hints: ["Path(\"logs\").glob(\"*.log\")", "sorted(p.name for p in ...)"], answer: a1 },
              { task: "Read <code>logs/app.log</code> with <code>read_text()</code> and print how many lines it has.", tests: C`assert "3" in __out__.split(), "app.log has 3 lines"
assert "read_text" in __src__, "Use .read_text()"`, hints: ["Path(\"logs/app.log\").read_text()", "len(text.splitlines())"], answer: a2 },
              { task: "Make a folder <code>archive</code> and write <code>archive/summary.txt</code> containing <code>2 log files</code>.", tests: C`from pathlib import Path as _P
assert _P("archive").is_dir(), "Make the archive folder"
assert _P("archive/summary.txt").read_text().strip() == "2 log files", "summary.txt should say: 2 log files"`, hints: ["Path(\"archive\").mkdir(exist_ok=True)", "(Path(\"archive\") / \"summary.txt\").write_text(...)"], answer: a3 },
            ],
          };
        })(),
        {
          id: "py-r6", kind: "recap", title: "Recap: modules", minutes: 4,
          obj: "Theory check for this unit",
          questions: [
            { q: "math.ceil(4.2) gives…", a: ["5", "4", "4.2", "4.0"], c: 0, why: "ceil rounds up." },
            { q: "(date(2026, 3, 10) - date(2026, 3, 1)).days is…", a: ["9", "10", "1", "An error"], c: 0, why: "Subtracting dates gives the gap in days." },
            { q: 'ipaddress.ip_address("192.168.1.5").is_private is…', a: ["True", "False", "An error", "192.168"], c: 0, why: "192.168.0.0/16 is an RFC 1918 private range." },
            { q: "How many usable hosts does a /26 have?", a: ["62", "64", "30", "126"], c: 0, why: "64 addresses minus network and broadcast." },
            { q: 'Path("logs").glob("*.log") finds…', a: ["Files in logs ending in .log", "Every file on the computer", "Folders named log", "Only logs/app.log"], c: 0, why: "glob matches a name pattern inside the folder." },
          ],
        },
        (() => {
          const a1 = C`import ipaddress
import math

def plan(network, count):
    net = ipaddress.ip_network(network)
    new_prefix = net.prefixlen + int(math.log2(count))
    return [str(s) for s in net.subnets(new_prefix=new_prefix)]

print(plan("10.40.0.0/22", 4))
`;
          const a2 = a1 + C`
depts = ["HR", "Sales", "IT", "Guest"]
subnets = plan("10.40.0.0/22", len(depts))
assignments = {}
for dept, subnet in zip(depts, subnets):
    assignments[dept] = subnet
    net = ipaddress.ip_network(subnet)
    gateway = next(net.hosts())
    hosts = net.num_addresses - 2
    print(f"{dept:<6}{subnet:<16}gateway {gateway}  hosts {hosts}")
`;
          const a3 = a2 + C`
def which_dept(ip, assignments):
    addr = ipaddress.ip_address(ip)
    for dept, subnet in assignments.items():
        if addr in ipaddress.ip_network(subnet):
            return dept
    return "unknown"

print(which_dept("10.40.2.77", assignments))
`;
          return {
            id: "py-p6", kind: "project", title: "Project: Subnet planner", minutes: 18,
            obj: "Uses lessons 22 to 25 · CCNA 1.6 · AZ-104 plan virtual networks",
            brief: `<p>The Dallas branch gets the address block <code>10.40.0.0/22</code>. Split it evenly between four departments, print an addressing plan with each subnet's gateway (the first usable address) and host count, then write a helper the help desk can use to find which department an IP belongs to.</p>
<p>Splitting into 4 needs 2 more prefix bits (2² = 4); <code>math.log2(4)</code> is <code>2.0</code>. <code>zip(a, b)</code> walks two lists side by side, and <code>next(net.hosts())</code> gives the first usable host.</p>`,
            starter: "import ipaddress\nimport math\n\ndef plan(network, count):\n    # split network into count equal subnets; return them as strings\n    pass\n\n",
            parts: [
              { task: "Finish <code>plan(network, count)</code>. <code>count</code> is a power of 2. Return the subnets as strings.", tests: C`assert plan("10.40.0.0/22", 4) == ["10.40.0.0/24", "10.40.1.0/24", "10.40.2.0/24", "10.40.3.0/24"], "plan('10.40.0.0/22', 4) should give four /24s. Got " + repr(plan("10.40.0.0/22", 4))
assert plan("192.168.1.0/24", 2) == ["192.168.1.0/25", "192.168.1.128/25"], "plan('192.168.1.0/24', 2) should give two /25s"`, hints: ["new_prefix = net.prefixlen + int(math.log2(count))", "[str(s) for s in net.subnets(new_prefix=new_prefix)]"], answer: a1 },
              { task: "For <code>depts = [\"HR\", \"Sales\", \"IT\", \"Guest\"]</code>, build a dictionary <code>assignments</code> (dept → subnet) and print one line each like <code>HR    10.40.0.0/24    gateway 10.40.0.1  hosts 254</code>.", tests: C`assert assignments == {"HR": "10.40.0.0/24", "Sales": "10.40.1.0/24", "IT": "10.40.2.0/24", "Guest": "10.40.3.0/24"}, "assignments should map each department to its /24. Got " + repr(assignments)
assert "gateway 10.40.2.1" in __out__ and "hosts 254" in __out__, "Print each subnet's gateway and host count"`, hints: ["for dept, subnet in zip(depts, subnets):", "gateway = next(ipaddress.ip_network(subnet).hosts())"], answer: a2 },
              { task: "Write <code>which_dept(ip, assignments)</code>: return the department whose subnet holds <code>ip</code>, or <code>\"unknown\"</code>.", tests: C`assert which_dept("10.40.2.77", assignments) == "IT", "10.40.2.77 is in IT's subnet"
assert which_dept("10.40.3.254", assignments) == "Guest", "10.40.3.254 is in Guest"
assert which_dept("10.50.0.1", assignments) == "unknown", "Outside the block should be unknown"`, hints: ["Loop over assignments.items() and test ip_address(ip) in ip_network(subnet).", "Return \"unknown\" after the loop."], answer: a3 },
            ],
          };
        })(),
      ],
    },
    // ------------------------------------------------------------------ Unit 7
    {
      title: "Unit 7: Working with data",
      items: [
        (() => {
          const start = C`servers = [
    {"name": "web01", "os": "Ubuntu 24.04", "free": 42},
    {"name": "db01", "os": "Ubuntu 24.04", "free": 6},
    {"name": "fs01", "os": "Ubuntu 22.04", "free": 3},
    {"name": "bk01", "os": "Ubuntu 22.04", "free": 120},
]
`;
          const a1 = start + C`
for s in servers:
    print(s["name"], s["free"])
`;
          const a2 = a1 + C`
total = 0
for s in servers:
    total += s["free"]
print("Total free:", total)
`;
          const a3 = a2 + C`
low = []
for s in servers:
    if s["free"] < 10:
        low.append(s["name"])
print(low)
`;
          return {
            id: "py-26", kind: "lesson", title: "Lists of dictionaries", minutes: 9,
            obj: "PCEP 3.x collections · real-world data shapes",
            learn: `<p>Real data is usually a <strong>list of records</strong>, each record a dictionary. A CSV read with DictReader looks like this, and so does almost every API response, including Azure's.</p>
${ex('servers = [\n    {"name": "web01", "free": 42},\n    {"name": "db01", "free": 6},\n]\nfor s in servers:\n    print(s["name"], s["free"])', "web01 42\ndb01 6")}
<p>The loop variable <code>s</code> is one whole dictionary at a time, so you pick fields from it with <code>s["name"]</code>.</p>`,
            starter: start + "\n",
            parts: [
              { task: "Print each server's name and free GB, like <code>web01 42</code>.", tests: C`lines = [l.strip() for l in __out__.splitlines()]
assert "web01 42" in lines and "bk01 120" in lines, "Print name and free for each server"`, hints: ["for s in servers:", "print(s[\"name\"], s[\"free\"])"], answer: a1 },
              { task: "Add up all the free space into <code>total</code> and print it.", tests: C`assert total == 171, "total should be 171, got " + repr(total)`, hints: ["total = 0, then total += s[\"free\"] in a loop."], answer: a2 },
              { task: "Make a list <code>low</code> of the names with less than 10 GB free, and print it.", tests: C`assert low == ["db01", "fs01"], "low should be ['db01', 'fs01'], got " + repr(low)`, hints: ["Start with low = [], append the name when s[\"free\"] < 10."], answer: a3 },
            ],
          };
        })(),
        (() => {
          const start = C`servers = [
    {"name": "web01", "free": 42},
    {"name": "db01", "free": 6},
    {"name": "fs01", "free": 3},
    {"name": "bk01", "free": 120},
]
`;
          const a1 = start + C`
by_free = sorted(servers, key=lambda s: s["free"])
for s in by_free:
    print(s["name"])
`;
          const a2 = a1 + C`
top = sorted(servers, key=lambda s: s["free"], reverse=True)[:2]
print([s["name"] for s in top])
`;
          const a3 = a2 + C`
worst = min(servers, key=lambda s: s["free"])
print("Fix first:", worst["name"])
`;
          return {
            id: "py-27", kind: "lesson", title: "Sorting records", minutes: 10,
            obj: "PCEP 3.x sorting · lambda",
            learn: `<p><code>sorted()</code> can't guess how to order dictionaries, so you tell it with <code>key=</code>: a small function that picks the value to sort by.</p>
${ex('sorted(servers, key=lambda s: s["free"])')}
<p><code>lambda s: s["free"]</code> is a tiny one-line function: "given a server <code>s</code>, use its free space". It's shorthand for:</p>
${ex('def by_free(s):\n    return s["free"]')}
<ul><li><code>reverse=True</code> sorts biggest first.</li><li><code>[:2]</code> after the list keeps the first two (top 2).</li><li><code>min()</code> and <code>max()</code> take the same <code>key=</code>.</li></ul>`,
            starter: start + "\n",
            parts: [
              { task: "Sort <code>servers</code> by free space, smallest first, into <code>by_free</code>, and print each name.", tests: C`assert [s["name"] for s in by_free] == ["fs01", "db01", "web01", "bk01"], "Expected fs01, db01, web01, bk01. Got " + repr([s["name"] for s in by_free])`, hints: ["sorted(servers, key=lambda s: s[\"free\"])"], answer: a1 },
              { task: "Make <code>top</code>: the 2 servers with the <em>most</em> free space. Print their names.", tests: C`assert [s["name"] for s in top] == ["bk01", "web01"], "top should be bk01 then web01"`, hints: ["Add reverse=True, then slice [:2]."], answer: a2 },
              { task: "Find the server with the least free space with <code>min()</code> into <code>worst</code>, and print <code>Fix first: fs01</code>.", tests: C`assert worst["name"] == "fs01", "worst should be fs01"
assert "Fix first: fs01" in __out__, "Print: Fix first: fs01"
assert "min(" in __src__, "Use min() with key="`, hints: ["min(servers, key=lambda s: s[\"free\"])"], answer: a3 },
            ],
          };
        })(),
        (() => {
          const start = C`servers = [
    {"name": "web01", "os": "Ubuntu 24.04", "free": 42},
    {"name": "db01", "os": "Ubuntu 24.04", "free": 6},
    {"name": "fs01", "os": "Ubuntu 22.04", "free": 3},
    {"name": "bk01", "os": "Ubuntu 22.04", "free": 120},
]
`;
          const a1 = start + C`
names = [s["name"] for s in servers]
print(names)
`;
          const a2 = a1 + C`old = [s["name"] for s in servers if s["os"] == "Ubuntu 22.04"]
print(old)
`;
          const a3 = a2 + C`free_by_name = {s["name"]: s["free"] for s in servers}
print(free_by_name)
`;
          return {
            id: "py-28", kind: "lesson", title: "Comprehensions", minutes: 10,
            obj: "PCEP 3.x list comprehensions",
            learn: `<p>"Build a list from another list" is so common that Python has a one-line form for it, a <strong>comprehension</strong>:</p>
${ex('names = []\nfor s in servers:\n    names.append(s["name"])\n\n# the same thing in one line:\nnames = [s["name"] for s in servers]')}
<p>Add an <code>if</code> at the end to filter:</p>
${ex('low = [s["name"] for s in servers if s["free"] < 10]')}
<p>Use curly braces and <code>key: value</code> to build a dictionary instead:</p>
${ex('free_by_name = {s["name"]: s["free"] for s in servers}')}
<p>Read it left to right: "<em>this value</em>, for each item, if this is true."</p>`,
            starter: start + "\n",
            parts: [
              { task: "Make <code>names</code>, a list of every server name, with a comprehension. Print it.", tests: C`assert names == ["web01", "db01", "fs01", "bk01"], "names should list all 4 servers"
import re as _re
assert _re.search(r"names\s*=\s*\[.+ for .+ in .+\]", __src__), "Use a one-line comprehension: names = [... for s in servers]"`, hints: ["[s[\"name\"] for s in servers]"], answer: a1 },
              { task: "Make <code>old</code>: names of servers still on <code>Ubuntu 22.04</code>. Print it.", tests: C`assert old == ["fs01", "bk01"], "old should be ['fs01', 'bk01'], got " + repr(old)`, hints: ["Add if s[\"os\"] == \"Ubuntu 22.04\" at the end."], answer: a2 },
              { task: "Make a dictionary <code>free_by_name</code> of name → free GB with a dictionary comprehension. Print it.", tests: C`assert free_by_name == {"web01": 42, "db01": 6, "fs01": 3, "bk01": 120}, "Expected name -> free for all 4"`, hints: ["{s[\"name\"]: s[\"free\"] for s in servers}"], answer: a3 },
            ],
          };
        })(),
        (() => {
          const a1 = C`import json

with open("inventory.json") as f:
    data = json.load(f)
devices = data["devices"]
print(len(devices))
`;
          const a2 = a1 + C`
first = devices[0]
print(json.dumps(first, indent=2))
`;
          const a3 = a2 + C`
mac = [d for d in devices if d["os"].startswith("macOS")]
with open("mac.json", "w") as f:
    json.dump(mac, f, indent=2)
`;
          return {
            id: "py-29", kind: "lesson", title: "JSON", minutes: 10,
            obj: "Data formats: JSON · Azure CLI and REST output",
            learn: `<p><strong>JSON</strong> is the language APIs speak. Run any Azure CLI command and you get JSON back; ARM templates, Bicep output and most config files are JSON too. It maps straight onto Python dictionaries and lists:</p>
${ex('{\n  "checked": "2026-11-29",\n  "devices": [\n    {"asset": "LT-1001", "encrypted": true}\n  ]\n}')}
<table><tr><td><code>json.load(f)</code></td><td>file → Python</td></tr><tr><td><code>json.dump(obj, f, indent=2)</code></td><td>Python → file</td></tr><tr><td><code>json.loads(text)</code> / <code>json.dumps(obj)</code></td><td>the same, with strings (the <strong>s</strong> means string)</td></tr></table>
<p>JSON's <code>true</code>/<code>false</code>/<code>null</code> become Python's <code>True</code>/<code>False</code>/<code>None</code>.</p>`,
            files: { "inventory.json": INVENTORY },
            starter: "import json\n\n",
            parts: [
              { task: "Load <code>inventory.json</code> into <code>data</code>. Put its <code>devices</code> list in <code>devices</code> and print how many there are.", tests: C`assert len(devices) == 5, "There are 5 devices"
assert data["checked"] == "2026-11-29", "data should be the whole loaded file"`, hints: ["with open(\"inventory.json\") as f: data = json.load(f)", "devices = data[\"devices\"]"], answer: a1 },
              { task: "Print the first device nicely with <code>json.dumps(..., indent=2)</code>.", tests: C`assert '"asset": "LT-1001"' in __out__, "Print the first device as indented JSON"
assert "indent" in __src__, "Use indent=2"`, hints: ["print(json.dumps(devices[0], indent=2))"], answer: a2 },
              { task: "Write the devices running macOS to <code>mac.json</code> as a list.", tests: C`import json as _j
m = _j.load(open("mac.json"))
assert isinstance(m, list) and [d["asset"] for d in m] == ["LT-1004"], "mac.json should be a list with just LT-1004. Got " + repr(m)`, hints: ["[d for d in devices if d[\"os\"].startswith(\"macOS\")]", "json.dump(mac, f, indent=2) with a file opened in \"w\"."], answer: a3 },
            ],
          };
        })(),
        {
          id: "py-r7", kind: "recap", title: "Recap: working with data", minutes: 4,
          obj: "Theory check for this unit",
          questions: [
            { q: '[x * 2 for x in [1, 2, 3] if x > 1] gives…', a: ["[4, 6]", "[2, 4, 6]", "[1, 2, 3]", "[2, 3]"], c: 0, why: "Filter first (2 and 3), then double each." },
            { q: 'What does key=lambda s: s["free"] tell sorted()?', a: ["Sort by each item's free value", "Only keep free servers", "Sort alphabetically", "Reverse the list"], c: 0, why: "key= picks the value used for ordering." },
            { q: "json.load vs json.loads?", a: ["load reads a file, loads reads a string", "They're the same", "loads is faster", "load writes a file"], c: 0, why: "The s stands for string." },
            { q: "JSON's true becomes what in Python?", a: ["True", '"true"', "1", "None"], c: 0, why: "true/false/null → True/False/None." },
          ],
        },
        (() => {
          const a1 = C`import json
from datetime import date

with open("inventory.json") as f:
    data = json.load(f)
devices = data["devices"]
print(f"{len(devices)} devices")
`;
          const a2 = a1 + C`
unencrypted = sorted(d["asset"] for d in devices if not d["encrypted"])
print("Not encrypted:", unencrypted)
`;
          const a3 = a2 + C`
checked = date.fromisoformat(data["checked"])
stale = sorted(d["asset"] for d in devices if (checked - date.fromisoformat(d["patched"])).days > 30)
print("Not patched in 30 days:", stale)
`;
          const a4 = a3 + C`
report = {"total": len(devices), "unencrypted": unencrypted, "stale": stale}
with open("audit.json", "w") as f:
    json.dump(report, f, indent=2)
print(f"Audit: {len(unencrypted)} unencrypted, {len(stale)} stale")
`;
          return {
            id: "py-p7", kind: "project", title: "Project: Laptop compliance audit", minutes: 20,
            obj: "Uses lessons 26 to 29 · Security+ endpoint security · Intune-style compliance",
            brief: `<p>The security team exported the device inventory to <code>inventory.json</code> (open its tab). Company policy: every device must have disk encryption on, and must have been patched within 30 days of the check date in the file.</p>
<p>Build an audit that lists the devices breaking each rule and saves a machine-readable report, <code>audit.json</code>, that another tool (or a Microsoft Intune / Defender dashboard) could pick up.</p>`,
            files: { "inventory.json": INVENTORY },
            starter: "import json\nfrom datetime import date\n\n",
            parts: [
              { task: "Load the inventory into <code>data</code> and <code>devices</code>, and print <code>5 devices</code>.", tests: C`assert len(devices) == 5, "devices should have 5 items"
assert "5 devices" in __out__, "Print: 5 devices"`, hints: ["Lesson 29."], answer: a1 },
              { task: "Make <code>unencrypted</code>: a sorted list of the asset tags with <code>encrypted</code> false. Print it.", tests: C`assert unencrypted == ["DT-2001", "LT-1003"], "Expected ['DT-2001', 'LT-1003'], got " + repr(unencrypted)`, hints: ["A comprehension with if not d[\"encrypted\"]", "Wrap it in sorted()."], answer: a2 },
              { task: "Make <code>stale</code>: sorted asset tags patched more than 30 days before <code>data[\"checked\"]</code>. Print it.", tests: C`assert stale == ["LT-1002", "LT-1003"], "Expected ['LT-1002', 'LT-1003'], got " + repr(stale)`, hints: ["date.fromisoformat(\"2026-09-02\") turns text into a date.", "(checked - patched).days > 30"], answer: a3 },
              { task: "Save <code>{\"total\": 5, \"unencrypted\": [...], \"stale\": [...]}</code> to <code>audit.json</code> and print <code>Audit: 2 unencrypted, 2 stale</code>.", tests: C`import json as _j
r = _j.load(open("audit.json"))
assert r == {"total": 5, "unencrypted": ["DT-2001", "LT-1003"], "stale": ["LT-1002", "LT-1003"]}, "audit.json has the wrong contents: " + repr(r)
assert "Audit: 2 unencrypted, 2 stale" in __out__, "Print the summary line"`, hints: ["Build the dictionary, then json.dump it to a file opened with \"w\"."], answer: a4 },
            ],
          };
        })(),
      ],
    },
    // ------------------------------------------------------------------ Unit 8
    {
      title: "Unit 8: Capstone projects",
      items: [
        (() => {
          const a1 = C`def check_password(pw):
    problems = []
    if len(pw) < 12:
        problems.append("too short")
    return problems

print(check_password("Summer2026"))
`;
          const a2 = C`def check_password(pw):
    problems = []
    if len(pw) < 12:
        problems.append("too short")
    if not any(c.isupper() for c in pw):
        problems.append("no uppercase")
    if not any(c.islower() for c in pw):
        problems.append("no lowercase")
    if not any(c.isdigit() for c in pw):
        problems.append("no number")
    if not any(not c.isalnum() for c in pw):
        problems.append("no symbol")
    return problems

print(check_password("Summer2026"))
`;
          const a3 = C`with open("banned.txt") as f:
    banned = {line.strip().lower() for line in f if line.strip()}

def check_password(pw):
    problems = []
    if len(pw) < 12:
        problems.append("too short")
    if not any(c.isupper() for c in pw):
        problems.append("no uppercase")
    if not any(c.islower() for c in pw):
        problems.append("no lowercase")
    if not any(c.isdigit() for c in pw):
        problems.append("no number")
    if not any(not c.isalnum() for c in pw):
        problems.append("no symbol")
    if pw.lower() in banned:
        problems.append("common password")
    return problems

print(check_password("Summer2026"))
`;
          const a4 = a3 + C`
with open("candidates.txt") as f:
    candidates = [line.strip() for line in f if line.strip()]

passed = 0
for pw in candidates:
    problems = check_password(pw)
    if problems:
        print(f"{pw}: FAIL ({', '.join(problems)})")
    else:
        print(f"{pw}: OK")
        passed += 1
print(f"{passed} of {len(candidates)} passed")
`;
          return {
            id: "py-30", kind: "project", title: "Capstone: Password policy checker", minutes: 25,
            obj: "Uses units 1 to 7 · Security+ 4.6 password policy · Microsoft Entra password protection",
            brief: `<p>Before the new password policy goes live, the security team wants a tool that checks candidate passwords against it and explains every failure in plain words.</p>
<p><strong>Policy:</strong> at least 12 characters; at least one uppercase letter, lowercase letter, number and symbol; and not on the banned list (<code>banned.txt</code>, checked without caring about case). Microsoft Entra ID's banned-password list works the same way.</p>
<p>New tricks: <code>any(...)</code> is True if any item is True, and strings have <code>.isupper()</code>, <code>.islower()</code>, <code>.isdigit()</code> and <code>.isalnum()</code> (letter or number) checks.</p>`,
            files: { "banned.txt": "password\npassword123!\nSummer2026\nWelcome123!\nletmein\nqwerty123456\n", "candidates.txt": "Summer2026\nWelcome123!\nBlue-Falcon-82\ncorrecthorsebattery\nP@ss\nRiver.Stone.Lamp7\n" },
            starter: "def check_password(pw):\n    problems = []\n    # add a problem for each rule pw breaks\n    return problems\n\n",
            parts: [
              { task: "Start <code>check_password(pw)</code>: return a list of problems. For now, add <code>\"too short\"</code> if it's under 12 characters.", tests: C`assert check_password("Summer2026") == ["too short"], "Summer2026 is 10 characters: ['too short']"
assert "too short" not in check_password("abcdefghijkl"), "12 characters is long enough"`, hints: ["if len(pw) < 12: problems.append(\"too short\")"], answer: a1 },
              { task: "Add the character rules, in this order: <code>no uppercase</code>, <code>no lowercase</code>, <code>no number</code>, <code>no symbol</code>.", tests: C`assert check_password("Blue-Falcon-82") == [], "Blue-Falcon-82 passes every rule"
assert check_password("correcthorsebattery") == ["no uppercase", "no number", "no symbol"], "correcthorsebattery: no uppercase, no number, no symbol. Got " + repr(check_password("correcthorsebattery"))
assert check_password("P@ss") == ["too short", "no number"], "P@ss: too short, no number. Got " + repr(check_password("P@ss"))`, hints: ["not any(c.isupper() for c in pw) means there's no uppercase letter.", "A symbol is a character that isn't a letter or number: not c.isalnum()"], answer: a2 },
              { task: "Load <code>banned.txt</code> into a set <code>banned</code> (lowercase), and add <code>\"common password\"</code> when <code>pw.lower()</code> is in it.", tests: C`assert "welcome123!" in banned, "banned should hold lowercase passwords from banned.txt"
assert check_password("Welcome123!") == ["too short", "common password"], "Welcome123!: too short and common. Got " + repr(check_password("Welcome123!"))
assert "common password" in check_password("PASSWORD123!"), "Matching should ignore case"`, hints: ["{line.strip().lower() for line in f if line.strip()} builds a set.", "if pw.lower() in banned:"], answer: a3 },
              { task: "Check every password in <code>candidates.txt</code>. Print <code>Blue-Falcon-82: OK</code> or <code>P@ss: FAIL (too short, no number)</code>, then <code>2 of 6 passed</code>.", tests: C`lines = [l.strip() for l in __out__.splitlines()]
assert "Blue-Falcon-82: OK" in lines and "River.Stone.Lamp7: OK" in lines, "The two good passwords should print OK"
assert "P@ss: FAIL (too short, no number)" in lines, "Expected: P@ss: FAIL (too short, no number)"
assert "2 of 6 passed" in lines, "Finish with: 2 of 6 passed"`, hints: ["Read candidates.txt into a list, skipping blank lines.", "\", \".join(problems) makes the list readable."], answer: a4 },
            ],
          };
        })(),
        (() => {
          const a1 = C`import csv

with open("new_hires.csv") as f:
    hires = list(csv.DictReader(f))
with open("existing_users.txt") as f:
    taken = [line.strip() for line in f if line.strip()]
print(len(hires), "new hires,", len(taken), "existing accounts")
`;
          const fn = C`
def make_username(first, last, taken):
    base = (first.split()[0][0] + last.split()[-1]).lower()
    name = base
    n = 2
    while name in taken:
        name = base + str(n)
        n += 1
    return name
`;
          const a2 = a1 + fn + C`
for h in hires:
    h["username"] = make_username(h["first"], h["last"], taken)
    taken.append(h["username"])
    print(h["username"])
`;
          const pw = C`
import secrets
import string

def temp_password(length=16):
    sets = [string.ascii_uppercase, string.ascii_lowercase, string.digits, "!@#$%&*-_"]
    chars = [secrets.choice(s) for s in sets]
    pool = "".join(sets)
    while len(chars) < length:
        chars.append(secrets.choice(pool))
    secrets.SystemRandom().shuffle(chars)
    return "".join(chars)
`;
          const a3 = a1 + fn + pw + C`
for h in hires:
    h["username"] = make_username(h["first"], h["last"], taken)
    taken.append(h["username"])
    h["temp_password"] = temp_password()
    print(h["username"])
`;
          const a4 = a3 + C`
with open("onboarding.csv", "w", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(["username", "dept", "temp_password"])
    for h in hires:
        writer.writerow([h["username"], h["dept"], h["temp_password"]])

with open("onboard.sh", "w") as f:
    f.write("#!/bin/bash\n")
    for h in hires:
        group = h["dept"].lower()
        f.write(f"sudo useradd -m -s /bin/bash {h['username']}\n")
        f.write(f"sudo usermod -aG {group} {h['username']}\n")
print(open("onboard.sh").read())
`;
          return {
            id: "py-31", kind: "project", title: "Capstone: User onboarding automation", minutes: 30,
            obj: "Uses units 1 to 7 · Linux unit 3 · AZ-104 manage identities (bulk user creation)",
            brief: `<p>HR drops a CSV of new hires every Monday. Right now someone types each account by hand. Automate it:</p>
<ol><li>Read <code>new_hires.csv</code> and the list of <code>existing_users.txt</code>.</li><li>Make a unique username for each hire (first initial + last name, lowercase; add 2, 3… if taken).</li><li>Generate a strong random temporary password for each.</li><li>Write <code>onboarding.csv</code> for the help desk, and <code>onboard.sh</code>, a Linux script with the <code>useradd</code> and <code>usermod -aG</code> commands from the Linux course.</li></ol>
<p>Use the <code>secrets</code> module for passwords, never <code>random</code>: <code>secrets</code> is designed to be unpredictable. (Bulk-creating users in Microsoft Entra ID from a CSV works the same way.)</p>`,
            files: { "new_hires.csv": "first,last,dept\nMaria,Garcia,Helpdesk\nJames,Lee,Network\nAna Maria,Lopez,Helpdesk\nJames,Lee,Security\n", "existing_users.txt": "jlee\nsmorgan\nmgarcia\n" },
            starter: "import csv\n\n",
            parts: [
              { task: "Read <code>new_hires.csv</code> into <code>hires</code> (a list of dictionaries) and <code>existing_users.txt</code> into a list <code>taken</code>. Print the counts.", tests: C`assert len(hires) == 4 and hires[0]["first"] == "Maria", "hires should be the 4 rows as dictionaries"
assert taken[:3] == ["jlee", "smorgan", "mgarcia"], "taken should start with the 3 existing usernames"`, hints: ["csv.DictReader from Unit 4.", "[line.strip() for line in f if line.strip()]"], answer: a1 },
              { task: "Write <code>make_username(first, last, taken)</code> (first letter of the first first-name + last word of the last name, lowercase, made unique). Give every hire a <code>\"username\"</code> and add it to <code>taken</code>.", tests: C`assert [h["username"] for h in hires] == ["mgarcia2", "jlee2", "alopez", "jlee3"], "Expected mgarcia2, jlee2, alopez, jlee3. Got " + repr([h.get("username") for h in hires])
assert make_username("Sam", "Morgan", []) == "smorgan", "Without clashes, keep the plain name"`, hints: ["Reuse the idea from the Unit 3 project.", "Add each new username to taken so the second James Lee gets jlee3."], answer: a2 },
              { task: "Write <code>temp_password(length=16)</code> with the <code>secrets</code> module. It must always include an uppercase letter, a lowercase letter, a digit and a symbol. Give every hire a <code>\"temp_password\"</code>.", tests: C`pws = [temp_password() for _ in range(30)]
assert all(len(p) == 16 for p in pws), "Passwords should be 16 characters"
assert all(any(c.isupper() for c in p) and any(c.islower() for c in p) and any(c.isdigit() for c in p) and any(not c.isalnum() for c in p) for p in pws), "Every password needs upper, lower, digit and symbol"
assert len(set(pws)) == 30, "Passwords should be random"
assert "secrets" in __src__ and "random.choice" not in __src__, "Use secrets, not random"
assert all(len(h.get("temp_password", "")) == 16 for h in hires), "Every hire needs a temp_password"`, hints: ["Pick one character from each set first, then fill up to 16 from all of them.", "secrets.choice(...) picks one; secrets.SystemRandom().shuffle(chars) mixes them so the first four aren't predictable."], answer: a3 },
              { task: "Write <code>onboarding.csv</code> (columns <code>username,dept,temp_password</code>) and <code>onboard.sh</code> with a <code>sudo useradd -m -s /bin/bash NAME</code> and a <code>sudo usermod -aG dept NAME</code> line (dept in lowercase) per hire. Print the script.", tests: C`import csv as _c
rows = list(_c.DictReader(open("onboarding.csv")))
assert [r["username"] for r in rows] == ["mgarcia2", "jlee2", "alopez", "jlee3"], "onboarding.csv should list the 4 usernames in order"
assert all(len(r["temp_password"]) == 16 for r in rows), "Include each temp_password"
sh = open("onboard.sh").read().splitlines()
assert sh[0] == "#!/bin/bash", "onboard.sh should start with the shebang"
assert "sudo useradd -m -s /bin/bash alopez" in sh and "sudo usermod -aG helpdesk alopez" in sh, "Expected useradd and usermod -aG lines for alopez"`, hints: ["csv.writer(f) and writer.writerow([...])", "f.write(f\"sudo useradd -m -s /bin/bash {h['username']}\\n\")"], answer: a4 },
            ],
          };
        })(),
        {
          id: "py-r8", kind: "recap", title: "Recap: putting it together", minutes: 4,
          obj: "Theory check for the whole course",
          questions: [
            { q: "Which module should generate temporary passwords?", a: ["secrets", "random", "math", "string"], c: 0, why: "secrets uses the operating system's secure randomness; random is predictable." },
            { q: "any(c.isdigit() for c in pw) is True when…", a: ["pw has at least one digit", "pw is all digits", "pw has no digits", "pw is a number"], c: 0, why: "any() is True if at least one item is True." },
            { q: "Why write onboarding output to CSV instead of just printing it?", a: ["Other people and tools can open and import it", "Printing is slower", "print can't show passwords", "CSV is encrypted"], c: 0, why: "Files feed the next step: the help desk, Excel, or a bulk import." },
            { q: "A script should keep going if one config value is bad. What do you use?", a: ["try/except with a default", "assert", "raise", "a bare except: around everything"], c: 0, why: "Catch the specific error and fall back, like the config loader project." },
          ],
        },
      ],
    },
  ];

  HTC.data.courses.python.units.push(...units);
})(window.HTC);
