// Python Unit 9: automate part of your job. One big project, done in parts:
// turn a week of ticket-system exports into the report a service desk lead sends every Friday.
(function (HTC) {
  "use strict";
  const C = String.raw;
  const TICKETS = "id,opened,closed,category,priority,requester,asset,status\nINC-4406,2026-11-23 11:12,2026-11-25 01:36,Printer,P3,alopez,PRN-F3,Closed\nINC-4423,2026-11-23 11:15,2026-11-24 04:03,Password reset,P3,rpatel,LT-1004,Closed\nINC-4403,2026-11-23 12:06,2026-11-24 00:06,Password reset,P3,dbrooks,LT-1004,Closed\nINC-4429,2026-11-24 08:27,2026-11-24 15:39,Software,P3,nscott,LT-1028,Closed\nINC-4438,2026-11-24 08:28,,Password reset,P4,nscott,LT-1005,Open\nINC-4442,2026-11-24 09:02,,Access request,P3,lmartin,LT-1022,Open\nINC-4419,2026-11-24 10:34,2026-11-24 20:10,Password reset,P3,dbrooks,LT-1027,Closed\nINC-4431,2026-11-24 11:19,2026-11-29 06:31,Hardware,P4,abaker,LT-1026,Closed\nINC-4416,2026-11-24 12:13,2026-11-25 17:01,Printer,P4,gsilva,PRN-F2,Closed\nINC-4441,2026-11-24 12:59,,Network,P4,bwilson,LT-1009,Open\nINC-4421,2026-11-24 16:47,2026-11-27 09:35,Access request,P4,abaker,LT-1002,Closed\nINC-4432,2026-11-24 16:50,2026-11-26 12:02,Network,P4,mgarcia,LT-1026,Closed\nINC-4434,2026-11-25 09:22,2026-11-25 21:22,Password reset,P3,kwhite,LT-1011,Closed\nINC-4401,2026-11-25 10:34,2026-11-25 16:10,Printer,P2,ejones,PRN-F2,Closed\nINC-4439,2026-11-25 10:39,,Network,P2,mgarcia,LT-1026,Open\nINC-4420,2026-11-25 12:48,2026-11-27 03:12,Password reset,P3,ychen,LT-1020,Closed\nINC-4408,2026-11-25 13:06,2026-11-25 17:54,Password reset,P2,dbrooks,LT-1003,Closed\nINC-4412,2026-11-25 13:58,2026-11-25 21:10,Email,P3,lmartin,LT-1003,Closed\nINC-4426,2026-11-25 14:12,2026-11-25 21:24,Network,P2,gsilva,LT-1015,Closed\nINC-4405,2026-11-25 15:09,2026-11-25 18:21,Hardware,P2,cperez,LT-1017,Closed\nINC-4413,2026-11-25 16:05,2026-11-26 04:53,Software,P2,abaker,LT-1023,Closed\nINC-4428,2026-11-25 16:10,2026-11-25 21:46,Hardware,P2,mgarcia,LT-1007,Closed\nINC-4430,2026-11-25 16:50,2026-11-25 22:26,Printer,P2,dbrooks,PRN-F3,Closed\nINC-4435,2026-11-26 08:01,2026-11-26 15:13,Network,P3,dbrooks,LT-1003,Closed\nINC-4411,2026-11-26 08:40,2026-11-26 14:16,Access request,P2,dbrooks,LT-1019,Closed\nINC-4436,2026-11-26 11:24,2026-11-26 13:48,Network,P2,nscott,LT-1011,Closed\nINC-4433,2026-11-26 12:25,2026-11-27 05:13,Hardware,P3,ychen,LT-1017,Closed\nINC-4427,2026-11-26 13:19,2026-11-26 19:43,Password reset,P1,smorgan,LT-1024,Closed\nINC-4415,2026-11-26 14:03,2026-11-26 18:51,Password reset,P2,jlee,LT-1007,Closed\nINC-4418,2026-11-26 14:07,2026-11-26 21:19,Email,P3,dbrooks,LT-1005,Closed\nINC-4417,2026-11-26 14:51,2026-11-28 10:03,Network,P4,pkumar,LT-1028,Closed\nINC-4437,2026-11-26 15:54,2026-11-27 20:42,Printer,P4,abaker,PRN-F2,Closed\nINC-4425,2026-11-27 08:26,2026-11-27 22:50,Password reset,P3,oadams,LT-1005,Closed\nINC-4424,2026-11-27 08:53,,Password reset,P3,ejones,LT-1004,Open\nINC-4402,2026-11-27 08:59,2026-11-28 04:11,Access request,P3,alopez,LT-1014,Closed\nINC-4404,2026-11-27 09:03,2026-11-27 18:39,Email,P3,dbrooks,LT-1002,Closed\nINC-4410,2026-11-27 09:14,2026-11-28 06:50,Password reset,P3,bwilson,LT-1005,Closed\nINC-4440,2026-11-27 10:22,,Network,P4,kwhite,LT-1001,Open\nINC-4407,2026-11-27 11:30,2026-11-28 09:06,Network,P3,bwilson,LT-1015,Closed\nINC-4422,2026-11-27 14:41,2026-11-28 09:53,Hardware,P3,gsilva,LT-1017,Closed\nINC-4414,2026-11-27 15:36,2026-11-27 20:24,Hardware,P3,iali,LT-1017,Closed\nINC-4409,2026-11-27 16:26,2026-11-27 18:50,Hardware,P1,abaker,LT-1015,Closed\n";
  const head = C`import csv
from datetime import datetime
from collections import Counter

NOW = datetime(2026, 11, 28, 17, 0)   # the report runs Friday at 5 pm
SLA_HOURS = {"P1": 4, "P2": 8, "P3": 24, "P4": 72}
`;
  const p1 = head + C`
with open("tickets.csv") as f:
    tickets = list(csv.DictReader(f))
open_count = sum(1 for t in tickets if t["status"] == "Open")
print(f"{len(tickets)} tickets, {open_count} still open")
`;
  const p2 = p1 + C`
def parse(ts):
    return datetime.strptime(ts, "%Y-%m-%d %H:%M")

def hours_open(t, now=NOW):
    end = parse(t["closed"]) if t["closed"] else now
    return round((end - parse(t["opened"])).total_seconds() / 3600, 1)
`;
  const p3 = p2 + C`
by_category = Counter(t["category"] for t in tickets)
for cat, n in by_category.most_common():
    print(f"{cat:<16}{n:>3}")
`;
  const p4 = p3 + C`
def avg_resolution(tickets):
    totals = {}
    for t in tickets:
        if t["status"] != "Closed":
            continue
        totals.setdefault(t["priority"], []).append(hours_open(t))
    return {p: round(sum(h) / len(h), 1) for p, h in sorted(totals.items())}

print(avg_resolution(tickets))
`;
  const p5 = p4 + C`
def breaches(tickets, now=NOW):
    return sorted(t["id"] for t in tickets if hours_open(t, now) > SLA_HOURS[t["priority"]])

late = breaches(tickets)
print(f"{len(late)} SLA breaches: {', '.join(late)}")
`;
  const p6 = p5 + C`
def repeats(tickets, field, minimum=4):
    counts = Counter(t[field] for t in tickets)
    hits = [(k, n) for k, n in counts.items() if n >= minimum]
    return sorted(hits, key=lambda kn: (-kn[1], kn[0]))

problem_people = repeats(tickets, "requester")
problem_assets = repeats(tickets, "asset")
print("Repeat callers:", problem_people)
print("Repeat assets:", problem_assets)
`;
  const p7 = p6 + C`
avg = avg_resolution(tickets)
lines = ["# Weekly service desk report", "",
         f"Week ending {NOW:%Y-%m-%d}: {len(tickets)} tickets, {open_count} still open, {len(late)} SLA breaches.", "",
         "## Tickets by category", "", "| Category | Tickets |", "| --- | --- |"]
lines += [f"| {c} | {n} |" for c, n in by_category.most_common()]
lines += ["", "## Average resolution (hours)", "", "| Priority | Hours |", "| --- | --- |"]
lines += [f"| {p} | {h} |" for p, h in avg.items()]
lines += ["", "## SLA breaches", ""] + [f"- {i}" for i in late]
lines += ["", "## Problem candidates", ""]
lines += [f"- Asset {a}: {n} tickets" for a, n in problem_assets]
lines += [f"- Caller {u}: {n} tickets" for u, n in problem_people]
with open("report.md", "w") as f:
    f.write("\n".join(lines) + "\n")

top_cat, top_n = by_category.most_common(1)[0]
email = f"""Subject: Service desk weekly summary ({NOW:%Y-%m-%d})

Hi,

This week we logged {len(tickets)} tickets; {open_count} are still open.
The busiest category was {top_cat} ({top_n} tickets).
We missed the SLA on {len(late)} tickets: {', '.join(late)}.
Worth a problem ticket: {', '.join(a for a, n in problem_assets)}.

The full report is attached (report.md).
"""
with open("email.txt", "w") as f:
    f.write(email)
print(email)
`;
  const ex = (code, out) => `<div class="example">${code}${out ? "\n<span class=\"d\"># output:</span>\n<span class=\"g\">" + out + "</span>" : ""}</div>`;
  HTC.data.courses.python.units.push({
    title: "Unit 9: Automate part of your job",
    items: [
      {
        id: "py-32", kind: "project", capstone: true, title: "Capstone: The Friday service desk report", minutes: 45,
        obj: "Whole course · ITIL 4 measurement and reporting · problem management · automation",
        brief: `<p>Every Friday the service desk lead exports the week's tickets and spends an hour in Excel building the same report: how many tickets, which categories, how fast we fixed them, which ones missed the SLA, and which people or laptops keep coming back. Then they write the same email to their manager.</p>
<p>You'll automate all of it. The export is <code>tickets.csv</code> (open its tab above the editor). When you're done, one click produces <code>report.md</code> and a ready-to-send <code>email.txt</code>: an hour of work every week, gone. Put this in your portfolio; it's exactly the kind of thing that gets a help desk tech noticed.</p>
<p><strong>The rules:</strong> the report runs at <code>NOW</code> (Friday 5 pm). A ticket's time is from opened to closed, or to <code>NOW</code> if still open. The SLA targets are in <code>SLA_HOURS</code>. A "problem candidate" (ITIL problem management) is a caller or asset with 4 or more tickets in the week.</p>
<p><strong>New tools:</strong> <code>datetime.strptime(text, "%Y-%m-%d %H:%M")</code> reads a date; subtracting two datetimes gives a gap, and <code>.total_seconds() / 3600</code> turns it into hours. <code>Counter(...)</code> from <code>collections</code> counts things, and <code>.most_common()</code> sorts by count.</p>
<p>Seven parts, one at a time. Each part's tests check only that part. Turn on step-by-step hints for nudges, or ask the AI coach. It gives hints, not answers.</p>`,
        files: { "tickets.csv": TICKETS },
        starter: head + "\n# Part 1: load the tickets\n",
        parts: [
          { task: "Load <code>tickets.csv</code> into <code>tickets</code> (a list of dictionaries) and count the open ones into <code>open_count</code>. Print <code>42 tickets, 6 still open</code>.", tests: C`assert len(tickets) == 42, "tickets should have 42 rows, got " + str(len(tickets))
assert tickets[0]["id"].startswith("INC-"), "Use csv.DictReader so each ticket is a dictionary"
assert open_count == 6, "6 tickets have status Open, got " + repr(open_count)
assert "42 tickets, 6 still open" in __out__, "Print: 42 tickets, 6 still open"`, hints: ["Unit 4: with open(...) as f: tickets = list(csv.DictReader(f))", "sum(1 for t in tickets if t[\"status\"] == \"Open\")"], answer: p1 },
          { task: "Write <code>parse(ts)</code> to turn <code>\"2026-11-23 08:15\"</code> into a datetime, and <code>hours_open(t, now=NOW)</code>: hours from opened to closed (or to <code>now</code> if <code>closed</code> is empty), rounded to 1 decimal.", tests: C`assert parse("2026-11-23 08:15") == datetime(2026, 11, 23, 8, 15), "parse should return a datetime"
assert hours_open({"opened": "2026-11-23 08:00", "closed": "2026-11-23 10:30"}) == 2.5, "08:00 to 10:30 is 2.5 hours"
assert hours_open({"opened": "2026-11-28 09:00", "closed": ""}) == 8.0, "An open ticket counts up to NOW (17:00): 8.0 hours"
assert hours_open({"opened": "2026-11-23 08:00", "closed": "2026-11-24 08:20"}) == 24.3, "Round to 1 decimal: 24.3"`, hints: ["datetime.strptime(ts, \"%Y-%m-%d %H:%M\")", "end = parse(t[\"closed\"]) if t[\"closed\"] else now", "(end - start).total_seconds() / 3600, then round(..., 1)"], answer: p2 },
          { task: "Count tickets per category into <code>by_category</code> with <code>Counter</code>, and print them busiest first, like <code>Password reset   12</code>.", tests: C`assert dict(by_category) == {"Password reset": 12, "Network": 9, "Hardware": 7, "Printer": 5, "Access request": 4, "Email": 3, "Software": 2}, "Category counts are off: " + repr(dict(by_category))
lines = [l.strip() for l in __out__.splitlines()]
i = next((k for k, l in enumerate(lines) if l.startswith("Password reset")), -1)
assert i >= 0 and lines[i + 1].startswith("Network"), "Print busiest first: Password reset, then Network…"`, hints: ["by_category = Counter(t[\"category\"] for t in tickets)", "for cat, n in by_category.most_common(): print(f\"{cat:<16}{n:>3}\")"], answer: p3 },
          { task: "Write <code>avg_resolution(tickets)</code>: for <em>closed</em> tickets only, the average hours per priority, rounded to 1 decimal, as a dictionary like <code>{\"P1\": 4.4, ...}</code>.", tests: C`r = avg_resolution(tickets)
assert r == {"P1": 4.4, "P2": 5.8, "P3": 15.7, "P4": 54.0}, "Expected {'P1': 4.4, 'P2': 5.8, 'P3': 15.7, 'P4': 54.0}, got " + repr(r)
assert avg_resolution([{"status": "Open", "priority": "P1", "opened": "2026-11-28 09:00", "closed": ""}]) == {}, "Skip tickets that aren't Closed"`, hints: ["Collect a list of hours per priority in a dictionary: totals.setdefault(p, []).append(h)", "Then {p: round(sum(h) / len(h), 1) for p, h in totals.items()}"], answer: p4 },
          { task: "Write <code>breaches(tickets, now=NOW)</code>: the sorted IDs of tickets whose hours are over their priority's SLA. Store the result in <code>late</code> and print <code>10 SLA breaches: INC-…</code>.", tests: C`assert late == ["INC-4406", "INC-4413", "INC-4420", "INC-4424", "INC-4427", "INC-4431", "INC-4438", "INC-4439", "INC-4441", "INC-4442"], "Breaches are off: " + repr(late)
assert breaches([{"id": "X", "priority": "P1", "opened": "2026-11-28 12:00", "closed": "2026-11-28 15:00"}]) == [], "3 hours is inside a 4-hour P1 SLA"
assert "10 SLA breaches" in __out__, "Print the count and the IDs"`, hints: ["hours_open(t, now) > SLA_HOURS[t[\"priority\"]]", "sorted(t[\"id\"] for t in tickets if ...)"], answer: p5 },
          { task: "Write <code>repeats(tickets, field, minimum=4)</code>: <code>(value, count)</code> pairs for values with at least <code>minimum</code> tickets, most first (ties alphabetical). Find <code>problem_people</code> (field <code>requester</code>) and <code>problem_assets</code> (field <code>asset</code>).", tests: C`assert problem_people == [("dbrooks", 8), ("abaker", 5)], "Repeat callers: expected dbrooks (8) and abaker (5), got " + repr(problem_people)
assert problem_assets == [("LT-1005", 4), ("LT-1017", 4)], "Repeat assets: expected LT-1005 and LT-1017 (4 each), got " + repr(problem_assets)
assert repeats(tickets, "category", 9) == [("Password reset", 12), ("Network", 9)], "repeats should work for any field and minimum"`, hints: ["counts = Counter(t[field] for t in tickets)", "Keep (k, n) where n >= minimum, then sorted(..., key=lambda kn: (-kn[1], kn[0]))"], answer: p6 },
          { task: "Write the outputs. <code>report.md</code>: a <code># Weekly service desk report</code> title, a summary line, a <code>| Category | Tickets |</code> table, an average-resolution table, the breach list and the problem candidates. <code>email.txt</code>: starts with <code>Subject: Service desk weekly summary</code> and summarizes the numbers.", tests: C`r = open("report.md").read()
assert r.startswith("# Weekly service desk report"), "report.md should start with the title line"
assert "| Category | Tickets |" in r and "| Password reset | 12 |" in r, "Include the category table"
assert "| P4 | 54.0 |" in r, "Include the average-resolution table"
assert all(i in r for i in ["INC-4406", "INC-4442"]), "List the SLA breaches"
assert "LT-1017" in r and "dbrooks" in r, "List the problem candidates"
e = open("email.txt").read()
assert e.startswith("Subject: Service desk weekly summary"), "email.txt should start with the Subject line"
assert "42 tickets" in e and "10 tickets" in e, "The email should give the ticket count and the number of SLA misses"`, hints: ["Build a list of lines, then f.write(\"\\n\".join(lines) + \"\\n\").", "A Markdown table row is just f\"| {c} | {n} |\"", "A triple-quoted f-string makes the email easy to write."], answer: p7 },
        ],
      },
      {
        id: "py-r9", kind: "recap", title: "Recap: automating your job", minutes: 4, obj: "Theory check for this unit",
        questions: [
          { q: "Why calculate an open ticket's age up to NOW instead of skipping it?", a: ["Open tickets can be breaching the SLA right now", "Python can't skip rows", "It makes the average bigger", "Closed tickets don't count"], c: 0, why: "An open P2 from yesterday is already a breach; leaving it out hides it." },
          { q: "In ITIL, several tickets for the same laptop suggest…", a: ["A problem to investigate for a root cause", "The user needs training", "Closing tickets faster", "A change request"], c: 0, why: "Incidents restore service; problem management finds the cause." },
          { q: "What does Counter(...).most_common() return?", a: ["(value, count) pairs, highest count first", "Only the top value", "A sorted list of values", "The total count"], c: 0, why: "most_common(1) gives just the top pair." },
          { q: "Best way to share this automation with your team?", a: ["Put it in a Git repo with a README", "Email the .py file around", "Paste it into the ticket", "Keep it on your desktop"], c: 0, why: "Git gives history, review and one source of truth (see the Git course)." },
        ],
      },
    ],
  });
})(window.HTC);
