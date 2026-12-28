# <img src="src/ray.svg" width="34" alt=""> Ray Website Builder

Build a responsive website in your browser. Start with a blank page or a template, edit the text directly, drag sections into place and export a single HTML file.

Ray uses HTML, CSS and JavaScript modules. The editor runs on a static host. All fonts and starter images are included in this repository.

## Where to start

The editable project is in [src/](src/). The top-level [index.html](index.html) is the single-file release for visitors. The two versions run independently and have the same editor features.

- To change the templates, edit [src/model.js](src/model.js).
- To work on the editor controls, start in [src/builder.js](src/builder.js).
- To change how websites look, edit [src/site.css](src/site.css).
- For a local preview of your changes, run the command below.

## Try it locally

With Node.js 22 or newer, run this command from the folder containing `package.json`.

```sh
npm start
```

Open [the local editor](http://127.0.0.1:8080/) and refresh after editing the source. Press Ctrl+C to stop the server. There are no packages to install and no build step.

If you have Python 3 instead, run `python -m http.server 8080 --bind 127.0.0.1 --directory src` in the same folder. Use a local server so your browser can load the modules, styles and export assets.

## Make your first site

1. Open **Templates**. Pick **Blank site**, **Forma Studio**, **Orbit**, **Bloom Studio** or **Ari Lane**.
2. Select **Add section** to add a header, hero, gallery, services, FAQ or another block. Drag the dotted handles to reorder sections.
3. Click text on the canvas to edit it. **Edit section** lets you set the button destination, choose images and adjust layout. **Styles** changes colors, font and button shape across pages.
4. Use **Pages** to add or rename a page. Add a header to show navigation links.
5. Switch between desktop, tablet and mobile. Use **Preview** to test the visitor experience. Replace the sample email addresses and button links before sharing.
6. Open **Export** and pick the file you need.

| Option | What it saves |
| --- | --- |
| Download website | A standalone `index.html` with the visible website content, images, styles, fonts and navigation embedded. |
| Save editable project | A `.ray.json` backup. Open it from **Settings** → **Open backup** to keep editing on another device. |

Drafts and uploaded images are stored in the current browser using IndexedDB. Each visitor has their own projects. Back up your work before clearing site data or moving between devices. A public copy of Ray does not sync anyone’s drafts to this repository. Contact buttons can open email or other links. Ray has no server for processing forms.

## Publish the builder on GitHub Pages

1. Open **Settings** → **Pages** in your repository.
2. Choose **Deploy from a branch**, select `main` and `/(root)`, then save.
3. Open the Pages link after deployment to use the packaged release. Append `src/` to that link to see the editable version.

Keep the HTML exported by individual users separate from the builder’s release file.

[GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Update the single-file release

Run `npm test`, then `npm run bundle`. Check the generated `portable/index.html` in a browser. When ready to release, copy it over the root `index.html` and commit the update. Editing files in `src/` alone leaves the current single-file release unchanged.

## Find your way around the code

| File | Responsibility |
| --- | --- |
| `src/index.html` | Entry point, editor shell and canvas |
| `src/builder.js` | Editor controls, drag handles, panels, page selection and undo history |
| `src/model.js` | Templates, palettes, section defaults, links and image references |
| `src/site.js` | Page rendering, navigation, slideshow and HTML export |
| `src/storage.js` | Browser database, project backups and uploads |
| `src/icons.js`, `src/ray.svg` | Interface icons and logo |
| `src/builder.css`, `src/edit.css` | Editor layout and canvas editing controls |
| `src/site.css` | Responsive styling shared by preview and export |
| `serve.mjs`, `checks.test.mjs`, `bundle.mjs` | Local server, automated tests and single-file release |

## Contribute

Found a bug or have an idea for a template? Read [CONTRIBUTING.md](CONTRIBUTING.md) to propose a change. Run `npm test` before sending a pull request.

## License and assets

Ray’s code and original artwork are available under the [MIT License](LICENSE). The starter interior images were generated for the sample project. The Inter, DM Sans and Cormorant Garamond font files are distributed under the SIL Open Font License. The [fonts folder](src/fonts/) includes the individual notices. Keep these notices with the fonts when redistributing them.
