# AI Model Strengths — interactive chart

A moving, zoomable, rotatable 2D/3D radar and cost chart of 37 AI models on 13 independent tests, with glow, colour fringing (chromatic aberration) and other shader effects. Runs in any modern browser; nothing to install.

![Radar view comparing three models across 13 tests](images/radar.jpg)

| 3D | Cost | Shapes |
|---|---|---|
| ![Models stacked as 3D layers](images/3d.jpg) | ![Average score against cost per task](images/cost.jpg) | ![One shape for each model](images/shapes.jpg) |

## Open it

**In your browser, nothing to download: <https://quest79.github.io/AAPie/>** (the Update data button is only in the downloaded copy).

Or download the repo (green **Code** button, then Download ZIP) and unzip it.

Double-click **`Open AI Model Chart.bat`** (or open `index.html` directly). If Node.js is installed and `data.js` is older than 6 hours, it automatically fetches the latest benchmarks and new frontier models from Artificial Analysis and Vals AI before opening your browser (and falls back cleanly if offline).

## Auto-update models

- **Update data button**: in the side panel. It saves new scores to `data.js` and lists what changed and what the sources have not published. It needs the chart opened with `Open AI Model Chart.bat` (which runs `server.js`, reachable from this PC only).
- **Automatic on open**: `Open AI Model Chart.bat` refreshes `data.js` when older than 6 hours.
- **Force refresh now**: Double-click **`Update models.bat`** (or run `node update-models.js`).
- **Daily background refresh (Windows)**: `node update-models.js --schedule` installs a daily 09:00 Windows Task Scheduler job (`--unschedule` removes it).
- **Flags**: `--dry-run`, `--existing-only`, `--min-ii=35`, `--max-age=6`.

## Change what it shows

Double-click **`Edit chart data.bat`**. It opens `data.js` in Notepad. Save, then press **F5** in the chart window.

Everything the chart shows lives in `data.js`:

| Part | What it is |
|---|---|
| `title`, `subtitle` | Text at the top of the side panel |
| `tests` | The 13 spokes: display name, test name, number format, how it is scaled |
| `groups` | The labelled bands around the radar; also sets the spoke order |
| `makers` | Headings in the model list |
| `presets` | The Quick picks menu (`'LEADERS'` = every model that tops at least one test, `'ALL'`, or a list of model keys) |
| `startWith` | Models ticked the first time the app opens |
| `models` | One entry per model: `key`, `name`, `color`, `shape`, `level`, `scores` (13 numbers), optional `levels` (lower settings), `cost`, `minutes` |
| `sources` | Links listed under "Sources" |
| `look` | Starting values for the effects (0 = off) |

- Write `_` for a missing score.
- Percent scores are written without `%` (67.9 means 67.9%).
- `color` takes any CSS colour, for example `'#d37b0d'`.
- Shapes: circle ring ringsq pent rect ringtri ringhex ringpent tri tridown plus hex dia ringtridown ringstar dash target star x ringdia.

The app remembers your ticked models, view and effect settings in the browser. **Reset look** in the Settings panel (press E) goes back to the `look` values in `data.js`.

## Overlap

Settings (E) → Overlap picks how the radar looks where two or more models cover the same spot (2D radar only):

- **Standard**: plain see-through colours (the default)
- **End portal**: layers of drifting specks
- **Light burst**, **Stacked boxes**, **Leaf window**, **Rippled**, **Rippled panes**: kinds of glass. The more models overlap, the finer the pattern and the deeper the colour.

## Fonts

Settings (E) lists every font on this computer and Google Fonts' Display category, each shown in itself. `update-fonts.js` rewrites the lists whenever the server starts (or run `node update-fonts.js`): your installed fonts go in `fonts.js`, which stays on your computer, and Google's in `gfonts.js`. Without `fonts.js` the list offers common system fonts instead. Google fonts are downloaded when shown or picked, so they need a connection.

## Controls

| Input | Does |
|---|---|
| Drag | Move the chart (2D) or orbit (3D) |
| Right-drag / Shift+drag | Pan in 3D mode |
| Scroll / pinch | Zoom toward the pointer |
| Double-click | Zoom in (2D) or reset orbit (3D) |
| Click a test name | Rank every model on that test |
| Click a point or shape | Highlight that model (on Shapes: open it alone on the radar) |
| `1` `2` `3` `4` | Radar · Shapes · Cost · Table |
| `V` | Toggle 2D / 3D mode (Radar & Cost) |
| `R` | Reset the view |
| `N` | Numbers on or off |
| `E` | Settings panel |
| `M` | Show or hide the model list |
| `H` | Hide everything but the chart |
| `F` | Full screen |
| Arrows, `+` `−` | Move and zoom |
| `Esc` | Close panels |
| `?` | Keys and controls |

## Files

- `index.html`: page layout
- `server.js`, `update.js`: local server and the Update data button
- `style.css`: panel and button styles
- `data.js`: all the content (the file to edit)
- `state.js`, `gl.js`, `overlap.js`, `gl3d.js`, `draw.js`, `ui.js`, `app.js`: state/validation, WebGL2 shaders, overlap effects, 3D renderer, 2D drawing, UI/controls, and render loop
- `update-models.js`, `update-fonts.js`: fetch scores and build the font lists
