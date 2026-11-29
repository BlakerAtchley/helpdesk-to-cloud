// Simulated Windows command prompt on a help desk user's PC.
// run() changes the ticket's world (renew an address, flush DNS, map a drive, apply policy).
(function (HTC) {
  "use strict";

  /** Simulated Windows command prompt on the remote PC. */
  function run(raw, pc, tk) {
    const line = raw.trim();
    const low = line.toLowerCase().replace(/\s+/g, " ");
    const n = pc.net;
    const w = tk.world;
    w.log.push({ t: "cmd", host: pc.host, cmd: low, tk: tk.id });
    const ok = n.ip && !n.ip.startsWith("169.254") && n.ip !== "0.0.0.0";
    const officeIp = () => "10.40." + n.subnet + "." + HTC.randInt(20, 220);
    if (!low) return "";
    if (low === "cls" || low === "clear") return { clear: true };
    if (low === "help") return "ipconfig [/all | /release | /renew | /flushdns]\nping <host>\nnslookup <name>\ngpupdate /force\nnet use [<letter> <\\\\server\\share>]\nhostname\nwhoami\ncls";
    if (low === "hostname") return pc.host;
    if (low === "whoami") return "corp\\" + pc.owner;
    if (low === "ipconfig" || low === "ipconfig /all") {
      let s = "Windows IP Configuration\n\nEthernet adapter Ethernet:\n";
      if (low.endsWith("/all")) s += "   DHCP Enabled. . . . . . . . . . . : " + (n.dhcp ? "Yes" : "No") + "\n";
      s += "   IPv4 Address. . . . . . . . . . . : " + n.ip + (n.ip.startsWith("169.254") ? "(Preferred)  [Autoconfiguration]" : "") + "\n   Subnet Mask . . . . . . . . . . . : " + n.mask + "\n   Default Gateway . . . . . . . . . : " + (n.gw || "");
      if (low.endsWith("/all")) s += "\n   DNS Servers . . . . . . . . . . . : " + n.dns.join("\n                                       ");
      return s;
    }
    if (low === "ipconfig /release") {
      if (!n.dhcp) return "The operation failed as no adapter is in the state permissible for this operation.\n(This adapter uses a static address. DHCP isn't enabled.)";
      n.ip = "0.0.0.0"; n.mask = "0.0.0.0"; n.gw = "";
      return "Ethernet adapter Ethernet:\n   IPv4 Address. . . . . . . . . . . : 0.0.0.0";
    }
    if (low === "ipconfig /renew") {
      if (!n.dhcp) return "The operation failed as no adapter is in the state permissible for this operation.\n(This adapter uses a static address. DHCP isn't enabled.)";
      n.ip = officeIp(); n.mask = "255.255.255.0"; n.gw = "10.40." + n.subnet + ".1"; n.apipa = false; n.dns = ["10.0.0.10", "10.0.0.11"];
      return "Ethernet adapter Ethernet:\n   IPv4 Address. . . . . . . . . . . : " + n.ip + "\n   Subnet Mask . . . . . . . . . . . : " + n.mask + "\n   Default Gateway . . . . . . . . . : " + n.gw;
    }
    if (low === "ipconfig /flushdns") { n.dnsStale = false; return "Windows IP Configuration\n\nSuccessfully flushed the DNS Resolver Cache."; }
    if (low.startsWith("ping ")) {
      const host = low.slice(5).trim();
      const office = ok && n.ip.startsWith("10.40.");
      if (!office) return "Pinging " + host + " with 32 bytes of data:\nPING: transmit failed. General failure.\n(4 sent, 0 received, 100% loss)";
      if (host.includes("intranet") && n.dnsStale) return "Pinging intranet.corp.local [10.0.5.20] with 32 bytes of data:\nRequest timed out.\nRequest timed out.\n(4 sent, 0 received, 100% loss)";
      const ip = host.includes("intranet") ? "10.0.8.40" : /^\d/.test(host) ? host : "10.0.0." + HTC.randInt(20, 90);
      return "Pinging " + host + (ip !== host ? " [" + ip + "]" : "") + " with 32 bytes of data:\nReply from " + ip + ": bytes=32 time=3ms TTL=118\nReply from " + ip + ": bytes=32 time=2ms TTL=118\n(4 sent, 4 received, 0% loss)";
    }
    if (low.startsWith("nslookup")) {
      const name = low.split(" ")[1] || "intranet.corp.local";
      if (!ok || !n.ip.startsWith("10.40.")) return "DNS request timed out.\n*** Can't find server name for address " + (n.dns[0] || "") + ": Timed out";
      const ip = name.includes("intranet") ? (n.dnsStale ? "10.0.5.20" : "10.0.8.40") : "10.0.0." + HTC.randInt(20, 90);
      return "Server:  dc01.corp.local\nAddress:  10.0.0.10\n\nName:    " + name + "\nAddress:  " + ip + (name.includes("intranet") && n.dnsStale ? "\n\n(Cached answer. The intranet moved to 10.0.8.40 yesterday.)" : "");
    }
    if (low === "gpupdate /force" || low === "gpupdate") {
      if (pc.gpoPending) { pc.gpoItems.forEach((p) => { if (!pc.printers.includes(p)) pc.printers.push(p); }); pc.gpoPending = false; }
      return "Updating policy...\n\nComputer Policy update has completed successfully.\nUser Policy update has completed successfully.";
    }
    if (low === "net use") return "New connections will be remembered.\n\nStatus       Local     Remote\n" + pc.drives.map((d) => "OK           " + d.letter + "        " + d.path).join("\n") + "\nThe command completed successfully.";
    const m = line.match(/^net use\s+([a-zA-Z]:)\s+(\\\\\S+)/i);
    if (m) {
      const letter = m[1].toUpperCase();
      pc.drives = pc.drives.filter((d) => d.letter !== letter).concat([{ letter, path: m[2] }]);
      w.log.push({ t: "map", host: pc.host, tk: tk.id });
      return "The command completed successfully.";
    }
    return { err: "'" + line.split(" ")[0] + "' is not recognized as an internal or external command,\noperable program or batch file." };
  }

  const CMDS = ["ipconfig", "ping", "nslookup", "gpupdate", "net", "hostname", "whoami", "help", "cls"];
  function complete(line) {
    const parts = line.split(/\s+/);
    if (parts.length === 1) return CMDS.filter((c) => c.startsWith(parts[0].toLowerCase()));
    if (parts[0].toLowerCase() === "ipconfig") return ["/all", "/release", "/renew", "/flushdns"].filter((c) => c.startsWith(parts[1].toLowerCase()));
    if (parts[0].toLowerCase() === "gpupdate") return ["/force"].filter((c) => c.startsWith(parts[1].toLowerCase()));
    return [];
  }
  const prompt = (pc) => "C:\\Users\\" + pc.owner + ">";
  const banner = "Microsoft Windows [Version 10.0.26100.2314]\n(c) Microsoft Corporation. All rights reserved.\n";

  HTC.sim.windows = { run, complete, prompt, banner };
})(window.HTC);
