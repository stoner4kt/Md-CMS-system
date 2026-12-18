# Pages Schema — TradePro

> Single source of truth for the TradePro marketing site content. Each
> `### Block:` maps to a renderer in `src/app.js`; `#### Item:` entries power
> cards, plans, testimonials, questions, and select options. In-page section
> anchors come from each block's `id` prop.

## Page: Home

- route: home
- default: true
- title: TradePro — Reviews & CRM for Trade Businesses
- nav: Home
- description: Stop losing jobs to competitors with more reviews. TradePro automatically collects reviews after every job and catches every lead — built for plumbers, electricians, HVAC, roofers and landscapers.

### Block: hero

- id: top
- eyebrow: Built for trade businesses in South Africa
- heading: Your competitor has more reviews.<br>That's why they get the call.
- lede: TradePro automatically collects reviews after every job and catches every lead — so you stop losing work to businesses that aren't better than you, just more visible.
- cta-label: Get a free demo →
- cta-action: demo
- secondary-label: Calculate my ROI
- secondary-href: #roi
- aside-label: Your business · Google Search
- aside-avatar: 🔧
- aside-business: Pete's Plumbing
- aside-trade: Plumber · Cape Town
- aside-before: 7
- aside-after: 54
- aside-before-stars: 3
- aside-after-stars: 5
- aside-pill-prefix: ↑
- aside-pill-count: 4
- aside-pill-text: extra calls this month

#### Item: No long contracts
- kind: trust

#### Item: Set up in 15 minutes
- kind: trust

#### Item: Works on your existing website
- kind: trust

#### Item: Sarah M.
- kind: review
- stars: 5
- text: Pete was at my house within the hour. Sorted the burst pipe fast and didn't overcharge. Will definitely use again!

#### Item: James K.
- kind: review
- stars: 5
- text: Very professional. Received a follow-up message after the job which was a nice touch. Highly recommend.

### Block: problem

- label: The real problem
- heading: Good work isn't enough<br>if nobody can find it
- lede: Most trade businesses are invisible online — not because of bad work, but because they have no system for capturing proof of that work.

#### Item: You're losing calls without knowing it
- icon: 📉
- text: 93% of people check reviews before hiring a tradesperson. With fewer than 15 reviews, you're not even in the running when someone Googles your trade.

#### Item: Leads fall through when you're on a job
- icon: 📵
- text: A new enquiry comes in while you're on the roof. You mean to call back. Then it slips. That's often a R8,000–R20,000 job you never knew you lost.

#### Item: You rely on word of mouth alone
- icon: 🔄
- text: Word of mouth is great but it doesn't scale and you can't turn it on. Reviews are word of mouth that works 24/7 on Google while you sleep.

### Block: steps

- id: how
- label: How it works
- heading: Three steps. Runs itself.
- lede: You do the job. TradePro handles the rest.

#### Item: Finish the job
- text: Complete the work as you normally would. TradePro is watching your job pipeline for completed work.

#### Item: Review request sent automatically
- text: Within 30 minutes of job completion, your customer gets a branded email with a single tap to leave a Google review.

#### Item: New leads come to you
- text: More reviews mean higher placement in local Google searches. New customers find you, not your competitor.

### Block: roi-calculator

- id: roi
- label: ROI Calculator
- heading: See what it's worth<br>for your business
- lede: Plug in your numbers. Most businesses see 10–30× return in their first 90 days.
- job-value: 8000
- job-value-min: 2000
- job-value-max: 50000
- job-value-step: 500
- jobs: 12
- jobs-min: 3
- jobs-max: 60
- jobs-step: 1
- reviews: 8
- reviews-min: 0
- reviews-max: 100
- reviews-step: 1
- disclaimer: Based on BrightLocal research (28% uplift from 50+ reviews) and industry average of 20% lead loss without a pipeline system.

#### Item: Reviews System (R450/mo)
- value: 450
- modules: reviews

#### Item: TradePro CRM (R550/mo)
- value: 550
- modules: crm

#### Item: TradePro Complete (R850/mo)
- value: 850
- modules: reviews,crm
- default: true

### Block: feature-tabs

- id: features
- label: What's included
- heading: Everything your business needs<br>to grow on autopilot

#### Item: Reviews System
- kind: tab
- key: reviews
- mockup: reviews

#### Item: Automated review requests
- tab: reviews
- text: Sends a branded email to your customer within 30 minutes of marking a job complete. No manual follow-up needed.

#### Item: Embeddable website widget
- tab: reviews
- text: A single line of code adds your reviews to your website. Works on any existing site — Wix, WordPress, custom HTML.

#### Item: Branded dashboard
- tab: reviews
- text: Your logo, your colours. Clients see your brand, not ours. White-label ready for agencies.

#### Item: Photo storage & export
- tab: reviews
- text: Customers can add job photos to reviews. You can export all review data at any time.

#### Item: TradePro CRM
- kind: tab
- key: crm
- mockup: crm

#### Item: Lead pipeline
- tab: crm
- text: Every enquiry captured — from your website, phone, or WhatsApp — in one visual pipeline with status tracking.

#### Item: One-click conversion
- tab: crm
- text: Turn a won lead into a client and project with a single click. No re-entering data, no spreadsheets.

#### Item: Automatic welcome email
- tab: crm
- text: The moment a new lead comes in, they receive a professional branded email confirming you'll be in touch. Instantly builds trust.

#### Item: KPI dashboard
- tab: crm
- text: See your leads, active jobs, completed projects, and revenue all in one screen. Know your business at a glance.

#### Item: Combined
- kind: tab
- key: combined
- mockup: combined

#### Item: The complete customer loop
- tab: combined
- text: Lead captured → welcome email sent → job tracked → completed → review request fired automatically. The whole cycle, automated.

#### Item: Unified dashboard
- tab: combined
- text: See your leads, jobs, review count, and revenue in one place. No switching between tools.

#### Item: Reviews feed the next lead
- tab: combined
- text: More reviews → higher Google ranking → more inbound calls → more jobs → more reviews. A growth flywheel you build once and it runs forever.

#### Item: Priority support + quarterly call
- tab: combined
- text: You get direct access to us when you need it, plus a quarterly strategy call to review your numbers and improve your setup.

### Block: pricing

- id: pricing
- label: Pricing
- heading: Straightforward pricing.<br>No hidden fees.
- lede: All plans include a once-off setup and onboarding by our team.
- note: Annual plan available: pay 11 months, get 12. All prices exclude VAT.

#### Item: Reviews System
- price: R450
- period: /month
- setup: + R2,500 once-off setup
- cta-label: Get started
- cta-action: demo
- cta-style: outline

- Automated review request emails
- Embeddable website widget
- Branded dashboard
- Photo storage (Cloudinary)
- Monthly performance report
- ~~Lead pipeline~~
- ~~CRM dashboard~~

#### Item: TradePro CRM
- price: R550
- period: /month
- setup: + R2,500 once-off setup
- featured: true
- badge: Most popular
- cta-label: Get started
- cta-action: demo
- cta-style: primary

- Lead pipeline dashboard
- One-click lead conversion
- Automatic welcome emails
- Client management
- KPI performance cards
- Email history & tracking
- ~~Review widget & automation~~

#### Item: TradePro Complete
- price: R850
- period: /month
- setup: + R3,500 once-off setup
- cta-label: Get started
- cta-action: demo
- cta-style: outline

- Everything in both products
- Unified analytics dashboard
- Full customer loop automation
- Priority support
- Quarterly strategy call
- White-label option
- Your data, always exportable

### Block: testimonials

- label: From the trades
- heading: What business owners say

#### Item: Andile M.
- quote: "I was sceptical but within 6 weeks we went from 9 reviews to 41. My phone is noticeably busier and I've had three people specifically say they called because of my Google reviews."
- role: Plumber · Johannesburg
- avatar: 🔧

#### Item: Werner S.
- quote: "The CRM part changed how I work. I used to lose at least 2–3 leads a month just from forgetting to call back when I was busy. Now that doesn't happen — they get an email instantly and I get a reminder."
- role: Electrician · Cape Town
- avatar: ⚡

#### Item: Brad L.
- quote: "I pay R850 a month and I'm pretty confident it's brought in at least 5 extra jobs in the first 3 months. At my rates that's over R60k. The maths is embarrassingly obvious in hindsight."
- role: Roofer · Pretoria
- avatar: 🏠

### Block: faq

- label: Questions
- heading: Common questions

#### Item: Does this work with my existing website?
- text: Yes. The review widget is a single line of code that works on any website — Wix, WordPress, custom HTML, or whatever your site is built on. We handle the installation for you as part of the setup.

#### Item: Do I need to change how I run my business?
- text: Not at all. You keep working exactly as you do now. The only change is that you mark jobs as complete in TradePro, and everything else happens automatically — the review request, the follow-up, the CRM update.

#### Item: How quickly will I see results?
- text: Most businesses see their first new review within the first week. Significant increases in inbound calls typically show up by the 6–8 week mark as Google's algorithm picks up on your improved review velocity and recency.

#### Item: Is there a long-term contract?
- text: No lock-in contracts. You pay month to month and can cancel with 30 days' notice. We also offer an annual plan (11 months for the price of 12) if you want to save on the monthly rate.

#### Item: Who owns my data?
- text: You do. All your customer data, leads, and review data are stored in your own Supabase database and are fully exportable at any time. We never sell or share your data.

#### Item: I'm not very tech-savvy. Will I be able to use this?
- text: Yes — this is built for trade business owners, not tech people. The setup is done entirely by our team. Your day-to-day interaction is just marking jobs as complete on a simple dashboard. If you can use WhatsApp, you can use TradePro.

### Block: cta-demo

- heading: Stop handing jobs to<br>your competitors
- text: Book a free 15-minute demo. We'll show you exactly what TradePro would do for your specific business — with real numbers.
- button-label: Book demo →
- name-placeholder: Your name
- phone-placeholder: Your number
- note: No sales pressure. 15 minutes. We'll run your ROI numbers live.
- modal-title: Book a free demo
- modal-text: 15 minutes. We'll calculate your ROI live and show you the system on your own business numbers.
- modal-name-label: Your name
- modal-name-placeholder: Pete Joubert
- modal-phone-label: Business phone / WhatsApp
- modal-phone-placeholder: 071 234 5678
- modal-trade-label: Your trade
- modal-product-label: Which product interests you?
- modal-button-label: Send my details →
- modal-success-title: We'll be in touch within the hour
- modal-success-text: Check your WhatsApp. We'll confirm a time that works for you.

#### Item: Plumber
- kind: trade

#### Item: Electrician
- kind: trade

#### Item: HVAC / Air conditioning
- kind: trade

#### Item: Roofer
- kind: trade

#### Item: Landscaper
- kind: trade

#### Item: General contractor
- kind: trade

#### Item: Other
- kind: trade

#### Item: TradePro Complete (Reviews + CRM)
- kind: product

#### Item: Reviews System only
- kind: product

#### Item: CRM only
- kind: product

#### Item: Not sure yet
- kind: product
