# Classic theme: what nouhauto.ca looks like

Studied on 2026-12-02 from the live site, desktop (1440 px wide) and phone
(Pixel 7), with the browser's computed styles. Pages: home, inventory, a car
page, sold, contact, book a test drive, trade-in, payment calculator. The
`docs/design/nouhauto/` screenshots folder did not exist, so the screenshots
were taken fresh (kept outside the repo).

Values marked "about" were read from screenshots, not from the styles.

## 1. Colours

| Role                   | Hex                        | Where                                                                                                     |
| ---------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------- |
| Gold (brand)           | `#CDAB54`                  | active menu item, "Contact us" tab, buttons, headings' second word, card prices, footer heading underline |
| Black                  | `#000000`                  | header band (logo and contact blocks)                                                                     |
| Menu bar               | `#444444`                  | the bar with the menu                                                                                     |
| Top strip              | about `#8E8E8C`            | thin strip above the header, black text                                                                   |
| Page background        | `#51514F`                  | body, inventory, forms                                                                                    |
| Dark section A         | `#3F3F3F`                  | featured vehicles                                                                                         |
| Dark section B         | `#2C2C2C`                  | search band under the hero                                                                                |
| Dark section C         | `#444444`                  | customer reviews; inventory cards                                                                         |
| Footer                 | `#2D2D2C`                  | footer and its bottom line                                                                                |
| Text on light          | `#333333`                  | body text on white panels                                                                                 |
| Text on dark           | `#FFFFFF`; muted `#C8C8C8` | most text                                                                                                 |
| Price (inventory list) | `#5BCB09`                  | green prices                                                                                              |
| Tag                    | `#CE242B`                  | "CERTIFIED" badge                                                                                         |
| Stars                  | `#F5B800`                  | review stars                                                                                              |
| Light panel            | `#FFFFFF`                  | car page price box, review cards, white selects                                                           |
| Borders                | `#DDDDDD`                  | inputs, filter buttons                                                                                    |

## 2. Fonts and sizes

- **Titillium Web** (free Google font) for everything: weights 300, 400, 600, 700.
  The filters and selects use **Montserrat** 500 (also free).
- Body: 16 px, weight 500, line height about 1.43.
- Hero title: 45 px, weight 600, capitals. Hero subtitle: 36 px, weight 400.
- Section headings: 30 px, weight 300, capitals, **second word in gold**
  ("SEARCH BY **BODYSTYLE**", "FEATURED **VEHICLES**", "CUSTOMER **REVIEWS**").
- Page titles (inventory, contact): 36 px, weight 500, white, normal case.
- Car page title: 35 px, weight 700. Inventory card title: 26 px, weight 500.
- Menu: 14 px, weight 600, capitals. Header contact labels: 25 px, weight 700, gold.
- Footer headings: 18 px, weight 600, capitals, wide letter spacing, gold short underline.

## 3. Spacing, corners, shadows

- Content width about 1150 to 1290 px, centred. Sections about 60 to 80 px tall
  padding on desktop, about 40 px on the phone.
- Corners: buttons 3 px (search) and 10 px ("Details"); inputs and selects 3 to
  4 px; featured car cards about 12 px; filter boxes 4 px; form fields square (0).
- Shadows: almost none. Only the car page's white price box has a soft shadow.

## 4. Header and menu

1. **Top strip** (grey): one centred line, "QUALITY CARS, HONEST DEALS, TRUSTED
   SERVICE.", 14 px capitals.
2. **Black band**: logo on the left; three contact blocks on the right, each an
   icon and a gold label (Phone, Email, Address) over the value in white.
3. **Menu bar** (`#444444`): items centred, capitals; the current page in gold;
   three items open a **dropdown** (View inventory, Financing, Dealership); the
   last item, "CONTACT US", is a **gold slanted tab**. A thin gold line runs
   under the left part of the bar.
4. Phone: the black band shows the logo only; under it a bar of four icon
   buttons (call, payments, map, menu).
5. A small **floating dock** on the left edge (call, map, Instagram) on every page.

## 5. Home page, in order

1. **Hero**: full-width background video (a gold car), dark tint; centred
   capital title, subtitle, a short paragraph, two gold buttons ("Browse used
   vehicles", "Contact Nouh Auto").
2. **Search band** (`#2C2C2C`): three white selects (year, make, model) and a
   gold "SEARCH" button; "Clear search" link under it.
3. **Search by body style** (page background): five gold line drawings of car
   shapes with labels (Sedan, Coupe, SUV, Minivan/Van, Truck/Commercial).
4. **Featured vehicles** (`#3F3F3F`): heading, a short paragraph, then a
   **carousel** with arrows and dots: dark rounded cards (photo, name, year in
   a pill, four specs with icons, gold price with "+ Sales Taxes", gold "Details").
5. **Welcome to Nouh Auto Inc**: full-width car photo with a see-through dark
   panel on the left holding the text and a gold "Read more".
6. **Customer reviews** (`#444444`): a **carousel** of white cards, each with a
   Google logo, stars, the name in gold and the text; dots under it.
7. **Address strip** ("We are located at …") on the map (the map loads lazily).
8. **Footer**.

## 6. Footer

Four columns: Important links, Quick links, **Sales hours** (a two-column
table), Our contacts. Gold short underline under each heading. A centred row
of badges (OMVIC, UCDA, CARFAX). Bottom line: "© 2026 Nouh Auto Inc. All
rights reserved. Privacy Policy | Terms & Conditions | Site Map | Powered by …".
Phone: the columns stack.

## 7. Inventory page

- Title, an SEO paragraph, then a search box, "Sort by" and a **list/grid
  switch**.
- **Ten dropdown filters in two rows** above the list (vehicle type, price,
  year, make, model, odometer, colour, body type, transmission, fuel type).
- Default **list view**: each car is a wide row (`#444444`): photo on the left
  with a photo count; on the right the title (26 px, gold), a red "CERTIFIED"
  tag, VIN and stock number, a spec table (engine, transmission, drivetrain,
  colours, odometer, fuel economy), the price on the right (green), a special
  price shown as the old price struck out, the new price and the discount, a
  CARFAX logo; three small gold buttons at the bottom right ("View details",
  "Book a test drive", "Apply for financing").

## 8. Car page

- **Gallery**: one large photo on the left, four smaller on the right (2 by 2).
- Left column: title (35 px, 700), a tag, VIN and stock, CARFAX badge; "About
  this vehicle": **spec tiles** in a 4-wide grid (icon, label, value: odometer,
  body style, engine, colours, transmission, drivetrain, doors, fuel, condition,
  fuel economy); the description; **four accordions** (Standard, Technical
  specifications, Vehicle options, Custom features); an italic disclaimer.
- Right column: a **white price box** with a soft shadow: price (bold),
  "+ HST and Licensing", "Estimate your payments" link, a gold "Request
  information" button and three outlined ones ("Book a test drive", "Apply for
  financing", "Print window sticker").

## 9. Forms (contact, test drive, trade-in, calculator)

- On the page background. Numbered steps ("1. Vehicle info", "2. Contact
  info", "3. Appointment date & time") with a thin light line under each.
- Text fields: see-through with a light 1 px border, square corners. Selects:
  white. Two fields per row on desktop.
- A consent checkbox under the message, then a gold "SEND" button.

## 10. On the site but not in our SPEC

Our build covers the rest. These would need new work, and need your choice:

1. **Dropdown menus** in the menu bar (we have a flat menu).
2. **Header contact blocks** (Phone, Email, Address with gold labels in the black band).
3. **Slanted gold "Contact us" tab** in the menu.
4. **Floating dock** of call, map and Instagram buttons on the left edge.
5. **Two-tone section headings** (second word in the brand colour).
6. **Search band** under the hero as its own section (we have the search inside the hero).
7. **Body-style line drawings** (we show body styles as tiles).
8. **Carousels** with arrows and dots for featured cars and reviews (we have
   grids, and a moving strip with Lively motion).
9. **Inventory list view** with a spec table and three buttons per car, and a
   **list/grid switch**.
10. **Ten top filters as dropdowns** in two rows (we have a side filter panel).
11. **Car page spec tiles** with icons, **accordions**, and the **white price box**
    with outlined buttons.
12. **Print window sticker** (SPEC §21 says window stickers are out of scope).
13. **Apply for financing** form (SPEC §21: credit applications are out of scope;
    v1 links to the dealer's financing page).
14. **Google logo on each review card** (needs Google's own logo rules; we show
    a "Google" label).
15. **Badges row** in the footer (we have this already: footer badges).

## 11. Not copied

No code, CSS, scripts, icons or images from the old site's theme or its
provider, and no "Powered by ZopDealer". The body-style drawings and icons
would be our own (lucide or new drawings). The logo, photos and text are Nouh
Auto's and go in his dealer settings and content, not in code.

## 12. Proposed build (after approval)

- A **Classic** look preset: Titillium Web, gold `#CDAB54` brand, black header,
  `#444444` menu bar, `#51514F` page, dark sections in turns, square-ish
  corners, footer `#2D2D2C`, four-column footer with hours and badges,
  address strip on the map.
- Items 1 to 11 from section 10 as theme options (off by default for other
  presets), so the preset stays only stored values.
- Items 12 and 13 stay out (SPEC §21). Item 14 stays our "Google" label.
- Nouh Auto switched to Classic by default; switching back restores the default.
