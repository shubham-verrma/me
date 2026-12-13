---
layout: tool
url: /tools/lead-register-template/
title: "Lead tracker template for manufacturers | Shubham Verma"
description: "Free lead tracker template for manufacturers: 11 columns, five statuses and a 10 minute daily routine. Download the CSV or copy the Google Sheet."
primary_query: lead tracker template
h1: "Free lead register template for manufacturers (Google *Sheet*)"
crumb: Lead register template
answer: "This lead tracker template is one sheet with 11 columns: date, source, company, product, quantity, city, owner, next action, next action date, status and lost reason. Download it as a CSV, or make a copy of the Google Sheet. It takes about 10 minutes a day to run, and it is free."
hub: sales-systems
service: sales-system-setup
updated: 2026-12-09
script: /js/lead-register-template.js
related_tools:
  - /tools/follow-up-leak-calculator/
related:
  - /blog/crm-vs-spreadsheet-for-indiamart-leads/
  - /blog/how-many-times-to-follow-up-a-lead/
faq_title: "Questions owners *ask*"
faq:
  - q: "Is a spreadsheet enough, or do I need a CRM?"
    a: "A sheet is enough at the start. Put every enquiry, from IndiaMART and everywhere else, into one lead register. For a polymer compounder in Haryana, a lead register with regular follow up was the core fix. Add a CRM only when your volume is more than a sheet can handle."
  - q: "Can I use this as an IndiaMART lead tracker?"
    a: "Yes. Add each IndiaMART enquiry as a row on the day it arrives, with IndiaMART in the source column. Do the same for website, WhatsApp, phone and trade fair enquiries. One list for every source is the point. After a month the source column shows where your orders really come from."
  - q: "Who should fill the lead register?"
    a: "The person who first receives the enquiry adds the row, on the same day. The owner named on the row keeps it up to date after that. One person, usually the business owner or the sales head, reads the whole sheet once a week. If nobody is named, nobody follows up."
  - q: "How do I open the CSV in Google Sheets or Excel?"
    a: "For Google Sheets you do not need the CSV: use the make a copy button above. In Excel, open the downloaded file directly. The first row of the CSV holds the 11 column names and the second row is an example. Delete the example row before you add your own enquiries."
  - q: "What should I look at each week?"
    a: "Four things. How many new enquiries came in, by source. How many open rows have a next action date that has passed. How many were won and lost. And the lost reasons, counted. If one reason keeps coming up, such as price or no reply, that is the thing to fix next."
cover_theme: black
---
[[include:lead-register-template.html]]

## How to run it daily in *10 minutes*

The register only works if someone opens it every working day. This is the routine.

1. **Add every new enquiry the day it arrives.** From IndiaMART, the website, WhatsApp, calls and visits. One row each, with an owner and a next action date.
2. **Sort by next action date.** Every open row dated today or earlier is the day's call list. In the Google Sheet, overdue rows turn orange.
3. **Do the action, then write the next one.** After each call or quotation, change the status and set a new next action and date. No open row is left without a date.
4. **Close what is finished.** Mark the row won or lost. A lost row gets a lost reason.

Adding rows and planning the day takes about 10 minutes. The calls take their own time.

## The five *statuses*

| Status | What it means |
|---|---|
| New | The enquiry is in the register and nobody has replied yet. |
| Contacted | You have spoken to the buyer or sent a real reply. |
| Quoted | A quotation has gone out. |
| Won | The order is confirmed. |
| Lost | The buyer said no, or went quiet after your last planned follow up. |

Keep the lost reasons to a short fixed list: price, no reply, bought elsewhere, not a fit, timing. A fixed list can be counted. Free text cannot.

## When a sheet *stops being enough*

A sheet works while one or two people handle the enquiries. It starts to strain when several people edit it at once, or when nobody can keep up with the follow ups by hand.

That is the point to look at a CRM or the WhatsApp API, and not before. I set up the register, the response time rule and the follow up plan as part of [sales system setup](/services/sales-system-setup/). To see what slow replies cost you, use the [follow up leak calculator](/tools/follow-up-leak-calculator/). More are on the [free tools](/tools/) page.

[[faq]]
