// Optional portable release. The editable source and GitHub Pages entry stay unchanged.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { getPublicFiles } from './serve.mjs';
import { Script } from 'node:vm';

const files = await getPublicFiles();
const text = key => readFile(files.get('/' + key).url, 'utf8');
const encoded = {};
const notices = [await readFile(new URL('LICENSE', import.meta.url), 'utf8')];
const strings = {};

for (const [name, file] of files) {
  const key = name.slice(1);
  if (key.endsWith('-LICENSE.txt')) {
    strings[key] = await text(key);
    notices.push(strings[key]);
  } else if (file.mime.startsWith('font/') || file.mime.startsWith('image/')) {
    const bytes = await readFile(file.url);
    encoded[key] = 'data:' + file.mime + ';base64,' + bytes.toString('base64');
  }
}

const embedFonts = css => css.replace(/url\((fonts\/[^)]+)\)/g, (_, key) => 'url(' + encoded[key] + ')');
const css = embedFonts(await text('builder.css'));
strings['site.css'] = embedFonts(await text('site.css'));
strings['edit.css'] = await text('edit.css');

const modules = [];
for (const name of ['icons.js', 'model.js', 'storage.js', 'site.js', 'builder.js']) {
  // These modules use named exports and one-line imports. Keep their source readable.
  let code = (await text(name)).replace(/^import .*;\s*$/gm, '').replace(/^export /gm, '');
  if (name === 'icons.js') code += '\nconst ic = icon;\n';
  if (name === 'model.js') {
    code = code.replace("'media/'+assets[key][0]", "portableMedia['media/'+assets[key][0]]");
  }
  if (name === 'builder.js') {
    code = code.replace('src="ray.svg"', 'src="' + encoded['ray.svg'] + '"');
    code = code.replace('cacheVisuals();', '');
  }
  modules.push('// ' + name + '\n' + code);
}

const script = [
  '"use strict";',
  'const portableMedia = ' + JSON.stringify(encoded) + ';',
  'const portableText = ' + JSON.stringify(strings) + ';',
  'async function fetch(path) {',
  '  if (Object.hasOwn(portableText, path)) return new Response(portableText[path]);',
  '  throw new Error("Unknown bundled file " + path);',
  '}',
  ...modules
].join('\n\n').replace(/<\/script/gi, '<\\/script');

new Script(script);
const page = (await text('index.html'))
  .replace(/<link rel="preload"[^>]*>\s*/g, '')
  .replace('href="./ray.svg"', 'href="' + encoded['ray.svg'] + '"')
  .replace('<link rel="stylesheet" href="./builder.css">', () => '<style>\n' + css + '\n</style>')
  .replace('<script type="module" src="./builder.js"></script>', () =>
    '<script type="module">\n' + script + '\n</script>')
  .replace('</html>', () => '<!--\n' + notices.join('\n').replaceAll('-->', '-- >') + '\n-->\n</html>');

const destination = new URL('./portable/', import.meta.url);
await mkdir(destination, { recursive: true });
await writeFile(new URL('index.html', destination), page);
console.log('Created portable/index.html');
