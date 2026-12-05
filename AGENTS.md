# Repository Guidelines

## Project Structure

- `server.js` starts Express, serves `public/`, mounts the API routers, and serves printable invoices. `config.js` holds shop settings, GST slabs, coupon definitions, and the default port.
- `routes/` handles HTTP requests for products, orders, customers, and reports. `lib/` contains pricing, tax, inventory, Khata, invoice rendering, reporting, and JSON persistence.
- `public/index.html`, `public/js/app.js`, and `public/css/style.css` make up the browser UI. `data/db.json` is the local data store. See `docs/architecture.svg` for the order flow.

## Local Development

- `npm install` installs the dependencies declared in `package.json`.
- `npm start` runs `node server.js`. Open `http://localhost:3000` or set `PORT` to use another port. The browser assets are served directly, so there is no build step.
- `npm test` is a placeholder that exits with an error. The repository has no test framework, naming convention, or coverage threshold.

## Coding Style

Match the surrounding JavaScript. Use two-space indentation, single quotes, semicolons, and `camelCase` names such as `computeTotals`. Follow the existing CommonJS `require` and `exports` patterns. Keep HTTP handling in `routes/` and reusable business rules in `lib/`. The repository has no configured linter or formatter.

## Line Endings

AI assistants must save every new or edited text file with LF line endings. The root `.gitattributes` enforces LF on checkout, including on Windows. After edits, run `git ls-files --eol --cached --others --exclude-standard` and check the touched paths. If a text file reports `w/crlf` or `w/mixed`, convert it to LF while preserving its content and encoding, then rerun the check for `w/lf`. Run `git diff --check` before reporting completion. Leave binary files and Git configuration alone.

## Verifying Changes

Use a disposable copy of `data/db.json` for manual checks because placing orders and recording settlements rewrite the file. For pricing changes, check a cart with multiple GST slabs and a capped percentage coupon. Compare the cart preview, saved order, printable invoice, and GST reconciliation report. For inventory or Khata changes, verify the updated stock and balance after placing and cancelling an order. Keep local transaction data and credentials out of commits.

## Commits and Pull Requests

The available history contains only `Initial commit`. Use a short, descriptive subject such as `Align invoice GST with checkout totals`. In pull requests, describe the behavior change and how you verified it. Link the related issue when available, include screenshots for visible UI or invoice changes, and call out any effects on existing orders or saved data.
