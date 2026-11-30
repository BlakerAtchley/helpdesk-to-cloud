// Kubernetes course: kubectl the way teams commonly use it. Pods and Deployments, Services,
// YAML manifests applied from Git, namespaces and labels, rolling updates and rollbacks,
// troubleshooting broken pods, ConfigMaps and Secrets, and running on Azure Kubernetes Service.
(function (HTC) {
  "use strict";
  const L = () => HTC.sim.linux, KB = () => HTC.sim.kube;
  const H = "/home/student";
  const ran = (l, re) => !!l && re.test(l.cmd);
  const out = (l, re) => !!l && re.test(l.out || "");
  const has = (s, p, re) => { const f = L().stat(s, p); return !!f && f.type === "file" && re.test(f.content); };
  const ex = (lines) => `<div class="example">${lines}</div>`;
  const P = "<span class=\"g\">student@web01</span>:~$ ";
  const sh = (s, cmds) => { cmds.forEach((c) => L().run(s, c)); s.history = []; s.last = null; s.sudoUsed = false; };
  const C = (s) => KB().C(s);
  const dep = (s, name, ns) => C(s).deploy[(ns || "default") + "/" + name];
  const pods = (s, app, ns) => C(s).pods.filter((p) => p.ns === (ns || "default") && (!app || p.labels.app === app || p.labels.run === app));
  const readyN = (s, app, ns) => pods(s, app, ns).filter((p) => p.h.ready).length;
  const svc = (s, name, ns) => C(s).svc[(ns || "default") + "/" + name];
  const img = (s, name, ns) => { const d = dep(s, name, ns); return d ? d.template.containers[0].image : null; };
  const WEB_YAML = (replicas, image) => "apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: web\n  labels:\n    app: web\nspec:\n  replicas: " + replicas + "\n  selector:\n    matchLabels:\n      app: web\n  template:\n    metadata:\n      labels:\n        app: web\n    spec:\n      containers:\n        - name: web\n          image: " + image + "\n          ports:\n            - containerPort: 80\n";
  const apply = (s, path, text) => { L().put(s, path, text); sh(s, ["kubectl apply -f " + path]); };

  HTC.data.courses.kubernetes = {
    id: "kubernetes", title: "Kubernetes", sim: "linux",
    units: [
      {
        title: "Unit 1: Pods and Deployments",
        items: [
          {
            id: "k8-01", kind: "lesson", title: "What Kubernetes does", minutes: 8, obj: "AZ-104 AKS · CKAD foundations",
            learn: `<p>Docker runs containers on <em>one</em> machine. <strong>Kubernetes</strong> (K8s) runs them across a <strong>cluster</strong> of machines (<strong>nodes</strong>) and keeps them the way you asked: if a container crashes or a node dies, Kubernetes starts a replacement somewhere else.</p>
<p>You tell Kubernetes <em>what you want</em> ("3 copies of the web app, reachable on port 80") and it works out <em>how</em>. That's called <strong>desired state</strong>.</p>
<p><code>kubectl</code> ("cube control") is the command you use for everything:</p>
${ex(P + "kubectl cluster-info\n" + P + "kubectl get nodes\nNAME                STATUS   ROLES           VERSION\nlab-control-plane   Ready    control-plane   v1.31.2\nlab-worker          Ready    &lt;none&gt;          v1.31.2")}
<p>The <strong>control plane</strong> is the brain (it stores the desired state and schedules work); <strong>worker</strong> nodes run your containers. In Azure Kubernetes Service (AKS), Microsoft runs the control plane for you.</p>`,
            steps: [
              { text: "Check the kubectl and cluster versions.", check: (s, l) => ran(l, /^kubectl\s+version/), answer: "kubectl version", hint: "kubectl version" },
              { text: "Show where the cluster's control plane is.", check: (s, l) => ran(l, /^kubectl\s+cluster-info$/), answer: "kubectl cluster-info", hint: "kubectl cluster-info" },
              { text: "List the nodes.", check: (s, l) => ran(l, /^kubectl\s+get\s+(nodes|node|no)$/), answer: "kubectl get nodes", hint: "kubectl get nodes" },
              { text: "List them with more detail, including their IP addresses.", check: (s, l) => ran(l, /^kubectl\s+get\s+(nodes|node|no)\s+-o\s+wide$/), answer: "kubectl get nodes -o wide", hint: "kubectl get nodes -o wide" },
              { text: "Which cluster is kubectl talking to?", check: (s, l) => ran(l, /^kubectl\s+config\s+(current-context|get-contexts)$/), answer: "kubectl config current-context", hint: "kubectl config current-context" },
            ],
          },
          {
            id: "k8-02", kind: "lesson", title: "Pods", minutes: 9, obj: "CKAD core concepts",
            learn: `<p>The smallest thing Kubernetes runs is a <strong>pod</strong>: one or more containers that share an IP address. Usually one container per pod.</p>
${ex(P + "kubectl run web --image=nginx\n" + P + "kubectl get pods -o wide\n" + P + "kubectl describe pod web    <span class=\"d\">← details and Events: the first place to look</span>\n" + P + "kubectl logs web\n" + P + "kubectl delete pod web")}
<p>A pod you create by hand is fragile: delete it, or lose its node, and it's gone for good. That's why real apps use Deployments (next lesson).</p>`,
            steps: [
              { text: "Run a single nginx pod called <code>web</code>.", check: (s) => C(s).pods.some((p) => p.name === "web"), answer: "kubectl run web --image=nginx", hint: "kubectl run web --image=nginx" },
              { text: "List pods with their IP and node.", check: (s, l) => ran(l, /^kubectl\s+get\s+(pods|pod|po)\s+-o\s+wide$/), answer: "kubectl get pods -o wide", hint: "kubectl get pods -o wide" },
              { text: "Describe it. Read the Events at the bottom.", check: (s, l) => ran(l, /^kubectl\s+describe\s+(pod|pods|po)\s+web$/) && out(l, /Events/), answer: "kubectl describe pod web", hint: "kubectl describe pod web" },
              { text: "Read its logs.", check: (s, l) => ran(l, /^kubectl\s+logs\s+web$/), answer: "kubectl logs web", hint: "kubectl logs web" },
              { text: "Delete it.", check: (s) => !C(s).pods.some((p) => p.name === "web"), answer: "kubectl delete pod web", hint: "kubectl delete pod web" },
              { text: "List pods again. Nothing brought it back.", check: (s, l) => ran(l, /^kubectl\s+get\s+(pods|pod|po)$/), answer: "kubectl get pods", hint: "kubectl get pods" },
            ],
          },
          {
            id: "k8-03", kind: "lesson", title: "Deployments and self-healing", minutes: 10, obj: "CKAD · AZ-104 AKS",
            learn: `<p>A <strong>Deployment</strong> keeps a set number of identical pods (<strong>replicas</strong>) running. Under the hood it makes a ReplicaSet, which makes the pods.</p>
${ex(P + "kubectl create deployment web --image=nginx:1.27 --replicas=3\n" + P + "kubectl get deploy\nNAME   READY   UP-TO-DATE   AVAILABLE\nweb    3/3     3            3\n" + P + "kubectl scale deployment web --replicas=5")}
<p>Delete one of its pods and watch: a new one appears with a different name. That's self-healing. The Deployment says 3, so Kubernetes makes it 3 again.</p>
<p>Labels tie it together: the Deployment labels its pods <code>app=web</code>, and <code>-l app=web</code> selects them.</p>`,
            steps: [
              { text: "Create a Deployment <code>web</code> running <code>nginx:1.27</code> with 3 replicas.", check: (s) => dep(s, "web") && dep(s, "web").replicas === 3, answer: "kubectl create deployment web --image=nginx:1.27 --replicas=3", hint: "kubectl create deployment web --image=nginx:1.27 --replicas=3" },
              { text: "List Deployments.", check: (s, l) => ran(l, /^kubectl\s+get\s+(deploy|deployment|deployments)$/), answer: "kubectl get deploy", hint: "kubectl get deploy" },
              { text: "List only its pods using the label.", check: (s, l) => ran(l, /^kubectl\s+get\s+(pods|po)\s+-l\s+app=web$/), answer: "kubectl get pods -l app=web", hint: "kubectl get pods -l app=web" },
              { text: "Delete all of them at once with the label. Kubernetes should replace them.", check: (s, l) => ran(l, /^kubectl\s+delete\s+(pods?|po)\s+/) && readyN(s, "web") === 3, answer: "kubectl delete pod -l app=web", hint: "kubectl delete pod -l app=web" },
              { text: "List the pods: three new names.", check: (s, l) => ran(l, /^kubectl\s+get\s+(pods|po)/) && (l.out.match(/Running/g) || []).length >= 3, answer: "kubectl get pods", hint: "kubectl get pods" },
              { text: "Scale to 5 replicas.", check: (s) => dep(s, "web").replicas === 5 && readyN(s, "web") === 5, answer: "kubectl scale deployment web --replicas=5", hint: "kubectl scale deployment web --replicas=5" },
            ],
          },
          {
            id: "k8-r1", kind: "recap", title: "Recap: pods and Deployments", minutes: 3, obj: "Theory check for this unit",
            questions: [
              { q: "What's the smallest thing Kubernetes runs?", a: ["A pod", "A container", "A node", "A Deployment"], c: 0, why: "Containers always run inside pods." },
              { q: "You delete a pod that belongs to a Deployment with 3 replicas. What happens?", a: ["A replacement pod is created", "The Deployment shrinks to 2", "The Deployment is deleted", "Nothing until you restart it"], c: 0, why: "The Deployment keeps the desired state: 3." },
              { q: "Where do you look first when a pod won't start?", a: ["kubectl describe pod (the Events)", "kubectl get nodes", "kubectl version", "kubectl config view"], c: 0, why: "Events say whether it couldn't be scheduled, pulled or started." },
              { q: "In AKS, who runs the control plane?", a: ["Microsoft", "You, on a VM", "Docker Hub", "Nobody; there isn't one"], c: 0, why: "AKS is managed Kubernetes: you run workloads, Azure runs the brain." },
            ],
          },
          {
            id: "k8-p1", kind: "project", title: "Project: Run the help desk wiki", minutes: 12, obj: "Uses lessons 1 to 3",
            brief: `<p>Run the team wiki on the cluster: Apache (<code>httpd:2.4</code>), Deployment name <code>wiki</code>, 2 replicas to start. Check its details, scale to 3 for the busy Monday, then prove self-healing to your lead by deleting a pod.</p>`,
            steps: [
              { text: "Create the <code>wiki</code> Deployment with 2 replicas.", check: (s) => dep(s, "wiki") && readyN(s, "wiki") === 2, answer: "kubectl create deployment wiki --image=httpd:2.4 --replicas=2", hint: "kubectl create deployment wiki --image=httpd:2.4 --replicas=2" },
              { text: "List its pods by label.", check: (s, l) => ran(l, /^kubectl\s+get\s+(pods|po)\s+-l\s+app=wiki/), answer: "kubectl get pods -l app=wiki", hint: "kubectl get pods -l app=wiki" },
              { text: "Describe the Deployment.", check: (s, l) => ran(l, /^kubectl\s+describe\s+(deploy|deployment)\s+wiki$/), answer: "kubectl describe deployment wiki", hint: "kubectl describe deployment wiki" },
              { text: "Scale it to 3.", check: (s) => dep(s, "wiki").replicas === 3 && readyN(s, "wiki") === 3, answer: "kubectl scale deployment wiki --replicas=3", hint: "kubectl scale deployment wiki --replicas=3" },
              { text: "Delete its pods by label.", check: (s, l) => ran(l, /^kubectl\s+delete\s+(pods?|po)\s+-l\s+app=wiki/) && readyN(s, "wiki") === 3, answer: "kubectl delete pod -l app=wiki", hint: "kubectl delete pod -l app=wiki" },
              { text: "Show the Deployment: still 3/3 ready.", check: (s, l) => ran(l, /^kubectl\s+get\s+(deploy|deployment)/) && out(l, /3\/3/), answer: "kubectl get deploy wiki", hint: "kubectl get deploy wiki" },
            ],
          },
        ],
      },
      {
        title: "Unit 2: Services and YAML",
        items: [
          {
            id: "k8-04", kind: "lesson", title: "Services", minutes: 11, obj: "CKAD services · AZ-104 AKS networking",
            learn: `<p>Pods come and go, and each new one gets a new IP. A <strong>Service</strong> gives a set of pods one stable name and IP, and spreads traffic across whichever pods match its label selector.</p>
<table><tr><td><code>ClusterIP</code></td><td>reachable only inside the cluster (the default)</td></tr><tr><td><code>NodePort</code></td><td>also on a port (30000-32767) on every node</td></tr><tr><td><code>LoadBalancer</code></td><td>a cloud load balancer with a public IP (in AKS, an Azure Load Balancer)</td></tr></table>
${ex(P + "kubectl expose deployment web --port=80 --type=NodePort\n" + P + "kubectl get svc\n" + P + "kubectl describe svc web          <span class=\"d\">← Endpoints = the pod IPs behind it</span>\n" + P + "kubectl port-forward svc/web 8080:80\n" + P + "curl localhost:8080")}
<p><code>port-forward</code> tunnels a port on your machine to the Service: the quickest way to test something that isn't public.</p>`,
            setup: (s) => sh(s, ["kubectl create deployment web --image=nginx:1.27 --replicas=3"]),
            steps: [
              { text: "Expose the <code>web</code> Deployment on port 80 as a NodePort Service.", check: (s) => svc(s, "web") && svc(s, "web").type === "NodePort", answer: "kubectl expose deployment web --port=80 --type=NodePort", hint: "kubectl expose deployment web --port=80 --type=NodePort" },
              { text: "List Services.", check: (s, l) => ran(l, /^kubectl\s+get\s+(svc|service|services)$/), answer: "kubectl get svc", hint: "kubectl get svc" },
              { text: "Describe it and look at the Endpoints.", check: (s, l) => ran(l, /^kubectl\s+describe\s+(svc|service)\s+web$/) && out(l, /Endpoints:\s+10\.244/), answer: "kubectl describe svc web", hint: "kubectl describe svc web" },
              { text: "Forward local port 8080 to the Service.", check: (s, l) => ran(l, /^kubectl\s+port-forward\s+(svc|service)\/web\s+8080:80$/), answer: "kubectl port-forward svc/web 8080:80", hint: "kubectl port-forward svc/web 8080:80" },
              { text: "Request the app through the tunnel.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?localhost:8080/) && out(l, /nginx/i), answer: "curl localhost:8080", hint: "curl localhost:8080" },
            ],
          },
          {
            id: "k8-05", kind: "lesson", title: "YAML manifests and kubectl apply", minutes: 13, obj: "CKAD · GitOps basics",
            learn: `<p>Typing <code>kubectl create</code> commands isn't repeatable. Teams describe everything in YAML <strong>manifests</strong>, keep them in Git, and run <code>kubectl apply -f</code>:</p>
${ex("apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: web\nspec:\n  replicas: 2\n  selector:\n    matchLabels:\n      app: web          <span class=\"d\">← which pods this Deployment owns…</span>\n  template:\n    metadata:\n      labels:\n        app: web        <span class=\"d\">← …must match the pods' labels</span>\n    spec:\n      containers:\n        - name: web\n          image: nginx:1.27")}
<p><code>apply</code> compares the file with what's running and makes only the changes needed. Change <code>replicas</code> in the file, apply again, and it says <em>configured</em>. That's desired state, written down.</p>
<p>The classic mistake: a <code>selector</code> that doesn't match the template's labels. Kubernetes rejects it.</p>`,
            steps: [
              { text: "Write <code>web.yaml</code>: a Deployment named <code>web</code>, 2 replicas of <code>nginx:1.27</code>, label <code>app: web</code>.", file: { path: "web.yaml", content: WEB_YAML(2, "nginx:1.27") }, check: (s) => has(s, H + "/web.yaml", /kind:\s*Deployment/), answer: "nano web.yaml", hint: "Copy the example from the Lesson tab. Indent with spaces." },
              { text: "Apply it.", check: (s) => dep(s, "web") && readyN(s, "web") === 2, answer: "kubectl apply -f web.yaml", hint: "kubectl apply -f web.yaml" },
              { text: "Check the Deployment.", check: (s, l) => ran(l, /^kubectl\s+get\s+(deploy|deployment)/) && out(l, /2\/2/), answer: "kubectl get deploy", hint: "kubectl get deploy" },
              { text: "Edit the file: change <code>replicas</code> to 4.", file: { path: "web.yaml", content: WEB_YAML(4, "nginx:1.27") }, check: (s) => has(s, H + "/web.yaml", /replicas:\s*4/), answer: "nano web.yaml", hint: "replicas: 4" },
              { text: "Apply it again.", check: (s, l) => ran(l, /^kubectl\s+apply\s+-f\s+web\.yaml$/) && out(l, /configured/) && readyN(s, "web") === 4, answer: "kubectl apply -f web.yaml", hint: "kubectl apply -f web.yaml" },
              { text: "See the Deployment as Kubernetes stores it, in YAML.", check: (s, l) => ran(l, /^kubectl\s+get\s+(deploy|deployment)\s+web\s+-o\s+yaml$/), answer: "kubectl get deploy web -o yaml", hint: "kubectl get deploy web -o yaml" },
            ],
          },
          {
            id: "k8-06", kind: "lesson", title: "Namespaces and labels", minutes: 10, obj: "CKAD · AZ-104 AKS",
            learn: `<p><strong>Namespaces</strong> split one cluster into separate areas, per team or per environment (dev, test, prod). Names only need to be unique inside a namespace, and permissions and quotas can be set per namespace.</p>
${ex(P + "kubectl create namespace helpdesk\n" + P + "kubectl apply -f wiki.yaml -n helpdesk\n" + P + "kubectl get pods -n helpdesk\n" + P + "kubectl get pods -A            <span class=\"d\">← every namespace</span>")}
<p>Without <code>-n</code>, kubectl uses the <code>default</code> namespace. "My pods disappeared!" is very often "I'm looking in the wrong namespace".</p>
<p><strong>Labels</strong> are key=value tags on anything. <code>--show-labels</code> shows them; <code>-l</code> filters by them.</p>`,
            setup: (s) => L().put(s, H + "/wiki.yaml", "apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: wiki\nspec:\n  replicas: 2\n  selector:\n    matchLabels:\n      app: wiki\n  template:\n    metadata:\n      labels:\n        app: wiki\n        team: helpdesk\n    spec:\n      containers:\n        - name: wiki\n          image: httpd:2.4\n"),
            steps: [
              { text: "List the namespaces.", check: (s, l) => ran(l, /^kubectl\s+get\s+(ns|namespaces?)$/), answer: "kubectl get ns", hint: "kubectl get ns" },
              { text: "Create a namespace <code>helpdesk</code>.", check: (s) => C(s).ns.helpdesk != null, answer: "kubectl create namespace helpdesk", hint: "kubectl create namespace helpdesk" },
              { text: "Apply <code>wiki.yaml</code> into it.", check: (s) => dep(s, "wiki", "helpdesk") && readyN(s, "wiki", "helpdesk") === 2, answer: "kubectl apply -f wiki.yaml -n helpdesk", hint: "kubectl apply -f wiki.yaml -n helpdesk" },
              { text: "List pods in the default namespace. Where's the wiki?", check: (s, l) => ran(l, /^kubectl\s+get\s+(pods|po)$/), answer: "kubectl get pods", hint: "kubectl get pods" },
              { text: "Now list pods in <code>helpdesk</code>, with their labels.", check: (s, l) => ran(l, /^kubectl\s+get\s+(pods|po)\s+.*-n\s+helpdesk/) && ran(l, /--show-labels/) && out(l, /team=helpdesk/), answer: "kubectl get pods -n helpdesk --show-labels", hint: "kubectl get pods -n helpdesk --show-labels" },
              { text: "List pods in every namespace.", check: (s, l) => ran(l, /^kubectl\s+get\s+(pods|po)\s+(-A|--all-namespaces)$/), answer: "kubectl get pods -A", hint: "kubectl get pods -A" },
            ],
          },
          {
            id: "k8-r2", kind: "recap", title: "Recap: Services and YAML", minutes: 4, obj: "Theory check for this unit",
            questions: [
              { q: "Why use a Service instead of a pod's IP?", a: ["Pod IPs change; the Service's name and IP don't", "Pods have no IP", "Services are faster", "Pods can't receive traffic"], c: 0, why: "The Service follows whichever pods match its selector." },
              { q: "Which Service type gets a public IP from Azure in AKS?", a: ["LoadBalancer", "ClusterIP", "NodePort", "ExternalName"], c: 0, why: "AKS creates an Azure Load Balancer rule." },
              { q: "A Deployment is rejected: selector does not match template labels. Fix?", a: ["Make matchLabels and the template's labels the same", "Add more replicas", "Change apiVersion", "Use kubectl create instead"], c: 0, why: "A Deployment must own the pods its template creates." },
              { q: "kubectl get pods shows nothing, but the app is running. Most likely?", a: ["It's in another namespace", "The cluster is down", "Pods are hidden by default", "You need sudo"], c: 0, why: "Try -n NAME or -A." },
            ],
          },
          {
            id: "k8-p2", kind: "project", title: "Project: Manifests for the status page", minutes: 15, obj: "Uses lessons 4 to 6",
            brief: `<p>Deploy the IT status page from one file that can live in Git. <code>status.yaml</code> should contain three documents separated by <code>---</code>:</p>
<ol><li>a Namespace <code>status</code></li><li>a Deployment <code>status-page</code> in that namespace: 2 replicas of <code>nginx:1.27</code>, label <code>app: status-page</code></li><li>a NodePort Service <code>status-page</code> in that namespace: port 80, <code>nodePort: 30080</code>, selecting <code>app: status-page</code></li></ol>
<p>Then apply it and reach the page through a node at <code>http://172.19.0.3:30080</code>.</p>`,
            steps: [
              { text: "Write <code>status.yaml</code> with the three documents.", file: { path: "status.yaml", content: "apiVersion: v1\nkind: Namespace\nmetadata:\n  name: status\n---\napiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: status-page\n  namespace: status\nspec:\n  replicas: 2\n  selector:\n    matchLabels:\n      app: status-page\n  template:\n    metadata:\n      labels:\n        app: status-page\n    spec:\n      containers:\n        - name: web\n          image: nginx:1.27\n          ports:\n            - containerPort: 80\n---\napiVersion: v1\nkind: Service\nmetadata:\n  name: status-page\n  namespace: status\nspec:\n  type: NodePort\n  selector:\n    app: status-page\n  ports:\n    - port: 80\n      targetPort: 80\n      nodePort: 30080\n" }, check: (s) => has(s, H + "/status.yaml", /kind:\s*Namespace/) && has(s, H + "/status.yaml", /kind:\s*Service/) && has(s, H + "/status.yaml", /30080/), answer: "nano status.yaml", hint: "Turn on hints: the button can fill in a full example." },
              { text: "Apply it.", check: (s) => dep(s, "status-page", "status") && svc(s, "status-page", "status"), answer: "kubectl apply -f status.yaml", hint: "kubectl apply -f status.yaml" },
              { text: "Show everything in the <code>status</code> namespace.", check: (s, l) => ran(l, /^kubectl\s+get\s+all\s+-n\s+status$/), answer: "kubectl get all -n status", hint: "kubectl get all -n status" },
              { text: "Check the Service has endpoints.", check: (s, l) => ran(l, /^kubectl\s+describe\s+(svc|service)\s+status-page\s+-n\s+status$|^kubectl\s+get\s+(ep|endpoints)\s+.*-n\s+status/) && out(l, /10\.244/), answer: "kubectl describe svc status-page -n status", hint: "kubectl describe svc status-page -n status" },
              { text: "Find a worker node's IP.", check: (s, l) => ran(l, /^kubectl\s+get\s+(nodes|no)\s+-o\s+wide$/), answer: "kubectl get nodes -o wide", hint: "kubectl get nodes -o wide" },
              { text: "Request the page through the NodePort.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?172\.19\.0\.\d:30080/) && out(l, /nginx/i), answer: "curl http://172.19.0.3:30080", hint: "curl http://172.19.0.3:30080" },
            ],
          },
        ],
      },
      {
        title: "Unit 3: Updates and troubleshooting",
        items: [
          {
            id: "k8-07", kind: "lesson", title: "Rolling updates and rollbacks", minutes: 11, obj: "CKAD deployments · change management",
            learn: `<p>Changing a Deployment's image starts a <strong>rolling update</strong>: Kubernetes adds new pods and removes old ones a few at a time, so the app never fully goes down.</p>
${ex(P + "kubectl set image deployment/web web=nginx:1.27\n" + P + "kubectl rollout status deployment/web\n" + P + "kubectl rollout history deployment/web\n" + P + "kubectl rollout undo deployment/web      <span class=\"d\">← back to the previous version</span>")}
<p>In <code>set image</code>, the part before <code>=</code> is the <em>container</em> name, not the Deployment's. If a new version is broken, the rollout stalls with the old pods still serving, and <code>rollout undo</code> puts things back in seconds.</p>`,
            setup: (s) => apply(s, H + "/web.yaml", WEB_YAML(3, "nginx:alpine")),
            steps: [
              { text: "Which image is <code>web</code> running? Show the Deployment with <code>-o wide</code>.", check: (s, l) => ran(l, /^kubectl\s+get\s+(deploy|deployment)\s+(web\s+)?-o\s+wide/) && out(l, /nginx:alpine/), answer: "kubectl get deploy web -o wide", hint: "kubectl get deploy web -o wide" },
              { text: "Update the <code>web</code> container to <code>nginx:1.27</code>.", check: (s) => img(s, "web") === "nginx:1.27", answer: "kubectl set image deployment/web web=nginx:1.27", hint: "kubectl set image deployment/web web=nginx:1.27" },
              { text: "Watch the rollout finish.", check: (s, l) => ran(l, /^kubectl\s+rollout\s+status\s+(deployment|deploy)\/web$/) && out(l, /successfully rolled out/), answer: "kubectl rollout status deployment/web", hint: "kubectl rollout status deployment/web" },
              { text: "Now push a bad update: a typo'd image, <code>ngnix:1.27</code>.", check: (s) => img(s, "web") === "ngnix:1.27", answer: "kubectl set image deployment/web web=ngnix:1.27", hint: "kubectl set image deployment/web web=ngnix:1.27" },
              { text: "Check the pods: the old ones are still serving.", check: (s, l) => ran(l, /^kubectl\s+get\s+(pods|po)/) && out(l, /ImagePullBackOff/) && out(l, /Running/), answer: "kubectl get pods", hint: "kubectl get pods" },
              { text: "Show the rollout history.", check: (s, l) => ran(l, /^kubectl\s+rollout\s+history\s+(deployment|deploy)\/web$/), answer: "kubectl rollout history deployment/web", hint: "kubectl rollout history deployment/web" },
              { text: "Roll back.", check: (s) => img(s, "web") === "nginx:1.27" && readyN(s, "web") === 3 && !pods(s, "web").some((p) => !p.h.ready), answer: "kubectl rollout undo deployment/web", hint: "kubectl rollout undo deployment/web" },
            ],
          },
          {
            id: "k8-08", kind: "lesson", title: "Troubleshooting broken pods", minutes: 13, obj: "CKAD observability · AZ-104 AKS troubleshooting",
            learn: `<p>When a pod isn't <code>Running</code>, its STATUS tells you where to look:</p>
<table><tr><td><code>ImagePullBackOff</code> / <code>ErrImagePull</code></td><td>Can't download the image: a typo, a wrong tag, or no access to a private registry. → <code>kubectl describe pod</code> (Events)</td></tr>
<tr><td><code>CrashLoopBackOff</code></td><td>The container starts and crashes, again and again. → <code>kubectl logs</code></td></tr>
<tr><td><code>CreateContainerConfigError</code></td><td>A ConfigMap or Secret it needs doesn't exist. → <code>describe</code></td></tr>
<tr><td><code>Pending</code></td><td>No node can take it, often not enough CPU or memory. → <code>describe</code></td></tr></table>
<p><code>-l app=NAME</code> works with <code>describe</code> and <code>logs</code> too, so you don't need to copy random pod names.</p>`,
            setup: (s) => { apply(s, H + "/shop.yaml", WEB_YAML(2, "ngnix:1.27").replace(/web/g, "shop")); sh(s, ["kubectl create deployment api --image=labregistry.azurecr.io/ticket-tracker:1.1"]); },
            steps: [
              { text: "List the pods. Two different problems.", check: (s, l) => ran(l, /^kubectl\s+get\s+(pods|po)$/) && out(l, /ImagePullBackOff/) && out(l, /CrashLoopBackOff/), answer: "kubectl get pods", hint: "kubectl get pods" },
              { text: "Describe a <code>shop</code> pod by label and read the Events.", check: (s, l) => ran(l, /^kubectl\s+describe\s+(pods?|po)\s+.*-l\s+app=shop/) && out(l, /ngnix/), answer: "kubectl describe pod -l app=shop", hint: "kubectl describe pod -l app=shop", why: "Failed to pull \"ngnix:1.27\": not found. A typo in the image name." },
              { text: "Fix the image on the <code>shop</code> container.", check: (s) => img(s, "shop") === "nginx:1.27" && readyN(s, "shop") === 2, answer: "kubectl set image deployment/shop shop=nginx:1.27", hint: "kubectl set image deployment/shop shop=nginx:1.27" },
              { text: "Now <code>api</code>: read its logs.", check: (s, l) => ran(l, /^kubectl\s+logs\s+/) && out(l, /KeyError: 'DB_HOST'/), answer: "kubectl logs deployment/api", hint: "kubectl logs deployment/api", why: "The app needs a DB_HOST setting it isn't getting." },
              { text: "Store the setting in a ConfigMap <code>api-config</code>: <code>DB_HOST=db.lab.local</code>.", check: (s) => !!C(s).cm["default/api-config"], answer: "kubectl create configmap api-config --from-literal=DB_HOST=db.lab.local", hint: "kubectl create configmap api-config --from-literal=DB_HOST=db.lab.local" },
              { text: "Load the ConfigMap into the Deployment's environment.", check: (s) => (dep(s, "api").template.containers[0].envFrom || []).some((e) => e.configMapRef), answer: "kubectl set env deployment/api --from=configmap/api-config", hint: "kubectl set env deployment/api --from=configmap/api-config" },
              { text: "Check the logs again. Something else is missing.", check: (s, l) => ran(l, /^kubectl\s+logs\s+/) && out(l, /API_TOKEN/), answer: "kubectl logs deployment/api", hint: "kubectl logs deployment/api" },
              { text: "Tokens are secrets: create a Secret <code>api-secret</code> with <code>API_TOKEN=lab-token-123</code>, and load it into the Deployment.", check: (s) => readyN(s, "api") === 1, answer: "kubectl create secret generic api-secret --from-literal=API_TOKEN=lab-token-123   then   kubectl set env deployment/api --from=secret/api-secret", hint: "kubectl create secret generic …, then kubectl set env … --from=secret/api-secret" },
              { text: "Confirm everything is Running.", check: (s, l) => ran(l, /^kubectl\s+get\s+(pods|po)$/) && !out(l, /BackOff|Error/), answer: "kubectl get pods", hint: "kubectl get pods" },
            ],
          },
          {
            id: "k8-09", kind: "lesson", title: "Resources and Pending pods", minutes: 10, obj: "CKAD resource requirements · AZ-104 AKS scaling",
            learn: `<p>Each container can <strong>request</strong> CPU and memory. The scheduler only places a pod on a node with that much free. CPU is counted in cores; <code>250m</code> means 250 millicores, a quarter of a core.</p>
${ex("resources:\n  requests:\n    cpu: 250m\n    memory: 128Mi")}
<p>Ask for more than any node has and the pod stays <code>Pending</code> forever, with a <em>FailedScheduling</em> event. Requests that are right-sized keep a cluster healthy and its Azure bill reasonable. <code>kubectl top</code> shows what pods actually use.</p>`,
            setup: (s) => apply(s, H + "/report.yaml", WEB_YAML(1, "nginx:1.27").replace(/web/g, "report").replace("          ports:", "          resources:\n            requests:\n              cpu: \"4\"\n          ports:")),
            steps: [
              { text: "List the pods.", check: (s, l) => ran(l, /^kubectl\s+get\s+(pods|po)$/) && out(l, /Pending/), answer: "kubectl get pods", hint: "kubectl get pods" },
              { text: "Describe the <code>report</code> pod by label.", check: (s, l) => ran(l, /^kubectl\s+describe\s+(pods?|po)\s+.*-l\s+app=report/) && out(l, /Insufficient cpu/), answer: "kubectl describe pod -l app=report", hint: "kubectl describe pod -l app=report", why: "It asks for 4 cores; each node has 2." },
              { text: "Look at the nodes' capacity.", check: (s, l) => ran(l, /^kubectl\s+describe\s+(node|nodes|no)/) && out(l, /cpu:\s+2/), answer: "kubectl describe node lab-worker", hint: "kubectl describe node lab-worker" },
              { text: "Edit <code>report.yaml</code>: request <code>250m</code> CPU instead.", file: { path: "report.yaml", content: WEB_YAML(1, "nginx:1.27").replace(/web/g, "report").replace("          ports:", "          resources:\n            requests:\n              cpu: 250m\n              memory: 128Mi\n          ports:") }, check: (s) => has(s, H + "/report.yaml", /cpu:\s*250m/), answer: "nano report.yaml", hint: "cpu: 250m" },
              { text: "Apply it.", check: (s) => readyN(s, "report") === 1, answer: "kubectl apply -f report.yaml", hint: "kubectl apply -f report.yaml" },
              { text: "See how much CPU and memory the pods really use.", check: (s, l) => ran(l, /^kubectl\s+top\s+(pods?|po)$/), answer: "kubectl top pods", hint: "kubectl top pods" },
            ],
          },
          {
            id: "k8-r3", kind: "recap", title: "Recap: updates and troubleshooting", minutes: 4, obj: "Theory check for this unit",
            questions: [
              { q: "A pod shows CrashLoopBackOff. First command?", a: ["kubectl logs", "kubectl get nodes", "kubectl scale", "kubectl expose"], c: 0, why: "It started and crashed, so the app's own output says why." },
              { q: "A pod shows ImagePullBackOff. Most likely cause?", a: ["Wrong image name or tag, or no registry access", "Not enough CPU", "A bug in the app", "A missing Service"], c: 0, why: "describe pod shows the pull error." },
              { q: "Where should an API token go?", a: ["A Secret", "A ConfigMap", "The image", "The Deployment's name"], c: 0, why: "Secrets are for sensitive values (and in AKS can come from Azure Key Vault)." },
              { q: "A bad image version was rolled out. Fastest fix?", a: ["kubectl rollout undo deployment/NAME", "Delete the cluster", "kubectl delete pods -A", "Scale to 0 and wait"], c: 0, why: "undo returns to the previous ReplicaSet." },
            ],
          },
          {
            id: "k8-p3", kind: "project", title: "Project: Fix the broken production deploy", minutes: 16, obj: "Uses lessons 7 to 9 · incident response",
            brief: `<p><strong>Incident INC-9001 (High):</strong> the ticket tracker in namespace <code>prod</code> was updated to version 2.0 ten minutes ago, and support says new features aren't showing up. Find out what state the rollout is in, why the new version is failing, roll back, and confirm users get a working page.</p>
<p>Work like an incident responder: look before you change, and note what you find.</p>`,
            setup: (s) => { sh(s, ["kubectl create namespace prod", "kubectl create configmap tracker-config --from-literal=DB_HOST=db.prod.local --from-literal=TEAM=service-desk -n prod", "kubectl create secret generic tracker-secret --from-literal=API_TOKEN=prod-token -n prod"]); apply(s, H + "/tracker.yaml", "apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: tracker\n  namespace: prod\nspec:\n  replicas: 3\n  selector:\n    matchLabels:\n      app: tracker\n  template:\n    metadata:\n      labels:\n        app: tracker\n    spec:\n      containers:\n        - name: tracker\n          image: labregistry.azurecr.io/ticket-tracker:1.1\n          envFrom:\n            - configMapRef:\n                name: tracker-config\n            - secretRef:\n                name: tracker-secret\n---\napiVersion: v1\nkind: Service\nmetadata:\n  name: tracker\n  namespace: prod\nspec:\n  selector:\n    app: tracker\n  ports:\n    - port: 80\n      targetPort: 8000\n"); sh(s, ["kubectl set image deployment/tracker tracker=labregistry.azurecr.io/ticket-tracker:2.0 -n prod"]); },
            steps: [
              { text: "Check the rollout status.", check: (s, l) => ran(l, /^kubectl\s+rollout\s+status\s+(deployment|deploy)\/tracker\s+.*-n\s+prod|^kubectl\s+rollout\s+status\s+-n\s+prod/) && out(l, /exceeded/), answer: "kubectl rollout status deployment/tracker -n prod", hint: "Don't forget -n prod." },
              { text: "List the pods in <code>prod</code>.", check: (s, l) => ran(l, /^kubectl\s+get\s+(pods|po)\s+.*-n\s+prod/) && out(l, /CrashLoopBackOff/), answer: "kubectl get pods -n prod", hint: "kubectl get pods -n prod" },
              { text: "Read the logs of the tracker pods by label.", check: (s, l) => ran(l, /^kubectl\s+logs\s+.*-l\s+app=tracker/) && out(l, /ModuleNotFoundError/), answer: "kubectl logs -l app=tracker -n prod", hint: "kubectl logs -l app=tracker -n prod", why: "2.0 is missing a Python module: a build bug. Only the developers can fix that, so roll back now." },
              { text: "Show the rollout history.", check: (s, l) => ran(l, /^kubectl\s+rollout\s+history\s+(deployment|deploy)\/tracker\s+.*-n\s+prod/), answer: "kubectl rollout history deployment/tracker -n prod", hint: "kubectl rollout history deployment/tracker -n prod" },
              { text: "Roll back.", check: (s) => /1\.1$/.test(img(s, "tracker", "prod") || "") && readyN(s, "tracker", "prod") === 3 && pods(s, "tracker", "prod").every((p) => p.h.ready), answer: "kubectl rollout undo deployment/tracker -n prod", hint: "kubectl rollout undo deployment/tracker -n prod" },
              { text: "Confirm the rollout is healthy.", check: (s, l) => ran(l, /^kubectl\s+rollout\s+status/) && out(l, /successfully/), answer: "kubectl rollout status deployment/tracker -n prod", hint: "kubectl rollout status deployment/tracker -n prod" },
              { text: "Test it the way a user would: forward port 8080 to the Service and request it.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?localhost:8080/) && out(l, /Ticket Tracker 1\.1/), answer: "kubectl port-forward svc/tracker 8080:80 -n prod   then   curl localhost:8080", hint: "kubectl port-forward svc/tracker 8080:80 -n prod, then curl localhost:8080" },
            ],
          },
        ],
      },
      {
        title: "Capstone",
        items: [
          {
            id: "k8-c1", kind: "project", capstone: true, title: "Capstone: Run the ticket tracker on Azure Kubernetes Service", minutes: 35, obj: "Whole course · AZ-104 AKS · AZ-500 secrets",
            brief: `<p>Time to run the ticket tracker for real users on the company's AKS cluster, <code>aks-lab</code> in resource group <code>rg-lab</code>.</p>
<ol><li>Sign in to Azure and get the cluster's credentials; check you're on the right cluster.</li><li>Create namespace <code>tickets</code>, a ConfigMap <code>tracker-config</code> (<code>DB_HOST=sql-lab.database.windows.net</code>, <code>TEAM=service-desk</code>) and a Secret <code>tracker-secret</code> (<code>API_TOKEN</code>).</li><li>Write <code>tracker.yaml</code>: a Deployment (3 replicas of <code>labregistry.azurecr.io/ticket-tracker:1.0</code>, settings from the ConfigMap and Secret, requests of 250m CPU and 128Mi memory) and a <strong>LoadBalancer</strong> Service on port 80 → 8000.</li><li>Apply it, find the public IP Azure gave you, and test it.</li><li>Roll out version 1.1 with zero downtime, then scale to 5 for the Monday rush.</li></ol>`,
            steps: [
              { text: "Sign in to Azure.", check: (s) => KB().K(s).azLogin, answer: "az login", hint: "az login" },
              { text: "Find the AKS clusters you can see.", check: (s, l) => ran(l, /^az\s+aks\s+list/), answer: "az aks list -o table", hint: "az aks list -o table" },
              { text: "Get credentials for <code>aks-lab</code> in <code>rg-lab</code>.", check: (s) => KB().K(s).ctx === "aks-lab", answer: "az aks get-credentials --resource-group rg-lab --name aks-lab", hint: "az aks get-credentials --resource-group rg-lab --name aks-lab" },
              { text: "Check you're on the AKS cluster: list its nodes.", check: (s, l) => ran(l, /^kubectl\s+get\s+(nodes|no)/) && out(l, /aks-nodepool1/), answer: "kubectl get nodes", hint: "kubectl get nodes" },
              { text: "Create the <code>tickets</code> namespace.", check: (s) => C(s).ns.tickets != null, answer: "kubectl create namespace tickets", hint: "kubectl create namespace tickets" },
              { text: "Create the ConfigMap in <code>tickets</code>.", check: (s) => { const m = C(s).cm["tickets/tracker-config"]; return !!m && m.data.DB_HOST && m.data.TEAM; }, answer: "kubectl create configmap tracker-config --from-literal=DB_HOST=sql-lab.database.windows.net --from-literal=TEAM=service-desk -n tickets", hint: "kubectl create configmap tracker-config --from-literal=… --from-literal=… -n tickets" },
              { text: "Create the Secret in <code>tickets</code>.", check: (s) => !!C(s).secret["tickets/tracker-secret"], answer: "kubectl create secret generic tracker-secret --from-literal=API_TOKEN=aks-lab-token -n tickets", hint: "kubectl create secret generic tracker-secret --from-literal=API_TOKEN=… -n tickets" },
              { text: "Write <code>tracker.yaml</code>: the Deployment and the LoadBalancer Service, both in namespace <code>tickets</code>.", file: { path: "tracker.yaml", content: "apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: tracker\n  namespace: tickets\nspec:\n  replicas: 3\n  selector:\n    matchLabels:\n      app: tracker\n  template:\n    metadata:\n      labels:\n        app: tracker\n    spec:\n      containers:\n        - name: tracker\n          image: labregistry.azurecr.io/ticket-tracker:1.0\n          ports:\n            - containerPort: 8000\n          envFrom:\n            - configMapRef:\n                name: tracker-config\n            - secretRef:\n                name: tracker-secret\n          resources:\n            requests:\n              cpu: 250m\n              memory: 128Mi\n---\napiVersion: v1\nkind: Service\nmetadata:\n  name: tracker\n  namespace: tickets\nspec:\n  type: LoadBalancer\n  selector:\n    app: tracker\n  ports:\n    - port: 80\n      targetPort: 8000\n" }, check: (s) => has(s, H + "/tracker.yaml", /LoadBalancer/) && has(s, H + "/tracker.yaml", /secretRef/) && has(s, H + "/tracker.yaml", /configMapRef/), answer: "nano tracker.yaml", hint: "Turn on hints: the button can fill in a full example." },
              { text: "Apply it.", check: (s) => readyN(s, "tracker", "tickets") === 3 && !!svc(s, "tracker", "tickets"), answer: "kubectl apply -f tracker.yaml", hint: "kubectl apply -f tracker.yaml" },
              { text: "Find the public IP Azure gave the Service.", check: (s, l) => ran(l, /^kubectl\s+get\s+(svc|service)/) && out(l, /20\.84\./), answer: "kubectl get svc -n tickets", hint: "kubectl get svc -n tickets (look at EXTERNAL-IP)" },
              { text: "Request the app on that IP.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?20\.84\./) && out(l, /Ticket Tracker 1\.0/), answer: "curl http://20.84.71.151", hint: "curl http://EXTERNAL-IP" },
              { text: "Roll out version 1.1.", check: (s) => /1\.1$/.test(img(s, "tracker", "tickets") || ""), answer: "kubectl set image deployment/tracker tracker=labregistry.azurecr.io/ticket-tracker:1.1 -n tickets", hint: "kubectl set image deployment/tracker tracker=…:1.1 -n tickets" },
              { text: "Watch it finish.", check: (s, l) => ran(l, /^kubectl\s+rollout\s+status/) && out(l, /successfully/), answer: "kubectl rollout status deployment/tracker -n tickets", hint: "kubectl rollout status deployment/tracker -n tickets" },
              { text: "Scale to 5 for the Monday rush.", check: (s) => readyN(s, "tracker", "tickets") === 5, answer: "kubectl scale deployment tracker --replicas=5 -n tickets", hint: "kubectl scale deployment tracker --replicas=5 -n tickets" },
              { text: "Request the app again: version 1.1, served by one of 5 pods.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?20\.84\./) && out(l, /Ticket Tracker 1\.1/), answer: "curl http://20.84.71.151", hint: "curl the EXTERNAL-IP again." },
            ],
          },
        ],
      },
    ],
  };
})(window.HTC);
