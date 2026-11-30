// Docker course: run, build and ship containers on web01 (Ubuntu), the way they're commonly used:
// throwaway test servers, images built from a Dockerfile, data in volumes, multi-container apps
// with Compose, and pushing to a registry (Docker Hub and Azure Container Registry).
(function (HTC) {
  "use strict";
  const L = () => HTC.sim.linux, DK = () => HTC.sim.docker;
  const H = "/home/student";
  const ran = (l, re) => !!l && re.test(l.cmd);
  const out = (l, re) => !!l && re.test(l.out || "");
  const has = (s, p, re) => { const f = L().stat(s, p); return !!f && f.type === "file" && re.test(f.content); };
  const ex = (lines) => `<div class="example">${lines}</div>`;
  const P = "<span class=\"g\">student@web01</span>:~$ ";
  const sh = (s, cmds) => { cmds.forEach((c) => L().run(s, c)); s.history = []; s.last = null; s.sudoUsed = false; };
  const D = (s) => DK().init(s);
  const C = (s, name) => D(s).containers.find((c) => c.name === name);
  const running = (s, name) => { const c = C(s, name); return !!c && c.state === "running"; };
  const ready = (s) => { L().grantSudo(s); DK().ready(s); };
  const APP_PY = "import os\nfrom http.server import HTTPServer, SimpleHTTPRequestHandler\n\nTEAM = os.environ[\"TEAM\"]\nPORT = 8000\nprint(f\"Ticket tracker for {TEAM} on port {PORT}\")\nHTTPServer((\"\", PORT), SimpleHTTPRequestHandler).serve_forever()\n";
  const APP_HTML = "<h1>Ticket tracker: {{TEAM}}</h1>\n<p>Open tickets: 12 · SLA breaches: 1</p>\n";
  const ticketApp = (s, dir) => { L().put(s, dir + "/app.py", APP_PY); L().put(s, dir + "/index.html", APP_HTML); };

  HTC.data.courses.docker = {
    id: "docker", title: "Docker", sim: "linux",
    units: [
      {
        title: "Unit 1: Containers 101",
        items: [
          {
            id: "dk-01", kind: "lesson", title: "What is a container?", minutes: 8, obj: "AZ-104 containers · AZ-900 compute",
            learn: `<p>A <strong>container</strong> packages an app with everything it needs (libraries, settings, the right versions) so it runs the same on your laptop, a server or in Azure. "It works on my machine" stops being a problem.</p>
<ul><li>An <strong>image</strong> is the recipe: a read-only template, like <code>nginx</code> or <code>postgres:16</code>.</li><li>A <strong>container</strong> is a running copy of an image. You can run many from one image.</li><li>Containers share the host's Linux kernel, so they start in a second and use far less memory than virtual machines.</li></ul>
<p>Docker talks to a background service (the Docker daemon). Only root and members of the <code>docker</code> group may use it:</p>
${ex(P + "sudo usermod -aG docker student\n" + P + "newgrp docker            <span class=\"d\">← use the new group without logging out</span>\n" + P + "docker run hello-world")}
<div class="callout"><p style="margin:0">Being in the <code>docker</code> group is effectively root access on that machine. Only give it to people who'd have sudo anyway.</p></div>`,
            setup: (s) => { L().grantSudo(s); D(s); },
            steps: [
              { text: "Check the Docker version.", check: (s, l) => ran(l, /^docker\s+(--version|-v|version)$/), answer: "docker --version", hint: "docker --version" },
              { text: "Try listing containers.", check: (s, l) => ran(l, /^docker\s+ps/) && out(l, /permission denied/), answer: "docker ps", hint: "docker ps", why: "Permission denied: you're not in the docker group yet." },
              { text: "Add yourself to the <code>docker</code> group.", check: (s) => s.users.student.groups.includes("docker"), answer: "sudo usermod -aG docker student", hint: "sudo usermod -aG docker student (remember -a!)" },
              { text: "Start using the new group in this session.", check: (s, l) => ran(l, /^newgrp\s+docker$/), answer: "newgrp docker", hint: "newgrp docker" },
              { text: "Run the test image.", check: (s, l) => ran(l, /^docker\s+run\s+hello-world$/) && out(l, /Hello from Docker/), answer: "docker run hello-world", hint: "docker run hello-world" },
            ],
          },
          {
            id: "dk-02", kind: "lesson", title: "Running a web server", minutes: 9, obj: "AZ-104 containers",
            learn: `<p>One command downloads nginx and runs it:</p>
${ex(P + "docker run -d -p 8080:80 --name web nginx\n" + P + "docker ps\n" + P + "curl localhost:8080")}
<ul><li><code>-d</code> (detached) runs it in the background.</li><li><code>-p 8080:80</code> <strong>publishes</strong> a port: traffic to the host's port 8080 goes to port 80 inside the container. Host first, container second.</li><li><code>--name web</code> gives it a name instead of a random one like <code>keen_hopper</code>.</li></ul>
<p>The first <code>run</code> downloads (pulls) the image from Docker Hub; after that it's cached.</p>`,
            setup: ready,
            steps: [
              { text: "Run nginx in the background, publish host port 8080 to container port 80, and name it <code>web</code>.", check: (s) => running(s, "web") && C(s, "web").ports.some(([h, c]) => h === 8080 && c === 80), answer: "docker run -d -p 8080:80 --name web nginx", hint: "docker run -d -p 8080:80 --name web nginx" },
              { text: "List running containers.", check: (s, l) => ran(l, /^docker\s+(ps|container\s+ls)$/) && out(l, /web/), answer: "docker ps", hint: "docker ps" },
              { text: "Request the page through the published port.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?localhost:8080/) && out(l, /nginx/i), answer: "curl localhost:8080", hint: "curl localhost:8080" },
              { text: "Read the container's logs.", check: (s, l) => ran(l, /^docker\s+logs\s+web/), answer: "docker logs web", hint: "docker logs web" },
              { text: "Try running a second one on the same host port.", check: (s, l) => ran(l, /^docker\s+run\b.*-p\s+8080:/) && out(l, /already allocated/), answer: "docker run -d -p 8080:80 --name web2 nginx", hint: "Same command with --name web2.", why: "Two things can't listen on one host port. Pick another host port, like -p 8081:80." },
            ],
          },
          {
            id: "dk-03", kind: "lesson", title: "Container lifecycle", minutes: 9, obj: "AZ-104 containers",
            learn: `<p>Containers start, stop and get removed. Their changes are thrown away when removed: that's a feature. Need a clean server? Remove it and run a fresh one.</p>
${ex(P + "docker stop web       <span class=\"d\">← stop (it still exists)</span>\n" + P + "docker ps -a          <span class=\"d\">← -a includes stopped containers</span>\n" + P + "docker start web\n" + P + "docker exec web cat /etc/os-release   <span class=\"d\">← run a command inside it</span>\n" + P + "docker rm -f web      <span class=\"d\">← remove (-f even if running)</span>")}
<p><code>docker exec</code> is how you look inside a running container when troubleshooting.</p>`,
            setup: (s) => { ready(s); sh(s, ["docker run -d -p 8080:80 --name web nginx"]); },
            steps: [
              { text: "Stop <code>web</code>.", check: (s) => C(s, "web") && C(s, "web").state !== "running", answer: "docker stop web", hint: "docker stop web" },
              { text: "<code>docker ps</code> no longer shows it. List <em>all</em> containers.", check: (s, l) => ran(l, /^docker\s+ps\s+(-a|--all)$/) && out(l, /Exited/), answer: "docker ps -a", hint: "docker ps -a" },
              { text: "Start it again.", check: (s) => running(s, "web"), answer: "docker start web", hint: "docker start web" },
              { text: "Run a command inside it: print its OS release file.", check: (s, l) => ran(l, /^docker\s+exec\s+web\s+cat\s+\/etc\/os-release/), answer: "docker exec web cat /etc/os-release", hint: "docker exec web cat /etc/os-release" },
              { text: "Remove it, even though it's running.", check: (s) => !C(s, "web"), answer: "docker rm -f web", hint: "docker rm -f web" },
            ],
          },
          {
            id: "dk-r1", kind: "recap", title: "Recap: containers 101", minutes: 3, obj: "Theory check for this unit",
            questions: [
              { q: "In -p 8080:80, which number is the port on the host?", a: ["8080", "80", "Both", "Neither"], c: 0, why: "HOST:CONTAINER." },
              { q: "Image vs container?", a: ["An image is the template; a container is a running copy", "They're the same", "A container is a template for images", "Images only run on Windows"], c: 0, why: "Many containers can run from one image." },
              { q: "Why is being in the docker group sensitive?", a: ["It's effectively root on that machine", "It costs money", "It exposes your password", "It disables the firewall"], c: 0, why: "Docker can mount the whole host filesystem." },
              { q: "Which command runs a command inside a running container?", a: ["docker exec", "docker run", "docker start", "docker logs"], c: 0, why: "run creates a new container; exec uses an existing one." },
            ],
          },
          {
            id: "dk-p1", kind: "project", title: "Project: A throwaway test server for a ticket", minutes: 12, obj: "Uses lessons 1 to 3",
            brief: `<p><strong>Ticket REQ-8110:</strong> the web team wants to check how the help desk wiki looks on Apache before they switch. Spin up Apache (<code>httpd:2.4</code>) as a container named <code>wiki-test</code>, make it reachable on host port <code>8081</code>, check it, show them the logs, then clean up completely.</p>
<p>Note: web01 already runs nginx on port 80, so port 80 is taken.</p>`,
            setup: (s) => { ready(s); L().install(s, "nginx"); },
            steps: [
              { text: "Run <code>httpd:2.4</code> in the background as <code>wiki-test</code>, on host port 8081.", check: (s) => running(s, "wiki-test") && C(s, "wiki-test").ports.some(([h, c]) => h === 8081 && c === 80), answer: "docker run -d -p 8081:80 --name wiki-test httpd:2.4", hint: "docker run -d -p 8081:80 --name wiki-test httpd:2.4" },
              { text: "Check it's running.", check: (s, l) => ran(l, /^docker\s+ps/) && out(l, /wiki-test/), answer: "docker ps", hint: "docker ps" },
              { text: "Request the page.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?localhost:8081/) && out(l, /It works/), answer: "curl localhost:8081", hint: "curl localhost:8081" },
              { text: "Show its logs for the web team.", check: (s, l) => ran(l, /^docker\s+logs\s+wiki-test/), answer: "docker logs wiki-test", hint: "docker logs wiki-test" },
              { text: "Clean up: stop and remove it.", check: (s) => !C(s, "wiki-test"), answer: "docker stop wiki-test   then   docker rm wiki-test", hint: "docker stop, then docker rm." },
              { text: "Confirm nothing is left, including stopped containers.", check: (s, l) => ran(l, /^docker\s+ps\s+(-a|--all)$/) && !out(l, /wiki-test/), answer: "docker ps -a", hint: "docker ps -a" },
            ],
          },
        ],
      },
      {
        title: "Unit 2: Images and Dockerfiles",
        items: [
          {
            id: "dk-04", kind: "lesson", title: "Images and tags", minutes: 8, obj: "AZ-104 containers",
            learn: `<p>Images are named <code>repository:tag</code>. The tag is usually a version: <code>nginx:1.27</code>, <code>postgres:16</code>. No tag means <code>:latest</code>.</p>
${ex(P + "docker images\nREPOSITORY   TAG       IMAGE ID       SIZE\nnginx        latest    6a99b44c808c   192MB\nnginx        alpine    3fcd1ce416dd   47.9MB")}
<ul><li><strong>Pin versions</strong> in anything real. <code>:latest</code> changes without warning.</li><li><code>alpine</code> tags are built on Alpine Linux: tiny images, which means faster downloads and fewer things that can have vulnerabilities.</li><li><code>docker rmi</code> removes an image you no longer need.</li></ul>`,
            setup: (s) => { ready(s); sh(s, ["docker pull nginx"]); },
            steps: [
              { text: "List the images on this server.", check: (s, l) => ran(l, /^docker\s+(images|image\s+ls)$/), answer: "docker images", hint: "docker images" },
              { text: "Pull the small Alpine-based nginx image.", check: (s) => !!D(s).images["nginx:alpine"], answer: "docker pull nginx:alpine", hint: "docker pull nginx:alpine" },
              { text: "List the images again and compare the sizes.", check: (s, l) => ran(l, /^docker\s+(images|image\s+ls)$/) && out(l, /alpine/), answer: "docker images", hint: "docker images" },
              { text: "Pull a pinned version, <code>nginx:1.27</code>.", check: (s) => !!D(s).images["nginx:1.27"], answer: "docker pull nginx:1.27", hint: "docker pull nginx:1.27" },
              { text: "Remove the unpinned <code>nginx:latest</code> image.", check: (s) => !D(s).images["nginx:latest"], answer: "docker rmi nginx:latest", hint: "docker rmi nginx:latest" },
            ],
          },
          {
            id: "dk-05", kind: "lesson", title: "Your first Dockerfile", minutes: 12, obj: "AZ-104 · AZ-204 containers",
            learn: `<p>A <strong>Dockerfile</strong> is the recipe for your own image. Each line is an instruction:</p>
${ex("FROM nginx:alpine                       <span class=\"d\">← start from an existing image</span>\nCOPY index.html /usr/share/nginx/html/  <span class=\"d\">← add your files</span>\nEXPOSE 80                               <span class=\"d\">← document the port it listens on</span>")}
${ex(P + "docker build -t status-page:1.0 .\n" + P + "docker run -d -p 8082:80 --name status status-page:1.0")}
<p><code>-t</code> names (tags) the image. The final <code>.</code> is the <strong>build context</strong>: the folder whose files <code>COPY</code> can use. Forgetting the dot is the most common build error.</p>
<p>Other instructions you'll meet: <code>WORKDIR</code> (set the folder), <code>RUN</code> (run a command while building, like installing packages), <code>ENV</code> (set a variable), <code>CMD</code> (what runs when the container starts).</p>`,
            setup: (s) => { ready(s); L().put(s, H + "/status/index.html", "<h1>IT status: all systems operational</h1>\n<p>Last checked 09:00</p>\n"); sh(s, ["cd ~/status"]); },
            steps: [
              { text: "You're in <code>~/status</code>. List the files.", check: (s, l) => ran(l, /^ls/) && out(l, /index\.html/), answer: "ls", hint: "ls" },
              { text: "Write a <code>Dockerfile</code>: start from <code>nginx:alpine</code> and copy <code>index.html</code> into nginx's web folder.", file: { path: "Dockerfile", content: "FROM nginx:alpine\nCOPY index.html /usr/share/nginx/html/index.html\nEXPOSE 80\n" }, check: (s) => has(s, H + "/status/Dockerfile", /^FROM\s+nginx/m) && has(s, H + "/status/Dockerfile", /COPY\s+index\.html/), answer: "nano Dockerfile", hint: "Two lines: FROM nginx:alpine and COPY index.html /usr/share/nginx/html/index.html" },
              { text: "Build it as <code>status-page:1.0</code>.", check: (s) => !!D(s).images["status-page:1.0"], answer: "docker build -t status-page:1.0 .", hint: "docker build -t status-page:1.0 . (with the dot!)" },
              { text: "Run it as <code>status</code> on host port 8082.", check: (s) => running(s, "status") && C(s, "status").ports.some(([h]) => h === 8082), answer: "docker run -d -p 8082:80 --name status status-page:1.0", hint: "docker run -d -p 8082:80 --name status status-page:1.0" },
              { text: "Request your page.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?localhost:8082/) && out(l, /operational/), answer: "curl localhost:8082", hint: "curl localhost:8082" },
            ],
          },
          {
            id: "dk-06", kind: "lesson", title: "Environment variables and logs", minutes: 10, obj: "AZ-104 · Security+ secrets",
            learn: `<p>Containers are configured with <strong>environment variables</strong>, passed with <code>-e</code>. The same image runs in test and production with different settings.</p>
${ex(P + "docker run -d --name db -e POSTGRES_PASSWORD=Lab-Pass-2026 postgres:16")}
<p>When a container stops right after starting, don't guess: <code>docker ps -a</code> shows the exit code and <code>docker logs</code> shows why.</p>
<div class="callout"><p style="margin:0">Passwords passed with <code>-e</code> show up in <code>docker inspect</code>. In production, use a secrets store (Docker secrets, Azure Key Vault) instead.</p></div>`,
            setup: ready,
            steps: [
              { text: "Start a PostgreSQL database container named <code>db</code> from <code>postgres:16</code>.", check: (s) => !!C(s, "db"), answer: "docker run -d --name db postgres:16", hint: "docker run -d --name db postgres:16" },
              { text: "Is it running? List all containers.", check: (s, l) => ran(l, /^docker\s+ps\s+(-a|--all)$/) && out(l, /Exited \(1\)/), answer: "docker ps -a", hint: "docker ps -a" },
              { text: "Find out why it stopped.", check: (s, l) => ran(l, /^docker\s+logs\s+db/) && out(l, /POSTGRES_PASSWORD/), answer: "docker logs db", hint: "docker logs db" },
              { text: "Remove the failed container.", check: (s) => !C(s, "db"), answer: "docker rm db", hint: "docker rm db" },
              { text: "Run it again with a password in <code>POSTGRES_PASSWORD</code>.", check: (s) => running(s, "db"), answer: "docker run -d --name db -e POSTGRES_PASSWORD=Lab-Pass-2026 postgres:16", hint: "Add -e POSTGRES_PASSWORD=something" },
              { text: "Check its logs: it should be ready for connections.", check: (s, l) => ran(l, /^docker\s+logs\s+db/) && out(l, /ready to accept/), answer: "docker logs db", hint: "docker logs db" },
            ],
          },
          {
            id: "dk-r2", kind: "recap", title: "Recap: images and Dockerfiles", minutes: 3, obj: "Theory check for this unit",
            questions: [
              { q: "What does the . at the end of docker build -t app:1.0 . mean?", a: ["Use this folder as the build context", "Build the latest version", "Tag it as the current image", "Nothing"], c: 0, why: "COPY can only use files from the build context." },
              { q: "Why pin a tag like nginx:1.27 instead of nginx?", a: ["latest can change and break things without warning", "Pinned images are free", "latest is slower", "Docker requires it"], c: 0, why: "Repeatable builds and deliberate upgrades." },
              { q: "A container exits right after starting. First command?", a: ["docker logs NAME", "docker rmi IMAGE", "docker system prune", "docker build"], c: 0, why: "The logs usually say exactly what's missing." },
              { q: "Which Dockerfile instruction picks the base image?", a: ["FROM", "BASE", "IMAGE", "RUN"], c: 0, why: "Every Dockerfile starts with FROM." },
            ],
          },
          {
            id: "dk-p2", kind: "project", title: "Project: Ship the status page to Azure Container Registry", minutes: 15, obj: "Uses lessons 4 to 6 · AZ-104 ACR",
            brief: `<p>The status page needs a new message, and it needs to live in the team's private registry, <strong>Azure Container Registry</strong> <code>labregistry.azurecr.io</code>, so Azure services can pull it.</p>
<p>Update the page, build version <code>1.1</code>, test it, tag it for the registry, sign in, and push.</p>`,
            setup: (s) => { ready(s); L().put(s, H + "/status/index.html", "<h1>IT status: all systems operational</h1>\n"); L().put(s, H + "/status/Dockerfile", "FROM nginx:alpine\nCOPY index.html /usr/share/nginx/html/index.html\nEXPOSE 80\n"); sh(s, ["cd ~/status"]); },
            steps: [
              { text: "Edit <code>index.html</code>: add a line <code>Planned maintenance Sat 22:00-23:00</code>.", file: { path: "index.html", content: "<h1>IT status: all systems operational</h1>\n<p>Planned maintenance Sat 22:00-23:00</p>\n" }, check: (s) => has(s, H + "/status/index.html", /maintenance/i), answer: "nano index.html", hint: "nano index.html" },
              { text: "Build <code>status-page:1.1</code>.", check: (s) => !!D(s).images["status-page:1.1"], answer: "docker build -t status-page:1.1 .", hint: "docker build -t status-page:1.1 ." },
              { text: "Test it as <code>status-test</code> on port 8083.", check: (s) => running(s, "status-test"), answer: "docker run -d -p 8083:80 --name status-test status-page:1.1", hint: "docker run -d -p 8083:80 --name status-test status-page:1.1" },
              { text: "Check the page shows the maintenance notice.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?localhost:8083/) && out(l, /maintenance/i), answer: "curl localhost:8083", hint: "curl localhost:8083" },
              { text: "Tag it for the registry: <code>labregistry.azurecr.io/status-page:1.1</code>.", check: (s) => !!D(s).images["labregistry.azurecr.io/status-page:1.1"], answer: "docker tag status-page:1.1 labregistry.azurecr.io/status-page:1.1", hint: "docker tag SOURCE NEW-NAME" },
              { text: "Sign in to Azure, then to the registry.", check: (s) => !!D(s).logins["labregistry.azurecr.io"], answer: "az login   then   az acr login --name labregistry", hint: "az login, then az acr login --name labregistry" },
              { text: "Push it.", check: (s) => !!D(s).registry["labregistry.azurecr.io/status-page:1.1"], answer: "docker push labregistry.azurecr.io/status-page:1.1", hint: "docker push labregistry.azurecr.io/status-page:1.1" },
              { text: "Clean up the test container.", check: (s) => !C(s, "status-test"), answer: "docker rm -f status-test", hint: "docker rm -f status-test" },
            ],
          },
        ],
      },
      {
        title: "Unit 3: Data, networks and Compose",
        items: [
          {
            id: "dk-07", kind: "lesson", title: "Volumes: data that survives", minutes: 10, obj: "AZ-104 · AZ-204",
            learn: `<p>Anything a container writes inside itself disappears when the container is removed. For data you want to keep (databases, uploads, wiki pages), use a <strong>volume</strong>: storage Docker manages outside the container.</p>
${ex(P + "docker volume create wiki-data\n" + P + "docker run -d --name wiki -p 8084:80 -v wiki-data:/usr/share/nginx/html nginx")}
<p><code>-v NAME:/path</code> mounts the volume at that path inside the container. Replace the container (new version, new settings) and mount the same volume: the data is still there.</p>
<p>You can also mount a host folder (<code>-v ~/site:/usr/share/nginx/html</code>), called a <strong>bind mount</strong>; handy while developing.</p>`,
            setup: ready,
            steps: [
              { text: "Create a volume called <code>wiki-data</code>.", check: (s) => !!D(s).volumes["wiki-data"], answer: "docker volume create wiki-data", hint: "docker volume create wiki-data" },
              { text: "Run nginx as <code>wiki</code> on port 8084 with the volume mounted at <code>/usr/share/nginx/html</code>.", check: (s) => running(s, "wiki") && C(s, "wiki").mounts.some((m) => m.src === "wiki-data"), answer: "docker run -d --name wiki -p 8084:80 -v wiki-data:/usr/share/nginx/html nginx", hint: "-v wiki-data:/usr/share/nginx/html" },
              { text: "Write a new home page inside the container.", check: (s) => /Team wiki/.test(D(s).volumes["wiki-data"].data["index.html"] || ""), answer: "docker exec wiki sh -c \"echo '<h1>Team wiki</h1>' > /usr/share/nginx/html/index.html\"", hint: "docker exec wiki sh -c \"echo '<h1>Team wiki</h1>' > /usr/share/nginx/html/index.html\"" },
              { text: "Remove the container completely.", check: (s) => !C(s, "wiki"), answer: "docker rm -f wiki", hint: "docker rm -f wiki" },
              { text: "Run a brand-new container with the same volume.", check: (s) => running(s, "wiki"), answer: "docker run -d --name wiki -p 8084:80 -v wiki-data:/usr/share/nginx/html nginx", hint: "Same run command as before (↑)." },
              { text: "Request the page. Did the content survive?", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?localhost:8084/) && out(l, /Team wiki/), answer: "curl localhost:8084", hint: "curl localhost:8084" },
            ],
          },
          {
            id: "dk-08", kind: "lesson", title: "Networks: containers talking to each other", minutes: 10, obj: "AZ-104 · Network+ segmentation",
            learn: `<p>Apps are usually several containers: a web app, a database, a cache. They need to find each other.</p>
<p>Create your own network and put the containers on it. Docker then gives them <strong>name resolution</strong>: the app can reach the database at the hostname <code>db</code>.</p>
${ex(P + "docker network create backend\n" + P + "docker run -d --name cache --network backend redis:7\n" + P + "docker run -d --name app --network backend nginx:alpine\n" + P + "docker exec app ping -c 2 cache")}
<p>The default network (<code>bridge</code>) doesn't do name lookups, which is a classic "why can't my app find the database?" ticket. Separate networks also keep groups of containers apart, like VLANs.</p>`,
            setup: ready,
            steps: [
              { text: "Create a network called <code>backend</code>.", check: (s) => !!D(s).networks.backend, answer: "docker network create backend", hint: "docker network create backend" },
              { text: "Run <code>redis:7</code> named <code>cache</code> on that network.", check: (s) => running(s, "cache") && C(s, "cache").network === "backend", answer: "docker run -d --name cache --network backend redis:7", hint: "docker run -d --name cache --network backend redis:7" },
              { text: "Run <code>nginx:alpine</code> named <code>app</code> on the same network.", check: (s) => running(s, "app") && C(s, "app").network === "backend", answer: "docker run -d --name app --network backend nginx:alpine", hint: "--network backend" },
              { text: "From inside <code>app</code>, ping <code>cache</code> by name.", check: (s, l) => ran(l, /^docker\s+exec\s+app\s+ping/) && out(l, /0% packet loss/), answer: "docker exec app ping -c 2 cache", hint: "docker exec app ping -c 2 cache" },
              { text: "Now run <code>nginx:alpine</code> as <code>lonely</code> on the <em>default</em> network and try to ping <code>cache</code> from it.", check: (s, l) => ran(l, /^docker\s+exec\s+lonely\s+ping/) && out(l, /bad address/), answer: "docker run -d --name lonely nginx:alpine   then   docker exec lonely ping -c 2 cache", hint: "Run it without --network, then docker exec lonely ping -c 2 cache" },
              { text: "List the networks.", check: (s, l) => ran(l, /^docker\s+network\s+ls$/), answer: "docker network ls", hint: "docker network ls" },
            ],
          },
          {
            id: "dk-09", kind: "lesson", title: "Docker Compose", minutes: 13, obj: "AZ-104 · AZ-204 multi-container apps",
            learn: `<p>Typing long <code>docker run</code> commands for every container gets old fast. <strong>Docker Compose</strong> describes the whole app in one YAML file, <code>compose.yaml</code>:</p>
${ex("services:\n  app:\n    build: .\n    ports:\n      - \"8000:8000\"\n    environment:\n      TEAM: helpdesk\n    depends_on: [cache]\n  cache:\n    image: redis:7")}
${ex(P + "docker compose up -d     <span class=\"d\">← build, create a network, start everything</span>\n" + P + "docker compose ps\n" + P + "docker compose logs app\n" + P + "docker compose down      <span class=\"d\">← stop and remove it all</span>")}
<p>YAML uses <strong>indentation</strong> (spaces, never tabs) to show what belongs to what. Compose puts all the services on one network, so <code>app</code> reaches <code>cache</code> by name. The file goes in Git, so the setup is documented and repeatable.</p>`,
            setup: (s) => { ready(s); ticketApp(s, H + "/ticketapp"); L().put(s, H + "/ticketapp/Dockerfile", "FROM python:3.12-slim\nWORKDIR /app\nCOPY . .\nEXPOSE 8000\nCMD [\"python\", \"app.py\"]\n"); sh(s, ["cd ~/ticketapp"]); },
            steps: [
              { text: "Look at the Dockerfile that's already here.", check: (s) => s.lastRead === H + "/ticketapp/Dockerfile", answer: "cat Dockerfile", hint: "cat Dockerfile" },
              { text: "Write <code>compose.yaml</code> with two services: <code>app</code> (built from this folder, port 8000, <code>TEAM: helpdesk</code>) and <code>cache</code> (<code>redis:7</code>).", file: { path: "compose.yaml", content: "services:\n  app:\n    build: .\n    ports:\n      - \"8000:8000\"\n    environment:\n      TEAM: helpdesk\n    depends_on: [cache]\n  cache:\n    image: redis:7\n" }, check: (s) => has(s, H + "/ticketapp/compose.yaml", /services:/) && has(s, H + "/ticketapp/compose.yaml", /redis/), answer: "nano compose.yaml", hint: "Copy the example from the Lesson tab. Indent with spaces." },
              { text: "Start the whole app in the background.", check: (s) => running(s, "ticketapp-app-1") && running(s, "ticketapp-cache-1"), answer: "docker compose up -d", hint: "docker compose up -d" },
              { text: "List the app's containers.", check: (s, l) => ran(l, /^docker\s+compose\s+ps$/), answer: "docker compose ps", hint: "docker compose ps" },
              { text: "Open the app.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?localhost:8000/) && out(l, /helpdesk/), answer: "curl localhost:8000", hint: "curl localhost:8000" },
              { text: "Read the app's logs.", check: (s, l) => ran(l, /^docker\s+compose\s+logs\s+app$/), answer: "docker compose logs app", hint: "docker compose logs app" },
              { text: "Take it all down.", check: (s) => !C(s, "ticketapp-app-1"), answer: "docker compose down", hint: "docker compose down" },
            ],
          },
          {
            id: "dk-r3", kind: "recap", title: "Recap: data, networks and Compose", minutes: 4, obj: "Theory check for this unit",
            questions: [
              { q: "Where should a database container keep its data?", a: ["In a volume", "Inside the container", "In the image", "In an environment variable"], c: 0, why: "Volumes survive container replacement." },
              { q: "Two containers on the default bridge network can't reach each other by name. Fix?", a: ["Put them on a network you created", "Use --name", "Publish more ports", "Restart Docker"], c: 0, why: "User-defined networks provide DNS between containers." },
              { q: "What does docker compose down do?", a: ["Stops and removes the app's containers and network", "Deletes the images", "Pauses the containers", "Pushes the app"], c: 0, why: "Add -v to also remove named volumes." },
              { q: "YAML indentation must use…", a: ["Spaces", "Tabs", "Either", "Semicolons"], c: 0, why: "Tabs are a YAML error." },
            ],
          },
          {
            id: "dk-p3", kind: "project", title: "Project: Fix the broken Compose stack", minutes: 15, obj: "Uses lessons 7 to 9 · troubleshooting",
            brief: `<p><strong>Ticket INC-8202:</strong> "The ticket-tracker test stack on web01 won't start." Someone wrote <code>~/tracker/compose.yaml</code> and left. Bring it up, read the errors, fix them one at a time, and prove it works.</p>
<p>Remember: web01 already runs nginx on port 80.</p>`,
            setup: (s) => { ready(s); L().install(s, "nginx"); ticketApp(s, H + "/tracker"); L().put(s, H + "/tracker/Dockerfile", "FROM python:3.12-slim\nWORKDIR /app\nCOPY . .\nEXPOSE 8000\nCMD [\"python\", \"app.py\"]\n"); L().put(s, H + "/tracker/compose.yaml", "services:\n  app:\n    build: .\n    ports:\n      - \"80:8000\"\n    depends_on: [cache]\n  cache:\n    image: redis:7\n"); sh(s, ["cd ~/tracker"]); },
            steps: [
              { text: "Try to start the stack.", check: (s, l) => ran(l, /^docker\s+compose\s+up/) && out(l, /already allocated|port is already/), answer: "docker compose up -d", hint: "docker compose up -d" },
              { text: "See what already holds port 80.", check: (s, l) => ran(l, /^sudo\s+ss\s+-\w*p/) && out(l, /:80\b/), answer: "sudo ss -tulpn", hint: "sudo ss -tulpn" },
              { text: "Change the app's port mapping to host port 8085.", file: { path: "compose.yaml", content: "services:\n  app:\n    build: .\n    ports:\n      - \"8085:8000\"\n    depends_on: [cache]\n  cache:\n    image: redis:7\n" }, check: (s) => has(s, H + "/tracker/compose.yaml", /8085:8000/), answer: "nano compose.yaml", hint: "\"8085:8000\"" },
              { text: "Start it again and list the containers.", check: (s, l) => ran(l, /^docker\s+compose\s+ps/) && out(l, /Exited/), answer: "docker compose up -d   then   docker compose ps", hint: "docker compose up -d, then docker compose ps" },
              { text: "The app exited. Read its logs.", check: (s, l) => ran(l, /^docker\s+compose\s+logs\s+app/) && out(l, /KeyError: 'TEAM'/), answer: "docker compose logs app", hint: "docker compose logs app" },
              { text: "Add the missing <code>TEAM</code> environment variable (use <code>helpdesk</code>).", file: { path: "compose.yaml", content: "services:\n  app:\n    build: .\n    ports:\n      - \"8085:8000\"\n    environment:\n      TEAM: helpdesk\n    depends_on: [cache]\n  cache:\n    image: redis:7\n" }, check: (s) => has(s, H + "/tracker/compose.yaml", /TEAM:\s*helpdesk/), answer: "nano compose.yaml", hint: "environment:\\n      TEAM: helpdesk under app" },
              { text: "Bring it up again.", check: (s) => running(s, "tracker-app-1"), answer: "docker compose up -d", hint: "docker compose up -d" },
              { text: "Prove it works.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?localhost:8085/) && out(l, /helpdesk/), answer: "curl localhost:8085", hint: "curl localhost:8085" },
            ],
          },
        ],
      },
      {
        title: "Capstone",
        items: [
          {
            id: "dk-c1", kind: "project", capstone: true, title: "Capstone: Containerize and ship the ticket tracker", minutes: 30, obj: "Whole course · AZ-104 containers and ACR · AZ-204",
            brief: `<p>The team's ticket tracker is a small Python app in <code>~/tracker-app</code>. Make it a proper containerized app, the way it would ship to Azure:</p>
<ol><li>Write a <code>Dockerfile</code> on <code>python:3.12-slim</code>: work in <code>/app</code>, copy the app in, expose 8000, run <code>python app.py</code>.</li><li>Write a <code>compose.yaml</code> with the app (port 8090, <code>TEAM: service-desk</code>), a <code>redis:7</code> cache, and a named volume <code>cache-data</code> mounted at <code>/data</code> in the cache.</li><li>Bring it up, test it, and read the logs.</li><li>Build a versioned image <code>labregistry.azurecr.io/ticket-tracker:1.0</code>, sign in to Azure and the registry, push it.</li><li>Shut the stack down cleanly.</li></ol>
<p>Stuck? Turn on step-by-step hints: each step can show you the command or fill the editor. The AI coach can explain any error you see.</p>`,
            setup: (s) => { ready(s); ticketApp(s, H + "/tracker-app"); sh(s, ["cd ~/tracker-app"]); },
            steps: [
              { text: "Look at <code>app.py</code>. Which environment variable does it need?", check: (s) => s.lastRead === H + "/tracker-app/app.py", answer: "cat app.py", hint: "cat app.py", why: "TEAM. os.environ[\"TEAM\"] crashes the app if it's missing." },
              { text: "Write the <code>Dockerfile</code>.", file: { path: "Dockerfile", content: "FROM python:3.12-slim\nWORKDIR /app\nCOPY . .\nEXPOSE 8000\nCMD [\"python\", \"app.py\"]\n" }, check: (s) => has(s, H + "/tracker-app/Dockerfile", /^FROM\s+python/m) && has(s, H + "/tracker-app/Dockerfile", /CMD/), answer: "nano Dockerfile", hint: "FROM, WORKDIR, COPY, EXPOSE, CMD" },
              { text: "Build it to check the Dockerfile works: <code>tracker:dev</code>.", check: (s) => !!D(s).images["tracker:dev"], answer: "docker build -t tracker:dev .", hint: "docker build -t tracker:dev ." },
              { text: "Write <code>compose.yaml</code>: app on 8090 with <code>TEAM: service-desk</code>, a <code>redis:7</code> cache with the <code>cache-data</code> volume at <code>/data</code>, and a top-level <code>volumes:</code> section.", file: { path: "compose.yaml", content: "services:\n  app:\n    build: .\n    ports:\n      - \"8090:8000\"\n    environment:\n      TEAM: service-desk\n    depends_on: [cache]\n  cache:\n    image: redis:7\n    volumes:\n      - cache-data:/data\nvolumes:\n  cache-data:\n" }, check: (s) => has(s, H + "/tracker-app/compose.yaml", /8090:8000/) && has(s, H + "/tracker-app/compose.yaml", /cache-data:\/data/) && has(s, H + "/tracker-app/compose.yaml", /^volumes:/m), answer: "nano compose.yaml", hint: "Turn on hints for a full example." },
              { text: "Start the stack.", check: (s) => running(s, "tracker-app-app-1") && running(s, "tracker-app-cache-1"), answer: "docker compose up -d", hint: "docker compose up -d" },
              { text: "Test the app.", check: (s, l) => ran(l, /^curl\s+(http:\/\/)?localhost:8090/) && out(l, /service-desk/), answer: "curl localhost:8090", hint: "curl localhost:8090" },
              { text: "Check that the named volume exists.", check: (s, l) => ran(l, /^docker\s+volume\s+ls$/) && out(l, /cache-data/), answer: "docker volume ls", hint: "docker volume ls" },
              { text: "Read the app's logs.", check: (s, l) => ran(l, /^docker\s+compose\s+logs/) , answer: "docker compose logs app", hint: "docker compose logs app" },
              { text: "Build the release image with its registry name.", check: (s) => !!D(s).images["labregistry.azurecr.io/ticket-tracker:1.0"], answer: "docker build -t labregistry.azurecr.io/ticket-tracker:1.0 .", hint: "docker build -t labregistry.azurecr.io/ticket-tracker:1.0 ." },
              { text: "Sign in to Azure and the registry.", check: (s) => !!D(s).logins["labregistry.azurecr.io"], answer: "az login   then   az acr login --name labregistry", hint: "az login, then az acr login --name labregistry" },
              { text: "Push the release image.", check: (s) => !!D(s).registry["labregistry.azurecr.io/ticket-tracker:1.0"], answer: "docker push labregistry.azurecr.io/ticket-tracker:1.0", hint: "docker push labregistry.azurecr.io/ticket-tracker:1.0" },
              { text: "Shut the stack down.", check: (s) => !C(s, "tracker-app-app-1"), answer: "docker compose down", hint: "docker compose down" },
            ],
          },
        ],
      },
    ],
  };
})(window.HTC);
