// Site do Cotou. A página funciona sem isto; aqui ficam a demonstração da lista e o 3D (three.js).
{
  const $ = (id) => document.getElementById(id);
  const real = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  // ---------- demonstração: preços de exemplo em três mercados de mentira ----------
  const MERCADOS = ["Mercado da Esquina", "Empório Sul", "Mercado B"];
  const PRODUTOS = [
    { id: "leite", ficha: "Leite", nome: "Leite integral 1 L", precos: [4.69, 5.19, 4.99] },
    { id: "cafe", ficha: "Café", nome: "Café 500 g", precos: [15.19, 18.9, 16.79] },
    { id: "arroz", ficha: "Arroz", nome: "Arroz 5 kg", precos: [25.49, 23.9, 27.9] },
    { id: "tomate", ficha: "Tomate", nome: "Tomate 1 kg", precos: [5.99, 7.49, 6.49] },
    { id: "oleo", ficha: "Óleo", nome: "Óleo de soja 900 ml", precos: [7.29, 6.99, 7.89] },
    { id: "banana", ficha: "Banana", nome: "Banana 1 kg", precos: [4.99, 5.99, 4.49] },
  ];
  const lista = new Set();
  let aoMudar = () => {}; // o 3D liga aqui
  function melhor() {
    const totais = MERCADOS.map((nome, i) => ({ nome, total: PRODUTOS.reduce((s, p) => s + (lista.has(p.id) ? p.precos[i] : 0), 0) })).sort((a, b) => a.total - b.total);
    return { ...totais[0], diferenca: totais[2].total - totais[0].total };
  }
  function alternar(id) {
    const entrou = !lista.has(id);
    entrou ? lista.add(id) : lista.delete(id);
    document.querySelector(`[data-p=${id}]`).setAttribute("aria-pressed", entrou);
    const saida = $("conta");
    if (!lista.size) saida.textContent = "Toque num produto e veja ele entrar na lista. Preços de exemplo.";
    else {
      const m = melhor(), forte = document.createElement("strong");
      forte.textContent = `${m.nome}: ${real(m.total)}`;
      saida.replaceChildren(`${lista.size === 1 ? "1 item" : `${lista.size} itens`}. Mais barato no `, forte, `, ${real(m.diferenca)} a menos que no mais caro. Preços de exemplo.`);
    }
    aoMudar(id, entrou);
  }
  $("fichas").innerHTML = PRODUTOS.map((p) => `<button type="button" data-p="${p.id}" aria-pressed="false">${p.ficha}</button>`).join("");
  $("fichas").onclick = (e) => e.target.dataset.p && alternar(e.target.dataset.p);

  addEventListener("scroll", () => $("topo").classList.toggle("solto", scrollY > 30), { passive: true });
  // No iPhone, o botão principal leva ao Cotou pela internet.
  if (/iPhone|iPad/.test(navigator.userAgent)) for (const a of document.querySelectorAll(".principal")) (a.href = "https://app.cotou.app"), (a.textContent = "Abrir no iPhone");

  const parado = matchMedia("(prefers-reduced-motion: reduce)");

  const s = document.createElement("script");
  s.src = "vendor/three-r128.min.js";
  s.onload = () => Promise.all([800, 700].map((p) => document.fonts.load(`${p} 40px "Plus Jakarta Sans"`))).catch(() => {}).then(() => {
    try { montar(window.THREE); } catch (e) { document.body.classList.remove("com3d"); console.warn("sem 3D:", e.message); }
  });
  document.body.append(s);

  // ---------- 3D ----------
  function montar(T) {
    const r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    r.outputEncoding = T.sRGBEncoding;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.92;
    const FONTE = '"Plus Jakarta Sans",sans-serif';
    const V = (x, y, z) => new T.Vector3(x, y, z);

    // Luz de estúdio: caixas claras refletidas nos objetos.
    const estudio = new T.Scene();
    const caixa = (cor, forca, x, y, z, w, h) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(forca), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); estudio.add(m);
    };
    estudio.background = new T.Color(0x4f8f70);
    caixa(0xffffff, 6, -5, 6, 4, 5, 5); caixa(0xfff0c8, 3, 7, 2, 3, 3, 7); caixa(0xbfffe0, 1.6, 0, -6, 2, 9, 4); caixa(0xffffff, 3, 0, 3, -7, 8, 3);
    const pm = new T.PMREMGenerator(r);
    const ambiente = pm.fromScene(estudio, 0.03).texture;
    const luzes = (cena) => {
      cena.environment = ambiente;
      const sol = new T.DirectionalLight(0xfff4dc, 1.9); sol.position.set(-4, 7, 7); cena.add(sol);
    };

    // ---------- materiais e formas ----------
    const cor = (c, rug = 0.45, metal = 0) => new T.MeshStandardMaterial({ color: new T.Color(c).convertSRGBToLinear(), roughness: rug, metalness: metal });
    function tela(w, h, pinta) {
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const x = c.getContext("2d"); pinta(x, w, h);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
      return t;
    }
    const comTela = (t, rug = 0.45) => new T.MeshStandardMaterial({ map: t, roughness: rug });
    const letra = (x, txt, px, py, tam, c, peso = 800) => { x.fillStyle = c; x.font = `${peso} ${tam}px ${FONTE}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(txt, px, py); };
    const contorno = (w, h, raio) => {
      const f = new T.Shape(), a = w / 2, b = h / 2;
      f.moveTo(-a + raio, -b); f.lineTo(a - raio, -b); f.absarc(a - raio, -b + raio, raio, -Math.PI / 2, 0);
      f.lineTo(a, b - raio); f.absarc(a - raio, b - raio, raio, 0, Math.PI / 2);
      f.lineTo(-a + raio, b); f.absarc(-a + raio, b - raio, raio, Math.PI / 2, Math.PI);
      f.lineTo(-a, -b + raio); f.absarc(-a + raio, -b + raio, raio, Math.PI, 1.5 * Math.PI);
      return f;
    };
    const bloco = (w, h, d, raio, quina) => {
      const g = new T.ExtrudeGeometry(contorno(w - quina * 2, h - quina * 2, raio), { depth: d - quina * 2, bevelSize: quina, bevelThickness: quina, bevelSegments: 5, curveSegments: 14 });
      g.translate(0, 0, -d / 2 + quina); return g;
    };
    // Pacote estufado (arroz, café): caixa com o meio inflado e as pontas seladas.
    const pacote = (w, h, d) => {
      const g = new T.BoxGeometry(w, h, d, 14, 22, 6), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) / (w / 2), v = p.getY(i) / (h / 2);
        const cheio = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 5)), 0.5) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 4)), 0.4);
        const ruga = Math.sin(u * 13 + v * 3) * 0.012 * Math.abs(v);
        p.setZ(i, p.getZ(i) * (0.1 + 0.95 * cheio) + ruga);
        p.setX(i, p.getX(i) * (1 - 0.06 * (1 - Math.pow(Math.abs(v), 3)) * (Math.abs(u) > 0.9 ? 1 : 0)));
      }
      g.computeVertexNormals(); return g;
    };
    const grupo = (...ms) => { const g = new T.Group(); g.add(...ms); return g; };
    const peca = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };

    const FAZ = {
      leite() {
        const lado = (frente) => comTela(tela(256, 400, (x, w, h) => {
          x.fillStyle = "#F7FBFF"; x.fillRect(0, 0, w, h); x.fillStyle = "#1F6FD0"; x.beginPath(); x.moveTo(0, 260); x.bezierCurveTo(80, 200, 170, 320, 256, 240); x.lineTo(256, 400); x.lineTo(0, 400); x.fill();
          if (frente) { letra(x, "Leite", 128, 118, 76, "#1F6FD0"); letra(x, "integral", 128, 178, 38, "#1F6FD0", 700); letra(x, "1 L", 128, 346, 50, "#fff"); }
        }), 0.35);
        const f = lado(true), l = lado(false), b = cor("#F7FBFF");
        const teto = new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-0.45, 0), new T.Vector2(0.45, 0), new T.Vector2(0.05, 0.42), new T.Vector2(-0.05, 0.42)]), { depth: 0.9, bevelEnabled: false });
        teto.translate(0, 0, -0.45); teto.rotateY(Math.PI / 2);
        const tampa = peca(new T.CylinderGeometry(0.15, 0.15, 0.14, 28), cor("#1F6FD0", 0.3), 0, 0.93, 0.27); tampa.rotation.x = 0.8;
        return grupo(peca(new T.BoxGeometry(0.9, 1.4, 0.9), [l, l, b, b, f, f]), peca(teto, b, 0, 0.7, 0), peca(new T.BoxGeometry(0.9, 0.18, 0.07), b, 0, 1.18, 0), tampa);
      },
      cafe() {
        const t = tela(400, 560, (x, w, h) => {
          x.fillStyle = "#4A2413"; x.fillRect(0, 0, w, h); x.fillStyle = "#E8A317"; x.beginPath(); x.arc(200, 250, 128, 0, 7); x.fill();
          letra(x, "Café", 200, 238, 88, "#3A1A0C"); letra(x, "torrado e moído", 200, 300, 25, "#3A1A0C", 700); letra(x, "500 g", 200, 456, 48, "#FFE9C0");
          x.fillStyle = "#6B3820"; x.fillRect(0, 0, w, 40);
        });
        return grupo(peca(pacote(1.12, 1.6, 0.72), comTela(t, 0.32)));
      },
      arroz() {
        const t = tela(460, 600, (x, w, h) => {
          x.fillStyle = "#FFFDF4"; x.fillRect(0, 0, w, h); x.fillStyle = "#D5322B"; x.fillRect(0, 0, w, 120); x.fillRect(0, 500, w, 100);
          x.fillStyle = "#E9DFC2"; for (let i = 0; i < 260; i++) { x.save(); x.translate((i * 97) % w, 130 + ((i * 61) % 360)); x.rotate(i); x.beginPath(); x.ellipse(0, 0, 9, 3, 0, 0, 7); x.fill(); x.restore(); }
          x.fillStyle = "#D5322B"; x.beginPath(); x.ellipse(230, 300, 190, 104, 0, 0, 7); x.fill();
          letra(x, "Arroz", 230, 296, 104, "#fff"); letra(x, "5 kg", 230, 548, 56, "#fff");
        });
        return grupo(peca(pacote(1.5, 1.95, 0.85), comTela(t, 0.38)));
      },
      tomate() {
        const g = new T.SphereGeometry(0.62, 48, 32), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.035 * Math.cos(a * 5) * (1 - Math.abs(y) / 0.62), fundo = Math.max(0, 1 - Math.hypot(x, z) / 0.24);
          p.setXYZ(i, x * k, y * 0.82 - (y > 0 ? fundo * 0.12 : 0), z * k);
        }
        g.computeVertexNormals();
        const estrela = new T.Shape(); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, q = i % 2 ? 0.08 : 0.4; estrela[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q); }
        const eg = new T.ExtrudeGeometry(estrela, { depth: 0.02, bevelSize: 0.015, bevelThickness: 0.015 }); eg.rotateX(-Math.PI / 2);
        const ep = eg.attributes.position; for (let i = 0; i < ep.count; i++) { const d = Math.hypot(ep.getX(i), ep.getZ(i)); ep.setY(i, ep.getY(i) + 0.06 - d * d * 0.7 + (d > 0.3 ? 0.05 : 0)); } eg.computeVertexNormals();
        const verde = cor("#3E8E2F", 0.6), cabo = peca(new T.CylinderGeometry(0.035, 0.055, 0.22, 10), verde, 0, 0.55, 0); cabo.rotation.z = 0.25;
        return grupo(peca(g, cor("#E2331F", 0.18)), peca(eg, verde, 0, 0.43, 0), cabo);
      },
      oleo() {
        const perfil = [[0, -0.85], [0.36, -0.85], [0.42, -0.78], [0.42, -0.2], [0.37, -0.08], [0.42, 0.04], [0.42, 0.3], [0.32, 0.56], [0.15, 0.74], [0.14, 0.86]].map(([x, y]) => new T.Vector2(x, y));
        const vidro = new T.MeshPhysicalMaterial({ color: new T.Color("#F2B41C").convertSRGBToLinear(), roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.92 });
        const rotulo = tela(1024, 256, (x, w, h) => { x.fillStyle = "#0B7A4B"; x.fillRect(0, 0, w, h); x.fillStyle = "#FFE08A"; x.fillRect(0, 0, w, 16); x.fillRect(0, 240, w, 16); for (const c of [256, 768]) { letra(x, "Óleo", c, 104, 104, "#FFE08A"); letra(x, "de soja 900 ml", c, 190, 38, "#fff", 700); } });
        const rot = peca(new T.CylinderGeometry(0.43, 0.43, 0.5, 48, 1, true), comTela(rotulo, 0.4), 0, -0.48, 0); rot.rotation.y = -Math.PI / 2;
        return grupo(peca(new T.LatheGeometry(perfil, 48), vidro), rot, peca(new T.CylinderGeometry(0.18, 0.18, 0.2, 28), cor("#D5322B", 0.35), 0, 0.93, 0));
      },
      banana() {
        const uma = (giro, z) => {
          const c = new T.CatmullRomCurve3([V(-0.72, 0.42, 0), V(-0.5, 0, 0), V(0, -0.24, 0), V(0.5, 0, 0), V(0.74, 0.5, 0)]), n = 40, m = 12;
          const g = new T.TubeGeometry(c, n, 0.17, m, false), p = g.attributes.position;
          for (let i = 0; i <= n; i++) { const q = i / n, k = Math.min(1, 0.24 + Math.pow(Math.sin(Math.PI * q), 0.5) * 0.95), o = c.getPointAt(q); for (let j = 0; j <= m; j++) { const v = i * (m + 1) + j; p.setXYZ(v, o.x + (p.getX(v) - o.x) * k, o.y + (p.getY(v) - o.y) * k, o.z + (p.getZ(v) - o.z) * k); } }
          g.computeVertexNormals();
          const ponta = cor("#5B4314", 0.7), b = grupo(peca(g, cor("#FBCB2B", 0.4)), peca(new T.SphereGeometry(0.055, 12, 10), ponta, -0.72, 0.42, 0), peca(new T.CylinderGeometry(0.05, 0.06, 0.2, 10), ponta, 0.76, 0.56, 0));
          b.rotation.x = giro; b.position.z = z; return b;
        };
        const g = grupo(uma(-0.35, -0.2), uma(0, 0.02), uma(0.35, 0.24)); g.scale.setScalar(1.05); return g;
      },
      moeda() {
        const face = tela(256, 256, (x) => { x.fillStyle = "#F4B62A"; x.fillRect(0, 0, 256, 256); x.strokeStyle = "#FFE08A"; x.lineWidth = 12; x.beginPath(); x.arc(128, 128, 106, 0, 7); x.stroke(); letra(x, "R$", 128, 134, 104, "#8A5A00"); });
        const costas = face.clone(); costas.wrapS = T.RepeatWrapping; costas.wrapT = T.RepeatWrapping; costas.repeat.set(-1, -1); costas.needsUpdate = true; // senão o R$ fica de cabeça para baixo atrás
        const m = (map) => new T.MeshStandardMaterial({ map, roughness: 0.28, metalness: 0.4 });
        const g = new T.CylinderGeometry(0.36, 0.36, 0.09, 48), c = new T.Mesh(g, [cor("#E8A317", 0.25, 0.75), m(face), m(costas)]);
        c.rotation.set(Math.PI / 2, 0, 0); c.geometry.rotateY(Math.PI / 2); return grupo(c);
      },
    };

    let estreito = false, aberto = { topo: 0, k: 0.7, x: 1.5, linha: 1, tam: 0.8, cabe: 1430 }, passo = 0, alvoPasso = 0, mx = 0, my = 0, amx = 0, amy = 0, giro = 0, arrasto = null;
    // ---------- celular ----------
    const LT = 2.5, AT = (LT * 1430) / 776;
    // Tela 0: a lista da demonstração, desenhada na hora.
    const c0 = document.createElement("canvas"); c0.width = 776; c0.height = 1430;
    const t0 = new T.CanvasTexture(c0);
    const marca = new Image(); marca.src = "icone-512.png"; marca.onload = () => pintarLista();
    function pintarLista() {
      const x = c0.getContext("2d"), w = 776, h = 1430;
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#12A866"); g.addColorStop(1, "#0B7A4B"); x.fillStyle = g; x.fillRect(0, 0, w, h);
      const red = (a, b, c, d, q, cc) => { x.fillStyle = cc; x.beginPath(); x.moveTo(a + q, b); x.arcTo(a + c, b, a + c, b + d, q); x.arcTo(a + c, b + d, a, b + d, q); x.arcTo(a, b + d, a, b, q); x.arcTo(a, b, a + c, b, q); x.fill(); };
      const txt = (s, a, b, tam, cc, peso = 700, al = "left") => { x.fillStyle = cc; x.font = `${peso} ${tam}px ${FONTE}`; x.textAlign = al; x.textBaseline = "alphabetic"; x.fillText(s, a, b); };
      txt("9:41", 62, 60, 27, "#fff"); txt("5G", 706, 60, 27, "#fff", 700, "right");
      red(46, 96, 64, 64, 16, "#fff"); if (marca.naturalWidth) { x.save(); x.beginPath(); x.rect(50, 100, 56, 56); x.clip(); x.drawImage(marca, 50, 100, 56, 56); x.restore(); }
      txt("Cotou", 126, 143, 43, "#fff", 800); txt("Próxima compra", 46, 232, 50, "#fff", 800);
      const itens = PRODUTOS.filter((p) => lista.has(p.id)), n = itens.length, m = n ? melhor() : null;
      red(46, 268, 684, 226, 34, "#fff");
      if (m) { txt("Mais barato hoje", 82, 324, 28, "#0B7A4B", 800); txt(real(m.total).replace(/\s/g, " "), 78, 404, 74, "#0C1A14", 800); txt(`${m.nome} · ${n === 1 ? "1 item" : n + " itens"}`, 82, 456, 29, "#4C6156"); }
      else { txt("Sua lista está vazia", 82, 368, 40, "#0C1A14", 800); txt("Anote o que acabou em casa", 82, 420, 30, "#4C6156"); }
      if (n) {
        const passoLinha = estreito ? Math.max(62, Math.min(96, (aberto.cabe - 570) / 6)) : 96; // no celular, os seis itens cabem na parte visível
        red(46, 520, 684, 26 + n * passoLinha, 34, "#fff");
        itens.forEach((p, i) => {
          const y = 520 + 13 + i * passoLinha, base = y + passoLinha / 2 + 10; if (i) { x.fillStyle = "#E3EDE7"; x.fillRect(82, y, 612, 2); }
          txt(p.nome, 82, base, 31, "#0C1A14"); txt(real(p.precos[MERCADOS.indexOf(m.nome)]).replace(/\s/g, " "), 694, base, 30, "#0B7A4B", 800, "right");
        });
      }
      red(46, 1186, 684, 96, 28, n ? "#FFE08A" : "rgba(255,255,255,.35)"); txt("Ver onde comprar", 388, 1246, 33, n ? "#3A2A00" : "#fff", 800, "center");
      x.fillStyle = "#fff"; x.fillRect(0, 1318, w, 112); ["Início", "Lista", "Gastos", "Perfil"].forEach((s, i) => { if (i === 1) red(212, 1340, 156, 62, 31, "#DDF2E6"); txt(s, 97 + i * 194, 1382, 26, i === 1 ? "#0B7A4B" : "#5B6B63", 800, "center"); });
      t0.needsUpdate = true;
    }
    const telas = [t0, ...["lista", "mercados", "loja", "gastos"].map((k) => { const i = new Image(), t = new T.Texture(i); i.onload = () => (t.needsUpdate = true); i.src = `telas/${k}.jpg`; return t; })];
    for (const t of telas) (t.anisotropy = r.capabilities.getMaxAnisotropy()), (t.minFilter = T.LinearFilter), (t.generateMipmaps = false);
    const vidro = new T.ShaderMaterial({
      uniforms: { a: { value: telas[0] }, b: { value: telas[1] }, k: { value: 0 } },
      vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      // Uma tela empurra a outra para cima, como quem rola.
      fragmentShader: "uniform sampler2D a,b;uniform float k;varying vec2 u;void main(){float y=u.y-k;gl_FragColor=vec4(y>=0.?texture2D(a,vec2(u.x,y)).rgb:texture2D(b,vec2(u.x,y+1.)).rgb,1.);}",
    });
    const gt = new T.ShapeGeometry(contorno(LT, AT, 0.3), 20), uv = gt.attributes.uv, gp = gt.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, gp.getX(i) / LT + 0.5, gp.getY(i) / AT + 0.5);
    const celular = grupo(
      peca(bloco(LT + 0.24, AT + 0.24, 0.3, 0.36, 0.06), cor("#16241D", 0.22, 0.7)),
      peca(gt, vidro, 0, 0, 0.153),
      peca(new T.BoxGeometry(0.05, 0.62, 0.1), cor("#2B3D34", 0.3, 0.8), LT / 2 + 0.13, 0.75, 0),
      peca(new T.CircleGeometry(0.055, 24), new T.MeshBasicMaterial({ color: 0x0a120e }), 0, AT / 2 - 0.13, 0.158),
    );
    pintarLista();

    // ---------- cena da história ----------
    const cena = new T.Scene(); luzes(cena);
    const camera = new T.PerspectiveCamera(28, 1, 0.1, 100); camera.position.z = 15;
    const conjunto = grupo(celular); cena.add(conjunto);
    const marcaCerto = new T.SpriteMaterial({ depthTest: false, map: tela(128, 128, (x) => { x.fillStyle = "#fff"; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.fillStyle = "#0B7A4B"; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 13; x.lineCap = x.lineJoin = "round"; x.beginPath(); x.moveTo(40, 66); x.lineTo(57, 83); x.lineTo(89, 47); x.stroke(); }) });
    const soltos = [...PRODUTOS.map((p) => p.id), "moeda", "moeda", "moeda"].map((id, i, todos) => {
      const o = FAZ[id](), certo = new T.Sprite(marcaCerto), g = grupo(o, certo); conjunto.add(g); g.traverse((x) => (x.userData.id = id));
      certo.position.set(0.5, 0.62, 0.8); certo.scale.setScalar(0.46); certo.visible = false;
      return { id, g, o, certo, fase: i * 1.7, angulo: i < 6 ? (i / 6) * Math.PI * 2 + 0.5 : 0, ordem: i - 6, tam: id === "moeda" ? 1 : 0.92, voo: 1 };
    });
    // Cada cena: giro do celular e abertura da roda de produtos.
    const CENAS = [
      { ry: -0.42, rx: 0.1, rz: 0.05, roda: 0, moedas: 0 },
      { ry: 0.38, rx: 0.06, rz: -0.04, roda: 1.05, moedas: 0 },
      { ry: -0.34, rx: 0.02, rz: 0.03, roda: 2.1, moedas: 1 },
      { ry: 0.44, rx: 0.1, rz: -0.05, roda: 3.14, moedas: 0 },
      { ry: -0.3, rx: 0.05, rz: 0.03, roda: 4.2, moedas: 1 },
    ];
    const suave = (t) => t * t * (3 - 2 * t), mistura = (a, b, t) => a + (b - a) * t;

    aoMudar = (id, entrou) => {
      const s = soltos.find((x) => x.id === id);
      if (entrou && !parado.matches && passo < 0.6) { s.voo = 0; setTimeout(pintarLista, 430); } else pintarLista();
      acordar();
    };

    function desenharHistoria(t, dt) {
      const e = parado.matches ? 1 : 1 - Math.exp(-dt * 7);
      passo += (alvoPasso - passo) * e; amx += (mx - amx) * e; amy += (my - amy) * e;
      if (!arrasto) giro += (0 - giro) * (1 - Math.exp(-dt * 2.5));
      const i = Math.min(3, Math.floor(passo)), f = suave(Math.min(1, Math.max(0, (passo - i - 0.2) / 0.6))), A = CENAS[i], B = CENAS[i + 1], q = (k) => mistura(A[k], B[k], f);
      vidro.uniforms.a.value = telas[i]; vidro.uniforms.b.value = telas[i + 1]; vidro.uniforms.k.value = f;
      const b = parado.matches ? 0 : t;
      celular.rotation.set(q("rx") - amy * 0.1, q("ry") + amx * 0.22 + giro, q("rz") + Math.sin(b * 0.7) * 0.012);
      celular.position.y = Math.sin(b * 0.9) * 0.06;
      if (estreito) { // celular: embaixo na abertura, em cima depois
        const cima = suave(Math.min(1, Math.max(0, passo / 0.8)));
        const k = mistura(aberto.k, 0.76, cima);
        conjunto.position.set(0, mistura(aberto.topo - (AT / 2 + 0.12) * k, 0.72, cima), 0); conjunto.scale.setScalar(k);
        celular.rotation.y = mistura(-0.16 + amx * 0.1 + giro, celular.rotation.y, cima); celular.rotation.z *= cima;
      } else { conjunto.position.set(Math.min(3.2, camera.aspect * 1.72), -0.22, 0); conjunto.scale.setScalar(Math.min(1, camera.aspect * 0.64)); }
      const rx = estreito ? 1.86 : 2.2, ry = estreito ? mistura(1.9, 2.6, Math.min(1, passo)) : 2.75, roda = q("roda"), moedas = q("moedas");
      for (const s of soltos) {
        const w = Math.sin(b * 0.8 + s.fase);
        if (s.id === "moeda") {
          const a = 0.5 + Math.PI / 6 + (s.ordem * Math.PI * 2) / 3 + roda; // entre um produto e outro
          s.g.position.set(Math.cos(a) * rx * 1.12, Math.sin(a) * ry * 0.98 + w * 0.12, 0.9);
          s.o.rotation.y = b * 1.4 + s.fase; s.g.scale.setScalar(Math.max(0.001, moedas)); continue;
        }
        const a = s.angulo + roda, casa = V(Math.cos(a) * rx * (1 + 0.12 * Math.cos(a * 2)), Math.sin(a) * ry + w * 0.12, mistura(-1, 0.6, suave(Math.min(1, Math.abs(Math.cos(a)) * 1.5)))); // em cima e embaixo, atrás do celular
        let k = 1, tam = estreito ? s.tam * 0.86 : s.tam;
        if (estreito && passo < 0.8) {
          const j = soltos.indexOf(s), cima = suave(Math.min(1, passo / 0.8));
          casa.lerp(V((j % 2 ? 1 : -1) * aberto.x, AT / 2 + 0.12 - (Math.floor(j / 2) + 0.5) * aberto.linha + w * 0.05, 0.2), 1 - cima);
          casa.z -= Math.sin(cima * Math.PI) * 2; // na troca de cena, passam por trás do celular
          tam = mistura(aberto.tam, tam, cima);
        }
        s.certo.visible = estreito && lista.has(s.id) && passo < 0.1 && s.voo >= 1;
        if (s.voo < 1) { // voa até a tela, some e volta para a roda
          s.voo = Math.min(1, s.voo + dt / 1.15);
          const ida = Math.min(1, s.voo / 0.4), volta = Math.max(0, (s.voo - 0.55) / 0.45);
          if (!volta) { casa.lerp(V(0, 0.1, 0.5), suave(ida)); casa.z += Math.sin(ida * Math.PI) * 1.6; k = 1 - suave(Math.max(0, (ida - 0.55) / 0.45)); }
          else k = 1 + Math.pow(2, -9 * volta) * Math.sin((volta * 9 - 0.75) * 2.1) * (volta < 1 ? 1 : 0);
        }
        s.g.position.copy(casa); s.g.scale.setScalar(Math.max(0.001, k * tam));
        s.o.rotation.set(0.18 + Math.sin(b * 0.5 + s.fase) * 0.16, Math.sin(b * 0.45 + s.fase * 2) * 0.5 + amx * 0.4 + (1 - s.voo) * 6, Math.sin(b * 0.6 + s.fase) * 0.14 + (s.id === "oleo" ? 0.22 : -0.08));
      }
      r.render(cena, camera);
    }

    // ---------- cena da sacola ----------
    const cena2 = new T.Scene(); luzes(cena2);
    const camera2 = new T.PerspectiveCamera(28, 1, 0.1, 100); camera2.position.set(0, 1.4, 12); camera2.lookAt(0, 0.25, 0);
    const sacola = new T.Group(); cena2.add(sacola);
    {
      const pano = tela(700, 700, (x) => { x.fillStyle = "#FFE08A"; x.fillRect(0, 0, 700, 700); x.strokeStyle = "#0B7A4B"; x.lineWidth = 46; x.lineCap = "round"; x.beginPath(); x.arc(350, 300, 138, 0.72, Math.PI * 2 - 0.72); x.stroke(); x.fillStyle = "#E8A317"; x.beginPath(); x.arc(350, 300, 74, 0, 7); x.fill(); letra(x, "R$", 350, 306, 66, "#075E39"); letra(x, "Cotou", 350, 560, 96, "#0B7A4B"); });
      const frente = comTela(pano, 0.85), liso = cor("#F2CF6E", 0.85), alca = cor("#0B7A4B", 0.6); liso.side = frente.side = T.DoubleSide;
      const w = 2.9, h = 2.6, d = 1.3, p = (gw, m, x, z, ry) => { const g = new T.PlaneGeometry(gw, h, 12, 12), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i) / (gw / 2), v = q.getY(i) / (h / 2); q.setZ(i, (1 - u * u) * (1 - v * v * 0.6) * 0.14 + Math.sin(u * 5 + v * 3) * 0.018 * (1 - u * u)); } g.computeVertexNormals(); const o = peca(g, m, x, -0.75, z); o.rotation.y = ry; return o; };
      const arco = (z) => peca(new T.TubeGeometry(new T.CatmullRomCurve3([V(-0.7, 0.1, 0), V(-0.62, 1.1, 0), V(0, 1.62, 0), V(0.62, 1.1, 0), V(0.7, 0.1, 0)]), 40, 0.07, 10), alca, 0, 0.35, z);
      sacola.add(p(w, frente, 0, d / 2, 0), p(w, liso, 0, -d / 2, Math.PI), p(d, liso, w / 2 - 0.02, 0, Math.PI / 2), p(d, liso, -w / 2 + 0.02, 0, -Math.PI / 2), arco(d / 2 + 0.06), arco(-d / 2 - 0.06));
      const fundo = peca(new T.PlaneGeometry(w * 0.98, d), cor("#7A5E1D", 1), 0, 0.12, 0); fundo.rotation.x = -Math.PI / 2; sacola.add(fundo);
    }
    const DENTRO = [["arroz", -0.72, 0.75, -0.15, 0.12], ["leite", 0.25, 0.72, -0.25, -0.05], ["oleo", 0.98, 0.72, -0.1, -0.16], ["banana", 0.62, 0.72, 0.32, 0.1], ["cafe", -0.12, 0.62, 0.22, 0.14], ["tomate", -0.95, 0.78, 0.12, 0]].map(([id, x, y, z, rz], i) => { const g = FAZ[id](); g.scale.setScalar(0.82); sacola.add(g); return { g, x, y, z, rz, i }; });
    let inicio2 = null;
    function desenharSacola(t, dt) {
      const e = 1 - Math.exp(-dt * 7); amx += (mx - amx) * e; if (!arrasto) giro += (0 - giro) * (1 - Math.exp(-dt * 2.5));
      inicio2 ??= t;
      for (const p of DENTRO) {
        const q = parado.matches ? 1 : Math.min(1, Math.max(0, (t - inicio2 - 0.15 - p.i * 0.2) / 0.75)), cai = q < 0.7 ? 1 - Math.pow(q / 0.7, 2) : -0.07 * Math.sin(((q - 0.7) / 0.3) * Math.PI);
        p.g.position.set(p.x, p.y + cai * 5, p.z); p.g.rotation.set((1 - q) * 2, -0.15 + (1 - q) * 3, p.rz); p.g.visible = q > 0;
      }
      sacola.rotation.y = -0.32 + amx * 0.35 + giro + (parado.matches ? 0 : Math.sin(t * 0.6) * 0.07);
      sacola.position.y = 0.1; r.render(cena2, camera2);
    }

    // ---------- um desenhista só, no lugar que estiver na tela ----------
    const palco = $("palco"), lugar2 = $("sacola"), textos = [...$("textos").children];
    let onde = palco, visivel = { palco: true, sacola: false }, rodando = false, antes = 0;
    function medir() {
      const w = onde.clientWidth, h = onde.clientHeight, cam = onde === palco ? camera : camera2;
      if (!w || !h) return;
      estreito = innerWidth <= 860;
      r.setPixelRatio(Math.min(devicePixelRatio || 1, estreito ? 1.75 : 2)); r.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
      if (estreito && onde === palco) { // no celular, o aparelho começa logo abaixo do botão de baixar
        const a = document.querySelector(".toque").getBoundingClientRect().bottom - $("textos").getBoundingClientRect().top + 16;
        const alto = 2 * Math.tan((14 * Math.PI) / 180) * 15, largo = alto * camera.aspect, k = Math.min(0.92, (largo * 0.46) / (LT + 0.24)), meio = ((LT + 0.24) / 2) * k;
        const linha = Math.min(1.5, ((1 - a / h) * alto) / 3), x = Math.min((largo / 2 + meio) / 2, meio + 0.85); // três produtos de cada lado, sem cobrir a tela
        aberto = { topo: (0.5 - a / h) * alto, k, x: x / k, linha: linha / k, tam: Math.min(0.92, (linha * 0.92) / (1.9 * k), ((largo / 2 - meio) * 0.92) / (1.5 * k)), cabe: (((1 - a / h) * alto) / k - 0.12) * (1430 / AT) };
        pintarLista();
      }
      camera2.position.z = camera2.aspect < 1 ? 13 : 11;
    }
    function rolar() {
      const alto = innerHeight, y = -$("textos").getBoundingClientRect().top;
      alvoPasso = Math.min(textos.length - 1, Math.max(0, y / Math.max(1, textos[0].offsetHeight)));
      if (y < 0 || !alto) alvoPasso = 0;
      if (parado.matches) alvoPasso = Math.round(alvoPasso);
      acordar();
    }
    function quadro(ms) {
      const dt = Math.min(0.05, (ms - antes) / 1000 || 0.016); antes = ms;
      const ativo = visivel.palco || visivel.sacola;
      if (!ativo || document.hidden) return (rodando = false);
      onde === palco ? desenharHistoria(ms / 1000, dt) : desenharSacola(ms / 1000, dt);
      if (parado.matches && soltos.every((s) => s.voo >= 1) && !arrasto) return (rodando = false);
      requestAnimationFrame(quadro);
    }
    function acordar() { if (!rodando) { rodando = true; antes = performance.now(); requestAnimationFrame(quadro); } }
    const vigia = new IntersectionObserver((es) => {
      for (const e of es) visivel[e.target.id] = e.isIntersecting;
      const novo = visivel.palco ? palco : visivel.sacola ? lugar2 : onde;
      if (novo !== onde) { onde = novo; onde.append(r.domElement); if (onde === lugar2) inicio2 = null; medir(); }
      acordar();
    });
    vigia.observe(palco); vigia.observe(lugar2);
    palco.append(r.domElement); r.domElement.setAttribute("aria-hidden", "true");

    // Mouse inclina, arrastar gira, tocar num produto põe na lista.
    addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; }
      if (arrasto) { giro = Math.max(-2.6, Math.min(2.6, arrasto.giro + (e.clientX - arrasto.x) * 0.009)); arrasto.andou = Math.max(arrasto.andou, Math.hypot(e.clientX - arrasto.x, e.clientY - arrasto.y)); }
    }, { passive: true });
    r.domElement.addEventListener("pointerdown", (e) => { arrasto = { x: e.clientX, y: e.clientY, giro, andou: 0 }; });
    const raio = new T.Raycaster();
    const soltar = (e) => {
      const a = arrasto; arrasto = null;
      if (!a || a.andou > 8 || e.type === "pointercancel" || onde !== palco || passo > 0.6) return;
      const q = r.domElement.getBoundingClientRect();
      raio.setFromCamera({ x: ((e.clientX - q.left) / q.width) * 2 - 1, y: 1 - ((e.clientY - q.top) / q.height) * 2 }, camera);
      const tocou = raio.intersectObject(conjunto, true)[0]?.object.userData.id;
      if (tocou && tocou !== "moeda") alternar(tocou);
    };
    addEventListener("pointerup", soltar); addEventListener("pointercancel", soltar);
    addEventListener("scroll", rolar, { passive: true });
    addEventListener("resize", () => { medir(); rolar(); });
    document.addEventListener("visibilitychange", acordar);
    medir(); rolar(); passo = alvoPasso;
    desenharHistoria(performance.now() / 1000, 0.016); // só troca a imagem parada quando o 3D já tem o que mostrar
    document.body.classList.add("com3d");
    r.domElement.addEventListener("webglcontextlost", () => document.body.classList.remove("com3d"));
  }
}
