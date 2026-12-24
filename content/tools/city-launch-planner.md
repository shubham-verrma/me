---
layout: tool
lane: startup
url: /tools/city-launch-planner/
title: "One city launch planner for apps | Shubham Verma"
description: "Free city launch planner for two sided apps. See how many drivers, tutors or partners you need online, and signed up, before you launch in one area."
primary_query: city launch planner
h1: "One city launch *planner*"
card_title: "One city launch planner"
crumb: City launch planner
answer: "This city launch planner tells you how many providers a two sided app needs before it opens in one area. Put in your requests a day, the share in the busiest hour, jobs finished in an hour, the accept rate and the share online. You get two numbers: how many online, and how many signed up."
hub: startup-growth
service: consumer-app-launch
updated: 2026-12-25
script: /js/city-launch-planner.js
related_tools:
  - /tools/startup-growth-leak-report/
related:
  - /blog/consumer-app-gtm-90-days/
  - /blog/build-waitlist-before-launch/
faq_title: "Questions founders *ask*"
faq:
  - q: "How many drivers or providers do I need to launch in one city?"
    a: "Work it out for the busiest hour, not the whole day. Take the requests in that hour and divide by what one provider can serve: jobs finished in an hour, times the share they accept. That is how many must be online. Divide again by the share of signed up people who are online then, and round up."
  - q: "What counts as a provider?"
    a: "Anyone on the supply side of your app: a driver, a tutor, a cook, a technician, a doctor or a seller. A request is one thing a user asks for: a ride, a class, an order or a visit. The sum is the same for all of them."
  - q: "Why do I need so many more sign ups than people online?"
    a: "Because people who sign up have other work and other apps. If a quarter of them are online at the busiest hour, you need four signed up for each one online. Raising that share is often cheaper than finding more people."
  - q: "What if I have no data yet?"
    a: "Use your best guess, then look at the table of guesses that turn out worse. It shows which guess changes the answer most. Test that one first: call twenty providers, or run the area by hand for one weekend."
  - q: "Should I plan for the whole city?"
    a: "No. Put in the requests for one small area. If you type a whole city, the answer hides empty pockets, where a user opens the app and finds nobody near. Fill one area, then run the planner again for the next."
cover_theme: black
---
[[include:city-launch-planner.html]]

## How it *works*

The planner looks at one hour, the fullest one. If that hour works, the quieter hours do too.

- **Requests in the busiest hour.** Requests a day multiplied by the share in that hour.
- **What one provider can serve.** Jobs finished in an hour multiplied by the share of offered jobs they accept.
- **Online needed.** The first number divided by the second, rounded up.
- **Sign up needed.** Online needed divided by the share of signed up providers who are online then, rounded up.

The table under the result changes one guess at a time and leaves the rest alone. Requests go up by 10%. Each percentage gets 10 points worse. Jobs in an hour drop by half a job. When a number is too small for that, it is cut in half instead.

## A worked *example*

These are the starting numbers in the planner. They are invented round numbers, not a benchmark.

| Step | Sum | Answer |
|---|---|---|
| Requests in the busiest hour | 200 x 15% | 30 |
| What one provider can serve | 2 x 75% | 1.5 |
| Online needed | 30 / 1.5 | 20 |
| Sign up needed | 20 / 25% | 80 |

So a small area with 200 requests a day needs about 80 people signed up, not 20.

## What it *leaves out*

- **Distance.** A provider online across town cannot take the job. Draw the area small enough for anyone in it to reach anyone else.
- **Uneven demand.** One rainy evening or one festival can be far above your busiest hour.
- **People who leave.** Some who sign up never take a first job. Count only the ones who finished one.
- **Pay.** It does not check if the work pays well enough for providers to stay online.

It is a planning estimate. Replace each guess with a real number after your first week.

## What to do with the *result*

Do not start with ads for users. Sign up the supply first, and check that they answer.

I learned this the hard way at Aural, the social audio app I cofounded. Creators would not stay without listeners, and listeners would not come without creators. We opened to every kind of audio creator at once, and never solved it without funds. I would now pick one kind of creator and fill that side first.

If you want a second pair of eyes on the plan, see [consumer app launch](/services/consumer-app-launch/). To find the other leaks in your startup, take the free [Startup Growth Leak Report](/tools/startup-growth-leak-report/).

[[faq]]
