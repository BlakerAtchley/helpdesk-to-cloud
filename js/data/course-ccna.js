// Cisco CCNA course: from "what is a router?" to a secured branch router reachable over SSH.
// Practice happens on a simulated Cisco IOS console. check(sim, last): sim = router state,
// last = { cmd } for the command just entered.
(function (HTC) {
  "use strict";
  const ran = (last, re) => !!last && re.test(last.cmd);
  const SHOW = (what) => new RegExp("^(do\\s+)?sh(o(w)?)?\\s+" + what, "i");
  const ex = (lines) => `<div class="example">${lines}</div>`;
  const g0 = (s) => s.interfaces["GigabitEthernet0/0"];
  const g1 = (s) => s.interfaces["GigabitEthernet0/1"];
  /** Start a lesson already past "Press RETURN" and in privileged mode, if a lesson wants it. */
  const ready = (s) => { s.awaitReturn = false; };
  const sw = (lab, id) => HTC.netlab.dev(lab, id).state;
  const pinged = (lab, pcId, ip, ok) => { const p = HTC.netlab.dev(lab, pcId).state.lastPing; return !!p && p.to === ip && p.ok === ok; };
  const pcAt = (id, x, ip) => ({ id, kind: "pc", x, y: 230, ip, mask: "255.255.255.0" });
  const pcState = (lab, id) => HTC.netlab.dev(lab, id).state;
  /** Is this PC's address a usable host in the given subnet, with the right mask and the first-usable gateway? */
  const addrOk = (lab, id, net, p) => {
    const pc = pcState(lab, id), i = HTC.subnet.info(net, p);
    if (!pc.ip || pc.mask !== i.mask || pc.gw !== i.first) return false;
    const x = HTC.subnet.toInt(pc.ip);
    return x > HTC.subnet.toInt(i.first) && x < HTC.subnet.toInt(i.broadcast);
  };
  const uniq = (lab) => { const ips = lab.devices.filter((d) => d.kind === "pc" && d.state.ip).map((d) => d.state.ip); return new Set(ips).size === ips.length; };
  const lastOk = (lab, id, ok) => { const p = pcState(lab, id).lastPing; return !!p && p.ok === ok; };
  /** One switch with n PCs on Fa0/1..n, all in VLAN 1 and one address range. */
  const flat = (n) => ({
    devices: [{ id: "SW1", kind: "switch", x: 380, y: 70 }].concat(Array.from({ length: n }, (_, i) => pcAt("PC" + (i + 1), 380 + (i - (n - 1) / 2) * 170, "192.168.1." + (11 + i)))),
    links: Array.from({ length: n }, (_, i) => ["PC" + (i + 1), "eth0", "SW1", "Fa0/" + (i + 1)]),
  });

  HTC.data.courses = HTC.data.courses || {};
  HTC.data.courses.ccna = {
    id: "ccna",
    title: "Networking",
    sim: "ios",
    examMap: {
      title: "CCNA 200-301 v2.0 exam map",
      note: "Testing from February 3, 2027 (v1.1 runs through February 2, 2027)",
      source: "Domains and weights from Cisco's published CCNA 200-301 v2.0 exam topics. Check cisco.com for the current list before you book.",
      domains: [
        { name: "1. Network infrastructure and connectivity", weight: 25, units: ["Unit 1", "Unit 2", "Unit 4"], next: "IPv6, DHCP, wireless, cabling" },
        { name: "2. Switching and network access", weight: 25, units: ["Unit 3", "Unit 5"], next: "EtherChannel, Rapid PVST+, CDP/LLDP" },
        { name: "3. IP routing", weight: 20, units: ["Unit 5"], next: "OSPF, floating routes, HSRP" },
        { name: "4. Network services and security", weight: 20, units: ["Unit 1", "Unit 2"], next: "ACLs, NAT/PAT, port security, AAA" },
        { name: "5. AI, network operations and management", weight: 10, units: [], next: "Syslog, SNMP, Ansible (see the Python course)" },
      ],
    },
    units: [
      {
        title: "Unit 1: Meet the router",
        items: [
          {
            id: "cc-01", kind: "lesson", title: "What a router does", minutes: 8,
            obj: "CCNA v2.0 1 network infrastructure",
            learn: `<p>A <strong>network</strong> is a group of devices that can talk to each other: laptops, printers, servers. Every device has an <strong>IP address</strong>, like a street address, so data knows where to go.</p>
<p>A <strong>switch</strong> connects devices <em>inside</em> one network (one office floor). A <strong>router</strong> connects <em>different</em> networks together: your office to the internet, or a branch office to headquarters. It decides where each piece of data goes next.</p>
${ex("[Laptops] ── switch ── <span class=\"c\">ROUTER</span> ── internet / other offices")}
<p>Cisco routers run an operating system called <strong>IOS</strong>. You manage it by typing commands, usually through a <strong>console cable</strong> plugged straight into the router (that's what this practice window is), or later over the network with SSH.</p>
<p>When a router finishes starting up it says <strong>Press RETURN to get started</strong>. After that you'll see the prompt:</p>
${ex("Router&gt;")}
<p><code>Router</code> is its name and <code>&gt;</code> means you can only look, not change. <code>show version</code> tells you about the router: model, software and how long it's been running.</p>`,
            steps: [
              { text: "The router has finished booting. Click the console and press <kbd>Enter</kbd> to get started.", check: (s) => !s.awaitReturn, hint: "Just press Enter.", answer: "(press Enter)" },
              { text: "Ask the router about itself.", check: (s, l) => ran(l, SHOW("ver")), hint: "show version (sh ver works too).", answer: "show version" },
              { text: "Find out how long it has been running: look in that output for <strong>uptime</strong>, then show the current time on the router.", check: (s, l) => ran(l, SHOW("cl")), hint: "show clock", answer: "show clock" },
            ],
          },
          {
            id: "cc-02", kind: "lesson", title: "Modes: look, manage, configure", minutes: 10,
            obj: "CCNA v2.0 4.1 device management access",
            setup: ready,
            learn: `<p>IOS has levels, like doors you go through. The end of the prompt tells you which room you're in:</p>
<div class="scroll"><table><thead><tr><th>Prompt</th><th>Mode</th><th>What you can do</th><th>Get there with</th></tr></thead><tbody>
<tr><td><code>Router&gt;</code></td><td>User EXEC</td><td>Look at a few things</td><td>(where you start)</td></tr>
<tr><td><code>Router#</code></td><td>Privileged EXEC</td><td>See everything, save, restart</td><td><code>enable</code></td></tr>
<tr><td><code>Router(config)#</code></td><td>Global configuration</td><td>Change settings</td><td><code>configure terminal</code></td></tr>
</tbody></table></div>
<p><code>exit</code> goes back one level. <code>end</code> jumps straight back to <code>#</code>. <code>disable</code> drops from <code>#</code> to <code>&gt;</code>.</p>
<p>Two habits professionals rely on:</p>
<ul><li><strong>Short forms:</strong> IOS accepts any unique start of a word. <code>conf t</code> = <code>configure terminal</code>, <code>sh run</code> = <code>show running-config</code>. <kbd>Tab</kbd> completes the word for you.</li>
<li><strong>Help:</strong> type <code>?</code> to list every command allowed in the mode you're in.</li></ul>`,
            steps: [
              { text: "Enter privileged EXEC mode. Watch the prompt change from <code>&gt;</code> to <code>#</code>.", check: (s) => s.mode === "priv", hint: "One word that enables more commands.", answer: "enable" },
              { text: "Type <code>?</code> to see what you can do here.", check: (s, l) => s.mode === "priv" && ran(l, /\?$/), hint: "Just a question mark.", answer: "?" },
              { text: "Enter global configuration mode using the short form.", check: (s, l) => s.mode === "config" && ran(l, /^conf\w*\s+t\w*$/i), hint: "conf t", answer: "conf t" },
              { text: "Leave configuration mode in one step.", check: (s, l) => s.mode === "priv" && ran(l, /^(end|exit)$/), hint: "end (or exit).", answer: "end" },
              { text: "Drop back down to user EXEC.", check: (s) => s.mode === "user", hint: "The opposite of enable.", answer: "disable" },
            ],
          },
          {
            id: "cc-03", kind: "lesson", title: "Name it and save it", minutes: 10,
            obj: "CCNA v2.0 5.3 configuration management basics",
            setup: ready,
            learn: `<p>A router keeps two copies of its settings:</p>
<ul><li><strong>running-config</strong>: the settings in use right now, in memory. Changes happen here instantly.</li>
<li><strong>startup-config</strong>: the saved copy loaded at power-on.</li></ul>
<p>If you don't save, every change is lost when the router restarts. Save with <code>copy running-config startup-config</code> (short: <code>copy run start</code>, or the older <code>write</code>).</p>
${ex("Router(config)# hostname BR1\nBR1(config)# end\nBR1# copy running-config startup-config\nDestination filename [startup-config]?\n[OK]")}
<p>Giving every device a clear <strong>hostname</strong> matters: when you manage 200 routers, the prompt is how you know which one you're about to change.</p>`,
            steps: [
              { text: "Get to global configuration mode.", check: (s) => s.mode === "config", hint: "enable, then conf t.", answer: "enable   then   configure terminal" },
              { text: "Name the router <code>BR1</code>.", check: (s) => s.hostname === "BR1", hint: "hostname NAME", answer: "hostname BR1" },
              { text: "Go back to privileged EXEC.", check: (s) => s.mode === "priv", hint: "end", answer: "end" },
              { text: "Look at the running configuration and find your hostname in it.", check: (s, l) => ran(l, SHOW("run")), hint: "show running-config (sh run).", answer: "show running-config" },
              { text: "Save it so it survives a restart.", check: (s) => s.saved && /hostname BR1/.test(s.savedConfig || ""), hint: "copy running-config startup-config", answer: "copy running-config startup-config" },
            ],
          },
          {
            id: "cc-04", kind: "lesson", title: "Passwords on the router", minutes: 12,
            obj: "CCNA v2.0 4.1 local users and management access",
            setup: ready,
            learn: `<p>Out of the box, anyone with a console cable can walk up and take full control. Lock it down:</p>
<ul><li><code>enable secret PASSWORD</code>: needed to get from <code>&gt;</code> to <code>#</code>. "Secret" means it's stored scrambled (hashed).</li>
<li><code>line console 0</code> then <code>password PASSWORD</code> and <code>login</code>: asks for a password on the console port. Without <code>login</code>, the password is never asked for.</li>
<li><code>service password-encryption</code>: hides other passwords in the configuration so nobody can read them over your shoulder.</li></ul>
${ex("R1(config)# enable secret Cl@ss2027\nR1(config)# line console 0\nR1(config-line)# password C0ns0le!\nR1(config-line)# login\nR1(config-line)# exit\nR1(config)# service password-encryption")}
<p>From configuration mode you can still run a show command by putting <code>do</code> in front: <code>do show run</code>.</p>`,
            steps: [
              { text: "Get to global configuration mode.", check: (s) => s.mode === "config", hint: "enable, then conf t.", answer: "enable   then   conf t" },
              { text: "Set the enable secret to <code>Cl@ss2027</code>.", check: (s) => s.enableSecret === "Cl@ss2027", hint: "enable secret PASSWORD", answer: "enable secret Cl@ss2027" },
              { text: "Go to console line 0.", check: (s) => s.mode === "line" && s.line === "con", hint: "line console 0", answer: "line console 0" },
              { text: "Set the console password to <code>C0ns0le!</code> and make the router ask for it.", check: (s) => s.lines.con.password === "C0ns0le!" && s.lines.con.login, hint: "Two commands: password ..., then login.", answer: "password C0ns0le!   then   login" },
              { text: "Back in global configuration, scramble the plain-text passwords.", check: (s) => s.spe, hint: "exit, then service password-encryption.", answer: "exit   then   service password-encryption" },
              { text: "Check your work without leaving configuration mode.", check: (s, l) => ran(l, /^do\s+sh(o(w)?)?\s+run/i), hint: "Put do in front of the show command.", answer: "do show running-config" },
            ],
          },
          {
            id: "cc-r1", kind: "recap", title: "Recap: check what you learned", minutes: 3,
            obj: "Theory check for this unit",
            questions: [
              { q: "The prompt Router# means you are in\u2026", a: ["Privileged EXEC mode", "User EXEC mode", "Global configuration mode", "Interface configuration mode"], c: 0, why: "> is user EXEC, # is privileged EXEC, (config)# is configuration." },
              { q: "How do you keep changes after a restart?", a: ["copy running-config startup-config", "show running-config", "configure terminal", "disable"], c: 0, why: "The running config lives in memory; save it to startup-config." },
              { q: "Why use enable secret instead of enable password?", a: ["It's stored hashed, not in plain text", "It's shorter to type", "It works without a console cable", "It turns on SSH"], c: 0, why: "secret is hashed in the configuration." },
            ],
          },
          {
            id: "cc-p1", kind: "project", title: "Project: Day one at the Dallas branch", minutes: 15,
            obj: "Uses lessons 1 to 4",
            brief: `<p>A new router just arrived at the Dallas branch and it's still on factory settings. Your lead's work order:</p>
<ol><li>Name it <code>DAL-R1</code>.</li>
<li>Protect privileged mode with the secret <code>Br@nch2027</code>.</li>
<li>Protect the console with the password <code>DalC0n!</code>, and make sure it's actually asked for.</li>
<li>Show a warning to anyone who connects: <code>banner motd #Authorized access only#</code> (the <code>#</code> marks start and end the message).</li>
<li>Hide plain-text passwords in the configuration.</li>
<li>Save, so it all survives a power cut.</li></ol>`,
            steps: [
              { text: "Start the console session.", check: (s) => !s.awaitReturn, hint: "Press Enter.", answer: "(press Enter)" },
              { text: "Name the router <code>DAL-R1</code>.", check: (s) => s.hostname === "DAL-R1", hint: "enable, conf t, hostname.", answer: "enable   conf t   hostname DAL-R1" },
              { text: "Set the enable secret.", check: (s) => s.enableSecret === "Br@nch2027", hint: "Lesson 4.", answer: "enable secret Br@nch2027" },
              { text: "Protect the console line and require the password.", check: (s) => s.lines.con.password === "DalC0n!" && s.lines.con.login, hint: "line console 0, password, login.", answer: "line console 0   password DalC0n!   login" },
              { text: "Add the warning banner.", check: (s) => /authorized access only/i.test(s.banner), hint: "From global configuration (exit the line first).", answer: "banner motd #Authorized access only#" },
              { text: "Turn on password encryption.", check: (s) => s.spe, hint: "service ...", answer: "service password-encryption" },
              { text: "Save the configuration.", check: (s) => s.saved && /DAL-R1/.test(s.savedConfig || "") && /banner/.test(s.savedConfig || ""), hint: "Save after everything else is done. From config mode: do copy run start, or end first.", answer: "end   then   copy running-config startup-config" },
            ],
          },
        ],
      },
      {
        title: "Unit 2: Connect it",
        items: [
          {
            id: "cc-05", kind: "lesson", title: "IP addresses and subnet masks", minutes: 12,
            obj: "CCNA v2.0 1.3 IPv4 addressing",
            setup: ready,
            learn: `<p>An IPv4 address is four numbers from 0 to 255 separated by dots: <code>192.168.10.1</code>. Each number is called an <strong>octet</strong>.</p>
<p>The <strong>subnet mask</strong> says which part of the address names the <em>network</em> and which part names the <em>device</em>:</p>
${ex("Address  192.168.10.25\nMask     255.255.255.0     <span class=\"d\">(also written /24)</span>\n         └── network ──┘└ device\nNetwork  192.168.10.0      <span class=\"d\">devices .1 to .254 share it</span>")}
<p>Devices on the same network talk directly. To reach anything else, they send data to the <strong>default gateway</strong>, which is usually the router's address on that network (often <code>.1</code>).</p>
<p><strong>Private addresses</strong> are used inside organizations and never on the public internet: <code>10.x.x.x</code>, <code>172.16.x.x</code> to <code>172.31.x.x</code>, and <code>192.168.x.x</code>.</p>
<p><code>show ip interface brief</code> is the command you'll type most as a network engineer: one line per port, with its address and whether it's up.</p>`,
            steps: [
              { text: "Go to privileged EXEC.", check: (s) => s.mode === "priv", hint: "enable", answer: "enable" },
              { text: "Show the one-line summary of every interface. Notice they're all <em>unassigned</em> and <em>administratively down</em>.", check: (s, l) => ran(l, SHOW("ip\\s+int\\w*\\s+br")), hint: "show ip interface brief (sh ip int br).", answer: "show ip interface brief" },
              { text: "Show the routing table: with no addresses yet, the router knows no networks.", check: (s, l) => ran(l, SHOW("ip\\s+ro")), hint: "show ip route", answer: "show ip route" },
            ],
          },
          {
            id: "cc-06", kind: "lesson", title: "Configure an interface", minutes: 12,
            obj: "CCNA v2.0 1.3 IPv4 addressing · 2.4 show commands",
            setup: ready,
            learn: `<p>Router ports are called <strong>interfaces</strong>, like <code>GigabitEthernet0/0</code> (short: <code>g0/0</code>). To use one, go into it, give it an address, and turn it on: router interfaces start <strong>shut down</strong> on purpose.</p>
${ex("R1(config)# interface g0/0\nR1(config-if)# description LAN for Floor 2\nR1(config-if)# ip address 192.168.10.1 255.255.255.0\nR1(config-if)# no shutdown\n%LINK-5-CHANGED: Interface GigabitEthernet0/0, changed state to up")}
<p>In IOS, <code>no</code> in front of a command undoes it. So <code>no shutdown</code> means "turn on".</p>
<p>A <strong>description</strong> doesn't change how anything works, but it tells the next engineer what's plugged in there.</p>`,
            steps: [
              { text: "Get to global configuration mode.", check: (s) => s.mode === "config" || s.mode === "if", hint: "enable, then conf t.", answer: "enable   then   conf t" },
              { text: "Enter interface <code>GigabitEthernet0/0</code>.", check: (s) => s.mode === "if" && s.iface === "GigabitEthernet0/0", hint: "interface g0/0", answer: "interface g0/0" },
              { text: "Describe it as <code>LAN</code>.", check: (s) => /lan/i.test(g0(s).desc), hint: "description TEXT", answer: "description LAN" },
              { text: "Give it address <code>192.168.10.1</code> with mask <code>255.255.255.0</code>.", check: (s) => g0(s).ip === "192.168.10.1" && g0(s).mask === "255.255.255.0", hint: "ip address ADDRESS MASK", answer: "ip address 192.168.10.1 255.255.255.0" },
              { text: "Turn the interface on.", check: (s) => g0(s).up, hint: "Undo shutdown.", answer: "no shutdown" },
              { text: "Check the summary: G0/0 should be up/up with its address.", check: (s, l) => ran(l, SHOW("ip\\s+int\\w*\\s+br")), hint: "do show ip interface brief (or end first).", answer: "do show ip interface brief" },
            ],
          },
          {
            id: "cc-07", kind: "lesson", title: "Test it: show and ping", minutes: 10,
            obj: "CCNA v2.0 2.4 troubleshooting with show and ping",
            setup: (s) => { ready(s); s.hostname = "R1"; Object.assign(g0(s), { ip: "192.168.10.1", mask: "255.255.255.0", up: true, desc: "LAN" }); },
            learn: `<p>After every change, <strong>verify</strong>. Three commands cover most of it:</p>
<ul><li><code>show ip interface brief</code>: is the interface up, with the right address?</li>
<li><code>show ip route</code>: which networks does the router know? A <code>C</code> means "directly connected".</li>
<li><code>ping ADDRESS</code>: can I actually reach it? <code>!</code> is a reply, <code>.</code> is a timeout.</li></ul>
${ex("R1# ping 192.168.10.20\nSending 5, 100-byte ICMP Echos to 192.168.10.20, timeout is 2 seconds:\n<span class=\"g\">!!!!!</span>\nSuccess rate is 100 percent (5/5)")}
<p>A failed ping to the internet here isn't a mistake: the router has no route to it yet (that comes with routing, later in CCNA).</p>`,
            steps: [
              { text: "Go to privileged EXEC.", check: (s) => s.mode === "priv", hint: "enable", answer: "enable" },
              { text: "Check the interface summary.", check: (s, l) => ran(l, SHOW("ip\\s+int\\w*\\s+br")), hint: "sh ip int br", answer: "show ip interface brief" },
              { text: "Look at the routing table. Find the <code>C</code> (connected) route.", check: (s, l) => ran(l, SHOW("ip\\s+ro")), hint: "sh ip route", answer: "show ip route" },
              { text: "Ping a PC on the LAN at <code>192.168.10.20</code>.", check: (s, l) => ran(l, /^ping\s+192\.168\.10\.20$/), hint: "ping ADDRESS", answer: "ping 192.168.10.20" },
              { text: "Now ping <code>8.8.8.8</code> on the internet and see it fail: no route yet.", check: (s, l) => ran(l, /^ping\s+8\.8\.8\.8$/), hint: "ping 8.8.8.8", answer: "ping 8.8.8.8" },
            ],
          },
          {
            id: "cc-08", kind: "lesson", title: "Manage it remotely with SSH", minutes: 15,
            obj: "CCNA v2.0 4.1 local users and secure management",
            setup: (s) => { ready(s); s.hostname = "R1"; },
            learn: `<p>You won't drive to every router with a console cable. <strong>SSH</strong> lets you manage it over the network, encrypted. (Its old cousin, Telnet, sends passwords in plain text: never use it.)</p>
<p>SSH needs five things:</p>
<ol><li>A hostname that isn't the default (<code>hostname R1</code>).</li>
<li>A domain name: <code>ip domain-name corp.local</code>.</li>
<li>Encryption keys: <code>crypto key generate rsa modulus 2048</code>.</li>
<li>A local user account: <code>username admin secret STRONGPASSWORD</code>.</li>
<li>The remote-access lines (<code>line vty 0 4</code>) set to use those accounts and SSH only: <code>login local</code> and <code>transport input ssh</code>.</li></ol>
${ex("R1(config)# ip domain-name corp.local\nR1(config)# crypto key generate rsa modulus 2048\nR1(config)# username admin secret N3tw0rk!\nR1(config)# ip ssh version 2\nR1(config)# line vty 0 4\nR1(config-line)# login local\nR1(config-line)# transport input ssh")}`,
            steps: [
              { text: "Get to global configuration mode.", check: (s) => s.mode === "config", hint: "enable, conf t.", answer: "enable   then   conf t" },
              { text: "Set the domain name <code>corp.local</code>.", check: (s) => s.domain === "corp.local", hint: "ip domain-name NAME", answer: "ip domain-name corp.local" },
              { text: "Generate 2048-bit RSA keys.", check: (s) => s.rsa, hint: "crypto key generate rsa modulus 2048", answer: "crypto key generate rsa modulus 2048" },
              { text: "Create the user <code>admin</code> with the secret <code>N3tw0rk!</code>.", check: (s) => s.users.admin === "N3tw0rk!", hint: "username NAME secret PASSWORD", answer: "username admin secret N3tw0rk!" },
              { text: "Use SSH version 2 only.", check: (s) => s.sshv2, hint: "ip ssh version 2", answer: "ip ssh version 2" },
              { text: "On the remote lines, use local accounts and allow only SSH.", check: (s) => s.lines.vty.local && s.lines.vty.transport === "ssh", hint: "line vty 0 4, then login local and transport input ssh.", answer: "line vty 0 4   login local   transport input ssh" },
              { text: "Confirm SSH is on.", check: (s, l) => ran(l, SHOW("ip\\s+ssh")), hint: "do show ip ssh", answer: "do show ip ssh" },
            ],
          },
          {
            id: "cc-r2", kind: "recap", title: "Recap: check what you learned", minutes: 3,
            obj: "Theory check for this unit",
            questions: [
              { q: "A /24 subnet mask is\u2026", a: ["255.255.255.0", "255.255.0.0", "255.255.255.252", "255.0.0.0"], c: 0, why: "24 bits of ones: three full octets." },
              { q: "A brand-new router interface starts\u2026", a: ["Administratively down", "Up and running", "As a trunk", "With a DHCP address"], c: 0, why: "Router interfaces start shut down; no shutdown turns them on." },
              { q: "Why manage devices with SSH instead of Telnet?", a: ["SSH encrypts everything, including passwords", "SSH is faster", "Telnet needs a console cable", "SSH doesn't need a username"], c: 0, why: "Telnet sends passwords in plain text." },
            ],
          },
          {
            id: "cc-p2", kind: "project", title: "Project: Bring the branch online", minutes: 20,
            obj: "Uses lessons 5 to 8",
            setup: (s) => { ready(s); s.hostname = "DAL-R1"; s.enableSecret = "Br@nch2027"; },
            brief: `<p>DAL-R1 is named and secured. Now connect it and make it manageable from headquarters. The network team's plan:</p>
<div class="scroll"><table><thead><tr><th>Interface</th><th>Description</th><th>Address</th><th>Mask</th></tr></thead><tbody>
<tr><td>G0/0</td><td>LAN</td><td>192.168.50.1</td><td>255.255.255.0</td></tr>
<tr><td>G0/1</td><td>WAN to ISP</td><td>203.0.113.2</td><td>255.255.255.252</td></tr></tbody></table></div>
<p>Both interfaces must be up. Then enable SSH with the domain <code>dal.corp.local</code> and a local user <code>netadmin</code> (secret <code>Rem0te!2027</code>), allow only SSH on the remote lines, verify, and save.</p>`,
            steps: [
              { text: "Configure G0/0 for the LAN (description, address, turned on).", check: (s) => g0(s).ip === "192.168.50.1" && g0(s).mask === "255.255.255.0" && g0(s).up && /lan/i.test(g0(s).desc), hint: "enable, conf t, interface g0/0, description, ip address, no shutdown.", answer: "interface g0/0   description LAN   ip address 192.168.50.1 255.255.255.0   no shutdown" },
              { text: "Configure G0/1 for the WAN link.", check: (s) => g1(s).ip === "203.0.113.2" && g1(s).mask === "255.255.255.252" && g1(s).up && /wan/i.test(g1(s).desc), hint: "Same pattern on g0/1. /30 is 255.255.255.252.", answer: "interface g0/1   description WAN to ISP   ip address 203.0.113.2 255.255.255.252   no shutdown" },
              { text: "Set up SSH: domain name, 2048-bit keys, the netadmin user, version 2.", check: (s) => s.domain === "dal.corp.local" && s.rsa && s.users.netadmin === "Rem0te!2027" && s.sshv2, hint: "Lesson 8, back in global configuration.", answer: "ip domain-name dal.corp.local   crypto key generate rsa modulus 2048   username netadmin secret Rem0te!2027   ip ssh version 2" },
              { text: "Lock the remote lines to local accounts and SSH only.", check: (s) => s.lines.vty.local && s.lines.vty.transport === "ssh", hint: "line vty 0 4 ...", answer: "line vty 0 4   login local   transport input ssh" },
              { text: "Verify both interfaces are up with the right addresses.", check: (s, l) => ran(l, SHOW("ip\\s+int\\w*\\s+br")) && g0(s).up && g1(s).up, hint: "show ip interface brief", answer: "do show ip interface brief" },
              { text: "Ping the LAN PC at <code>192.168.50.10</code>.", check: (s, l) => ran(l, /^(do\s+)?ping\s+192\.168\.50\.10$/), hint: "ping (or do ping from config mode).", answer: "do ping 192.168.50.10" },
              { text: "Save everything.", check: (s) => s.saved && /203\.0\.113\.2/.test(s.savedConfig || "") && /transport input ssh/.test(s.savedConfig || ""), hint: "Save last, after all changes.", answer: "end   then   copy running-config startup-config" },
            ],
          },
        ],
      },
      {
        title: "Unit 3: Switching and VLANs",
        items: [
          {
            id: "cc-09", kind: "lesson", title: "What a switch does", minutes: 10,
            obj: "CCNA v2.0 2.4 Layer 2 show commands",
            lab: flat(3),
            learn: `<p>A <strong>switch</strong> connects devices inside one network, like everyone on an office floor. Every network card has a <strong>MAC address</strong> burned in, like <code>0050.7a01.1111</code>.</p>
<p>The switch watches traffic and remembers which MAC address lives on which port. That list is the <strong>MAC address table</strong>. Next time, it sends data only out of the right port instead of to everyone.</p>
${ex("SW1# show mac address-table\nVlan    Mac Address       Type        Ports\n1       0050.7a00.1100    DYNAMIC     Fa0/1\n1       0050.7a01.1111    DYNAMIC     Fa0/2")}
<p>Out of the box, every port is in <strong>VLAN 1</strong>, so every device can reach every other device. In the diagram, gray links mean VLAN 1.</p>
<p><strong>How this lab works:</strong> click any device in the diagram to open its console. PCs have a command prompt with <code>ipconfig</code> and <code>ping</code>.</p>`,
            steps: [
              { text: "Click <strong>PC1</strong> in the diagram and check its address with <code>ipconfig</code>.", check: (s, l) => l && l.dev === "PC1" && /^ipconfig/i.test(l.cmd), hint: "Click the PC icon labelled PC1, then type ipconfig.", answer: "ipconfig" },
              { text: "From PC1, ping PC2 at <code>192.168.1.12</code>.", check: (s, l, lab) => pinged(lab, "PC1", "192.168.1.12", true), hint: "ping ADDRESS", answer: "ping 192.168.1.12" },
              { text: "Ping PC3 at <code>192.168.1.13</code> too.", check: (s, l, lab) => pinged(lab, "PC1", "192.168.1.13", true), hint: "Same command, different address.", answer: "ping 192.168.1.13" },
              { text: "Click <strong>SW1</strong>, enter privileged mode and look at the MAC address table. It learned where each PC is.", check: (s, l) => l && l.dev === "SW1" && /^(do\s+)?sh\w*\s+mac/i.test(l.cmd), hint: "Press Enter to start, then enable, then show mac address-table.", answer: "show mac address-table" },
              { text: "Show the status of every port.", check: (s, l) => l && l.dev === "SW1" && /^(do\s+)?sh\w*\s+int\w*\s+st/i.test(l.cmd), hint: "show interfaces status", answer: "show interfaces status" },
            ],
          },
          {
            id: "cc-10", kind: "lesson", title: "VLANs: separate networks on one switch", minutes: 10,
            obj: "CCNA v2.0 2.2 VLANs on edge ports",
            lab: flat(4),
            learn: `<p>A <strong>VLAN</strong> (virtual LAN) splits one physical switch into separate networks. Devices in different VLANs can't talk to each other unless a router connects them.</p>
<p>Why bother? Security and order: guests shouldn't reach the HR file share, and phones, cameras and staff PCs are easier to manage apart.</p>
<p>Create a VLAN with a number and give it a name:</p>
${ex("SW1(config)# vlan 10\nSW1(config-vlan)# name HR\nSW1(config-vlan)# vlan 20\nSW1(config-vlan)# name SALES\nSW1(config-vlan)# end\nSW1# show vlan brief")}
<p>Creating a VLAN doesn't move any ports into it yet. That's the next lesson.</p>`,
            steps: [
              { text: "Click SW1, then get to global configuration mode.", check: (s) => s.mode === "config" || s.mode === "vlan", hint: "Enter, enable, conf t.", answer: "enable   then   conf t" },
              { text: "Create VLAN <code>10</code> and name it <code>HR</code>.", check: (s) => s.vlans[10] === "HR", hint: "vlan 10, then name HR.", answer: "vlan 10   then   name HR" },
              { text: "Create VLAN <code>20</code> named <code>SALES</code>.", check: (s) => s.vlans[20] === "SALES", hint: "Same pattern.", answer: "vlan 20   then   name SALES" },
              { text: "List the VLANs. Notice every port is still in VLAN 1.", check: (s, l) => /^(do\s+)?sh\w*\s+vl/i.test(l ? l.cmd : ""), hint: "do show vlan brief (or end first).", answer: "do show vlan brief" },
            ],
          },
          {
            id: "cc-11", kind: "lesson", title: "Put ports in VLANs", minutes: 12,
            obj: "CCNA v2.0 2.2 edge-host port settings",
            lab: {
              devices: [{ id: "SW1", kind: "switch", x: 380, y: 70 }, pcAt("HR-1", 200, "192.168.1.11"), pcAt("HR-2", 380, "192.168.1.12"), pcAt("GUEST", 560, "192.168.1.13")],
              links: [["HR-1", "eth0", "SW1", "Fa0/1"], ["HR-2", "eth0", "SW1", "Fa0/2"], ["GUEST", "eth0", "SW1", "Fa0/3"]],
              setup: (lab) => { const s = sw(lab, "SW1"); s.vlans[10] = "HR"; s.vlans[30] = "GUEST"; },
            },
            learn: `<p>Ports that connect to a PC, printer or phone are <strong>access ports</strong>: each one belongs to exactly one VLAN.</p>
${ex("SW1(config)# interface range fa0/1 - 2\nSW1(config-if-range)# switchport mode access\nSW1(config-if-range)# switchport access vlan 10")}
<p><code>interface range</code> configures several ports at once. Here the guest PC was set up with an address in the same range as HR, so right now it can reach HR. VLANs stop that: once the ports are in different VLANs, the switch keeps them apart.</p>
<p class="small muted">In real networks each VLAN also gets its own address range. You'll do that when you learn routing between VLANs.</p>`,
            steps: [
              { text: "Click <strong>GUEST</strong> and ping HR-1 at <code>192.168.1.11</code>. It works, and that's the problem.", check: (s, l, lab) => pinged(lab, "GUEST", "192.168.1.11", true), hint: "ping 192.168.1.11 from the GUEST PC.", answer: "ping 192.168.1.11" },
              { text: "On SW1, put <code>Fa0/1</code> and <code>Fa0/2</code> in VLAN 10 using one interface range. Watch the links change color.", check: (s) => ["Fa0/1", "Fa0/2"].every((p) => s.ports[p].vlan === 10 && s.ports[p].mode === "access"), hint: "interface range fa0/1 - 2, switchport mode access, switchport access vlan 10.", answer: "interface range fa0/1 - 2   switchport mode access   switchport access vlan 10" },
              { text: "Put <code>Fa0/3</code> in VLAN 30.", check: (s) => s.ports["Fa0/3"].vlan === 30, hint: "interface fa0/3, then switchport access vlan 30.", answer: "interface fa0/3   switchport mode access   switchport access vlan 30" },
              { text: "Check the result with <code>show vlan brief</code>.", check: (s, l) => /^(do\s+)?sh\w*\s+vl/i.test(l ? l.cmd : ""), hint: "From config mode, put do in front.", answer: "do show vlan brief" },
              { text: "From GUEST, ping HR-1 again. Now it fails.", check: (s, l, lab) => pinged(lab, "GUEST", "192.168.1.11", false), hint: "Same ping as step 1.", answer: "ping 192.168.1.11" },
              { text: "From HR-1, ping HR-2 (<code>192.168.1.12</code>). Same VLAN, so it still works.", check: (s, l, lab) => pinged(lab, "HR-1", "192.168.1.12", true), hint: "Click HR-1 first.", answer: "ping 192.168.1.12" },
            ],
          },
          {
            id: "cc-12", kind: "lesson", title: "Trunks: VLANs across switches", minutes: 12,
            obj: "CCNA v2.0 2.1 switch-to-switch trunks",
            lab: {
              devices: [{ id: "SW1", kind: "switch", x: 220, y: 70 }, { id: "SW2", kind: "switch", x: 560, y: 70 }, pcAt("HR-1", 140, "192.168.1.11"), pcAt("HR-2", 480, "192.168.1.12"), pcAt("GUEST", 640, "192.168.1.13")],
              links: [["SW1", "Gi0/1", "SW2", "Gi0/1"], ["HR-1", "eth0", "SW1", "Fa0/1"], ["HR-2", "eth0", "SW2", "Fa0/1"], ["GUEST", "eth0", "SW2", "Fa0/2"]],
              setup: (lab) => {
                ["SW1", "SW2"].forEach((id) => { const s = sw(lab, id); s.vlans[10] = "HR"; s.vlans[30] = "GUEST"; s.ports["Fa0/1"].vlan = 10; s.ports["Fa0/1"].modeSet = true; });
                sw(lab, "SW2").ports["Fa0/2"].vlan = 30;
              },
            },
            learn: `<p>An office has more than one switch, and the same VLANs need to reach all of them. A <strong>trunk</strong> is a link between switches that carries <em>many</em> VLANs at once. Each frame gets a small 802.1Q tag saying which VLAN it belongs to, and the other switch reads the tag.</p>
${ex("SW1(config)# interface gi0/1\nSW1(config-if)# switchport mode trunk\nSW1# show interfaces trunk")}
<p>Both ends of the link must be trunks. In the diagram a trunk is a dashed white line.</p>`,
            steps: [
              { text: "From HR-1, ping HR-2 at <code>192.168.1.12</code>. They're both in VLAN 10, but it fails: the link between the switches only carries VLAN 1.", check: (s, l, lab) => pinged(lab, "HR-1", "192.168.1.12", false), hint: "Click HR-1, then ping.", answer: "ping 192.168.1.12" },
              { text: "On SW1, make <code>Gi0/1</code> a trunk.", check: (s, l, lab) => sw(lab, "SW1").ports["Gi0/1"].mode === "trunk", hint: "interface gi0/1, then switchport mode trunk.", answer: "interface gi0/1   switchport mode trunk" },
              { text: "Do the same on SW2.", check: (s, l, lab) => sw(lab, "SW2").ports["Gi0/1"].mode === "trunk", hint: "Click SW2: Enter, enable, conf t, then the same two commands.", answer: "interface gi0/1   switchport mode trunk" },
              { text: "Check the trunk on either switch.", check: (s, l) => /^(do\s+)?sh\w*\s+int\w*\s+tr/i.test(l ? l.cmd : ""), hint: "show interfaces trunk", answer: "do show interfaces trunk" },
              { text: "Ping HR-2 from HR-1 again. Now VLAN 10 crosses the trunk.", check: (s, l, lab) => pinged(lab, "HR-1", "192.168.1.12", true), hint: "Back to HR-1.", answer: "ping 192.168.1.12" },
              { text: "From GUEST, ping HR-1. The trunk carries VLANs separately, so guests are still cut off.", check: (s, l, lab) => pinged(lab, "GUEST", "192.168.1.11", false), hint: "Click GUEST, ping 192.168.1.11.", answer: "ping 192.168.1.11" },
            ],
          },
          {
            id: "cc-r3", kind: "recap", title: "Recap: check what you learned", minutes: 3,
            obj: "Theory check for this unit",
            questions: [
              { q: "What does a switch learn and keep in a table?", a: ["Which MAC address is on which port", "Routes to other networks", "Website names", "Users' passwords"], c: 0, why: "That's the MAC address table." },
              { q: "A port that connects one PC is usually\u2026", a: ["An access port in one VLAN", "A trunk", "A router", "A subnet mask"], c: 0, why: "Access ports belong to a single VLAN." },
              { q: "How do the same VLANs reach a second switch?", a: ["Over a trunk link", "Over an access port in VLAN 1", "They can't", "By giving the PCs new IPs"], c: 0, why: "Trunks carry many VLANs, tagged with 802.1Q." },
            ],
          },
          {
            id: "cc-p3", kind: "project", title: "Project: Segment the Dallas office", minutes: 25,
            obj: "Uses lessons 9 to 12 · CCNA v2.0 2.1, 2.2",
            lab: {
              devices: [{ id: "SW1", kind: "switch", x: 230, y: 70, hostname: "Switch" }, { id: "SW2", kind: "switch", x: 560, y: 70, hostname: "Switch" },
                pcAt("STAFF-1", 80, "192.168.1.11"), pcAt("STAFF-2", 210, "192.168.1.12"), pcAt("GUEST-1", 345, "192.168.1.21"), pcAt("STAFF-3", 510, "192.168.1.13"), pcAt("GUEST-2", 660, "192.168.1.22")],
              links: [["SW1", "Gi0/1", "SW2", "Gi0/1"], ["STAFF-1", "eth0", "SW1", "Fa0/1"], ["STAFF-2", "eth0", "SW1", "Fa0/2"], ["GUEST-1", "eth0", "SW1", "Fa0/3"], ["STAFF-3", "eth0", "SW2", "Fa0/1"], ["GUEST-2", "eth0", "SW2", "Fa0/2"]],
            },
            brief: `<p>The Dallas office has two brand-new switches and one flat network: guests sitting in the lobby can reach staff computers. Your work order:</p>
<ol><li>Name the switches <code>DAL-SW1</code> (left) and <code>DAL-SW2</code> (right).</li>
<li>On both switches create VLAN <code>10</code> named <code>STAFF</code> and VLAN <code>30</code> named <code>GUEST</code>.</li>
<li>Staff PCs go in VLAN 10 and guest PCs in VLAN 30 (check the diagram for which port each PC uses).</li>
<li>Make the link between the switches a trunk.</li>
<li>Prove it: STAFF-1 can reach STAFF-3 on the other switch, and GUEST-1 can't reach STAFF-1.</li>
<li>Save both switches.</li></ol>`,
            steps: [
              { text: "Name both switches.", check: (s, l, lab) => sw(lab, "SW1").hostname === "DAL-SW1" && sw(lab, "SW2").hostname === "DAL-SW2", hint: "hostname on each switch, from global configuration.", answer: "hostname DAL-SW1   (and DAL-SW2 on the other)" },
              { text: "Create VLAN 10 STAFF and VLAN 30 GUEST on both switches.", check: (s, l, lab) => ["SW1", "SW2"].every((id) => sw(lab, id).vlans[10] === "STAFF" && sw(lab, id).vlans[30] === "GUEST"), hint: "Lesson 10, on each switch.", answer: "vlan 10   name STAFF   vlan 30   name GUEST" },
              { text: "Put every staff and guest port in the right VLAN.", check: (s, l, lab) => { const a = sw(lab, "SW1").ports, b = sw(lab, "SW2").ports; return a["Fa0/1"].vlan === 10 && a["Fa0/2"].vlan === 10 && a["Fa0/3"].vlan === 30 && b["Fa0/1"].vlan === 10 && b["Fa0/2"].vlan === 30; }, hint: "SW1: Fa0/1-2 staff, Fa0/3 guest. SW2: Fa0/1 staff, Fa0/2 guest.", answer: "interface range fa0/1 - 2   switchport mode access   switchport access vlan 10 ..." },
              { text: "Trunk the link between the switches.", check: (s, l, lab) => ["SW1", "SW2"].every((id) => sw(lab, id).ports["Gi0/1"].mode === "trunk"), hint: "Gi0/1 on both, switchport mode trunk.", answer: "interface gi0/1   switchport mode trunk" },
              { text: "From STAFF-1, ping STAFF-3 (<code>192.168.1.13</code>) across the trunk.", check: (s, l, lab) => pinged(lab, "STAFF-1", "192.168.1.13", true), hint: "Click STAFF-1.", answer: "ping 192.168.1.13" },
              { text: "From GUEST-1, ping STAFF-1 (<code>192.168.1.11</code>). It should fail.", check: (s, l, lab) => pinged(lab, "GUEST-1", "192.168.1.11", false), hint: "Click GUEST-1.", answer: "ping 192.168.1.11" },
              { text: "Save both switches.", check: (s, l, lab) => ["SW1", "SW2"].every((id) => sw(lab, id).saved && /vlan 30/.test(sw(lab, id).savedConfig)), hint: "copy running-config startup-config on each, after all changes.", answer: "copy running-config startup-config" },
            ],
          },
        ],
      },
      {
        title: "Unit 4: IPv4 addressing and subnetting",
        items: [
          {
            id: "cc-13", kind: "drill", title: "Masks and prefixes", minutes: 10,
            obj: "CCNA v2.0 1.3 IPv4 addressing and subnetting",
            drill: { types: ["prefix2mask", "mask2prefix"], need: 5 },
            learn: `<p>An IPv4 address is 32 bits, written as four 8-bit <strong>octets</strong>. Each bit in an octet is worth, from left to right:</p>
${ex("128  64  32  16   8   4   2   1")}
<p>So <code>192</code> = 128 + 64 = <code>11000000</code>, and <code>255</code> = all eight bits = <code>11111111</code>.</p>
<p>A <strong>subnet mask</strong> is a run of 1s followed by 0s. The 1s mark the <em>network</em> part of an address, the 0s the <em>host</em> part. The <strong>prefix length</strong> (<code>/24</code>) just counts the 1s:</p>
<div class="scroll"><table><thead><tr><th>Prefix</th><th>Mask</th><th>Last octet in binary</th></tr></thead><tbody>
<tr><td>/24</td><td>255.255.255.0</td><td>00000000</td></tr><tr><td>/25</td><td>255.255.255.128</td><td>10000000</td></tr>
<tr><td>/26</td><td>255.255.255.192</td><td>11000000</td></tr><tr><td>/27</td><td>255.255.255.224</td><td>11100000</td></tr>
<tr><td>/28</td><td>255.255.255.240</td><td>11110000</td></tr><tr><td>/29</td><td>255.255.255.248</td><td>11111000</td></tr>
<tr><td>/30</td><td>255.255.255.252</td><td>11111100</td></tr></tbody></table></div>
<p>The same pattern repeats in the third octet for /17 to /23: /20 is <code>255.255.240.0</code>. Memorize 128, 192, 224, 240, 248, 252, 254, 255 and you can convert any prefix in your head.</p>`,
          },
          {
            id: "cc-14", kind: "drill", title: "Network, broadcast and hosts", minutes: 15,
            obj: "CCNA v2.0 1.3 IPv4 addressing and subnetting",
            drill: { types: ["network", "broadcast", "range", "hosts"], need: 6 },
            learn: `<p>Every subnet has three kinds of address:</p>
<ul><li><strong>Network address</strong>: all host bits 0. It names the subnet; no device can use it.</li>
<li><strong>Broadcast address</strong>: all host bits 1. Sends to everyone in the subnet; no device can use it.</li>
<li><strong>Usable hosts</strong>: everything in between. Count = 2<sup>host bits</sup> − 2.</li></ul>
<h3>The block-size shortcut</h3>
<ol><li>Find the "interesting" octet: the one where the mask isn't 255 or 0.</li>
<li>Block size = 256 − that mask octet. For /26 the mask octet is 192, so blocks are 64 wide.</li>
<li>Subnets start at multiples of the block: .0, .64, .128, .192.</li>
<li>The network is the multiple at or below your address; the broadcast is one less than the next multiple.</li></ol>
${ex("192.168.10.77/26   block 64\nsubnets  .0  .64  .128  .192\n77 falls in the .64 block\nnetwork   192.168.10.64\nbroadcast 192.168.10.127\nhosts     .65 to .126  (62 usable)")}
<p>The binary helper on the right shows the same thing bit by bit.</p>`,
          },
          {
            id: "cc-15", kind: "drill", title: "Sizing and splitting networks", minutes: 15,
            obj: "CCNA v2.0 1.3 IPv4 addressing and subnetting",
            drill: { types: ["fit", "nth"], need: 5 },
            learn: `<p>Network engineers do two things with subnetting every week:</p>
<h3>1. Pick a subnet that fits</h3>
<p>Find the smallest block where 2<sup>host bits</sup> − 2 covers the hosts you need, then prefix = 32 − host bits.</p>
${ex("Need 50 hosts\n2^5 - 2 = 30   too small\n2^6 - 2 = 62   fits  -> 6 host bits -> /26")}
<h3>2. Split a bigger network into equal pieces</h3>
<p>Each /26 is 64 addresses, so a /24 splits into four /26s:</p>
${ex("172.16.40.0/24 split into /26\n#1  172.16.40.0/26     hosts .1  - .62\n#2  172.16.40.64/26    hosts .65 - .126\n#3  172.16.40.128/26   hosts .129- .190\n#4  172.16.40.192/26   hosts .193- .254")}
<p>A common habit: give each subnet's <strong>first usable address</strong> to the router as the gateway (.1, .65, .129…).</p>`,
          },
          {
            id: "cc-r4", kind: "recap", title: "Recap: check what you learned", minutes: 3,
            obj: "Theory check for this unit",
            questions: [
              { q: "How many usable hosts are in a /27?", a: ["30", "32", "62", "14"], c: 0, why: "2^5 = 32 addresses, minus network and broadcast = 30." },
              { q: "What is the network address of 10.1.1.200/26?", a: ["10.1.1.192", "10.1.1.128", "10.1.1.200", "10.1.1.255"], c: 0, why: "Block size 64: .0 .64 .128 .192. 200 falls in the .192 block." },
              { q: "Which prefix gives a subnet for 100 hosts with the least waste?", a: ["/25", "/24", "/26", "/23"], c: 0, why: "/25 gives 126 usable hosts; /26 gives only 62." },
            ],
          },
          {
            id: "cc-p4", kind: "project", title: "Project: Address the Dallas VLANs", minutes: 20,
            obj: "Uses lessons 13 to 15 · CCNA v2.0 1.3, 2.2",
            lab: {
              devices: [{ id: "SW1", kind: "switch", x: 380, y: 70, hostname: "DAL-SW1" }, pcAt("STAFF-1", 140, ""), pcAt("STAFF-2", 300, ""), pcAt("GUEST-1", 460, ""), pcAt("GUEST-2", 620, "")],
              links: [["STAFF-1", "eth0", "SW1", "Fa0/1"], ["STAFF-2", "eth0", "SW1", "Fa0/2"], ["GUEST-1", "eth0", "SW1", "Fa0/3"], ["GUEST-2", "eth0", "SW1", "Fa0/4"]],
              setup: (lab) => {
                const s = sw(lab, "SW1"); s.vlans[10] = "STAFF"; s.vlans[30] = "GUEST";
                ["Fa0/1", "Fa0/2"].forEach((p) => (s.ports[p].vlan = 10)); ["Fa0/3", "Fa0/4"].forEach((p) => (s.ports[p].vlan = 30));
                lab.devices.filter((d) => d.kind === "pc").forEach((d) => (d.state.ip = ""));
              },
            },
            brief: `<p>The Dallas VLANs are built, but the PCs have no addresses. The network team gave you <code>172.16.40.0/24</code> and this plan:</p>
<ul><li>Split it into <strong>/26</strong> subnets.</li><li><strong>STAFF</strong> (VLAN 10) gets the <strong>first</strong> /26. <strong>GUEST</strong> (VLAN 30) gets the <strong>second</strong>.</li>
<li>In each subnet the router will use the <strong>first usable address</strong> as the gateway. Give PCs any other free host address.</li></ul>
<p>Set each PC's address in its command prompt with <code>ipconfig ADDRESS MASK GATEWAY</code>, for example <code>ipconfig 10.1.1.5 255.255.255.0 10.1.1.1</code>. Work the subnets out yourself first; the Lesson tab of lessons 13 to 15 has the method.</p>`,
            steps: [
              { text: "Address <strong>STAFF-1</strong> in the STAFF subnet, with the right mask and gateway.", check: (s, l, lab) => addrOk(lab, "STAFF-1", "172.16.40.0", 26), hint: "First /26 = 172.16.40.0/26. Mask 255.255.255.192, gateway .1, hosts .2 to .62.", answer: "ipconfig 172.16.40.10 255.255.255.192 172.16.40.1" },
              { text: "Address <strong>STAFF-2</strong> (a different host address).", check: (s, l, lab) => addrOk(lab, "STAFF-2", "172.16.40.0", 26) && uniq(lab), hint: "Same subnet, mask and gateway; just another host number.", answer: "ipconfig 172.16.40.11 255.255.255.192 172.16.40.1" },
              { text: "Address <strong>GUEST-1</strong> in the GUEST subnet.", check: (s, l, lab) => addrOk(lab, "GUEST-1", "172.16.40.64", 26), hint: "Second /26 = 172.16.40.64/26. Gateway .65, hosts .66 to .126.", answer: "ipconfig 172.16.40.74 255.255.255.192 172.16.40.65" },
              { text: "Address <strong>GUEST-2</strong>.", check: (s, l, lab) => addrOk(lab, "GUEST-2", "172.16.40.64", 26) && uniq(lab), hint: "Another host in .66 to .126.", answer: "ipconfig 172.16.40.75 255.255.255.192 172.16.40.65" },
              { text: "From STAFF-1, ping STAFF-2.", check: (s, l, lab) => lastOk(lab, "STAFF-1", true), hint: "ping the address you gave STAFF-2.", answer: "ping 172.16.40.11" },
              { text: "From GUEST-1, ping GUEST-2.", check: (s, l, lab) => lastOk(lab, "GUEST-1", true), hint: "Same VLAN, same subnet.", answer: "ping 172.16.40.75" },
              { text: "From STAFF-1, ping GUEST-1. It fails: different VLAN, different subnet, and no router yet. That's Unit 5.", check: (s, l, lab) => pinged(lab, "STAFF-1", HTC.netlab.dev(lab, "GUEST-1").state.ip, false), hint: "ping GUEST-1's address.", answer: "ping 172.16.40.74" },
            ],
          },
        ],
      },
      {
        title: "Unit 5: Routing between networks",
        items: [
          {
            id: "cc-16", kind: "lesson", title: "Routing between VLANs (router on a stick)", minutes: 20,
            obj: "CCNA v2.0 2.1 switch-to-router connectivity · 3.1 routing table",
            lab: {
              devices: [{ id: "R1", kind: "router", x: 380, y: 50, hostname: "DAL-R1" }, { id: "SW1", kind: "switch", x: 380, y: 160, hostname: "DAL-SW1" },
                { id: "STAFF-1", kind: "pc", x: 230, y: 290, ip: "172.16.40.10", mask: "255.255.255.192", gw: "172.16.40.1" }, { id: "GUEST-1", kind: "pc", x: 530, y: 290, ip: "172.16.40.74", mask: "255.255.255.192", gw: "172.16.40.65" }],
              links: [["R1", "GigabitEthernet0/0", "SW1", "Gi0/1"], ["STAFF-1", "eth0", "SW1", "Fa0/1"], ["GUEST-1", "eth0", "SW1", "Fa0/2"]],
              setup: (lab) => { const s = sw(lab, "SW1"); s.vlans[10] = "STAFF"; s.vlans[30] = "GUEST"; s.ports["Fa0/1"].vlan = 10; s.ports["Fa0/2"].vlan = 30; HTC.netlab.dev(lab, "R1").state.awaitReturn = false; },
            },
            learn: `<p>Devices in different VLANs are in different subnets, so they need a <strong>router</strong> to talk. You could give the router one cable per VLAN, but that runs out fast. Instead, use <strong>one trunk</strong> to the router and split its port into <strong>subinterfaces</strong>, one per VLAN. That's called <strong>router on a stick</strong>.</p>
${ex("R1(config)# interface g0/0\nR1(config-if)# no shutdown\nR1(config-if)# interface g0/0.10\nR1(config-subif)# encapsulation dot1Q 10\nR1(config-subif)# ip address 172.16.40.1 255.255.255.192\nR1(config-subif)# interface g0/0.30\nR1(config-subif)# encapsulation dot1Q 30\nR1(config-subif)# ip address 172.16.40.65 255.255.255.192")}
<ul><li><code>encapsulation dot1Q 10</code> tells the subinterface which VLAN tag it handles. It must come before the IP address.</li>
<li>Each subinterface's address is the <strong>default gateway</strong> for that VLAN's PCs.</li>
<li>The switch port facing the router must be a <strong>trunk</strong>.</li>
<li><code>show ip route</code> then lists both subnets as <code>C</code> (connected).</li></ul>
<p>In a real network you'd also see Layer 3 switches doing this with SVIs (<code>interface vlan 10</code>); the idea is the same.</p>`,
            steps: [
              { text: "From STAFF-1, ping GUEST-1 (<code>172.16.40.74</code>). It fails: nothing routes between the VLANs yet.", check: (s, l, lab) => pinged(lab, "STAFF-1", "172.16.40.74", false), hint: "Click STAFF-1.", answer: "ping 172.16.40.74" },
              { text: "On DAL-R1, turn on <code>GigabitEthernet0/0</code>.", check: (s) => s.interfaces["GigabitEthernet0/0"].up, hint: "enable, conf t, interface g0/0, no shutdown.", answer: "interface g0/0   no shutdown" },
              { text: "Create subinterface <code>g0/0.10</code> for VLAN 10 with the STAFF gateway <code>172.16.40.1/26</code>.", check: (s) => { const i = s.interfaces["GigabitEthernet0/0.10"]; return !!i && i.dot1q === 10 && i.ip === "172.16.40.1" && i.mask === "255.255.255.192"; }, hint: "interface g0/0.10, encapsulation dot1Q 10, then the ip address.", answer: "interface g0/0.10   encapsulation dot1Q 10   ip address 172.16.40.1 255.255.255.192" },
              { text: "Create <code>g0/0.30</code> for VLAN 30 with the GUEST gateway <code>172.16.40.65/26</code>.", check: (s) => { const i = s.interfaces["GigabitEthernet0/0.30"]; return !!i && i.dot1q === 30 && i.ip === "172.16.40.65" && i.mask === "255.255.255.192"; }, hint: "Same pattern for VLAN 30.", answer: "interface g0/0.30   encapsulation dot1Q 30   ip address 172.16.40.65 255.255.255.192" },
              { text: "On DAL-SW1, make <code>Gi0/1</code> (toward the router) a trunk.", check: (s, l, lab) => sw(lab, "SW1").ports["Gi0/1"].mode === "trunk", hint: "Click DAL-SW1: Enter, enable, conf t, interface gi0/1, switchport mode trunk.", answer: "interface gi0/1   switchport mode trunk" },
              { text: "On DAL-R1, read the routing table. You should see both /26 subnets as connected.", check: (s, l) => l && l.dev === "R1" && /^(do\s+)?sh\w*\s+ip\s+ro/i.test(l.cmd), hint: "do show ip route", answer: "do show ip route" },
              { text: "From STAFF-1, ping GUEST-1 again. Now the router carries it between VLANs.", check: (s, l, lab) => pinged(lab, "STAFF-1", "172.16.40.74", true), hint: "Back to STAFF-1.", answer: "ping 172.16.40.74" },
            ],
          },
          {
            id: "cc-17", kind: "lesson", title: "Static and default routes", minutes: 20,
            obj: "CCNA v2.0 3.1 routing table · 3.2 static and default routing",
            lab: {
              devices: [{ id: "R1", kind: "router", x: 220, y: 70, hostname: "DAL-R1" }, { id: "R2", kind: "router", x: 560, y: 70, hostname: "HQ-R1" },
                { id: "PC-A", kind: "pc", x: 220, y: 250, ip: "192.168.50.10", mask: "255.255.255.0", gw: "192.168.50.1" }, { id: "HQ-SRV", kind: "pc", x: 560, y: 250, ip: "10.20.0.25", mask: "255.255.255.0", gw: "10.20.0.1", label: "HQ-SRV" }],
              links: [["R1", "GigabitEthernet0/1", "R2", "GigabitEthernet0/1"], ["R1", "GigabitEthernet0/0", "PC-A", "eth0"], ["R2", "GigabitEthernet0/0", "HQ-SRV", "eth0"]],
              setup: (lab) => {
                const cfg = (id, lan, wan) => { const r = HTC.netlab.dev(lab, id).state; r.awaitReturn = false; Object.assign(r.interfaces["GigabitEthernet0/0"], { ip: lan, mask: "255.255.255.0", up: true }); Object.assign(r.interfaces["GigabitEthernet0/1"], { ip: wan, mask: "255.255.255.252", up: true }); };
                cfg("R1", "192.168.50.1", "10.0.0.1"); cfg("R2", "10.20.0.1", "10.0.0.2");
              },
            },
            learn: `<p>A router only knows the networks plugged into it (<code>C</code> connected routes). To reach anything further away, it needs a <strong>route</strong>: "to get to network X, send it to next hop Y".</p>
${ex("DAL-R1(config)# ip route 10.20.0.0 255.255.255.0 10.0.0.2\n                        └ network ┘ └─ mask ──┘ └ next hop ┘")}
<p>The next hop is the neighbor router's address on the shared link. Here the two routers share <code>10.0.0.0/30</code>: a /30 has exactly 2 usable addresses, perfect for a point-to-point link.</p>
<p>Traffic has to come <strong>back</strong> too: the far router needs a route to your network as well. Forgetting the return route is the most common static-routing mistake.</p>
<p>A <strong>default route</strong> (<code>0.0.0.0 0.0.0.0</code>) matches everything not more specifically known, like "send anything else to the ISP". It shows as <code>S*</code> and "Gateway of last resort".</p>`,
            steps: [
              { text: "From PC-A, ping HQ-SRV (<code>10.20.0.25</code>). It fails.", check: (s, l, lab) => pinged(lab, "PC-A", "10.20.0.25", false), hint: "Click PC-A.", answer: "ping 10.20.0.25" },
              { text: "On DAL-R1, look at the routing table. There's no route to 10.20.0.0.", check: (s, l) => l && l.dev === "R1" && /^(do\s+)?sh\w*\s+ip\s+ro/i.test(l.cmd), hint: "enable, then show ip route.", answer: "show ip route" },
              { text: "On DAL-R1, add a static route to <code>10.20.0.0/24</code> via HQ's link address <code>10.0.0.2</code>.", check: (s) => s.routes.some((r) => r.net === "10.20.0.0" && r.mask === "255.255.255.0" && r.nh === "10.0.0.2"), hint: "conf t, then ip route NETWORK MASK NEXT-HOP.", answer: "ip route 10.20.0.0 255.255.255.0 10.0.0.2" },
              { text: "Ping HQ-SRV from PC-A again. Still failing? The reply has no way back.", check: (s, l, lab) => pinged(lab, "PC-A", "10.20.0.25", false) && s.routes.length > 0, hint: "Try it: one-way routes aren't enough.", answer: "ping 10.20.0.25" },
              { text: "On HQ-R1, add the return route to <code>192.168.50.0/24</code> via <code>10.0.0.1</code>.", check: (s, l, lab) => HTC.netlab.dev(lab, "R2").state.routes.some((r) => r.net === "192.168.50.0" && r.mask === "255.255.255.0" && r.nh === "10.0.0.1"), hint: "Click HQ-R1, then enable, conf t, ip route ...", answer: "ip route 192.168.50.0 255.255.255.0 10.0.0.1" },
              { text: "From PC-A, ping HQ-SRV. Both directions work now.", check: (s, l, lab) => pinged(lab, "PC-A", "10.20.0.25", true), hint: "Back to PC-A.", answer: "ping 10.20.0.25" },
              { text: "Branches usually just send everything to HQ. On DAL-R1, add a default route via <code>10.0.0.2</code>, then check for <code>S*</code> in the routing table.", check: (s, l) => s.routes.some((r) => r.net === "0.0.0.0" && r.mask === "0.0.0.0" && r.nh === "10.0.0.2") && l && l.dev === "R1" && /sh\w*\s+ip\s+ro/i.test(l.cmd), hint: "ip route 0.0.0.0 0.0.0.0 10.0.0.2, then do show ip route.", answer: "ip route 0.0.0.0 0.0.0.0 10.0.0.2   then   do show ip route" },
            ],
          },
          {
            id: "cc-r5", kind: "recap", title: "Recap: check what you learned", minutes: 3,
            obj: "Theory check for this unit",
            questions: [
              { q: "What must be configured on a router subinterface before its IP address?", a: ["encapsulation dot1Q with the VLAN number", "switchport mode trunk", "no shutdown", "a default route"], c: 0, why: "The subinterface has to know which VLAN tag it serves first." },
              { q: "What does ip route 0.0.0.0 0.0.0.0 10.0.0.2 create?", a: ["A default route via 10.0.0.2", "A route to network 10.0.0.2 only", "A loopback address", "A blocked route"], c: 0, why: "0.0.0.0/0 matches everything: the gateway of last resort." },
              { q: "A static route works one way but pings still fail. What's the usual cause?", a: ["The other router has no route back", "The mask is too long", "The PC has too many hosts", "The switch has VLAN 1"], c: 0, why: "Replies need a route back to the source network." },
            ],
          },
          {
            id: "cc-p5", kind: "project", title: "Project: Connect Dallas to HQ", minutes: 30,
            obj: "Uses units 3 to 5 · CCNA v2.0 1.3, 2.1, 3.1, 3.2",
            lab: {
              devices: [{ id: "R1", kind: "router", x: 230, y: 50, hostname: "DAL-R1" }, { id: "R2", kind: "router", x: 580, y: 50, hostname: "HQ-R1" }, { id: "SW1", kind: "switch", x: 230, y: 170, hostname: "DAL-SW1" },
                { id: "STAFF-1", kind: "pc", x: 110, y: 300, ip: "172.16.40.10", mask: "255.255.255.192", gw: "172.16.40.1" }, { id: "GUEST-1", kind: "pc", x: 350, y: 300, ip: "172.16.40.74", mask: "255.255.255.192", gw: "172.16.40.65" },
                { id: "HQ-SRV", kind: "pc", x: 580, y: 300, ip: "10.20.0.25", mask: "255.255.255.0", gw: "10.20.0.1", label: "HQ-SRV" }],
              links: [["R1", "GigabitEthernet0/0", "SW1", "Gi0/1"], ["R1", "GigabitEthernet0/1", "R2", "GigabitEthernet0/1"], ["STAFF-1", "eth0", "SW1", "Fa0/1"], ["GUEST-1", "eth0", "SW1", "Fa0/2"], ["R2", "GigabitEthernet0/0", "HQ-SRV", "eth0"]],
              setup: (lab) => {
                const s = sw(lab, "SW1"); s.vlans[10] = "STAFF"; s.vlans[30] = "GUEST"; s.ports["Fa0/1"].vlan = 10; s.ports["Fa0/2"].vlan = 30;
                HTC.netlab.dev(lab, "R1").state.awaitReturn = false;
                const hq = HTC.netlab.dev(lab, "R2"); hq.console = false;
                Object.assign(hq.state.interfaces["GigabitEthernet0/0"], { ip: "10.20.0.1", mask: "255.255.255.0", up: true });
                Object.assign(hq.state.interfaces["GigabitEthernet0/1"], { ip: "10.0.0.2", mask: "255.255.255.252", up: true });
                hq.state.routes.push({ net: "172.16.40.0", mask: "255.255.255.0", nh: "10.0.0.1" });
              },
            },
            brief: `<p>Dallas is addressed (STAFF 172.16.40.0/26, GUEST 172.16.40.64/26) but can't reach anything. HQ's router is already set up by the HQ team, with a route back to 172.16.40.0/24. Your work order for <strong>DAL-R1</strong> and <strong>DAL-SW1</strong>:</p>
<ol><li>Router on a stick: subinterfaces for VLAN 10 and VLAN 30 on <code>g0/0</code>, using each subnet's first usable address. Turn <code>g0/0</code> on.</li>
<li>Trunk the switch port facing the router.</li>
<li>WAN link to HQ on <code>g0/1</code>: <code>10.0.0.1/30</code>, turned on.</li>
<li>A default route to HQ (<code>10.0.0.2</code>).</li>
<li>Prove it: STAFF-1 reaches GUEST-1 and the HQ server <code>10.20.0.25</code>.</li>
<li>Save DAL-R1.</li></ol>`,
            steps: [
              { text: "Build both subinterfaces on DAL-R1 and turn on <code>g0/0</code>.", check: (s) => { const a = s.interfaces["GigabitEthernet0/0.10"], b = s.interfaces["GigabitEthernet0/0.30"]; return s.interfaces["GigabitEthernet0/0"].up && a && b && a.dot1q === 10 && a.ip === "172.16.40.1" && a.mask === "255.255.255.192" && b.dot1q === 30 && b.ip === "172.16.40.65" && b.mask === "255.255.255.192"; }, hint: "Lesson 16.", answer: "interface g0/0   no shutdown   interface g0/0.10   encapsulation dot1Q 10   ip address 172.16.40.1 255.255.255.192 ..." },
              { text: "Trunk DAL-SW1's <code>Gi0/1</code>.", check: (s, l, lab) => sw(lab, "SW1").ports["Gi0/1"].mode === "trunk", hint: "Lesson 12.", answer: "interface gi0/1   switchport mode trunk" },
              { text: "Configure the WAN link on <code>g0/1</code>.", check: (s) => { const i = s.interfaces["GigabitEthernet0/1"]; return i.up && i.ip === "10.0.0.1" && i.mask === "255.255.255.252"; }, hint: "A /30 mask is 255.255.255.252.", answer: "interface g0/1   ip address 10.0.0.1 255.255.255.252   no shutdown" },
              { text: "Add the default route to HQ.", check: (s) => s.routes.some((r) => r.net === "0.0.0.0" && r.mask === "0.0.0.0" && r.nh === "10.0.0.2"), hint: "Lesson 17.", answer: "ip route 0.0.0.0 0.0.0.0 10.0.0.2" },
              { text: "From STAFF-1, ping GUEST-1.", check: (s, l, lab) => pinged(lab, "STAFF-1", "172.16.40.74", true), hint: "Click STAFF-1.", answer: "ping 172.16.40.74" },
              { text: "From STAFF-1, ping the HQ server.", check: (s, l, lab) => pinged(lab, "STAFF-1", "10.20.0.25", true), hint: "ping 10.20.0.25", answer: "ping 10.20.0.25" },
              { text: "Save DAL-R1.", check: (s) => s.saved && /ip route 0\.0\.0\.0/.test(s.savedConfig || "") && /GigabitEthernet0\/0\.30/.test(s.savedConfig || ""), hint: "copy running-config startup-config, after all changes.", answer: "copy running-config startup-config" },
            ],
          },
        ],
      },
      // ---------------------------------------------------------------- Unit 6: capstone
      {
        title: "Unit 6: Capstone",
        items: [
          {
            id: "cc-c1", kind: "project", capstone: true, title: "Capstone: Bring the Austin branch online", minutes: 45,
            obj: "Whole course · CCNA v2.0 1.6, 2.1, 2.2, 3.3, 4.8, 5.3",
            lab: {
              devices: [{ id: "R1", kind: "router", x: 230, y: 50, hostname: "Router" }, { id: "R2", kind: "router", x: 580, y: 50, hostname: "HQ-R1" }, { id: "SW1", kind: "switch", x: 230, y: 170, hostname: "Switch" },
                { id: "STAFF-1", kind: "pc", x: 110, y: 300, ip: "192.168.60.10", mask: "255.255.255.192", gw: "192.168.60.1" }, { id: "PRINT-1", kind: "pc", x: 350, y: 300, ip: "192.168.60.70", mask: "255.255.255.192", gw: "192.168.60.65", label: "PRINT-1" },
                { id: "HQ-SRV", kind: "pc", x: 580, y: 300, ip: "10.20.0.25", mask: "255.255.255.0", gw: "10.20.0.1", label: "HQ-SRV" }],
              links: [["R1", "GigabitEthernet0/0", "SW1", "Gi0/1"], ["R1", "GigabitEthernet0/1", "R2", "GigabitEthernet0/1"], ["STAFF-1", "eth0", "SW1", "Fa0/1"], ["PRINT-1", "eth0", "SW1", "Fa0/2"], ["R2", "GigabitEthernet0/0", "HQ-SRV", "eth0"]],
              setup: (lab) => {
                HTC.netlab.dev(lab, "R1").state.awaitReturn = false;
                const hq = HTC.netlab.dev(lab, "R2"); hq.console = false;
                Object.assign(hq.state.interfaces["GigabitEthernet0/0"], { ip: "10.20.0.1", mask: "255.255.255.0", up: true });
                Object.assign(hq.state.interfaces["GigabitEthernet0/1"], { ip: "10.0.1.2", mask: "255.255.255.252", up: true });
                hq.state.routes.push({ net: "192.168.60.0", mask: "255.255.255.0", nh: "10.0.1.1" });
              },
            },
            brief: `<p><strong>Work order WO-4420:</strong> the new Austin branch opens Monday. The router and switch arrived with factory settings. HQ has already set up its side, with a route back to <code>192.168.60.0/24</code>.</p>
<ol><li>Name the devices <code>AUS-R1</code> and <code>AUS-SW1</code>; enable secret <code>Au$tin2027</code> on the router.</li>
<li>Switch: VLAN 10 STAFF (<code>Fa0/1</code>) and VLAN 20 PRINTERS (<code>Fa0/2</code>); trunk <code>Gi0/1</code> to the router.</li>
<li>Router on a stick on <code>g0/0</code>: STAFF 192.168.60.0/26 and PRINTERS 192.168.60.64/26, first usable address each.</li>
<li>WAN to HQ on <code>g0/1</code>: <code>10.0.1.1/30</code>, and a default route to <code>10.0.1.2</code>.</li>
<li>SSH only for remote admin: domain <code>aus.corp.local</code>, 2048-bit keys, user <code>netadmin</code> (secret <code>Rem0te!2027</code>), version 2.</li>
<li>Prove it from STAFF-1, then save both devices.</li></ol>
<p>Everything in this order comes from units 1 to 5. In Azure the same design is a VNet with subnets and a VPN gateway back to on-premises.</p>`,
            steps: [
              { text: "Name the router and set its enable secret.", check: (s) => s.hostname === "AUS-R1" && s.enableSecret === "Au$tin2027", hint: "Unit 2: hostname, enable secret.", answer: "enable   configure terminal   hostname AUS-R1   enable secret Au$tin2027" },
              { text: "Name the switch and create VLAN 10 STAFF and VLAN 20 PRINTERS.", check: (s, l, lab) => { const w = sw(lab, "SW1"); return w.hostname === "AUS-SW1" && w.vlans[10] === "STAFF" && w.vlans[20] === "PRINTERS"; }, hint: "Click AUS-SW1. Unit 3.", answer: "hostname AUS-SW1   vlan 10   name STAFF   vlan 20   name PRINTERS" },
              { text: "Put <code>Fa0/1</code> in VLAN 10, <code>Fa0/2</code> in VLAN 20, and trunk <code>Gi0/1</code>.", check: (s, l, lab) => { const p = sw(lab, "SW1").ports; return p["Fa0/1"].vlan === 10 && p["Fa0/2"].vlan === 20 && p["Gi0/1"].mode === "trunk"; }, hint: "switchport access vlan, then switchport mode trunk.", answer: "interface fa0/1   switchport mode access   switchport access vlan 10   interface fa0/2   switchport mode access   switchport access vlan 20   interface gi0/1   switchport mode trunk" },
              { text: "Router on a stick: both subinterfaces, and turn on <code>g0/0</code>.", check: (s) => { const a = s.interfaces["GigabitEthernet0/0.10"], b = s.interfaces["GigabitEthernet0/0.20"]; return s.interfaces["GigabitEthernet0/0"].up && a && b && a.dot1q === 10 && a.ip === "192.168.60.1" && a.mask === "255.255.255.192" && b.dot1q === 20 && b.ip === "192.168.60.65" && b.mask === "255.255.255.192"; }, hint: "Unit 5. /26 is 255.255.255.192; PRINTERS starts at .64.", answer: "interface g0/0   no shutdown   interface g0/0.10   encapsulation dot1Q 10   ip address 192.168.60.1 255.255.255.192   interface g0/0.20   encapsulation dot1Q 20   ip address 192.168.60.65 255.255.255.192" },
              { text: "WAN link on <code>g0/1</code> and the default route to HQ.", check: (s) => { const i = s.interfaces["GigabitEthernet0/1"]; return i.up && i.ip === "10.0.1.1" && i.mask === "255.255.255.252" && s.routes.some((r) => r.net === "0.0.0.0" && r.mask === "0.0.0.0" && r.nh === "10.0.1.2"); }, hint: "/30 is 255.255.255.252. Default route: ip route 0.0.0.0 0.0.0.0 …", answer: "interface g0/1   ip address 10.0.1.1 255.255.255.252   no shutdown   exit   ip route 0.0.0.0 0.0.0.0 10.0.1.2" },
              { text: "SSH: domain, keys, the netadmin user and version 2.", check: (s) => s.domain === "aus.corp.local" && s.rsa && s.users.netadmin === "Rem0te!2027" && s.sshv2, hint: "Unit 2, lesson 8.", answer: "ip domain-name aus.corp.local   crypto key generate rsa modulus 2048   username netadmin secret Rem0te!2027   ip ssh version 2" },
              { text: "Remote lines: local accounts and SSH only.", check: (s) => s.lines.vty.local && s.lines.vty.transport === "ssh", hint: "line vty 0 4", answer: "line vty 0 4   login local   transport input ssh" },
              { text: "From STAFF-1, ping the printer PRINT-1 (<code>192.168.60.70</code>).", check: (s, l, lab) => pinged(lab, "STAFF-1", "192.168.60.70", true), hint: "Click STAFF-1. Routed between VLANs by AUS-R1.", answer: "ping 192.168.60.70" },
              { text: "From STAFF-1, ping the HQ server (<code>10.20.0.25</code>).", check: (s, l, lab) => pinged(lab, "STAFF-1", "10.20.0.25", true), hint: "ping 10.20.0.25", answer: "ping 10.20.0.25" },
              { text: "Save AUS-SW1 and AUS-R1.", check: (s, l, lab) => s.saved && /ip route 0\.0\.0\.0/.test(s.savedConfig || "") && /transport input ssh/.test(s.savedConfig || "") && sw(lab, "SW1").saved && /vlan 20/.test(sw(lab, "SW1").savedConfig || ""), hint: "copy running-config startup-config on each, after all changes.", answer: "copy running-config startup-config" },
            ],
          },
        ],
      },
    ],
  };
})(window.HTC);
