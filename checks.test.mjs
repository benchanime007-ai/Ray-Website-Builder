import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { assets, makeProject, section, sectionNames, templates, uid } from './src/model.js';
import { bodyHTML, exportHTML } from './src/site.js';
import { parseBackup } from './src/storage.js';
import { getPublicFiles } from './serve.mjs';

const files = await getPublicFiles();
const read = key => readFile(files.get('/' + key).url, 'utf8');
const css = await read('site.css');
const backup = project => JSON.stringify({ format: 'ray-project-1', project });

test('The entry point, bundled assets and module imports resolve under a repository subpath', async () => {
  assert.equal(files.get('/'), files.get('/index.html'));
  const html = await read('index.html');
  const verify = ref => {
    const { pathname } = new URL(ref, 'https://example.org/ray-website-builder/');
    assert(pathname.startsWith('/ray-website-builder/'), ref);
    assert(files.has(pathname.slice('/ray-website-builder'.length)), ref);
  };
  for (const [, ref] of html.matchAll(/(?:href|src)="([^"]+)"/g)) verify(ref);
  for (const [file] of Object.values(assets)) verify('media/' + file);
  for (const [path, file] of files) {
    if (path.endsWith('.css')) {
      const source = await readFile(file.url, 'utf8');
      for (const [, ref] of source.matchAll(/url\((fonts\/[^)]+)\)/g)) verify(ref);
    } else if (path.endsWith('.js')) {
      const source = await readFile(file.url, 'utf8');
      for (const [, ref] of source.matchAll(/from ['"]([^'"]+)['"]/g)) verify(ref);
    }
  }
});

// Exercise the actual browser export code using project files as its only asset source.
for (const [template, name] of templates) {
  test(name + ' survives backup, import and standalone HTML export', async t => {
    const original = makeProject(template);
    if (template === 'blank') {
      assert.equal(original.pages[0].sections.length, 0);
      original.pages[0].sections.push(...Object.keys(sectionNames).map(key => section(key)));
    }
    const copy = parseBackup(backup(original));
    assert.notEqual(copy.id, original.id);
    assert.equal(bodyHTML(copy), bodyHTML(original));
    const globals = { fetch: globalThis.fetch, FileReader: globalThis.FileReader };
    t.after(() => Object.assign(globalThis, globals));
    globalThis.fetch = async path => {
      const file = files.get('/' + path);
      assert(file, 'Missing asset ' + path);
      return new Response(await readFile(file.url), { headers: { 'Content-Type': file.mime } });
    };
    globalThis.FileReader = class {
      async readAsDataURL(blob) {
        const bytes = Buffer.from(await blob.arrayBuffer());
        this.result = 'data:' + blob.type + ';base64,' + bytes.toString('base64');
        this.onload();
      }
    };
    const exported = await exportHTML(copy, css);
    assert.doesNotMatch(exported, /contenteditable|data-do=|src="media\/|url\(fonts\//);
    assert.match(exported, /url\(data:font\/woff/);
    for (const [, img] of exported.matchAll(/<img[^>]*?src="([^"]+)"/g)) {
      assert(img.startsWith('data:image/'));
    }
    for (const [, id] of exported.matchAll(/href="#([^"]+)"/g)) {
      assert(exported.includes('id="' + id + '"'), 'Missing link target ' + id);
    }
  });
}

test('Hidden sections are omitted and custom headings render as text', () => {
  const p = makeProject('blank');
  p.pages[0].sections.push(
    section('text', { title: 'Coffee & <tea>' }),
    section('text', { title: 'Hidden draft', hidden: true })
  );
  const html = bodyHTML(p);
  assert.match(html, /Coffee &amp; &lt;tea&gt;/);
  assert.doesNotMatch(html, /Hidden draft/);
});

test('Page links point to a second page in the exported layout', () => {
  const p = makeProject('blank');
  const page = { id: uid(), name: 'Contact', sections: [section('contact')] };
  p.pages.push(page);
  p.pages[0].sections.push(section('header'));
  const html = bodyHTML(p);
  assert(html.includes('href="#' + page.id + '"'));
  assert(html.includes('id="' + page.id + '" hidden'));
});

test('An unknown section type is rejected when a project is imported', () => {
  const p = makeProject('forma');
  p.pages[0].sections[0].type = 'unknown';
  assert.throws(() => parseBackup(backup(p)));
});
