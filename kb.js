// Knowledge base: the "Help" articles a technician looks up mid-ticket.
// Bodies are trusted, hand-written HTML.
(function (HTC) {
  "use strict";

  HTC.data.kb = [
    {
      id: "kb-mailbox",
      title: "Mailbox full: use the online archive",
      area: "Email",
      body: `<p>Mailboxes have a licensed size limit (50 GB here). When one fills up, the user can't send or receive.</p>
<ol><li>Open the user in <strong>Mail Admin</strong> and check the size.</li><li>Don't raise the quota past the license, and don't delete the user's mail.</li><li>Turn on the <strong>online archive</strong>. Mail older than a year moves into an Archive folder the user still sees in Outlook.</li></ol>`,
    },
    {
      id: "kb-quarantine",
      title: "Releasing email from quarantine",
      area: "Security",
      body: `<p>The mail filter holds suspicious messages in <strong>quarantine</strong>. Real mail sometimes gets caught, often marked "Bulk".</p>
<ol><li>In <strong>Mail Security</strong>, find the message by the exact sender and subject the user expects.</li><li>Compare the sender's domain letter by letter. Attackers use look-alikes such as a capital I for a lowercase l, or a zero for an o.</li><li>Release only the real message. Never release anything marked Phishing.</li></ol>`,
    },
    {
      id: "kb-servers",
      title: "Server Room: what Tier 1 may touch",
      area: "Servers",
      body: `<p>Tier 1 may <strong>restart the Print Spooler</strong> on print01 when print jobs are stuck for many users. Everything else on a server, and any server that is offline or not responding, goes to the <strong>Server Team</strong>.</p>`,
    },
    {
      id: "kb-identity",
      title: "Verify identity before any account change",
      area: "Access",
      body: `<p>Never reset a password, unlock an account or reset MFA until the caller proves who they are. Attackers call help desks pretending to be employees; this is called <strong>vishing</strong> or social engineering.</p>
<ol><li>In <strong>Chat</strong>, ask the caller for their employee ID and their manager's name. Never read the details to them; they have to tell you.</li><li>Open the user in <strong>Directory</strong>, click <strong>Verify identity</strong>, and <strong>Send code</strong>: a 6-digit code goes by text to the mobile number on file. Ask the caller to read it back in Chat.</li>
<li>Compare all three answers (ID, manager, code) with the record.</li><li>All three match: choose <strong>Identity verified</strong>. Anything doesn't match, or no code: choose <strong>Identity failed</strong>, make no changes, and escalate to <strong>Security Operations</strong>.</li></ol>
<p class="muted small">A+ 220-1202 Security: social engineering. Security+: identity proofing.</p>`,
    },
    {
      id: "kb-lockout",
      title: "Account locked vs. password forgotten",
      area: "Access",
      body: `<p>A <strong>locked</strong> account is blocked after too many wrong passwords. If the user knows their password, <strong>unlock</strong> it; don't reset it. A reset when it isn't needed costs the user time and can break saved logins on their phone.</p>
<p>A <strong>forgotten</strong> password needs a reset. Set a temporary password and tick <strong>User must change password at next sign-in</strong> so only the user knows the final one.</p>`,
    },
    {
      id: "kb-priority",
      title: "Setting priority: impact × urgency",
      area: "ITIL",
      body: `<p><strong>Impact</strong> is how many people or how much of the business is affected. <strong>Urgency</strong> is how fast it hurts: can they still work?</p>
<div class="scroll"><table><thead><tr><th>Impact \\ Urgency</th><th>High (can't work)</th><th>Medium (slowed down)</th><th>Low (can work)</th></tr></thead>
<tbody><tr><td>High (whole site or many teams)</td><td>P1</td><td>P2</td><td>P3</td></tr>
<tr><td>Medium (a department or team)</td><td>P2</td><td>P3</td><td>P4</td></tr>
<tr><td>Low (one person)</td><td>P3</td><td>P4</td><td>P4</td></tr></tbody></table></div>
<p class="muted small">ITIL 4 Foundation: incident management practice.</p>`,
    },
    {
      id: "kb-type",
      title: "Incident or service request?",
      area: "ITIL",
      body: `<p>An <strong>incident</strong> is something broken or degraded: \"I can't print\", \"no internet\", \"the file server is down\".</p>
<p>A <strong>service request</strong> is asking for something normal that's already approved or routine: \"reset my password\", \"add me to a group\", \"install approved software\", \"new hire setup\".</p>
<p>Tip: a forgotten password is a request; a lockout is logged as an incident because the user can't work. Each ticket's standard operating procedure (Policies and procedures page) says which one to use.</p>`,
    },
    {
      id: "kb-remote",
      title: "Remote sessions: always ask first",
      area: "Security",
      body: `<p>Before you connect to someone's computer, tell them who you are and ask permission. In the simulator, choose <strong>Connect with permission</strong>. Connecting without asking is a privacy violation in most organizations and a finding in an audit.</p>`,
    },
    {
      id: "kb-apipa",
      title: "IP address starts with 169.254 (APIPA)",
      area: "Network",
      body: `<p>An address of <code>169.254.x.x</code> means the computer asked for an address and no DHCP server answered, so Windows gave itself one. That computer can't reach the internet.</p>
<ol><li>Run <code>ipconfig /all</code> and check <strong>DHCP Enabled</strong>.</li><li>If someone set a static address, switch the adapter back to <strong>Obtain an IP address automatically</strong> (Network panel).</li><li>Run <code>ipconfig /release</code> then <code>ipconfig /renew</code>.</li><li>Confirm with <code>ipconfig</code> and <code>ping 8.8.8.8</code>.</li></ol>
<p class="muted small">A+ 220-1201 Networking and troubleshooting.</p>`,
    },
    {
      id: "kb-dns",
      title: "A site works for others but not one PC",
      area: "Network",
      body: `<p>If one computer reaches a server by IP but not by name, or goes to an old address after a server move, its <strong>DNS cache</strong> is stale.</p>
<ol><li><code>nslookup intranet.corp.local</code> to see which address it resolves to.</li><li><code>ipconfig /flushdns</code> to clear the cache.</li><li>Check again with <code>nslookup</code> or <code>ping</code>.</li></ol>`,
    },
    {
      id: "kb-timezone",
      title: "Wrong time zone and sign-in errors",
      area: "Software",
      body: `<p>Corporate sign-in (Kerberos) fails when a computer's clock is more than 5 minutes off from the domain controller. A wrong <strong>time zone</strong> is a common cause after travel or a reimage.</p>
<p>Open <strong>System</strong> in Remote Desktop and set the user's correct time zone. Our offices run on <strong>Central Standard Time</strong>.</p>`,
    },
    {
      id: "kb-printer",
      title: "Adding a network printer",
      area: "Hardware",
      body: `<p>Office printers are shared from the print server as <code>\\\\print01\\&lt;name&gt;</code>. Open <strong>Printers</strong> in Remote Desktop, add the printer the user named, and set it as <strong>default</strong> if they print there most.</p>`,
    },
    {
      id: "kb-drive",
      title: "Mapping a network drive",
      area: "Software",
      body: `<p>Department shares live on the file server. Map them in <strong>Drives</strong> with the letter and path from the ticket, for example <code>S:</code> → <code>\\\\fs01\\shared</code>. From a command line it's <code>net use S: \\\\fs01\\shared</code>.</p>`,
    },
    {
      id: "kb-gpo",
      title: "Policy changes haven't reached a PC",
      area: "Software",
      body: `<p>Group Policy refreshes about every 90 minutes. If a user needs a new policy now (a printer or drive pushed by IT, a new setting), run <code>gpupdate /force</code> on their PC, then have them sign out and back in if asked.</p>`,
    },
    {
      id: "kb-display",
      title: "Second monitor shows the same screen or nothing",
      area: "Hardware",
      body: `<p>Check the cable first, then the display mode. <strong>Duplicate</strong> mirrors the screen; <strong>Extend</strong> gives a second desktop; <strong>Second screen only</strong> turns the laptop screen off. Most people want <strong>Extend</strong>. Shortcut on the user's PC: Windows key + P.</p>`,
    },
    {
      id: "kb-software",
      title: "Software installs",
      area: "Software",
      body: `<p>Install only approved software, from <strong>Software Center</strong> in Remote Desktop. If the app isn't listed there, it needs a license or approval: escalate to <strong>Software Licensing</strong> instead of downloading it from the internet.</p>`,
    },
    {
      id: "kb-disk",
      title: "Disk almost full",
      area: "Hardware",
      body: `<p>Windows slows down and updates fail when the system drive is nearly full. Run <strong>Disk Cleanup</strong> from the Storage panel to clear temp files and old update files, then confirm free space went up. Never delete the user's documents to make room.</p>`,
    },
    {
      id: "kb-phish",
      title: "Reported phishing email",
      area: "Security",
      body: `<p>Thank the user for reporting it. Ask whether they clicked a link, opened an attachment or entered a password: that decides urgency. Don't open the link yourself.</p>
<p>Escalate to <strong>Security Operations</strong> with the sender, subject and what the user did. If they entered their password, priority goes up: the account may be compromised.</p>`,
    },
    {
      id: "kb-escalate",
      title: "Who to escalate to",
      area: "ITIL",
      body: `<ul><li><strong>Network Operations</strong>: outages affecting many users, switches, Wi-Fi, internet links.</li><li><strong>Server Team</strong>: a server or shared service is down (file server, email, application servers).</li><li><strong>Security Operations</strong>: phishing, compromised accounts, failed identity checks, malware.</li><li><strong>Desktop Engineering</strong>: hardware replacement, reimaging, problems Tier 1 tools can't fix.</li><li><strong>Software Licensing</strong>: software that isn't approved or available in Software Center.</li></ul>
<p>Escalating doesn't mean giving up: write clear notes so the next team doesn't repeat your work.</p>`,
    },
    {
      id: "kb-notes",
      title: "Writing good ticket notes",
      area: "ITIL",
      body: `<p>Notes are for the next technician and for audits. Write what you found, what you did and how you confirmed it worked, in that order.</p>
<p><em>Example:</em> \"User locked out after 5 bad attempts. Verified identity (employee ID and manager match). Unlocked account, user signed in successfully. No reset needed.\"</p>`,
    },
    {
      id: "kb-cmd",
      title: "Command reference (Windows)",
      area: "Network",
      body: `<table><tbody>
<tr><td><code>ipconfig</code></td><td>Show IP address, mask, gateway</td></tr>
<tr><td><code>ipconfig /all</code></td><td>Also DHCP and DNS details</td></tr>
<tr><td><code>ipconfig /release</code>, <code>/renew</code></td><td>Drop and request a DHCP address</td></tr>
<tr><td><code>ipconfig /flushdns</code></td><td>Clear the DNS cache</td></tr>
<tr><td><code>ping &lt;host&gt;</code></td><td>Test reachability</td></tr>
<tr><td><code>nslookup &lt;name&gt;</code></td><td>See what a name resolves to</td></tr>
<tr><td><code>gpupdate /force</code></td><td>Apply Group Policy now</td></tr>
<tr><td><code>net use</code></td><td>List or map network drives</td></tr>
<tr><td><code>hostname</code>, <code>whoami</code></td><td>Computer name, signed-in user</td></tr>
</tbody></table>`,
    },
  ];

  HTC.kbById = (id) => HTC.data.kb.find((a) => a.id === id);
})(window.HTC);
