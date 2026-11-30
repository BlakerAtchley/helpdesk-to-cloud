// IPv4 subnetting: math helpers, a practice-question generator for the CCNA drills,
// and a worked, step-by-step explanation for every question.
(function (HTC) {
  "use strict";
  const { pick, randInt } = HTC;

  const toInt = (ip) => ip.split(".").reduce((n, o) => n * 256 + Number(o), 0) >>> 0;
  const toIp = (n) => [24, 16, 8, 0].map((b) => (n >>> b) & 255).join(".");
  const maskOf = (p) => toIp(p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0);
  const prefixOf = (mask) => toInt(mask).toString(2).replace(/0+$/, "").length;
  const bin8 = (n) => n.toString(2).padStart(8, "0");

  /** Everything about one address and prefix. */
  function info(ip, p) {
    const m = p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0;
    const net = (toInt(ip) & m) >>> 0;
    const bc = (net | (~m >>> 0)) >>> 0;
    const size = 2 ** (32 - p);
    return { ip, prefix: p, mask: maskOf(p), network: toIp(net), broadcast: toIp(bc), first: toIp(net + 1), last: toIp(bc - 1), hosts: Math.max(0, size - 2), size };
  }
  /** The octet where the mask stops being 255, and the block size there. */
  function block(p) {
    const octet = Math.min(3, Math.floor(p / 8));
    const bits = p - octet * 8;
    return { octet, size: 256 / 2 ** bits, value: 256 - 256 / 2 ** bits };
  }

  const randomIp = (p) => {
    const bases = [() => "192.168." + randInt(0, 254) + "." + randInt(1, 254), () => "10." + randInt(0, 255) + "." + randInt(0, 255) + "." + randInt(1, 254), () => "172." + randInt(16, 31) + "." + randInt(0, 255) + "." + randInt(1, 254)];
    let ip;
    do { ip = pick(bases)(); } while (info(ip, p).network === ip || info(ip, p).broadcast === ip);
    return ip;
  };
  const clean = (v) => String(v || "").trim().replace(/^\//, "").replace(/\s+/g, "");

  /** Worked steps for finding network and broadcast with the block-size method. */
  function blockSteps(ip, p) {
    const i = info(ip, p), b = block(p), oct = ip.split(".").map(Number);
    const names = ["first", "second", "third", "fourth"];
    if (p % 8 === 0) return [`/${p} ends exactly on an octet boundary, so the network keeps the first ${p / 8} octet${p > 8 ? "s" : ""} and sets the rest to 0: ${i.network}.`, `The broadcast sets the rest to 255: ${i.broadcast}.`];
    const start = Math.floor(oct[b.octet] / b.size) * b.size;
    return [
      `/${p} means the mask is ${i.mask}. The "interesting" octet is the ${names[b.octet]} one, where the mask is ${b.value}.`,
      `Block size = 256 − ${b.value} = ${b.size}. Subnets in that octet start at 0, ${b.size}, ${b.size * 2}, ${b.size * 3}…`,
      `${oct[b.octet]} falls in the block that starts at ${start} (the last multiple of ${b.size} not above ${oct[b.octet]}).`,
      `Network address: ${i.network}. The next subnet starts at ${start + b.size}, so the broadcast is one less: ${i.broadcast}.`,
      `Usable hosts run from ${i.first} to ${i.last}.`,
    ];
  }

  const GEN = {
    prefix2mask() {
      const p = randInt(17, 30), m = maskOf(p);
      return { q: `What subnet mask is /${p}?`, fields: [{ label: "Subnet mask", answer: m, placeholder: "255.255.255.0" }],
        steps: [`/${p} means ${p} ones, then zeros, across 32 bits.`, `Fill whole octets first: ${Math.floor(p / 8)} octet${p >= 16 ? "s" : ""} of 255 (8 ones each).`, `${p % 8} one-bit${p % 8 === 1 ? "" : "s"} left for the next octet: ${bin8(toInt(m) >>> (24 - Math.floor(p / 8) * 8) & 255)} = ${m.split(".")[Math.min(3, Math.floor(p / 8))]}.`, `So /${p} = ${m}.`] };
    },
    mask2prefix() {
      const p = randInt(17, 30), m = maskOf(p);
      return { q: `${m} is a slash what?`, fields: [{ label: "Prefix length", answer: String(p), placeholder: "/24", prefix: "/" }],
        steps: [`Count the one bits. Each 255 is 8 ones.`, `${m.split(".").map(Number).map((o) => bin8(o)).join(" . ")}`, `That's ${p} ones, so it's /${p}.`] };
    },
    hosts() {
      const p = randInt(20, 30);
      return { q: `How many usable host addresses are in a /${p} subnet?`, fields: [{ label: "Usable hosts", answer: String(2 ** (32 - p) - 2), placeholder: "254" }],
        steps: [`Host bits = 32 − ${p} = ${32 - p}.`, `Addresses = 2^${32 - p} = ${2 ** (32 - p)}.`, `Subtract 2 (the network and broadcast addresses can't be given to devices): ${2 ** (32 - p) - 2}.`] };
    },
    network() {
      const p = randInt(19, 30), ip = randomIp(p);
      return { q: `What is the network address of ${ip}/${p}?`, fields: [{ label: "Network address", answer: info(ip, p).network, placeholder: "192.168.1.0" }], steps: blockSteps(ip, p) };
    },
    broadcast() {
      const p = randInt(19, 30), ip = randomIp(p);
      return { q: `What is the broadcast address of ${ip}/${p}?`, fields: [{ label: "Broadcast address", answer: info(ip, p).broadcast, placeholder: "192.168.1.255" }], steps: blockSteps(ip, p) };
    },
    range() {
      const p = randInt(22, 29), ip = randomIp(p), i = info(ip, p);
      return { q: `${ip}/${p}: what are the first and last usable host addresses?`, fields: [{ label: "First usable", answer: i.first }, { label: "Last usable", answer: i.last }], steps: blockSteps(ip, p).concat([`First usable = network + 1 = ${i.first}. Last usable = broadcast − 1 = ${i.last}.`]) };
    },
    fit() {
      const need = pick([5, 12, 20, 25, 30, 40, 50, 60, 70, 100, 120, 200, 250, 300, 500]);
      let p = 30; while (2 ** (32 - p) - 2 < need) p--;
      return { q: `A VLAN needs ${need} host addresses. What is the smallest subnet (longest prefix) that fits?`, fields: [{ label: "Prefix length", answer: String(p), placeholder: "/26", prefix: "/" }],
        steps: [`Find the smallest power of 2 that, minus 2, is at least ${need}.`, `2^${32 - p - 1} − 2 = ${2 ** (32 - p - 1) - 2} is too small; 2^${32 - p} − 2 = ${2 ** (32 - p) - 2} fits.`, `That's ${32 - p} host bits, so the prefix is 32 − ${32 - p} = /${p}.`] };
    },
    nth() {
      const base = pick(["192.168." + randInt(1, 250) + ".0", "172.16." + randInt(1, 250) + ".0", "10.10." + randInt(1, 250) + ".0"]);
      const p = pick([25, 26, 27, 28]), n = randInt(2, Math.min(6, 2 ** (p - 24))), size = 2 ** (32 - p);
      const net = toIp(toInt(base) + (n - 1) * size);
      return { q: `Split ${base}/24 into /${p} subnets. What is the network address of subnet number ${n}?`, fields: [{ label: `Subnet ${n} network`, answer: net, placeholder: base }],
        steps: [`Each /${p} holds 2^${32 - p} = ${size} addresses.`, `Subnets start at .0, .${size}, .${size * 2}, .${size * 3}…`, `Subnet ${n} starts at (${n} − 1) × ${size} = .${(n - 1) * size}, so it's ${net}.`] };
    },
  };

  /** A new practice question of one of the given types. */
  HTC.subnetQuestion = (types) => GEN[pick(types)]();
  HTC.subnetAnswerOk = (field, value) => clean(value) === clean(field.answer);
  HTC.subnet = { info, maskOf, prefixOf, toInt, toIp, bin8 };
})(window.HTC);
