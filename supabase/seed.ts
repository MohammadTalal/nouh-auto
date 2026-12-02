// Seed data for the two invented test dealers (SPEC 19). Local database only.
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import type { Database } from "../lib/db/types";
import { buildVehicleSlug } from "../lib/inventory/slug";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const secret = process.env.SUPABASE_SECRET_KEY ?? "";
const password = process.env.SEED_PASSWORD ?? "";

if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(url)) {
  throw new Error(
    `Refusing to seed: ${url || "no URL"} is not a local database`,
  );
}
if (!secret || !password) {
  throw new Error("SUPABASE_SECRET_KEY and SEED_PASSWORD must be set");
}

const db = createClient<Database>(url, secret, {
  auth: { persistSession: false, autoRefreshToken: false },
});

type Status = Database["public"]["Enums"]["vehicle_status"];
type Car = [
  year: number,
  make: string,
  model: string,
  trim: string,
  body: string,
  km: number,
  price: number,
  colour: string,
  transmission: string,
  drivetrain: string,
  fuel: string,
];

const DEALERS = [
  {
    slug: "north-star-auto",
    name: "North Star Auto",
    hostname: "dealer1.localhost",
    owner: "owner@dealer1.test",
    city: "Toronto",
    phone: "416-555-0101",
    theme: { brand: "#D9480F", radius: "md", font: "sans" },
    features: {},
    stockPrefix: "N",
  },
  {
    slug: "lakeside-motors",
    name: "Lakeside Motors",
    hostname: "dealer2.localhost",
    owner: "owner@dealer2.test",
    city: "Kingston",
    phone: "613-555-0102",
    theme: { brand: "#1D4ED8", radius: "lg", font: "sans", style: "dark" },
    features: { team: false },
    stockPrefix: "L",
  },
];

const CARS: Car[][] = [
  [
    [
      2019,
      "Honda",
      "Civic",
      "LX",
      "sedan",
      68000,
      18995,
      "Silver",
      "cvt",
      "fwd",
      "gasoline",
    ],
    [
      2018,
      "Toyota",
      "RAV4",
      "LE",
      "suv",
      92000,
      23495,
      "White",
      "automatic",
      "awd",
      "gasoline",
    ],
    [
      2020,
      "Ford",
      "F-150",
      "XLT",
      "truck",
      74000,
      36900,
      "Blue",
      "automatic",
      "4wd",
      "gasoline",
    ],
    [
      2017,
      "Mazda",
      "CX-5",
      "GS",
      "suv",
      118000,
      14995,
      "Red",
      "automatic",
      "awd",
      "gasoline",
    ],
    [
      2021,
      "Hyundai",
      "Elantra",
      "Preferred",
      "sedan",
      41000,
      20995,
      "Black",
      "cvt",
      "fwd",
      "gasoline",
    ],
    [
      2016,
      "Dodge",
      "Grand Caravan",
      "SXT",
      "minivan",
      139000,
      11995,
      "Grey",
      "automatic",
      "fwd",
      "gasoline",
    ],
    [
      2022,
      "Toyota",
      "Prius",
      "Technology",
      "hatchback",
      28000,
      31500,
      "Green",
      "cvt",
      "fwd",
      "hybrid",
    ],
    [
      2019,
      "Volkswagen",
      "Golf",
      "Comfortline",
      "hatchback",
      61000,
      19495,
      "White",
      "manual",
      "fwd",
      "gasoline",
    ],
    [
      2015,
      "Honda",
      "CR-V",
      "EX",
      "suv",
      156000,
      13500,
      "Brown",
      "cvt",
      "awd",
      "gasoline",
    ],
    [
      2023,
      "Kia",
      "Sportage",
      "LX",
      "suv",
      19000,
      32995,
      "Grey",
      "automatic",
      "awd",
      "gasoline",
    ],
  ],
  [
    [
      2020,
      "Subaru",
      "Outback",
      "Touring",
      "wagon",
      57000,
      29995,
      "Green",
      "cvt",
      "awd",
      "gasoline",
    ],
    [
      2018,
      "Chevrolet",
      "Silverado 1500",
      "LT",
      "truck",
      104000,
      31900,
      "Black",
      "automatic",
      "4wd",
      "gasoline",
    ],
    [
      2021,
      "Tesla",
      "Model 3",
      "Standard Range",
      "sedan",
      38000,
      38995,
      "White",
      "automatic",
      "rwd",
      "electric",
    ],
    [
      2017,
      "Nissan",
      "Rogue",
      "SV",
      "suv",
      121000,
      14495,
      "Silver",
      "cvt",
      "awd",
      "gasoline",
    ],
    [
      2019,
      "Ford",
      "Mustang",
      "EcoBoost",
      "coupe",
      46000,
      28500,
      "Red",
      "manual",
      "rwd",
      "gasoline",
    ],
    [
      2016,
      "Toyota",
      "Sienna",
      "LE",
      "minivan",
      148000,
      17995,
      "Blue",
      "automatic",
      "fwd",
      "gasoline",
    ],
    [
      2022,
      "Hyundai",
      "Kona",
      "Essential",
      "suv",
      24000,
      24995,
      "Orange",
      "automatic",
      "fwd",
      "gasoline",
    ],
    [
      2018,
      "Mazda",
      "MX-5",
      "GS",
      "convertible",
      33000,
      26995,
      "Grey",
      "manual",
      "rwd",
      "gasoline",
    ],
    [
      2014,
      "Honda",
      "Accord",
      "Touring",
      "sedan",
      171000,
      10995,
      "Black",
      "automatic",
      "fwd",
      "gasoline",
    ],
    [
      2023,
      "Toyota",
      "Corolla",
      "LE",
      "sedan",
      15000,
      25995,
      "White",
      "cvt",
      "fwd",
      "gasoline",
    ],
  ],
];

// index in the list decides the status: mostly available, two coming soon, one sold, one draft
const STATUSES: Status[] = [
  "available",
  "available",
  "available",
  "available",
  "available",
  "available",
  "coming_soon",
  "coming_soon",
  "sold",
  "draft",
];

const HOURS = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
  day,
  open: day === 0 ? null : "10:00",
  close: day === 0 ? null : day === 6 ? "16:00" : "18:00",
}));

const LEGAL_TEMPLATE =
  "> **TEMPLATE. Review with your own adviser before publishing. This is not legal advice.**\n\nReplace this text.";

function fail(step: string, error: { message: string } | null): void {
  if (error) throw new Error(`${step}: ${error.message}`);
}

async function createUser(email: string): Promise<string> {
  const { data, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user)
    throw new Error(`createUser ${email}: ${error?.message}`);
  return data.user.id;
}

// draws a plain colour photo with the car title on it
async function placeholder(
  title: string,
  hue: number,
  width: number,
  height: number,
) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="hsl(${hue} 45% 45%)"/>
    <text x="50%" y="50%" fill="white" font-family="sans-serif" font-size="${Math.round(width / 18)}"
      text-anchor="middle" dominant-baseline="middle">${title}</text></svg>`;
  return sharp(Buffer.from(svg)).webp({ quality: 80 }).toBuffer();
}

async function seedPhotos(
  dealerId: string,
  vehicleId: string,
  title: string,
  count: number,
) {
  for (let index = 0; index < count; index++) {
    const photoId = randomUUID();
    const base = `${dealerId}/${vehicleId}/${photoId}`;
    const hue = (title.length * 37 + index * 50) % 360;
    const label = `${title} (${index + 1})`;
    const full = await placeholder(label, hue, 1600, 1200);
    const thumb = await placeholder(label, hue, 480, 360);

    for (const [suffix, file] of [
      ["full", full],
      ["thumb", thumb],
    ] as const) {
      const { error } = await db.storage
        .from("vehicle-photos")
        .upload(`${base}-${suffix}.webp`, file, {
          contentType: "image/webp",
          cacheControl: "31536000",
        });
      fail("upload photo", error);
    }

    const { error } = await db.from("vehicle_photos").insert({
      id: photoId,
      vehicle_id: vehicleId,
      dealer_id: dealerId,
      path_full: `${base}-full.webp`,
      path_thumb: `${base}-thumb.webp`,
      width: 1600,
      height: 1200,
      bytes: full.length + thumb.length,
      sort_order: index,
      alt: label,
    });
    fail("insert photo", error);
  }
}

async function seedDealer(index: number) {
  const spec = DEALERS[index];
  const { data: dealer, error } = await db
    .from("dealers")
    .insert({
      slug: spec.slug,
      name: spec.name,
      legal_name: `${spec.name} Inc.`,
      registration_note: "Sample dealer for testing. Not a real business.",
      phone: spec.phone,
      email: `sales@${spec.slug}.test`,
      address_line: `${100 + index} Example Street`,
      city: spec.city,
      province: "ON",
      postal_code: "A1A 1A1",
      map_embed_url: `https://www.google.com/maps?q=${spec.city},ON&output=embed`,
      hero_headline: `Welcome to ${spec.name}`,
      hero_subheadline: "Quality used cars, fair prices.",
      about_blurb: `${spec.name} is a sample dealership used to test the platform.`,
      theme: spec.theme,
      hours: HOURS,
      features: spec.features,
    })
    .select("id")
    .single();
  if (error || !dealer) throw new Error(`insert dealer: ${error?.message}`);
  const dealerId = dealer.id;

  const ownerId = await createUser(spec.owner);
  fail(
    "dealer rows",
    (
      await db
        .from("dealer_private")
        .insert({ dealer_id: dealerId, lead_emails: [spec.owner] })
    ).error ??
      (
        await db.from("dealer_domains").insert({
          dealer_id: dealerId,
          hostname: spec.hostname,
          is_primary: true,
        })
      ).error ??
      (
        await db
          .from("dealer_users")
          .insert({ dealer_id: dealerId, user_id: ownerId, role: "owner" })
      ).error,
  );

  const vehicleIds: string[] = [];
  for (const [carIndex, car] of CARS[index].entries()) {
    const [
      year,
      make,
      model,
      trim,
      body,
      km,
      price,
      colour,
      transmission,
      drivetrain,
      fuel,
    ] = car;
    const status = STATUSES[carIndex];
    const stockNumber = `${spec.stockPrefix}${1001 + carIndex}`;
    const title = `${year} ${make} ${model} ${trim}`;
    const callForPrice = carIndex === 2;

    const { data: vehicle, error: vehicleError } = await db
      .from("vehicles")
      .insert({
        dealer_id: dealerId,
        status,
        slug: buildVehicleSlug({ year, make, model, trim, stockNumber }),
        stock_number: stockNumber,
        year,
        make,
        model,
        trim,
        body_type: body,
        odometer_km: km,
        exterior_color: colour,
        interior_color: "Black",
        transmission,
        drivetrain,
        fuel_type: fuel,
        doors: body === "coupe" || body === "convertible" ? 2 : 4,
        seats: body === "minivan" ? 7 : 5,
        price_cents: callForPrice ? null : price * 100,
        special_price_cents: carIndex === 1 ? (price - 1500) * 100 : null,
        call_for_price: callForPrice,
        is_featured: carIndex < 3,
        description: `Sample listing for a ${title}. Clean and ready to drive.`,
        features: ["Bluetooth", "Backup camera", "Heated seats"],
        disclosures:
          carIndex === 0
            ? "Sample disclosure: previous daily rental. One accident claim of $1,200."
            : null,
        published_at: status === "draft" ? null : new Date().toISOString(),
        sold_at: status === "sold" ? new Date().toISOString() : null,
        created_by: ownerId,
      })
      .select("id")
      .single();
    if (vehicleError || !vehicle)
      throw new Error(`insert vehicle: ${vehicleError?.message}`);
    vehicleIds.push(vehicle.id);
    await seedPhotos(dealerId, vehicle.id, title, 3 + (carIndex % 3));
  }

  fail(
    "content rows",
    (
      await db.from("reviews").insert(
        [
          "Great service and a fair price.",
          "Easy to deal with. Would buy again.",
          "The car was exactly as described.",
        ].map((body, order) => ({
          dealer_id: dealerId,
          author: `Sample Reviewer ${order + 1}`,
          rating: 5 - (order % 2),
          body,
          source_label: "Sample",
          sort_order: order,
        })),
      )
    ).error ??
      (
        await db.from("team_members").insert(
          ["Sales Manager", "Finance Manager"].map((title, order) => ({
            dealer_id: dealerId,
            name: `Sample Person ${order + 1}`,
            title,
            sort_order: order,
          })),
        )
      ).error ??
      (
        await db.from("pages").insert([
          {
            dealer_id: dealerId,
            key: "about",
            title: "About us",
            content_md: `${spec.name} is a sample dealership.`,
          },
          {
            dealer_id: dealerId,
            key: "privacy",
            title: "Privacy policy",
            content_md: LEGAL_TEMPLATE,
          },
          {
            dealer_id: dealerId,
            key: "terms",
            title: "Terms of use",
            content_md: LEGAL_TEMPLATE,
          },
        ])
      ).error ??
      (
        await db.from("leads").insert([
          {
            dealer_id: dealerId,
            type: "contact",
            name: "Sample Shopper",
            email: "shopper@example.test",
            message: "What are your hours on Saturday?",
            consent: true,
          },
          {
            dealer_id: dealerId,
            type: "vehicle_inquiry",
            vehicle_id: vehicleIds[0],
            name: "Another Shopper",
            phone: "416-555-0199",
            message: "Is this car still available?",
            consent: true,
          },
        ])
      ).error,
  );

  console.log(`Seeded ${spec.name}: ${vehicleIds.length} cars`);
}

async function main() {
  for (let index = 0; index < DEALERS.length; index++) await seedDealer(index);

  const adminId = await createUser("admin@platform.test");
  fail(
    "platform admin",
    (await db.from("platform_admins").insert({ user_id: adminId })).error,
  );
  console.log("Seed finished");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
