---
layout: tool
url: /tools/whatsapp-api-cost-calculator/
title: "WhatsApp Business API cost in India | Shubham Verma"
description: "WhatsApp Business API cost in India, worked out in INR from your own message volumes. Vendor neutral: Meta's charges, your provider's markup and GST."
primary_query: whatsapp business api cost india
h1: "WhatsApp Business API cost calculator (INR, vendor *neutral*)"
crumb: WhatsApp API cost calculator
answer: "WhatsApp Business API cost in India depends on how many messages of each type you send. Put in your marketing, utility, authentication and service messages for a month. This calculator adds Meta's charge for each type, your provider's markup and 18% GST. It sells no plan, and nothing you type is stored."
hub: sales-systems
service: sales-system-setup
updated: 2026-12-09
script: /js/whatsapp-api-cost-calculator.js
related_tools:
  - /tools/follow-up-leak-calculator/
related:
  - /blog/whatsapp-business-app-vs-api/
  - /blog/whatsapp-business-account-banned/
faq_title: "Questions owners *ask*"
faq:
  - q: "What is the WhatsApp API price per message in India?"
    a: "Meta charges for each delivered message, and the rate depends on the type: marketing, utility, authentication or service. Marketing costs the most. The rates this calculator uses for messages to India are in the table on this page, with the date they apply from. Your provider may add a markup, and GST is extra."
  - q: "Are any WhatsApp API messages free?"
    a: "Yes. [Meta's pricing page](https://developers.facebook.com/docs/whatsapp/pricing) says every business phone number gets 1,000 free service messages a month, and that it charges from the 1,001st. It also lists all messages inside a free entry point window as free, and says that window may stay open for up to 7 days."
  - q: "What is the difference between marketing, utility, authentication and service messages?"
    a: "A marketing message promotes something: an offer, a launch, a reminder to buy. A utility message is about something the customer already did, such as an order update or an invoice. An authentication message carries a one time password. A service message is your reply to a customer who wrote to you first."
  - q: "Why is my provider's bill higher than this number?"
    a: "Most providers charge more than Meta's message charges. Some add a markup on every message. Many charge a monthly platform fee, and a few charge for setup. This calculator covers the message charges, the markup and GST. Ask your provider for a bill that shows Meta's charges and their own fees on separate lines."
  - q: "How often do WhatsApp API rates change?"
    a: "[Meta says](https://developers.facebook.com/docs/whatsapp/pricing) it may update pricing only on the first day of a quarter: 1 January, 1 April, 1 July and 1 October. The same page says there is no change to rates for messages to India in INR on 1 January 2027. This page shows the date its rates apply from."
cover_theme: black
---
[[include:whatsapp-api-cost-calculator.html]]

## How it *works*

The calculator prices each type of message, then adds what sits on top.

- **Marketing, utility and authentication.** Messages per month multiplied by the rate for that type.
- **Service.** The first 1,000 service messages a month are free for each business phone number. Only the messages after that are multiplied by the service rate.
- **Meta charges.** The four lines added together.
- **Provider markup.** Meta charges multiplied by the markup percent you type. It starts at 0.
- **GST.** 18% on Meta charges plus markup, if the box is ticked.
- **Average for each message.** The monthly total divided by all your messages, free ones included.

The yearly number is the monthly number multiplied by 12. The sums assume one phone number and messages sent to people in India.

## What the calculator *leaves out*

- **Your provider's monthly fee.** A platform or subscription fee is separate from message charges. Add it yourself.
- **Setup and one time charges.** Ask for these in writing before you sign.
- **Messages inside a free entry point window.** Meta lists these as free, so leave them out of your counts.
- **Messages to other countries.** Rates differ by the country of the person you message.

At GAPS I run webinar and member outreach on WhatsApp through AiSensy, a provider of the API. That is where I learned to read these bills. It is not a recommendation. This page compares no providers.

## What to do with the *result*

Compare the yearly number with what those messages bring in. If you send a few hundred messages a month and reply by hand, the free WhatsApp Business app may be enough. The API earns its cost when volume, several team members or automatic follow ups need it.

I set that up as part of [sales system setup](/services/sales-system-setup/), after the lead list is in order. Start with the free [lead register template](/tools/lead-register-template/). More calculators are on the [free tools](/tools/) page.

[[faq]]
