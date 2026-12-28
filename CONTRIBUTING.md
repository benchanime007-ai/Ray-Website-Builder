# Contributing to Ray

If you see a problem, open an issue with the browser, screen size, steps to reproduce it, and what you expected to happen. Use sample content in screenshots. Keep real contact details, personal images and private project backups out of issues and commits.

## Send a change

1. Fork the repository, clone your fork and create a branch for one change.
2. Run `npm start` with Node.js 22 or newer. Open [the editor](http://127.0.0.1:8080/).
3. Edit the files in `src/`. Keep the single-file release at the repository root for release updates. No compilation is required.
4. Run `npm test`. Add a test if your change affects the model, backup format or exported content.
5. Push your branch to your fork and open a pull request. Describe the change, why it helps and how you tested it. For a layout change, include desktop and mobile screenshots.

[How to open a pull request from a fork](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/creating-a-pull-request-from-a-fork)

## Good first changes

- **Add a color palette.** Update `palettes` in `src/model.js`. Check the text and button contrast on every background.
- **Add a template.** Register it in `templates`, build its sections in `makeProject()` and add its thumbnail style in `src/builder.css`. Check that the template survives export and import.
- **Improve keyboard controls.** Check focus order, readable button labels and Escape behavior in menus and dialogs.

## What to check before a pull request

- [ ] Start from a blank page, edit a heading, reorder sections and try undo and redo.
- [ ] Check a narrow phone layout and a desktop layout.
- [ ] Save a project backup and reopen it. Check that existing projects still work after the change.
- [ ] Export a website, open it offline and test navigation, images and buttons.
- [ ] Keep asset URLs relative so the editor works under a GitHub Pages repository path.
- [ ] Include licensing information for any new assets you redistribute.
