// Confere um site de exemplo e fotografa a tela.
// Uso: node confere.js <index.html> [números da loja com DDD, só dígitos]
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const FELIPE = "5521975719823";
const [, , arq, ...nums] = process.argv;
if (!arq || !fs.existsSync(arq)) { console.error("Uso: node confere.js <index.html> [números da loja]"); process.exit(2); }
const so = s => String(s).replace(/\D/g, "");
const com55 = n => { n = so(n); return n.length <= 11 ? "55" + n : n; };
const loja = nums.map(com55), pasta = path.dirname(path.resolve(arq)), html = fs.readFileSync(arq, "utf8");
const erros = [], avisos = [];

(async () => {
  let chromium;
  try { ({ chromium } = require("playwright")); }
  catch { console.error("Sem Playwright aqui: revise à mão e avise que a tela não foi vista."); process.exit(3); }
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const nav = await chromium.launch(proxy ? { proxy: { server: proxy } } : {});
  const abre = async (width, height, escala) => {
    const p = await nav.newPage({ viewport: { width, height }, deviceScaleFactor: escala, reducedMotion: "reduce" });
    p.on("pageerror", e => erros.push("Erro de script: " + e.message));
    await p.goto(pathToFileURL(path.resolve(arq)).href, { waitUntil: "load", timeout: 45000 });
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    return p;
  };

  // Estica a janela até o fim da página: senão a barra fixa sai no meio da foto.
  const inteira = async (p, w, nome) => {
    const h = await p.evaluate(() => document.documentElement.scrollHeight);
    await p.setViewportSize({ width: w, height: Math.min(h, 7000) }); await p.waitForTimeout(150);
    await p.screenshot({ path: path.join(pasta, nome) });
  };

  const p = await abre(390, 844, 2);
  const d = await p.evaluate(() => ({
    texto: document.body.innerText, titulo: document.title, lang: document.documentElement.lang,
    viewport: !!document.querySelector('meta[name=viewport]'),
    robots: document.querySelector('meta[name=robots]')?.content || "",
    links: [...document.querySelectorAll("a[href]")].map(a => a.getAttribute("href")),
    semAlt: [...document.images].filter(i => !i.hasAttribute("alt")).length,
    quebradas: [...document.images].filter(i => i.complete && !i.naturalWidth).length,
    remotas: [...document.images].filter(i => /^https?:/.test(i.src)).length,
    baixos: [...document.querySelectorAll("button,a[href]")].filter(e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e);
      return r.width && r.height < 40 && c.display !== "inline"; }).map(e => e.innerText.trim().slice(0, 30)),
    acao: [...document.querySelectorAll('a[href*="wa.me"],a[href^="tel:"],button')].some(e => { const r = e.getBoundingClientRect(); return r.width && r.top >= 0 && r.bottom <= innerHeight; })
  }));

  if (!/exemplo de site criado por felipe bijani/i.test(d.texto) || !/não é o site oficial/i.test(d.texto)) erros.push("Falta a faixa de aviso de exemplo.");
  if (!/noindex/.test(d.robots)) erros.push('Falta <meta name="robots" content="noindex">.');
  if (!d.titulo) erros.push("Falta o título da página.");
  if (!d.viewport) erros.push("Falta a meta viewport.");
  if (!/^pt/i.test(d.lang)) erros.push('Falta lang="pt-BR".');
  if (!d.links.some(l => l.includes("wa.me/" + FELIPE))) erros.push("Falta o WhatsApp do Felipe no rodapé.");
  if (!d.acao) erros.push("Nenhum botão de contato aparece na primeira tela do celular.");
  // Links escritos no script também contam: o botão que monta o pedido costuma nascer lá.
  const usados = new Set([...html.matchAll(/(?:wa\.me\/|phone=|tel:)\+?([\d\s().-]{8,})/g)].map(m => com55(m[1])).concat(
    d.links.filter(l => /wa\.me\/|^tel:/.test(l)).map(l => com55(l.split("?")[0]))));
  usados.delete(FELIPE);
  for (const n of usados) {
    if (!/^55\d{10,11}$/.test(n)) erros.push("Número com formato errado: " + n);
    else if (loja.length && !loja.includes(n)) erros.push("Número que não é da loja: " + n);
  }
  if (!usados.size) erros.push("Nenhum link de telefone ou WhatsApp da loja.");
  if (!loja.length) avisos.push("Passe os números da loja para conferir os links: " + [...usados].join(", "));
  const resto = d.texto.match(/lorem ipsum|undefined|\bNaN\b|\[object|\{\{|TODO|XXXX|\[[^\]\n]{2,40}\]/i);
  if (resto) erros.push("Texto esquecido na página: " + resto[0]);
  if (d.quebradas) erros.push(d.quebradas + " foto(s) não abrem.");
  if (d.remotas) erros.push(d.remotas + " foto(s) vêm de outro site: embuta no arquivo.");
  if (d.semAlt) erros.push(d.semAlt + " foto(s) sem alt.");
  if (d.baixos.length) avisos.push("Botões baixos para o dedo: " + d.baixos.join(" | "));
  const preco = d.texto.match(/R\$\s?\d[\d.,]*/g); if (preco) avisos.push("Preços na página, têm fonte? " + [...new Set(preco)].slice(0, 8).join(", "));
  const fala = d.texto.match(/\b(desde \d{4}|\d+ anos|24 horas|\d+ clientes|nota \d[.,]\d|melhor d[aeo])\b/gi); if (fala) avisos.push("Afirmações, têm fonte? " + [...new Set(fala)].join(", "));

  await p.screenshot({ path: path.join(pasta, "celular.png") });
  await inteira(p, 390, "pagina.png");
  await p.close();
  for (const [w, h] of [[360, 740], [768, 1024], [1280, 800]]) {
    const q = await abre(w, h, 1);
    const sobra = await q.evaluate(() => { scrollTo(9999, 0); const x = scrollX; scrollTo(0, 0); return x; });
    if (sobra > 0) erros.push(`Rola para o lado em ${w} px (${sobra} px).`);
    if (w === 1280) await inteira(q, w, "computador.png");
    await q.close();
  }
  await nav.close();
  [...new Set(erros)].forEach(e => console.log("ERRO  " + e));
  avisos.forEach(a => console.log("aviso " + a));
  console.log(`${new Set(erros).size} erros, ${avisos.length} avisos. Fotos em ${pasta}`);
  process.exit(erros.length ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(4); });
