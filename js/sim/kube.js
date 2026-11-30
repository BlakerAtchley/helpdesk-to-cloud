// Kubernetes, added to the Ubuntu shell simulator as `kubectl` (plus a tiny `az` for AKS).
// Two clusters: "lab-cluster" (a local 3-node cluster) and "aks-lab" (Azure Kubernetes Service,
// after az aks get-credentials). Deployments own ReplicaSets that own Pods; Services find pods by
// label; rollouts make new ReplicaSets and can be undone. Pods fail the ways real ones do:
// ImagePullBackOff (bad image name), CrashLoopBackOff (app crashes), CreateContainerConfigError
// (missing ConfigMap/Secret) and Pending (asks for more CPU than a node has).
(function (HTC) {
  "use strict";
  const L = () => HTC.sim.linux;
  const OFF = "\x1b[0m", DIM = "\x1b[2m", RED = "\x1b[31m", GRN = "\x1b[32m";
  const NGINX = "<!DOCTYPE html>\n<html><head><title>Welcome to nginx!</title></head>\n<body><h1>Welcome to nginx!</h1></body></html>\n";
  const APP = "labregistry.azurecr.io/ticket-tracker";
  const APP_TAGS = { "1.0": "ok", "1.1": "ok", "2.0": "crash" };

  function cluster(name, aks) {
    const nodes = aks
      ? ["aks-nodepool1-31718369-vmss000000", "aks-nodepool1-31718369-vmss000001", "aks-nodepool1-31718369-vmss000002"].map((n, i) => ({ name: n, role: "<none>", ip: "10.224.0." + (4 + i), cpu: 2, ready: true }))
      : [{ name: "lab-control-plane", role: "control-plane", ip: "172.19.0.2", cpu: 2, ready: true }, { name: "lab-worker", role: "<none>", ip: "172.19.0.3", cpu: 2, ready: true }, { name: "lab-worker2", role: "<none>", ip: "172.19.0.4", cpu: 2, ready: true }];
    return { name, aks, nodes, ns: { default: 0, "kube-system": 0, "kube-public": 0, "kube-node-lease": 0 }, deploy: {}, rs: {}, pods: [], svc: { "default/kubernetes": { name: "kubernetes", ns: "default", type: "ClusterIP", clusterIP: "10.96.0.1", ports: [{ port: 443, targetPort: 6443 }], selector: null, n: 0 } }, cm: {}, secret: {}, events: [], n: 10, ipn: 5 };
  }
  function K(s) {
    if (!s.k8s) s.k8s = { ctx: "lab-cluster", clusters: { "lab-cluster": cluster("lab-cluster", false) }, forwards: [], azLogin: false };
    return s.k8s;
  }
  const C = (s) => K(s).clusters[K(s).ctx];
  const rnd = (c, n, alpha) => { let h = (Math.imul(++c.n + 11, 2246822519) >>> 0).toString(36); while (h.length < n) h += (Math.imul(h.length + c.n, 3266489917) >>> 0).toString(36); return h.replace(/[^a-z0-9]/g, "").slice(0, n).replace(/^\d/, "b"); };
  const age = (c, n) => { const d = c.n - n; return d < 3 ? "5s" : d < 10 ? d * 6 + "s" : Math.round(d / 4) + "m"; };
  const hashOf = (obj) => { const str = JSON.stringify(obj); let h = 5381, g = 52711; for (let i = 0; i < str.length; i++) { h = (Math.imul(h, 33) ^ str.charCodeAt(i)) >>> 0; g = (Math.imul(g, 31) + str.charCodeAt(i)) >>> 0; } return (h.toString(16) + g.toString(16)).replace(/^\d/, "7").slice(0, 10); };

  // ---------- images and pod health ----------
  function imageOk(s, image) {
    const [repo, tag] = image.includes(":") && image.lastIndexOf(":") > image.lastIndexOf("/") ? [image.slice(0, image.lastIndexOf(":")), image.slice(image.lastIndexOf(":") + 1)] : [image, "latest"];
    if (repo === APP) return APP_TAGS[tag] ? { kind: "app", tag } : null;
    const hub = HTC.sim.docker && HTC.sim.docker.HUB[repo.replace(/^(docker\.io\/)?(library\/)?/, "")];
    if (hub && hub.tags.includes(tag)) return { kind: hub.kind };
    if (s.docker && s.docker.registry[repo + ":" + tag]) return { kind: s.docker.registry[repo + ":" + tag].kind };
    return null;
  }
  function resolveEnv(c, ns, ct) {
    const env = {}, missing = [];
    (ct.envFrom || []).forEach((e) => {
      const ref = e.configMapRef ? ["cm", e.configMapRef.name] : e.secretRef ? ["secret", e.secretRef.name] : null;
      if (!ref) return;
      const obj = c[ref[0]][ns + "/" + ref[1]];
      if (!obj) missing.push((ref[0] === "cm" ? "configmap" : "secret") + " \"" + ref[1] + "\" not found"); else Object.assign(env, obj.data);
    });
    (ct.env || []).forEach((e) => {
      if (e.value != null) env[e.name] = String(e.value);
      else if (e.valueFrom) {
        const k = e.valueFrom.configMapKeyRef ? ["cm", e.valueFrom.configMapKeyRef] : e.valueFrom.secretKeyRef ? ["secret", e.valueFrom.secretKeyRef] : null;
        if (!k) return;
        const obj = c[k[0]][ns + "/" + k[1].name];
        if (!obj) missing.push((k[0] === "cm" ? "configmap" : "secret") + " \"" + k[1].name + "\" not found");
        else if (obj.data[k[1].key] == null) missing.push("couldn't find key " + k[1].key + " in " + (k[0] === "cm" ? "ConfigMap" : "Secret") + " " + ns + "/" + k[1].name);
        else env[e.name] = obj.data[k[1].key];
      }
    });
    return { env, missing };
  }
  const cpuOf = (v) => (v == null ? 0 : String(v).endsWith("m") ? parseInt(v, 10) / 1000 : Number(v));
  function health(s, c, ns, tpl) {
    const ct = tpl.containers[0];
    const img = imageOk(s, ct.image || "");
    const r = resolveEnv(c, ns, ct);
    const req = ct.resources && ct.resources.requests && cpuOf(ct.resources.requests.cpu);
    if (req && req > Math.max(...c.nodes.map((n) => n.cpu))) return { status: "Pending", ready: false, why: "sched", env: r.env };
    if (!img) return { status: "ImagePullBackOff", ready: false, why: "image", env: r.env };
    if (r.missing.length) return { status: "CreateContainerConfigError", ready: false, why: "config", msg: r.missing[0], env: r.env };
    if (img.kind === "app") {
      if (APP_TAGS[img.tag] === "crash") return { status: "CrashLoopBackOff", ready: false, why: "crash", log: ["Traceback (most recent call last):", "  File \"/app/app.py\", line 3, in <module>", "    from flask_login import LoginManager", "ModuleNotFoundError: No module named 'flask_login'"], env: r.env };
      const need = ["DB_HOST", "API_TOKEN"].filter((k) => !r.env[k]);
      if (need.length) return { status: "CrashLoopBackOff", ready: false, why: "crash", log: ["Starting ticket-tracker " + img.tag, "Traceback (most recent call last):", "  File \"/app/app.py\", line 6, in <module>", "    " + need[0] + " = os.environ[\"" + need[0] + "\"]", "KeyError: '" + need[0] + "'"], env: r.env };
      return { status: "Running", ready: true, kind: "app", tag: img.tag, env: r.env, log: ["Starting ticket-tracker " + img.tag, "Connected to database at " + r.env.DB_HOST, " * Running on http://0.0.0.0:8000"] };
    }
    if (img.kind === "os" || img.kind === "hello") {
      const cmd = (ct.command || []).concat(ct.args || []).join(" ");
      if (!/sleep|while|tail -f/.test(cmd)) return { status: img.kind === "hello" ? "Completed" : "CrashLoopBackOff", ready: false, why: "exit", log: img.kind === "hello" ? ["Hello from Docker!"] : [], env: r.env };
    }
    if (img.kind === "postgres" && !r.env.POSTGRES_PASSWORD) return { status: "CrashLoopBackOff", ready: false, why: "crash", log: ["Error: Database is uninitialized and superuser password is not specified."], env: r.env };
    return { status: "Running", ready: true, kind: img.kind, env: r.env, log: img.kind === "nginx" ? ["/docker-entrypoint.sh: Configuration complete; ready for start up", "10.244.1.1 - - [29/Nov/2026:15:02:11 +0000] \"GET / HTTP/1.1\" 200 615 \"-\" \"kube-probe/1.31\""] : img.kind === "redis" ? ["Ready to accept connections tcp"] : [] };
  }
  function newPod(s, c, ns, name, tpl, owner) {
    const h = health(s, c, ns, tpl);
    const node = h.why === "sched" ? null : c.nodes.filter((n) => n.role !== "control-plane")[c.pods.length % (c.nodes.filter((n) => n.role !== "control-plane").length || 1)] || c.nodes[0];
    const p = { name, ns, labels: Object.assign({}, tpl.labels), tpl: JSON.parse(JSON.stringify(tpl)), owner, node: node && node.name, ip: node ? "10.244." + (c.nodes.indexOf(node)) + "." + (c.ipn++) : "<none>", n: c.n, restarts: h.status === "CrashLoopBackOff" ? 4 : 0, h };
    c.pods.push(p);
    const ev = (type, reason, msg) => c.events.push({ ns, type, reason, obj: "pod/" + name, msg, n: c.n });
    if (!node) ev("Warning", "FailedScheduling", "0/" + c.nodes.length + " nodes are available: " + c.nodes.length + " Insufficient cpu. preemption: 0/" + c.nodes.length + " nodes are available: " + c.nodes.length + " No preemption victims found for incoming pod.");
    else {
      ev("Normal", "Scheduled", "Successfully assigned " + ns + "/" + name + " to " + node.name);
      const image = tpl.containers[0].image;
      ev("Normal", "Pulling", "Pulling image \"" + image + "\"");
      if (h.why === "image") { ev("Warning", "Failed", "Failed to pull image \"" + image + "\": rpc error: code = NotFound desc = failed to pull and unpack image \"docker.io/library/" + image + "\": failed to resolve reference: docker.io/library/" + image + ": not found"); ev("Warning", "Failed", "Error: ErrImagePull"); ev("Normal", "BackOff", "Back-off pulling image \"" + image + "\""); ev("Warning", "Failed", "Error: ImagePullBackOff"); }
      else {
        ev("Normal", "Pulled", "Successfully pulled image \"" + image + "\" in 1.2s");
        if (h.why === "config") ev("Warning", "Failed", "Error: " + h.msg);
        else { ev("Normal", "Created", "Created container " + tpl.containers[0].name); ev("Normal", "Started", "Started container " + tpl.containers[0].name); }
        if (h.why === "crash" || h.why === "exit") ev("Warning", "BackOff", "Back-off restarting failed container " + tpl.containers[0].name + " in pod " + name);
      }
    }
    return p;
  }

  // ---------- controllers ----------
  function reconcile(s, c) {
    for (const d of Object.values(c.deploy)) {
      const hash = hashOf(d.template);
      const rsName = d.name + "-" + hash;
      const key = d.ns + "/" + rsName;
      if (d.lastHash !== hash) {
        const rev = ++d.revCounter;
        if (!c.rs[key]) c.rs[key] = { name: rsName, ns: d.ns, deploy: d.name, template: JSON.parse(JSON.stringify(d.template)), replicas: 0, n: c.n };
        c.rs[key].revision = rev;
        d.history = d.history.filter((h) => h.rs !== rsName).concat([{ rev, rs: rsName, cause: d.cause || null }]);
        d.lastHash = hash;
      }
      d.cause = null;
      const cur = c.rs[key];
      const newHealthy = health(s, c, d.ns, d.template).ready;
      const others = Object.values(c.rs).filter((r) => r.deploy === d.name && r.ns === d.ns && r !== cur);
      const oldGood = others.find((r) => r.replicas > 0 && health(s, c, d.ns, r.template).ready);
      if (!newHealthy && oldGood && d.current && d.current !== rsName) {
        // rolling update stuck: keep the old pods serving, one new pod failing (maxSurge)
        cur.replicas = 1; oldGood.replicas = d.replicas; others.filter((r) => r !== oldGood).forEach((r) => (r.replicas = 0));
        d.stuck = true;
      } else { cur.replicas = d.replicas; others.forEach((r) => (r.replicas = 0)); d.current = rsName; d.stuck = false; }
    }
    for (const r of Object.values(c.rs)) {
      if (r.deploy && !c.deploy[r.ns + "/" + r.deploy]) { delete c.rs[r.ns + "/" + r.name]; c.pods = c.pods.filter((p) => p.owner !== r.name); continue; }
      const mine = c.pods.filter((p) => p.owner === r.name && p.ns === r.ns);
      for (let i = mine.length; i < r.replicas; i++) newPod(s, c, r.ns, r.name + "-" + rnd(c, 5), r.template, r.name);
      if (mine.length > r.replicas) { const gone = mine.slice(r.replicas); c.pods = c.pods.filter((p) => !gone.includes(p)); }
    }
  }
  const endpoints = (c, svc) => (svc.selector ? c.pods.filter((p) => p.ns === svc.ns && p.h.ready && Object.entries(svc.selector).every(([k, v]) => p.labels[k] === String(v))) : []);
  function body(s, pod) {
    const k = pod.h.kind;
    if (k === "nginx") return NGINX;
    if (k === "httpd") return "<html><body><h1>It works!</h1></body></html>\n";
    if (k === "app") return "<h1>Ticket Tracker " + pod.h.tag + "</h1>\n<p>Team: " + (pod.h.env.TEAM || "IT") + " · Database: " + pod.h.env.DB_HOST + " · Served by " + pod.name + "</p>\n";
    return null;
  }

  // ---------- objects from YAML or flags ----------
  function toTemplate(spec) {
    const t = spec.template || {};
    const cts = ((t.spec || {}).containers || []).map((x) => ({ name: x.name, image: x.image, ports: x.ports, env: x.env, envFrom: x.envFrom, resources: x.resources, command: x.command, args: x.args }));
    return { labels: ((t.metadata || {}).labels) || {}, containers: cts };
  }
  function applyDoc(s, c, doc, nsFlag) {
    if (!doc || typeof doc !== "object") return { err: "error: error validating data: the document is empty" };
    if (!doc.apiVersion) return { err: "error: error validating data: apiVersion not set" };
    if (!doc.kind) return { err: "error: error validating data: kind not set" };
    const md = doc.metadata || {};
    if (!md.name) return { err: "error: error validating data: ValidationError(" + doc.kind + ".metadata): missing required field \"name\"" };
    const ns = md.namespace || nsFlag || "default";
    const kind = doc.kind;
    if (kind !== "Namespace" && c.ns[ns] == null) return { err: "Error from server (NotFound): error when creating: namespaces \"" + ns + "\" not found" };
    const key = ns + "/" + md.name;
    const verb = (exists, same) => (exists ? (same ? "unchanged" : "configured") : "created");
    if (kind === "Namespace") { const ex = c.ns[md.name] != null; if (!ex) c.ns[md.name] = c.n; return { text: "namespace/" + md.name + " " + verb(ex, true) }; }
    if (kind === "ConfigMap" || kind === "Secret") {
      const store = kind === "ConfigMap" ? c.cm : c.secret;
      let data = Object.assign({}, doc.data || {});
      if (kind === "Secret") { Object.keys(data).forEach((k) => { try { data[k] = atob(String(data[k])); } catch (e) { data[k] = String(data[k]); } }); Object.assign(data, doc.stringData || {}); }
      Object.keys(data).forEach((k) => (data[k] = String(data[k])));
      const ex = store[key], same = ex && JSON.stringify(ex.data) === JSON.stringify(data);
      store[key] = { name: md.name, ns, data, n: ex ? ex.n : c.n };
      return { text: (kind === "ConfigMap" ? "configmap/" : "secret/") + md.name + " " + verb(ex, same) };
    }
    if (kind === "Deployment") {
      if (doc.apiVersion !== "apps/v1") return { err: "error: resource mapping not found for name: \"" + md.name + "\" namespace: \"\" from \"STDIN\": no matches for kind \"Deployment\" in version \"" + doc.apiVersion + "\"\nensure CRDs are installed first\n" + DIM + "(Deployments use apiVersion: apps/v1)" + OFF };
      const sp = doc.spec || {};
      const sel = (sp.selector || {}).matchLabels;
      const tpl = toTemplate(sp);
      if (!sel) return { err: "The Deployment \"" + md.name + "\" is invalid: spec.selector: Required value" };
      if (!tpl.containers.length) return { err: "The Deployment \"" + md.name + "\" is invalid: spec.template.spec.containers: Required value" };
      if (tpl.containers.some((x) => !x.image)) return { err: "The Deployment \"" + md.name + "\" is invalid: spec.template.spec.containers[0].image: Required value" };
      if (!Object.entries(sel).every(([k, v]) => tpl.labels[k] === v)) return { err: "The Deployment \"" + md.name + "\" is invalid: spec.template.metadata.labels: Invalid value: map[string]string{" + Object.entries(tpl.labels).map(([k, v]) => "\"" + k + "\":\"" + v + "\"").join(", ") + "}: `selector` does not match template `labels`" };
      const ex = c.deploy[key];
      const replicas = sp.replicas == null ? 1 : Number(sp.replicas);
      const same = ex && ex.replicas === replicas && JSON.stringify(ex.template) === JSON.stringify(tpl);
      if (ex) { ex.replicas = replicas; if (JSON.stringify(ex.template) !== JSON.stringify(tpl)) { ex.template = tpl; ex.cause = "kubectl apply --filename=" + (s._applyFile || "deploy.yaml"); } }
      else c.deploy[key] = { name: md.name, ns, labels: md.labels || {}, selector: sel, replicas, template: tpl, history: [], revCounter: 0, n: c.n };
      reconcile(s, c);
      return { text: "deployment.apps/" + md.name + " " + verb(ex, same) };
    }
    if (kind === "Service") {
      if (doc.apiVersion !== "v1") return { err: "error: no matches for kind \"Service\" in version \"" + doc.apiVersion + "\" " + DIM + "(Services use apiVersion: v1)" + OFF };
      const sp = doc.spec || {};
      const ex = c.svc[key];
      const svc = makeSvc(s, c, md.name, ns, sp.type || "ClusterIP", (sp.ports || []).map((p) => ({ port: Number(p.port), targetPort: Number(p.targetPort || p.port), nodePort: p.nodePort ? Number(p.nodePort) : null })), sp.selector || null, ex);
      if (svc.err) return svc;
      return { text: "service/" + md.name + " " + verb(ex, ex && JSON.stringify(ex.selector) === JSON.stringify(svc.selector)) };
    }
    if (kind === "Pod") {
      const ex = c.pods.find((p) => p.ns === ns && p.name === md.name);
      if (ex) return { text: "pod/" + md.name + " unchanged" };
      newPod(s, c, ns, md.name, { labels: md.labels || {}, containers: ((doc.spec || {}).containers || []) }, null);
      return { text: "pod/" + md.name + " created" };
    }
    return { err: "error: resource mapping not found for name: \"" + md.name + "\": no matches for kind \"" + kind + "\" in version \"" + doc.apiVersion + "\"" };
  }
  function makeSvc(s, c, name, ns, type, ports, selector, ex) {
    if (!["ClusterIP", "NodePort", "LoadBalancer"].includes(type)) return { err: "The Service \"" + name + "\" is invalid: spec.type: Unsupported value: \"" + type + "\": supported values: \"ClusterIP\", \"ExternalName\", \"LoadBalancer\", \"NodePort\"" };
    ports.forEach((p, i) => { if (type !== "ClusterIP" && !p.nodePort) p.nodePort = (ex && ex.ports[i] && ex.ports[i].nodePort) || 30000 + ((c.n * 137 + i * 11) % 2700); if (p.nodePort && (p.nodePort < 30000 || p.nodePort > 32767)) p.bad = true; });
    if (ports.some((p) => p.bad)) return { err: "The Service \"" + name + "\" is invalid: spec.ports[0].nodePort: Invalid value: " + ports.find((p) => p.bad).nodePort + ": provided port is not in the valid range. The range of valid ports is 30000-32767" };
    const svc = { name, ns, type, clusterIP: ex ? ex.clusterIP : "10.96." + (100 + (c.n % 120)) + "." + (10 + (c.n * 7) % 200), ports, selector, n: ex ? ex.n : c.n };
    const hn = [...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
    if (type === "LoadBalancer") svc.external = c.aks ? "20.84." + (40 + (hn % 50)) + "." + (100 + (hn >>> 6) % 150) : "<pending>";
    c.svc[ns + "/" + name] = svc;
    return svc;
  }
  function deleteThing(s, c, type, name, ns) {
    const key = ns + "/" + name;
    if (type === "pod") { const p = c.pods.find((x) => x.ns === ns && x.name === name); if (!p) return null; c.pods = c.pods.filter((x) => x !== p); reconcile(s, c); return "pod \"" + name + "\" deleted"; }
    if (type === "deployment") { if (!c.deploy[key]) return null; delete c.deploy[key]; reconcile(s, c); return "deployment.apps \"" + name + "\" deleted"; }
    if (type === "service") { if (!c.svc[key]) return null; delete c.svc[key]; K(s).forwards = K(s).forwards.filter((f) => f.svc !== key); syncForwards(s); return "service \"" + name + "\" deleted"; }
    if (type === "configmap") { if (!c.cm[key]) return null; delete c.cm[key]; return "configmap \"" + name + "\" deleted"; }
    if (type === "secret") { if (!c.secret[key]) return null; delete c.secret[key]; return "secret \"" + name + "\" deleted"; }
    if (type === "namespace") { if (c.ns[name] == null || ["default", "kube-system"].includes(name)) return null; delete c.ns[name]; ["deploy", "svc", "cm", "secret"].forEach((t) => Object.keys(c[t]).forEach((k) => { if (k.startsWith(name + "/")) delete c[t][k]; })); c.pods = c.pods.filter((p) => p.ns !== name); reconcile(s, c); return "namespace \"" + name + "\" deleted"; }
    if (type === "replicaset") { if (!c.rs[key]) return null; c.pods = c.pods.filter((p) => p.owner !== name); delete c.rs[key]; reconcile(s, c); return "replicaset.apps \"" + name + "\" deleted"; }
    return null;
  }
  function syncForwards(s) {
    s.procs = s.procs.filter((p) => !p.kfwd);
    K(s).forwards.forEach((f) => s.procs.push({ pid: s.nextPid++, user: s.user, cpu: 0, mem: 0.2, cmd: "kubectl port-forward " + f.target + " " + f.local + ":" + f.remote, port: f.local, kfwd: true, server: "kubectl port-forward", http: (st) => { const c2 = K(st).clusters[f.ctx]; const t = f.svc ? c2.svc[f.svc] : null; const pod = t ? endpoints(c2, t)[0] : c2.pods.find((p) => p.ns + "/" + p.name === f.pod); return pod ? body(st, pod) || "" : "error: lost connection to pod"; } }));
  }

  // ---------- output tables ----------
  const RES = { po: "pod", pod: "pod", pods: "pod", deploy: "deployment", deployment: "deployment", deployments: "deployment", rs: "replicaset", replicaset: "replicaset", replicasets: "replicaset", svc: "service", service: "service", services: "service", ns: "namespace", namespace: "namespace", namespaces: "namespace", no: "node", node: "node", nodes: "node", cm: "configmap", configmap: "configmap", configmaps: "configmap", secret: "secret", secrets: "secret", ev: "event", event: "event", events: "event", ep: "endpoints", endpoints: "endpoints", all: "all" };
  const vis = (v) => String(v).replace(/\x1b\[[\d;]*m/g, "").length;
  const cols = (rows) => { if (!rows.length) return ""; const w = rows[0].map((_, i) => Math.max(...rows.map((r) => vis(r[i]))) + 3); return rows.map((r) => r.map((v, i) => (i === r.length - 1 ? String(v) : String(v) + " ".repeat(w[i] - vis(v)))).join("")).join("\n"); };
  const colorStatus = (st) => (st === "Running" || st === "Completed" ? st : RED + st + OFF);
  function table(s, c, type, list, wide, allNs, showLabels) {
    const nsCol = (r, o) => (allNs ? [o.ns].concat(r) : r);
    const head = (h) => (allNs ? ["NAMESPACE"].concat(h) : h);
    const lbl = (o) => (showLabels ? [Object.entries(o.labels || {}).map(([k, v]) => k + "=" + v).join(",") || "<none>"] : []);
    if (type === "pod") return cols([head(["NAME", "READY", "STATUS", "RESTARTS", "AGE"].concat(wide ? ["IP", "NODE"] : [], showLabels ? ["LABELS"] : []))].concat(list.map((p) => nsCol([p.name, (p.h.ready ? 1 : 0) + "/1", colorStatus(p.h.status), p.restarts ? p.restarts + " (" + age(c, p.n - 1) + " ago)" : "0", age(c, p.n)].concat(wide ? [p.ip, p.node || "<none>"] : [], lbl(p)), p))));
    if (type === "deployment") return cols([head(["NAME", "READY", "UP-TO-DATE", "AVAILABLE", "AGE"].concat(wide ? ["CONTAINERS", "IMAGES", "SELECTOR"] : []))].concat(list.map((d) => { const pods = c.pods.filter((p) => p.ns === d.ns && c.rs[d.ns + "/" + p.owner] && c.rs[d.ns + "/" + p.owner].deploy === d.name); const ready = pods.filter((p) => p.h.ready).length; const upd = pods.filter((p) => p.owner === d.name + "-" + hashOf(d.template)).length; return nsCol([d.name, ready + "/" + d.replicas, upd, ready, age(c, d.n)].concat(wide ? [d.template.containers.map((x) => x.name).join(","), d.template.containers.map((x) => x.image).join(","), Object.entries(d.selector).map(([k, v]) => k + "=" + v).join(",")] : []), d); })));
    if (type === "replicaset") return cols([head(["NAME", "DESIRED", "CURRENT", "READY", "AGE"])].concat(list.map((r) => { const pods = c.pods.filter((p) => p.owner === r.name); return nsCol([r.name, r.replicas, pods.length, pods.filter((p) => p.h.ready).length, age(c, r.n)], r); })));
    if (type === "service") return cols([head(["NAME", "TYPE", "CLUSTER-IP", "EXTERNAL-IP", "PORT(S)", "AGE"].concat(wide ? ["SELECTOR"] : []))].concat(list.map((v) => nsCol([v.name, v.type, v.clusterIP, v.type === "LoadBalancer" ? v.external : "<none>", v.ports.map((p) => p.port + (p.nodePort ? ":" + p.nodePort : "") + "/TCP").join(","), age(c, v.n)].concat(wide ? [v.selector ? Object.entries(v.selector).map(([k, x]) => k + "=" + x).join(",") : "<none>"] : []), v))));
    if (type === "namespace") return cols([["NAME", "STATUS", "AGE"]].concat(list.map((n) => [n, "Active", age(c, c.ns[n])])));
    if (type === "node") return cols([["NAME", "STATUS", "ROLES", "AGE", "VERSION"].concat(wide ? ["INTERNAL-IP", "OS-IMAGE", "CONTAINER-RUNTIME"] : [])].concat(list.map((n) => [n.name, n.ready ? "Ready" : "NotReady", n.role, "3d4h", "v1.31.2"].concat(wide ? [n.ip, c.aks ? "Ubuntu 22.04.5 LTS" : "Debian GNU/Linux 12 (bookworm)", "containerd://1.7.24"] : []))));
    if (type === "configmap") return cols([head(["NAME", "DATA", "AGE"])].concat(list.map((m) => nsCol([m.name, Object.keys(m.data).length, age(c, m.n)], m))));
    if (type === "secret") return cols([head(["NAME", "TYPE", "DATA", "AGE"])].concat(list.map((m) => nsCol([m.name, "Opaque", Object.keys(m.data).length, age(c, m.n)], m))));
    if (type === "event") return cols([head(["LAST SEEN", "TYPE", "REASON", "OBJECT", "MESSAGE"])].concat(list.map((e) => nsCol([age(c, e.n), e.type, e.reason, e.obj, e.msg], e))));
    if (type === "endpoints") return cols([head(["NAME", "ENDPOINTS", "AGE"])].concat(list.map((v) => { const eps = endpoints(c, v); return nsCol([v.name, v.name === "kubernetes" ? "172.19.0.2:6443" : eps.length ? eps.map((p) => p.ip + ":" + v.ports[0].targetPort).join(",") : "<none>", age(c, v.n)], v); })));
    return "";
  }
  function yamlOf(o, ind) {
    ind = ind || "";
    if (Array.isArray(o)) return o.map((v) => (typeof v === "object" && v ? ind + "- " + yamlOf(v, ind + "  ").trimStart() : ind + "- " + v)).join("\n");
    return Object.entries(o).filter(([, v]) => v != null).map(([k, v]) => (typeof v === "object" ? (Array.isArray(v) && !v.length ? ind + k + ": []" : ind + k + ":\n" + yamlOf(v, ind + "  ")) : ind + k + ": " + v)).join("\n");
  }
  function asObject(c, type, o) {
    if (type === "deployment") return { apiVersion: "apps/v1", kind: "Deployment", metadata: { name: o.name, namespace: o.ns, labels: o.labels }, spec: { replicas: o.replicas, selector: { matchLabels: o.selector }, strategy: { type: "RollingUpdate", rollingUpdate: { maxSurge: "25%", maxUnavailable: "25%" } }, template: { metadata: { labels: o.template.labels }, spec: { containers: o.template.containers.map((x) => JSON.parse(JSON.stringify(x))) } } }, status: { replicas: o.replicas } };
    if (type === "service") return { apiVersion: "v1", kind: "Service", metadata: { name: o.name, namespace: o.ns }, spec: { type: o.type, clusterIP: o.clusterIP, ports: o.ports.map((p) => ({ port: p.port, targetPort: p.targetPort, nodePort: p.nodePort || undefined, protocol: "TCP" })), selector: o.selector }, status: { loadBalancer: o.external && o.external !== "<pending>" ? { ingress: [{ ip: o.external }] } : {} } };
    if (type === "pod") return { apiVersion: "v1", kind: "Pod", metadata: { name: o.name, namespace: o.ns, labels: o.labels }, spec: { nodeName: o.node, containers: o.tpl.containers }, status: { phase: o.h.ready ? "Running" : "Pending", podIP: o.ip } };
    if (type === "configmap") return { apiVersion: "v1", kind: "ConfigMap", metadata: { name: o.name, namespace: o.ns }, data: o.data };
    if (type === "secret") return { apiVersion: "v1", kind: "Secret", metadata: { name: o.name, namespace: o.ns }, type: "Opaque", data: Object.fromEntries(Object.entries(o.data).map(([k, v]) => [k, btoa(v)])) };
    return o;
  }

  // ---------- the kubectl command ----------
  function kubectl(s, args, x) {
    const k = K(s), c = C(s);
    const err = (m, st) => ({ err: m, status: st || 1 });
    // flags with values
    const val = (...names) => { for (const n of names) { const i = args.indexOf(n); if (i >= 0) return args[i + 1]; const eq = args.find((a) => a.startsWith(n + "=")); if (eq) return eq.slice(n.length + 1); } return null; };
    const flag = (...names) => names.some((n) => args.includes(n));
    const valued = ["-n", "--namespace", "-o", "--output", "-l", "--selector", "-f", "--filename", "--image", "--replicas", "--port", "--target-port", "--type", "--name", "-c", "--container", "--from-literal", "--tail", "--to-revision", "--context", "--revision"];
    const pos = []; for (let i = 0; i < args.length; i++) { const a = args[i]; if (a === "--") { pos.push(...args.slice(i)); break; } if (valued.includes(a)) { i++; continue; } if (a.startsWith("-")) continue; pos.push(a); }
    const [verb, ...rest] = pos;
    const ns = val("-n", "--namespace") || "default";
    const allNs = flag("-A", "--all-namespaces");
    const out = val("-o", "--output");
    if (!verb || verb === "help") return "kubectl controls the Kubernetes cluster manager.\n\nBasic Commands:\n  create, expose, run, set, get, explain, delete\nDeploy Commands:\n  rollout, scale\nTroubleshooting:\n  describe, logs, exec, port-forward, top, events\nAdvanced:\n  apply\nSettings:\n  config, version, cluster-info";
    if (verb === "version") return "Client Version: v1.31.3\nKustomize Version: v5.4.2" + (flag("--client") ? "" : "\nServer Version: v1.31.2");
    if (verb === "config") {
      const sub = rest[0];
      if (sub === "get-contexts") return cols([["CURRENT", "NAME", "CLUSTER", "AUTHINFO", "NAMESPACE"]].concat(Object.keys(k.clusters).map((n) => [n === k.ctx ? "*" : "", n, n, n === "aks-lab" ? "clusterUser_rg-lab_aks-lab" : "kind-lab", ""])));
      if (sub === "current-context") return k.ctx;
      if (sub === "use-context") { if (!k.clusters[rest[1]]) return err("error: no context exists with the name: \"" + rest[1] + "\""); k.ctx = rest[1]; return "Switched to context \"" + rest[1] + "\"."; }
      if (sub === "view") return "apiVersion: v1\nclusters:\n" + Object.keys(k.clusters).map((n) => "- cluster:\n    server: https://" + (n === "aks-lab" ? "aks-lab-dns-12345678.hcp.eastus.azmk8s.io:443" : "127.0.0.1:41235") + "\n  name: " + n).join("\n") + "\ncurrent-context: " + k.ctx + "\nkind: Config\nusers:\n- name: kind-lab\n  user:\n    client-certificate-data: DATA+OMITTED";
      return err("error: try config get-contexts, current-context, use-context NAME, view");
    }
    if (verb === "cluster-info") return "Kubernetes control plane is running at https://" + (c.aks ? "aks-lab-dns-12345678.hcp.eastus.azmk8s.io:443" : "127.0.0.1:41235") + "\nCoreDNS is running at https://" + (c.aks ? "aks-lab-dns-12345678.hcp.eastus.azmk8s.io:443" : "127.0.0.1:41235") + "/api/v1/namespaces/kube-system/services/kube-dns:dns/proxy\n\nTo further debug and diagnose cluster problems, use 'kubectl cluster-info dump'.";
    if (!allNs && c.ns[ns] == null && verb !== "create" && verb !== "apply") return err("Error from server (NotFound): namespaces \"" + ns + "\" not found");
    const inNs = (o) => allNs || o.ns === ns;
    const selector = val("-l", "--selector");
    const matchSel = (o) => !selector || selector.split(",").every((kv) => { const [a, b] = kv.split("="); return (o.labels || {})[a] === b; });
    const splitRef = (t, n) => (t && t.includes("/") ? t.split("/") : [t, n]);

    switch (verb) {
      case "get": {
        let [t, name] = splitRef(rest[0], rest[1]);
        const type = RES[t];
        if (!type) return err("error: the server doesn't have a resource type \"" + t + "\"");
        if (type === "all") return ["pod", "service", "deployment", "replicaset"].map((ty) => { const list = listOf(c, ty).filter(inNs); return list.length ? table(s, c, ty, list, false, allNs).replace(/^NAME/, ty === "pod" ? "NAME" : "NAME").split("\n").map((l, i) => (i === 0 ? l : (ty === "deployment" ? "deployment.apps/" : ty === "replicaset" ? "replicaset.apps/" : ty === "service" ? "service/" : "pod/") + l)).join("\n") : ""; }).filter(Boolean).join("\n\n") || "No resources found in " + ns + " namespace.";
        let list = listOf(c, type).filter((o) => (type === "namespace" || type === "node" ? true : inNs(o))).filter(matchSel);
        if (name) { list = list.filter((o) => (o.name || o) === name); if (!list.length) return err("Error from server (NotFound): " + (type === "deployment" ? "deployments.apps" : type + "s") + " \"" + name + "\" not found"); }
        if (out === "yaml" || out === "json") { const objs = list.map((o) => asObject(c, type, o)); const one = name ? objs[0] : { apiVersion: "v1", kind: "List", items: objs }; return out === "json" ? JSON.stringify(one, null, 2) : yamlOf(one); }
        if (out === "name") return list.map((o) => (type === "deployment" ? "deployment.apps/" : type + "/") + (o.name || o)).join("\n");
        if (!list.length) return type === "namespace" || type === "node" ? "" : "No resources found in " + (allNs ? "any" : ns) + " namespace.";
        return table(s, c, type, list, out === "wide", allNs && type !== "namespace" && type !== "node", flag("--show-labels")) + (flag("-w", "--watch") ? "\n" + DIM + "(-w keeps watching for changes until Ctrl+C. The lab shows the current state.)" + OFF : "");
      }
      case "describe": {
        let [t, name] = splitRef(rest[0], rest[1]);
        const type = RES[t];
        if (!type) return err("error: the server doesn't have a resource type \"" + t + "\"");
        if (type === "pod") {
          const p = c.pods.filter((q) => q.ns === ns && matchSel(q) && (!name || q.name === name)).sort((a, b) => (a.h.ready ? 1 : 0) - (b.h.ready ? 1 : 0))[0];
          if (!p) return err("Error from server (NotFound): pods \"" + name + "\" not found");
          const ct = p.tpl.containers[0];
          return "Name:             " + p.name + "\nNamespace:        " + p.ns + "\nNode:             " + (p.node ? p.node + "/" + c.nodes.find((n) => n.name === p.node).ip : "<none>") + "\nLabels:           " + Object.entries(p.labels).map(([a, b]) => a + "=" + b).join("\n                  ") + "\nStatus:           " + (p.h.ready ? "Running" : "Pending") + "\nIP:               " + p.ip + "\nControlled By:    " + (p.owner ? "ReplicaSet/" + p.owner : "<none>") + "\nContainers:\n  " + ct.name + ":\n    Image:          " + ct.image + "\n    State:          " + (p.h.ready ? "Running" : "Waiting") + (p.h.ready ? "" : "\n      Reason:       " + p.h.status) + "\n    Ready:          " + (p.h.ready ? "True" : "False") + "\n    Restart Count:  " + p.restarts + (ct.resources && ct.resources.requests ? "\n    Requests:\n      cpu:          " + ct.resources.requests.cpu : "") + "\n    Environment:" + (Object.keys(p.h.env).length ? "\n" + Object.entries(p.h.env).map(([a, b]) => "      " + a + ":  " + (/(TOKEN|PASSWORD|SECRET)/.test(a) ? "<set to the key in secret>" : b)).join("\n") : "    <none>") + "\nConditions:\n  Type              Status\n  PodScheduled      " + (p.node ? "True" : "False") + "\n  Ready             " + (p.h.ready ? "True" : "False") + "\nEvents:\n  Type     Reason     Age   From               Message\n  ----     ------     ----  ----               -------\n" + c.events.filter((e) => e.obj === "pod/" + p.name).map((e) => "  " + e.type.padEnd(9) + e.reason.padEnd(11) + age(c, e.n).padEnd(6) + (e.reason === "FailedScheduling" || e.reason === "Scheduled" ? "default-scheduler  " : "kubelet            ") + e.msg).join("\n");
        }
        if (type === "deployment") {
          const d = c.deploy[ns + "/" + name];
          if (!d) return err("Error from server (NotFound): deployments.apps \"" + name + "\" not found");
          const pods = c.pods.filter((p) => p.ns === ns && c.rs[ns + "/" + p.owner] && c.rs[ns + "/" + p.owner].deploy === d.name);
          const ready = pods.filter((p) => p.h.ready).length;
          return "Name:                   " + d.name + "\nNamespace:              " + d.ns + "\nSelector:               " + Object.entries(d.selector).map(([a, b]) => a + "=" + b).join(",") + "\nReplicas:               " + d.replicas + " desired | " + pods.filter((p) => p.owner === d.current).length + " updated | " + pods.length + " total | " + ready + " available | " + (pods.length - ready) + " unavailable\nStrategyType:           RollingUpdate\nRollingUpdateStrategy:  25% max unavailable, 25% max surge\nPod Template:\n  Labels:  " + Object.entries(d.template.labels).map(([a, b]) => a + "=" + b).join(",") + "\n  Containers:\n   " + d.template.containers[0].name + ":\n    Image:      " + d.template.containers[0].image + "\nConditions:\n  Type           Status  Reason\n  ----           ------  ------\n  Available      " + (ready >= d.replicas ? "True    MinimumReplicasAvailable" : "False   MinimumReplicasUnavailable") + "\n  Progressing    " + (d.stuck ? "False   ProgressDeadlineExceeded" : "True    NewReplicaSetAvailable") + "\nNewReplicaSet:   " + d.name + "-" + hashOf(d.template) + " (" + pods.filter((p) => p.owner === d.name + "-" + hashOf(d.template)).length + "/" + (d.stuck ? 1 : d.replicas) + " replicas created)\nEvents:\n  Type    Reason             Age   From                   Message\n  ----    ------             ----  ----                   -------\n" + Object.values(c.rs).filter((r) => r.deploy === d.name && r.ns === ns).map((r) => "  Normal  ScalingReplicaSet  " + age(c, r.n).padEnd(6) + "deployment-controller  Scaled " + (r.replicas ? "up" : "down") + " replica set " + r.name + " to " + r.replicas).join("\n");
        }
        if (type === "service") {
          const v = c.svc[ns + "/" + name];
          if (!v) return err("Error from server (NotFound): services \"" + name + "\" not found");
          const eps = endpoints(c, v);
          return "Name:                     " + v.name + "\nNamespace:                " + v.ns + "\nSelector:                 " + (v.selector ? Object.entries(v.selector).map(([a, b]) => a + "=" + b).join(",") : "<none>") + "\nType:                     " + v.type + "\nIP:                       " + v.clusterIP + (v.type === "LoadBalancer" ? "\nLoadBalancer Ingress:     " + v.external : "") + "\nPort:                     <unset>  " + v.ports[0].port + "/TCP\nTargetPort:               " + v.ports[0].targetPort + "/TCP" + (v.ports[0].nodePort ? "\nNodePort:                 <unset>  " + v.ports[0].nodePort + "/TCP" : "") + "\nEndpoints:                " + (eps.length ? eps.map((p) => p.ip + ":" + v.ports[0].targetPort).join(",") : "<none>") + "\nEvents:                   <none>";
        }
        if (type === "node") {
          const n = c.nodes.find((q) => q.name === name) || c.nodes[0];
          const here = c.pods.filter((p) => p.node === n.name);
          return "Name:               " + n.name + "\nRoles:              " + n.role + "\nAddresses:\n  InternalIP:  " + n.ip + "\nCapacity:\n  cpu:     " + n.cpu + "\n  memory:  " + (c.aks ? "7110144Ki" : "4015084Ki") + "\n  pods:    110\nConditions:\n  Ready   True   KubeletReady   kubelet is posting ready status\nNon-terminated Pods:          (" + here.length + " in total)\n" + here.map((p) => "  " + p.ns.padEnd(12) + p.name).join("\n");
        }
        return err("error: describe supports pod, deployment, service and node in this lab");
      }
      case "run": {
        const name = rest[0], image = val("--image");
        if (!name || !image) return err("error: required flag(s) \"image\" not set\n" + DIM + "(kubectl run NAME --image=IMAGE)" + OFF);
        if (c.pods.some((p) => p.ns === ns && p.name === name)) return err("Error from server (AlreadyExists): pods \"" + name + "\" already exists");
        const cmd = pos.indexOf("--") >= 0 ? pos.slice(pos.indexOf("--") + 1) : [];
        newPod(s, c, ns, name, { labels: { run: name }, containers: [{ name, image, command: cmd.length ? cmd : undefined }] }, null);
        if (flag("--rm") && flag("-it", "-i")) { const p = c.pods.find((q) => q.name === name); c.pods = c.pods.filter((q) => q !== p); return inPod(s, c, p, cmd).text + "\npod \"" + name + "\" deleted"; }
        return "pod/" + name + " created";
      }
      case "create": {
        const what = RES[rest[0]] || rest[0];
        const name = rest[1];
        if (what === "deployment") {
          const image = val("--image");
          if (!name || !image) return err("error: required flag(s) \"image\" not set");
          if (c.deploy[ns + "/" + name]) return err("Error from server (AlreadyExists): deployments.apps \"" + name + "\" already exists");
          const port = val("--port");
          c.deploy[ns + "/" + name] = { name, ns, labels: { app: name }, selector: { app: name }, replicas: Number(val("--replicas") || 1), template: { labels: { app: name }, containers: [{ name: (image.split("/").pop().split(":")[0]).replace(/[^a-z0-9-]/g, ""), image, ports: port ? [{ containerPort: Number(port) }] : undefined }] }, history: [], revCounter: 0, n: c.n };
          reconcile(s, c);
          return "deployment.apps/" + name + " created";
        }
        if (what === "namespace") { if (c.ns[name] != null) return err("Error from server (AlreadyExists): namespaces \"" + name + "\" already exists"); c.ns[name] = c.n; return "namespace/" + name + " created"; }
        if (what === "configmap" || (rest[0] === "secret" && rest[1] === "generic")) {
          const isSecret = rest[0] === "secret", nm = isSecret ? rest[2] : name;
          const data = {};
          args.forEach((a, i) => { const v = a === "--from-literal" ? args[i + 1] : a.startsWith("--from-literal=") ? a.slice(15) : null; if (v) { const j = v.indexOf("="); data[v.slice(0, j)] = v.slice(j + 1); } });
          if (!Object.keys(data).length) return err("error: at least one --from-literal=KEY=VALUE is needed in this lab");
          const store = isSecret ? c.secret : c.cm;
          if (store[ns + "/" + nm]) return err("error: failed to create " + (isSecret ? "secret" : "configmap") + " " + (isSecret ? "secrets" : "configmaps") + " \"" + nm + "\" already exists");
          store[ns + "/" + nm] = { name: nm, ns, data, n: c.n };
          reconcile(s, c);
          return (isSecret ? "secret/" : "configmap/") + nm + " created";
        }
        return err("error: create supports deployment, namespace, configmap and secret generic in this lab");
      }
      case "expose": {
        let [t, name] = splitRef(rest[0], rest[1]);
        const d = c.deploy[ns + "/" + name];
        if (RES[t] !== "deployment" || !d) return err("Error from server (NotFound): deployments.apps \"" + name + "\" not found");
        const port = Number(val("--port") || (d.template.containers[0].ports || [{}])[0].containerPort || 0);
        if (!port) return err("error: couldn't find port via --port flag or introspection");
        const sname = val("--name") || name;
        if (c.svc[ns + "/" + sname]) return err("Error from server (AlreadyExists): services \"" + sname + "\" already exists");
        const r = makeSvc(s, c, sname, ns, val("--type") || "ClusterIP", [{ port, targetPort: Number(val("--target-port") || port) }], Object.assign({}, d.selector), null);
        return r.err ? err(r.err) : "service/" + sname + " exposed";
      }
      case "scale": {
        let [t, name] = splitRef(rest[0], rest[1]);
        const d = c.deploy[ns + "/" + name];
        if (!d) return err("Error from server (NotFound): deployments.apps \"" + name + "\" not found");
        const n = val("--replicas");
        if (n == null) return err("error: required flag(s) \"replicas\" not set");
        d.replicas = Number(n); reconcile(s, c);
        return "deployment.apps/" + name + " scaled";
      }
      case "set": {
        const what = rest[0];
        const [t, name] = splitRef(rest[1], rest[2]);
        const d = c.deploy[ns + "/" + name];
        if (!d) return err("Error from server (NotFound): deployments.apps \"" + name + "\" not found");
        if (what === "image") {
          const kv = rest.slice(2).find((a) => a.includes("="));
          if (!kv) return err("error: set image needs CONTAINER=IMAGE, e.g. kubectl set image deployment/" + name + " " + d.template.containers[0].name + "=nginx:1.27");
          const [cn, img] = kv.split("=");
          const ct = d.template.containers.find((q) => q.name === cn);
          if (!ct) return err("error: unable to find container named \"" + cn + "\"" + DIM + " (this deployment's container is called " + d.template.containers[0].name + ")" + OFF);
          if (ct.image === img) return "deployment.apps/" + name + " image updated";
          d.template = JSON.parse(JSON.stringify(d.template)); d.template.containers.find((q) => q.name === cn).image = img;
          d.cause = "kubectl set image deployment/" + name + " " + kv;
          reconcile(s, c);
          return "deployment.apps/" + name + " image updated";
        }
        if (what === "env") {
          d.template = JSON.parse(JSON.stringify(d.template));
          const ct = d.template.containers[0];
          const from = val("--from");
          if (from) { const [ft, fn] = from.split("/"); ct.envFrom = (ct.envFrom || []).concat([ft === "secret" ? { secretRef: { name: fn } } : { configMapRef: { name: fn } }]); }
          rest.slice(2).filter((a) => a.includes("=")).forEach((kv) => { const [a, b] = kv.split("="); ct.env = (ct.env || []).filter((e) => e.name !== a).concat([{ name: a, value: b }]); });
          d.cause = "kubectl set env"; reconcile(s, c);
          return "deployment.apps/" + name + " env updated";
        }
        return err("error: set supports image and env in this lab");
      }
      case "rollout": {
        const sub = rest[0];
        const [t, name] = splitRef(rest[1], rest[2]);
        const d = c.deploy[ns + "/" + name];
        if (!d) return err("Error from server (NotFound): deployments.apps \"" + name + "\" not found");
        if (sub === "status") { if (d.stuck) return err("Waiting for deployment \"" + name + "\" rollout to finish: 1 out of " + d.replicas + " new replicas have been updated...\nerror: deployment \"" + name + "\" exceeded its progress deadline"); const pods = c.pods.filter((p) => p.owner === d.current); if (pods.some((p) => !p.h.ready)) return err("Waiting for deployment \"" + name + "\" rollout to finish: 0 of " + d.replicas + " updated replicas are available...\nerror: deployment \"" + name + "\" exceeded its progress deadline"); return "Waiting for deployment \"" + name + "\" rollout to finish: " + Math.max(0, d.replicas - 1) + " of " + d.replicas + " updated replicas are available...\ndeployment \"" + name + "\" successfully rolled out"; }
        if (sub === "history") { const rv = val("--revision"); if (rv) { const h = d.history.find((x) => String(x.rev) === rv); const r = h && c.rs[ns + "/" + h.rs]; return r ? "deployment.apps/" + name + " with revision #" + rv + "\nPod Template:\n  Labels:  " + Object.entries(r.template.labels).map(([a, b]) => a + "=" + b).join(",") + "\n  Containers:\n   " + r.template.containers[0].name + ":\n    Image:  " + r.template.containers[0].image : err("error: unable to find the specified revision"); } return "deployment.apps/" + name + "\n" + cols([["REVISION", "CHANGE-CAUSE"]].concat(d.history.map((h) => [h.rev, h.cause || "<none>"]))); }
        if (sub === "undo") {
          const to = val("--to-revision");
          const hist = d.history;
          const target = to ? hist.find((h) => String(h.rev) === to) : hist.filter((h) => h.rs !== d.name + "-" + hashOf(d.template)).slice(-1)[0];
          if (!target) return err("error: no rollout history found for deployment \"" + name + "\"" + (to ? " revision " + to : ""));
          d.template = JSON.parse(JSON.stringify(c.rs[ns + "/" + target.rs].template)); d.cause = null;
          reconcile(s, c);
          return "deployment.apps/" + name + " rolled back";
        }
        if (sub === "restart") { c.pods = c.pods.filter((p) => p.owner !== d.current); reconcile(s, c); return "deployment.apps/" + name + " restarted"; }
        return err("error: rollout supports status, history, undo and restart");
      }
      case "apply": {
        const f = val("-f", "--filename");
        if (!f) return err("error: must specify one of -f and -k");
        const files = [];
        const p = L().norm(s, f), node = L().stat(s, p);
        if (!node) return err("error: the path \"" + f + "\" does not exist");
        if (node.type === "dir") Object.keys(node.children).filter((n) => /\.ya?ml$/.test(n)).sort().forEach((n) => files.push([n, node.children[n].content])); else files.push([f, node.content]);
        const outL = [];
        for (const [fn, text] of files) {
          let docs; try { docs = HTC.yaml.parseAll(text); } catch (e) { return err("error: error parsing " + fn + ": error converting YAML to JSON: yaml: " + e.message); }
          s._applyFile = fn;
          docs.sort((a, b) => (a && a.kind === "Namespace" ? -1 : 0) - (b && b.kind === "Namespace" ? -1 : 0));
          for (const d of docs) { const r = applyDoc(s, c, d, val("-n", "--namespace")); if (r.err) return err(outL.concat(r.err).join("\n")); outL.push(r.text); }
        }
        reconcile(s, c);
        return outL.join("\n");
      }
      case "delete": {
        const f = val("-f", "--filename");
        if (f) { const node = L().stat(s, L().norm(s, f)); if (!node) return err("error: the path \"" + f + "\" does not exist"); let docs; try { docs = HTC.yaml.parseAll(node.content); } catch (e) { return err("error: " + e.message); } return docs.map((d) => deleteThing(s, c, RES[String(d.kind).toLowerCase()] || String(d.kind).toLowerCase(), d.metadata.name, d.metadata.namespace || ns) || "").filter(Boolean).join("\n"); }
        const [t, name] = splitRef(rest[0], rest[1]);
        const type = RES[t];
        if (type && !name && selector) {
          const hits = listOf(c, type).filter((o) => o.ns === ns && matchSel(o));
          if (!hits.length) return "No resources found";
          return hits.map((o) => deleteThing(s, c, type, o.name, ns)).join("\n");
        }
        if (!type || !name) return err("error: resource(s) were provided, but no name was specified");
        const r = deleteThing(s, c, type, name, ns);
        return r || err("Error from server (NotFound): " + (type === "deployment" ? "deployments.apps" : type + "s") + " \"" + name + "\" not found");
      }
      case "logs": {
        let [t, name] = splitRef(rest[0], rest[1]);
        if (!name) name = t;
        let p = name ? c.pods.find((q) => q.ns === ns && q.name === name) : null;
        if (!p && (t === "deployment" || t === "deploy")) { const d = c.deploy[ns + "/" + name]; p = d && (c.pods.filter((q) => q.owner && c.rs[ns + "/" + q.owner] && c.rs[ns + "/" + q.owner].deploy === name).sort((a, b) => b.n - a.n)[0]); }
        if (!p && selector) { const hits = c.pods.filter((q) => q.ns === ns && matchSel(q)); if (!hits.length) return "No resources found in " + ns + " namespace."; return hits.map((q) => (q.h.log || []).map((l) => "[pod/" + q.name + "] " + l).join("\n") || "[pod/" + q.name + "] " + (q.h.why === "image" ? "(waiting to start: image can't be pulled)" : "")).join("\n"); }
        if (!p) return err("error: error from server (NotFound): pods \"" + name + "\" not found in namespace \"" + ns + "\"");
        if (p.h.why === "image" || p.h.why === "config" || p.h.why === "sched") return err("Error from server (BadRequest): container \"" + p.tpl.containers[0].name + "\" in pod \"" + p.name + "\" is waiting to start: " + (p.h.why === "image" ? "trying and failing to pull image" : p.h.why === "sched" ? "pod has not been scheduled" : "CreateContainerConfigError"));
        const lines = (p.h.log || []).slice();
        const tail = val("--tail"); return (tail ? lines.slice(-Number(tail)) : lines).join("\n") + (flag("-f", "--follow") ? "\n" + DIM + "(-f follows new lines until Ctrl+C.)" + OFF : "");
      }
      case "exec": {
        const name = rest[0];
        const p = c.pods.find((q) => q.ns === ns && q.name === name);
        if (!p) return err("Error from server (NotFound): pods \"" + name + "\" not found");
        if (!p.h.ready) return err("error: unable to upgrade connection: container not found (\"" + p.tpl.containers[0].name + "\")");
        const cmd = pos.indexOf("--") >= 0 ? pos.slice(pos.indexOf("--") + 1) : [];
        if (!cmd.length) return err("error: you must specify at least one command for the container\n" + DIM + "(kubectl exec " + name + " -- printenv)" + OFF);
        if (cmd.length === 1 && /^(sh|bash|\/bin\/sh|\/bin\/bash)$/.test(cmd[0])) return DIM + "(An interactive shell would open here. This lab runs one command: kubectl exec " + name + " -- printenv)" + OFF;
        const r = inPod(s, c, p, cmd);
        return r.err ? err(r.err, 126) : r.text;
      }
      case "port-forward": {
        const target = rest[0] || "";
        const [lp, rp] = String(rest[1] || "").split(":").map(Number);
        if (!lp) return err("error: TYPE/NAME and list of ports are required for port-forward\n" + DIM + "(kubectl port-forward svc/web 8080:80)" + OFF);
        const [t, name] = target.split("/");
        if (RES[t] === "service") { const v = c.svc[ns + "/" + name]; if (!v) return err("Error from server (NotFound): services \"" + name + "\" not found"); if (!endpoints(c, v).length) return err("error: unable to forward port because pod is not running. Current status=Pending"); K(s).forwards = K(s).forwards.filter((f) => f.local !== lp); K(s).forwards.push({ ctx: k.ctx, svc: ns + "/" + name, target, local: lp, remote: rp || v.ports[0].port }); }
        else { const p = c.pods.find((q) => q.ns === ns && q.name === (name || t)); if (!p || !p.h.ready) return err("error: unable to forward port because pod is not running"); K(s).forwards = K(s).forwards.filter((f) => f.local !== lp); K(s).forwards.push({ ctx: k.ctx, pod: ns + "/" + p.name, target, local: lp, remote: rp }); }
        syncForwards(s);
        return "Forwarding from 127.0.0.1:" + lp + " -> " + (rp || lp) + "\nForwarding from [::1]:" + lp + " -> " + (rp || lp) + "\n" + DIM + "(In real life this keeps running and holds the terminal. The lab keeps it running in the background, so try: curl localhost:" + lp + ")" + OFF;
      }
      case "top": {
        const what = RES[rest[0]];
        if (what === "node") return cols([["NAME", "CPU(cores)", "CPU(%)", "MEMORY(bytes)", "MEMORY(%)"]].concat(c.nodes.map((n, i) => [n.name, (120 + i * 35 + c.pods.filter((p) => p.node === n.name).length * 12) + "m", (6 + i * 2 + c.pods.filter((p) => p.node === n.name).length) + "%", (900 + i * 210) + "Mi", (23 + i * 5) + "%"])));
        if (what === "pod") return cols([["NAME", "CPU(cores)", "MEMORY(bytes)"]].concat(c.pods.filter(inNs).filter((p) => p.h.ready).map((p, i) => [p.name, (1 + (i % 4)) + "m", (6 + (i * 3) % 30) + "Mi"])));
        return err("error: top supports nodes and pods");
      }
      case "events": return table(s, c, "event", c.events.filter(inNs), false, allNs) || "No events found in " + ns + " namespace.";
      case "explain": return "KIND:       Deployment\nVERSION:    apps/v1\n\nFIELD: " + (rest[0] || "deployment") + "\n\nDESCRIPTION:\n    " + DIM + "(Real kubectl explain prints the API docs for any field. Try the Kubernetes docs for the full reference.)" + OFF;
      case "label": {
        const [t, name] = splitRef(rest[0], rest[1]);
        const kv = rest.find((a) => a.includes("="));
        const o = RES[t] === "pod" ? c.pods.find((p) => p.ns === ns && p.name === name) : null;
        if (!o || !kv) return err("error: label supports pods in this lab: kubectl label pod NAME key=value");
        const [a, b] = kv.split("="); o.labels[a] = b;
        return "pod/" + name + " labeled";
      }
    }
    return err("error: unknown command \"" + verb + "\" for \"kubectl\"\nRun 'kubectl --help' for usage.");
  }
  function listOf(c, type) {
    return type === "pod" ? c.pods.slice().sort((a, b) => a.name.localeCompare(b.name)) : type === "deployment" ? Object.values(c.deploy) : type === "replicaset" ? Object.values(c.rs) : type === "service" ? Object.values(c.svc) : type === "namespace" ? Object.keys(c.ns) : type === "node" ? c.nodes : type === "configmap" ? Object.values(c.cm) : type === "secret" ? Object.values(c.secret) : type === "event" ? c.events : type === "endpoints" ? Object.values(c.svc) : [];
  }
  function inPod(s, c, p, cmd) {
    const [x, ...r] = cmd;
    if (x === "printenv" || x === "env") { const env = Object.assign({ HOSTNAME: p.name, KUBERNETES_SERVICE_HOST: "10.96.0.1" }, p.h.env); return { text: r[0] ? env[r[0]] || "" : Object.entries(env).map(([a, b]) => a + "=" + b).join("\n") }; }
    if (x === "hostname") return { text: p.name };
    if (x === "cat" && r[0] === "/etc/resolv.conf") return { text: "search " + p.ns + ".svc.cluster.local svc.cluster.local cluster.local\nnameserver 10.96.0.10\noptions ndots:5" };
    if (x === "nslookup") { const name = (r[0] || "").split(".")[0], nsx = (r[0] || "").split(".")[1] || p.ns; const v = c.svc[nsx + "/" + name]; return v ? { text: "Server:\t\t10.96.0.10\nAddress:\t10.96.0.10:53\n\nName:\t" + name + "." + nsx + ".svc.cluster.local\nAddress: " + v.clusterIP } : { err: "** server can't find " + r[0] + ".svc.cluster.local: NXDOMAIN" }; }
    if (x === "curl" || x === "wget") {
      const url = r.filter((a) => !a.startsWith("-"))[0] || "";
      const m = url.match(/^(?:https?:\/\/)?([^/:]+)(?::(\d+))?/);
      const [name, nsx] = m ? m[1].split(".") : [];
      const v = c.svc[(nsx && nsx !== "svc" ? nsx : p.ns) + "/" + name];
      if (!v) return { err: (x === "curl" ? "curl: (6) Could not resolve host: " : "wget: bad address '") + (m ? m[1] : url) };
      const ep = endpoints(c, v)[0];
      if (!ep) return { err: "curl: (7) Failed to connect to " + m[1] + " port " + (m[2] || v.ports[0].port) + ": Connection refused" };
      return { text: (body(s, ep) || "").replace(/\n$/, "") };
    }
    if (x === "ls") return { text: "bin  dev  etc  home  proc  root  sys  tmp  usr  var" };
    if (x === "echo") return { text: r.join(" ") };
    return { err: "OCI runtime exec failed: exec: \"" + x + "\": executable file not found in $PATH" };
  }

  // curl from the host: NodePort on a node IP, or an AKS load balancer's public IP
  L().httpHook((s, host, port, ip) => {
    if (!s.k8s) return null;
    for (const [ctx, c] of Object.entries(K(s).clusters)) {
      const node = c.nodes.find((n) => n.ip === ip);
      for (const v of Object.values(c.svc)) {
        const hit = (node && v.ports.some((p) => p.nodePort === port)) || (v.type === "LoadBalancer" && v.external === ip && v.ports.some((p) => p.port === port));
        if (!hit) continue;
        const ep = endpoints(c, v)[0];
        return ep ? body(s, ep) || "" : { err: "curl: (7) Failed to connect to " + host + " port " + port + ": Connection refused", status: 7 };
      }
    }
    return null;
  });

  L().register("kubectl", { profiles: ["ubuntu"], man: "kubectl COMMAND - control a Kubernetes cluster. Try: kubectl help", run: kubectl, which: () => "/usr/local/bin/kubectl" });
  L().register("k", { profiles: ["ubuntu"], man: "k - short alias for kubectl", run: kubectl });
  L().register("az", {
    profiles: ["ubuntu"], man: "az login | az account show | az aks get-credentials --resource-group RG --name CLUSTER | az aks list -o table",
    which: () => "/usr/bin/az",
    run(s, a, x) {
      const k = K(s);
      if (a[0] === "--version") return "azure-cli                         2.67.0\ncore                              2.67.0";
      if (a[0] === "login") { k.azLogin = true; return "A web browser has been opened at https://login.microsoftonline.com/organizations/oauth2/v2.0/authorize. Please continue the login in the web browser.\n" + DIM + "(The lab skips the browser step.)" + OFF + "\n[\n  {\n    \"cloudName\": \"AzureCloud\",\n    \"isDefault\": true,\n    \"name\": \"Lab Subscription\",\n    \"state\": \"Enabled\",\n    \"user\": { \"name\": \"student@contoso.onmicrosoft.com\", \"type\": \"user\" }\n  }\n]"; }
      if (!k.azLogin) return x.err("Please run 'az login' to setup account.");
      if (a[0] === "account" && a[1] === "show") return "{\n  \"name\": \"Lab Subscription\",\n  \"state\": \"Enabled\",\n  \"tenantDisplayName\": \"Contoso Lab\",\n  \"user\": { \"name\": \"student@contoso.onmicrosoft.com\" }\n}";
      if (a[0] === "aks" && a[1] === "list") return "Name     Location    ResourceGroup    KubernetesVersion    ProvisioningState\n-------  ----------  ---------------  -------------------  -------------------\naks-lab  eastus      rg-lab           1.31.2               Succeeded";
      if (a[0] === "aks" && a[1] === "get-credentials") {
        const g = a[a.indexOf("--resource-group") + 1] || a[a.indexOf("-g") + 1], n = a[a.indexOf("--name") + 1] || a[a.indexOf("-n") + 1];
        if (n !== "aks-lab" || g !== "rg-lab") return x.err("(ResourceNotFound) The Resource 'Microsoft.ContainerService/managedClusters/" + n + "' under resource group '" + g + "' was not found.\n" + DIM + "(The lab cluster is aks-lab in resource group rg-lab.)" + OFF);
        if (!k.clusters["aks-lab"]) k.clusters["aks-lab"] = cluster("aks-lab", true);
        k.ctx = "aks-lab";
        return "Merged \"aks-lab\" as current context in /home/student/.kube/config";
      }
      if (a[0] === "acr" && a[1] === "login") { if (s.docker) s.docker.logins["labregistry.azurecr.io"] = "student"; return "Login Succeeded"; }
      return x.err("az: '" + a.join(" ") + "' is not in this lab. Try: az login, az aks list -o table, az aks get-credentials --resource-group rg-lab --name aks-lab");
    },
  });

  HTC.sim.kube = { K, C, reconcile, endpoints, APP };
})(window.HTC);
