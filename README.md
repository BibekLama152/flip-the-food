# Flip the Food

A menu you flip through like a book. This is a demo project for the book-like menu concept, not built for a specific shop. The momo items, prices and photos are placeholders to show the concept and can be swapped for any restaurant menu.

Open `index.html` in a browser, or serve the folder with any static server. Drag left or right to turn pages. On a phone it becomes one full-width page at a time; on a computer it opens as a two-page spread.

## What it does

- Contents page that doubles as the menu, with prices and page numbers
- One dish per page, with badges, calories and an Add to order button
- Tap a photo for a "What's inside" popup with ingredients and allergens
- Order list written like a server's note, with subtotal, HST and total
- Copy order button that copies the order as plain text
- Water page with a Cold / Hot choice that changes the photo

Prices are placeholder concept prices in Canadian dollars.

## Code structure

The code is split into drawers so each file has one job:

- `index.html` — the shell: head, preloads and the empty book frame
- `assets/css/base.css` — theme colours, backdrop, shared basics
- `assets/css/desktop.css` — computer two-page spread, pages, drawers, popup
- `assets/css/mobile.css` — phone layout, loaded last so it overrides desktop
- `assets/js/menu-data.js` — menu data, page order, shared state
- `assets/js/pages.js` — builders that turn the data into page HTML
- `assets/js/book.js` — rendering, the page-flip engine and drag gestures
- `assets/js/controls.js` — order list, drawers, popup, Cold/Hot choice
- `assets/js/app.js` — button wiring and the first render
- `assets/images/` — food photos

Every file starts with a comment explaining what belongs in it, so a beginner can follow the code. To change a dish or a price, edit `assets/js/menu-data.js` only.

## QA case study

Testing approach, test cases and defects found and resolved are documented in [Flip the Food — QA Case Study](docs/Flip-the-Food-QA-Case-Study.docx).

## Built with

Plain HTML, CSS and JavaScript. No framework, no build step.
