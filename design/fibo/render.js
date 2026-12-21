const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const jobs = process.argv.slice(2); // "name:query"
  for (const j of jobs) {
    const [name, query] = j.split('|');
    const size = +(new URLSearchParams(query).get('size') || 1024);
    const p = await b.newPage({ viewport: { width: size, height: size } });
    const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await p.goto(`http://127.0.0.1:8870/scene.html?${query}`);
    await p.waitForFunction(() => window.__done, null, { timeout: 120000 }).catch(e => errs.push('timeout'));
    await p.locator('canvas').screenshot({ path: name + '.png', omitBackground: true });
    console.log(name, errs.join(' | ') || 'ok');
    await p.close();
  }
  await b.close();
})();
