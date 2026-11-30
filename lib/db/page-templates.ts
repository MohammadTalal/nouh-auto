// Starting text for a new dealer's pages (SPEC 17). These are templates, not
// legal advice: the dealer must review them before the site goes live.
const NOTICE =
  "> **TEMPLATE. Review this page with your own adviser before you publish it. It is not legal advice.**";

export const PAGE_TEMPLATES = [
  {
    key: "about",
    title: "About us",
    content_md: "",
  },
  {
    key: "privacy",
    title: "Privacy policy",
    content_md: `${NOTICE}

## What we collect

When you send a form on this website we collect your name, your email or phone number, your message, and any details you give about a car you want to trade in.

## Why we collect it

We use it only to answer your request, for example to reply to a question, book a test drive or value your trade-in.

## Who we share it with

We do not sell your information. We share it only with the service providers that run this website and deliver our email, and only so they can provide that service.

## How long we keep it

We keep your request for as long as we need it to help you, then delete it.

## Your choices

You can ask us what we hold about you, ask us to correct it, or ask us to delete it. Contact us using the details on our Contact page.

## Changes

We may update this page. The date of the last change is: [add date].`,
  },
  {
    key: "terms",
    title: "Terms of use",
    content_md: `${NOTICE}

## Vehicle information

We work to keep every listing correct, but mistakes can happen. Prices, features and availability can change without notice. Please confirm the details with us before you buy.

## Prices

Advertised prices include all fees we charge. Only HST and licensing are extra.

## Payment estimates

The payment calculator gives estimates only. It is not an offer of credit. Ask us for exact terms.

## Using this website

Please do not misuse this website or send false information through its forms.

## Contact

Questions about these terms? Reach us through our Contact page.`,
  },
] as const;
