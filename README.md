# ShopLedger

ShopLedger is a Node.js and Express point-of-sale app for retail and wholesale shops. It tracks sellable stock and wholesale holds, records cash and credit sales, manages Khata balances and repayments, and produces printable GST invoices. The browser UI includes order history, an inventory audit, and GST reconciliation.

## Run locally

Install Node.js and npm, then run these commands from the repository root:

```sh
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). Express serves the browser assets directly, so no frontend build is needed.

### Run multiple copies on Windows

1. In the first PowerShell window, run `npm start` from the original project folder and leave it running on port `3000`.
2. Open a second PowerShell window in the original project folder and run the commands below. They copy the project and its data to a new folder, then start the copy with `PORT` set to `3001`.

   ```powershell
   $copy = Join-Path $env:TEMP ('ShopLedger-' + [guid]::NewGuid().ToString('N'))
   robocopy . $copy /E /XD node_modules .git
   if ($LASTEXITCODE -ge 8) { throw 'Copy failed' }
   Set-Location -LiteralPath $copy -ErrorAction Stop
   npm install
   if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed' }
   $env:PORT = '3001'
   npm start
   ```

3. Open [http://localhost:3001](http://localhost:3001) for the copy. Each project folder has its own `data/db.json`. Starting two servers from the same folder would make them share that file.
4. To run another copy, repeat step 2 in a new PowerShell window and choose another free port, such as `3002`. Stop a server with **Ctrl+C** in its own window.

## Use the app

- **New Order (POS)** lets you select products, preview GST and coupons, and place an order.
- **Order History** lets you search and filter sales by date, open a printable invoice, or cancel an order and return its items to stock.
- **Customer Khata (Credit)** shows credit balances and lets you record payments.
- **Inventory & GST Audit** shows physical stock, wholesale holds, sellable stock, and invoice reconciliation.

Orders, cancellations, and settlements update `data/db.json`. Use a separate copy of the project when trying workflows that change data.

## Tests

Run the built-in Node.js test runner from the repository root:

```sh
node --test
```

The tests cover invoice totals, order dates, Khata settlements, and stock handling using in-memory data. The `npm test` script is a placeholder.

## Project layout

| Path | Purpose |
| --- | --- |
| `server.js` and `config.js` | Express entry point and shop settings |
| `routes/` | HTTP endpoints for products, orders, customers, and reports |
| `lib/` | Pricing, GST, inventory, Khata, invoices, and storage |
| `public/` | Browser UI assets |
| `data/db.json` | Local JSON data store |
| `test/` | Automated tests |

See the [architecture diagram](docs/architecture.svg) for the order flow and the [contributor guide](AGENTS.md) for repository conventions.
