---
layout: tool
lane: startup
url: /tools/take-rate-calculator/
title: "Take rate calculator: subscription or share | Shubham Verma"
description: "Free take rate calculator in INR. Compare a monthly subscription fee with a revenue share cut for a creator, marketplace or platform startup, with GST."
primary_query: take rate calculator
h1: "Take rate and revenue share vs subscription *calculator*"
card_title: "Take rate calculator"
cover_title: "Take rate *calculator*"
crumb: Take rate calculator
answer: "Take rate is the share of each sale you keep. This calculator compares two ways to charge sellers or creators: a fixed monthly fee, or a cut of what they sell through you. Put in your numbers to see what each earns you in a month. Your cut earns more once one seller's sales pass the break even point."
hub: startup-growth
service: pricing-and-monetisation
updated: 2026-12-12
script: /js/take-rate-calculator.js
related_tools:
  - /tools/gtm-plan-template/
related:
  - /blog/marketplace-take-rate/
faq_title: "Questions founders *ask*"
faq:
  - q: "What numbers do I need?"
    a: "Four. How many sellers or creators you have, what one of them sells through you in a month, the monthly fee you would charge, and the cut of sales you would take. A rough number is fine for each. The gateway fee and GST have starting values, and you can change them in the fine print."
  - q: "When does a cut of sales earn more than a monthly fee?"
    a: "When one seller's monthly sales are above the break even point. That point is what you keep from one monthly fee, divided by your cut. Below it, the fee pays you more. Above it, your cut pays you more, and it keeps growing as the seller grows."
  - q: "Where does the 2% gateway fee come from?"
    a: "From the public pricing pages of [Razorpay](https://razorpay.com/pricing/) and [PayU](https://payu.in/pricing/), read on 12 December 2026. Both list 2% for standard domestic payments, with GST added on the fee. Your own rate can differ by payment method and by the terms you have signed, so type in the rate on your own contract."
  - q: "How does the calculator treat GST?"
    a: "It has two tick boxes in the fine print. One says whether your prices already include 18% GST or have it added on top. The other says whether you pay the GST on the gateway fee and do not claim it back. It does not cover TDS. How GST applies to your business is a question for a chartered accountant."
  - q: "What is the mix?"
    a: "The mix charges a smaller monthly fee and a smaller cut together. The fee gives you a floor from every seller, and the cut grows with the sellers who do well. Open the mix in the calculator and set both parts yourself to see what it earns."
cover_theme: black
---
[[include:take-rate-calculator.html]]

## How it *works*

The calculator shows what you would earn in a month under each way of charging.

- **Sales through you.** Your number of sellers or creators, multiplied by one seller's monthly sales through you.
- **Gateway fee.** The fee in the fine print. If you pay the GST on it and do not claim it back, it is multiplied by 1.18. At 2% that makes 2.36%.
- **What you keep from one monthly fee.** The fee before GST, minus the gateway fee on the amount the seller is charged.
- **Monthly fee.** Your sellers, multiplied by what you keep from one fee.
- **Your cut of sales.** Your cut, as a percent of sales through you.
- **Mix.** The smaller fee, worked out the same way, plus the smaller cut of sales.
- **Gateway fee on sellers' sales.** If you pay it, it comes off all three. If the seller pays it, it does not.
- **What you keep of each sale.** What you earn, divided by sales through you.
- **Break even point.** What you keep from one monthly fee, divided by your cut. A seller who sells more than this in a month pays you more under the cut.

## Two worked *examples*

Both examples use invented round numbers. They are not any company's real prices.

**Example 1: a creator platform where the seller pays the gateway fee on sales.** 200 creators sell Rs 1,50,000 a month each, so Rs 3 crore passes through the platform. The monthly fee is Rs 2,000 plus GST. The cut is 5%. The mix is Rs 1,000 a month plus 2.5%. These are the starting values in the calculator.

| Way of charging | You earn each month | You keep of each sale |
|---|---|---|
| Monthly fee | Rs 3,88,861 | 1.30% |
| Your cut of sales | Rs 15,00,000 | 5.00% |
| Mix | Rs 9,44,430 | 3.15% |

A 5% cut earns Rs 11,11,139 more a month than a Rs 2,000 fee. The break even point is Rs 38,886 of monthly sales for each creator.

**Example 2: a marketplace that pays the gateway fee on sales itself.** 1,000 sellers sell Rs 20,000 a month each, so Rs 2 crore passes through the platform. The monthly fee is Rs 999 including GST. The cut is 8%. The mix is Rs 499 a month plus 4%. The gateway fee on sales comes to Rs 4,72,000 a month, and the platform pays it.

| Way of charging | You earn each month | You keep of each sale |
|---|---|---|
| Monthly fee | Rs 3,51,034 | 1.76% |
| Your cut of sales | Rs 11,28,000 | 5.64% |
| Mix | Rs 7,39,105 | 3.70% |

An 8% cut earns Rs 7,76,966 more a month than a Rs 999 fee. The break even point is Rs 10,288 of monthly sales for each seller.

## Starting values and *where they come from*

Only the gateway fee comes from an outside source. Every other starting value is an example or a starting choice you can change.

| Number | Starting value | Where it comes from |
|---|---|---|
| Sellers or creators | 200 | Example |
| One seller's monthly sales | Rs 1,50,000 | Example |
| Monthly fee | Rs 2,000 a seller | Example |
| Your cut of sales | 5% | Example |
| Mix | Rs 1,000 a month plus 2.5% | Example |
| Payment gateway fee | 2% | The [Razorpay pricing page](https://razorpay.com/pricing/) and the [PayU pricing page](https://payu.in/pricing/), checked on 12 December 2026 |
| GST on the gateway fee | 18%, paid and not claimed back | Razorpay's page says 18% GST applies on the fee. PayU's page says GST is extra. Untick the box if you claim it back |
| GST on your prices | 18%, added on top | A starting choice. Tick the box if your prices already include GST |
| Who pays the gateway fee on sales | The seller | A starting choice. Tick the box if you pay it |

## What it *leaves out*

- **TDS.** It is not covered.
- **Sellers who leave.** A change in how you charge can make some sellers leave. The calculator keeps the same number of sellers in all three.
- **Uneven sellers.** It treats every seller as selling the same amount. The totals do not change if your sellers are uneven, but the break even point then applies seller by seller. Your big sellers are above it and your small ones are below.
- **GST advice.** The tick boxes only show what each choice does to the numbers. How GST applies to your business is a question for a chartered accountant.

## What to do with the *result*

If your sellers are well above the break even point and you charge a flat fee, what you earn is capped. At Exly (YC W19), a creator platform, the share of creator sales it kept on the creators in the incubation vertical went from 3.1% to 20% after it began to charge them a share of their sales.

Do not change how you charge for everyone at once. Ask your best customers first, then test the new way on a few. That is the order on my [pricing](/services/pricing-and-monetisation/) page.

To find the other leaks in your startup, take the free [Startup Growth Leak Report](/tools/startup-growth-leak-report/). More are on the [free tools](/tools/) page.

[[faq]]
