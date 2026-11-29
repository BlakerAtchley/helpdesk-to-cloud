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

  HTC.data.courses = HTC.data.courses || {};
  HTC.data.courses.ccna = {
    id: "ccna",
    title: "Cisco CCNA",
    sim: "ios",
    units: [
      {
        title: "Unit 1: Meet the router",
        items: [
          {
            id: "cc-01", kind: "lesson", title: "What a router does", minutes: 8,
            obj: "CCNA 200-301 1.1 network components",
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
            obj: "CCNA 200-301 device access · IOS modes",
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
            obj: "CCNA 200-301 device configuration · running vs startup",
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
            obj: "CCNA 200-301 5.3 device access control",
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
            obj: "CCNA 200-301 1.6 IPv4 addressing · 1.7 private addressing",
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
            obj: "CCNA 200-301 1.6 configure IPv4 addressing",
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
            obj: "CCNA 200-301 IP connectivity · verification",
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
            obj: "CCNA 200-301 4.8 SSH · 5.3 device access",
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
    ],
  };
})(window.HTC);
