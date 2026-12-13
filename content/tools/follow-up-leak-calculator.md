---
layout: tool
url: /tools/follow-up-leak-calculator/
title: "Lead follow up calculator: lost revenue | Shubham Verma"
description: "Free lead follow up calculator. See the orders and revenue you lose each month and each year when enquiries wait more than an hour for a reply. In INR."
primary_query: lead follow up calculator
h1: "How much revenue slow follow up is *costing you*"
crumb: Follow up leak calculator
answer: "This lead follow up calculator shows the orders and revenue you lose when enquiries wait for a reply. Put in your enquiries per month, the share contacted within 1 hour, your close rate when you reply fast and when you reply late, and your average order value. Nothing you type is stored."
hub: sales-systems
service: sales-system-setup
updated: 2026-12-09
script: /js/follow-up-leak-calculator.js
related_tools:
  - /tools/lead-register-template/
related:
  - /blog/how-fast-to-respond-to-indiamart-enquiry/
  - /blog/how-many-times-to-follow-up-a-lead/
faq_title: "Questions owners *ask*"
faq:
  - q: "How quickly should I respond to an IndiaMART enquiry?"
    a: "As fast as your team can manage every single time. IndiaMART says a [BuyLead](https://help.indiamart.com/knowledge-base/buy-lead) is shared with the suppliers dealing in that product, so the buyer may hear from other sellers too. Set one rule you can keep, such as a call within one working hour, and measure how often you meet it."
  - q: "What is lead response time?"
    a: "Lead response time is the gap between a buyer sending an enquiry and your first real reply. A real reply is a call, or a message that answers the buyer's question. An automatic thank you does not count. Note it for each enquiry in your lead register, then look at the share answered within one hour."
  - q: "How do I find my close rate for fast and late replies?"
    a: "Take last month's enquiries from your lead register. Mark each one as replied to within one hour, or later. Count the orders in each group and divide by the enquiries in that group. If you do not record reply times yet, start today and come back with one month of your own data."
  - q: "Does replying faster always bring more orders?"
    a: "No, and this calculator does not assume it. It uses the two close rates you type in. If your late close rate is the same as your fast one, the result is zero. Speed tends to matter most when a buyer is comparing several suppliers, and less when you are the only one who can supply."
  - q: "What should I fix first if the number is big?"
    a: "Start with one lead register and one owner for every enquiry. Then set a response time rule and a follow up plan for each channel. A CRM or the WhatsApp API comes later, only when your volume needs it. That is the order I follow when I set up a sales system for an SME."
cover_theme: black
---
[[include:follow-up-leak-calculator.html]]

## How it *works*

The calculator compares what you close now with what you would close if every enquiry got a reply within 1 hour.

- **Late enquiries.** Enquiries per month multiplied by (100 minus the percent contacted within 1 hour), divided by 100.
- **Orders you get now.** Fast enquiries multiplied by your fast close rate, plus late enquiries multiplied by your late close rate.
- **Orders if every reply was fast.** All enquiries multiplied by your fast close rate.
- **Orders lost each month.** Late enquiries multiplied by the gap between the two close rates. If the late rate is the same or higher, the answer is zero.
- **Revenue lost.** Orders lost multiplied by your average order value. The yearly number is the monthly number multiplied by 12.

The result is only as good as your two close rates. It leaves out repeat orders, and it treats every enquiry as equal. Use an average of your last three months.

## Starting values and *where they come from*

Every starting value in the calculator is an example, not a benchmark. I have not found a public figure for Indian manufacturers that I can link to a primary study, so none is quoted here.

| Number | Starting value | Where it comes from |
|---|---|---|
| New enquiries per month | 100 | Example |
| Contacted within 1 hour | 30% | Example |
| Close rate when contacted within 1 hour | 20% | Example |
| Close rate when contacted later | 10% | Example |
| Average order value | Rs 50,000 | Example |

What I can vouch for is my own work. At Aspora, where I was a growth and PLG intern, we split lapsed users into groups and called users in each. 10 to 15% of lapsed users came back every month. In my own test with manufacturers, my WhatsApp and email tool followed up all 100 leads, and then I called every one.

## What to do with the *result*

If the yearly number is large, the fix is rarely a new tool. It is one list, one owner for each enquiry and a rule for how fast you reply.

Start with the free [lead register template](/tools/lead-register-template/) and note the reply time on every row. I set up the full routine as part of [sales system setup](/services/sales-system-setup/). More calculators are on the [free tools](/tools/) page.

[[faq]]
