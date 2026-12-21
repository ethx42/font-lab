# How enterprises commission and accept custom/brand typefaces (as of Dec 2026), and the design criteria discussed in enterprise brand-design circles

Scope note: research done 2026-12-20. Sources are labeled by year where the figure is older than 2025. "Third-party" marks secondary sites such as scrapers and brand-atlas blogs, which carry lower confidence. Several premises in the brief were corrected by the sources: Uber Move is by MCKL, not Koto; Stripe licenses the retail font Söhne; Shopify serves its own build of Inter; Atlassian Charlie is by OH no Type; Duolingo Feather is by Fontsmith (now Monotype).

---

## 1. Case studies: who made them, why, axes/weights, language coverage, formats, open vs proprietary

### Takeaway
Enterprises commission type for four recurring reasons: **(a) licensing cost and exposure**, (b) **distinctiveness/ownability**, (c) **one face across product UI and marketing**, and (d) **legibility on screens and coverage of global scripts**. The typical end state is a variable family with text and display optical sizes, 6 to 9 weights, extended Latin plus Greek and Cyrillic at minimum, and often 10–26 writing systems. Licensing splits into proprietary (Netflix, BBC, Airbnb, Meta, Spotify, Figma) and OFL open source (IBM, GitHub, Vercel, and since Nov 2025 Google Sans/Flex). Open release is used to win developer and ecosystem goodwill.

### Cited Findings

**IBM Plex (Bold Monday + Mike Abbink; internal Nov 2017, public Mar 2018)**
- IBM's stated reason: Helvetica had become so pervasive it was "eroding the distinction that made them valuable"; IBM "needed a typeface that was unmistakably IBM". Plex was "IBM's first-ever bespoke typeface" — [IBM Design, Plex impact page (updated 2025)](https://www.ibm.com/design/impact/plex/)
- Cost claim, from a secondary source rather than IBM: Helvetica Neue "cost IBM over $1 million annually in licensing fees" — [AIGA Eye on Design (2018)](https://eyeondesign.aiga.org/ibms-custom-corporate-typeface-is-now-available-for-anyone-to-use/). IBM's own pages give only distinctiveness as the reason.
- Designed with Bold Monday (Paul van der Laan, Pieter van Rosmalen and team) over 2016–2023. Released under SIL OFL 1.1. Won a TDC Judge's Choice award in 2018 — [Bold Monday](https://www.boldmonday.com/custom/ibm/)
- "It took two years and a lot of work to get here" — [IBM/plex GitHub README](https://github.com/ibm/plex/)
- Four subfamilies (Sans, Sans Condensed, Mono, Serif), eight weights, roman plus italic. Covers 100+ languages in extended Latin including Vietnamese, plus Arabic, Chinese (TC/SC), Cyrillic, Devanagari, Greek, Hebrew, Japanese, Korean and Thai. Mono fits every glyph into 600 units — [IBM Design Language – Typeface (2026)](https://www.ibm.com/design/language/typography/typeface/)
- "The IBM Plex design has been awarded a patent and is the intellectual property of IBM". The fonts are OFL, and an alternative licence is available for embedding or bundling in software. IBM recommends its GitHub repo over the Google and Adobe Fonts copies, which "may not have the latest versions" — [IBM Design Language – Typeface](https://www.ibm.com/design/language/typography/typeface/)
- Distributed as per-script npm packages (@ibm/plex-sans, @ibm/plex-sans-arabic, @ibm/plex-sans-jp, etc.) — [IBM/plex GitHub](https://github.com/ibm/plex/)
- Shipped with a style guide that includes a type scale for responsive displays. The eight weights nod to the eight-bar logo — [Fast Company (2017)](https://www.fastcompany.com/90150350/ibms-quest-to-design-the-helvetica-of-the-21st-century)
- The italics were "engineered according to specific angles that work best with pixels" for on-screen rendering. The team was 15 designers from about 11 countries — [Eye on Design (2018)](https://eyeondesign.aiga.org/ibms-custom-corporate-typeface-is-now-available-for-anyone-to-use/)

**Netflix Sans (Dalton Maag; launched Mar 2018; project 2017–2023)**
- Covers Cyrillic, Greek, Latin and Latin Vietnamese, "over 800 languages". Exclusive to Netflix. Width styles: Normal, Ultra Condensed, Condensed, Extended. The brief was to unify typography "from striking billboards to micro scale subtitles" — [Dalton Maag portfolio](https://www.daltonmaag.com/portfolio/custom-fonts/netflix-sans.html)
- Replaced Gotham. Weights: thin, light, regular, medium, bold, black. Brand design lead Noah Nathan: "With the global nature of Netflix's business, font licensing can get quite expensive" — [It's Nice That (2018)](https://www.itsnicethat.com/news/netflix-sans-typeface-dalton-maag-graphic-design-210318)
- **Unconfirmed savings claim:** Nathan's personal site said the font "saves the company millions of dollars a year as foundries move towards impression-based licensing … in many digital advertising spaces" — [Adweek (2018)](https://www.adweek.com/creativity/netflix-created-a-clean-custom-font-that-could-save-the-company-millions/). The site was later taken offline — [The Verge (2018)](https://www.theverge.com/2018/3/21/17147170/netflix-sans-custom-font-typeface). It's Nice That added an update saying it was "seeking clarification" on the cost statement — [It's Nice That](https://www.itsnicethat.com/news/netflix-sans-typeface-dalton-maag-graphic-design-210318)
- Context: in 2021 Monotype acquired Hoefler&Co, Gotham's foundry — [Studio Nine (2026, agency blog)](https://studionine.agency/insights/font-licensing-costs)

**Airbnb Cereal (Dalton Maag; launched 15 May 2018)**
- About 18 months from kickoff to launch. Stages: discovery, ideation, refinement. Directional keywords: "human, friendly, welcoming, and creative professionalism" — [Karri Saarinen / Airbnb Design (2018)](https://karrisaarinen.com/posts/developing-airbnb-cereal/)
- UI validation took about 6 months: hundreds of screens and about 30 iterations of style and weight, then another 6 months of refinement. Dalton Maag supplied "platform specific font hinting". QA captured 11,000+ screenshots across 4 platforms. An A/B test with 2M+ users found no negative effect on business metrics — [Saarinen (2018)](https://karrisaarinen.com/posts/developing-airbnb-cereal/)
- Six weights (Light, Book, Medium, Bold, Extra Bold, Black). "Business needs around brand distinction, legibility, and scalability, that no available typefaces were addressing" — [Dezeen (2018)](https://www.dezeen.com/2018/05/16/airbnb-new-scaleable-typeface-dalton-maag-design/)
- Launched with 12 Latin languages and a plan for 25, including Russian and Chinese, within 2 years. Dalton Maag drew a third, middle master to fix interpolation across the wide weight range — [Fast Company (2018)](https://www.fastcompany.com/90172242/exclusive-airbnbs-new-font-holds-the-secret-to-designs-future)
- Book and Bold are optimized for UI. The family is used on Android, iOS and Web — [Eye on Design (2018)](https://eyeondesign.aiga.org/airbnbs-new-typeface-is-a-case-study-in-unified-accessible-design/)

**Uber Move (MCKL with Wolff Olins, 2018)**
- 4 weights and 2 optical sizes: Display is geometric and tightly tracked; Text is more generously spaced and slightly condensed — [MCKL](https://www.mckltype.com/custom/uber)
- Developed over "nearly the past year". The goal was a global, non-automotive brand that evokes safety and accessibility — [Fast Company (2018)](https://www.fastcompany.com/90235065/uber-has-a-new-brand-again)

**Spotify Mix (Dinamo; launched 22 May 2024)**
- About 18 months in development. Replaced Spotify Circular in the app, desktop, marketing and the wordmark. Circular was "limiting" and "too perfect … sterile"; the team wanted equity unique to Spotify — [It's Nice That (2024)](https://www.itsnicethat.com/articles/spotify-dinamo-new-typeface-spotify-mix-project-230524)
- A variable font with a large width and weight range and alternates. Dinamo cites three numeral sets — [Dinamo](https://abcdinamo.com/news/spotify); Spotify's Rasmus Wängelin says four — [It's Nice That](https://www.itsnicethat.com/articles/spotify-dinamo-new-typeface-spotify-mix-project-230524). The sources conflict.
- Rollout started with Latin-script languages plus Vietnamese — [Spotify Newsroom (2024)](https://newsroom.spotify.com/2024-05-22/introducing-spotify-mix-our-new-and-exclusive-font/)
- Circular was designed by Laurenz Brunner (Lineto) — [TechCrunch (2024)](https://techcrunch.com/2024/05/22/spotify-launches-own-font-typeface-spotify-mix/). The claim that owning the font ends annual licence fees comes from press inference, not from Spotify — [Morning Brew (2024)](https://www.morningbrew.com/stories/2024/05/24/spotifys-font-gets-a-makeover)

**Google Sans → Google Sans Text → Google Sans Code → Google Sans Flex**
- Sequence: Product Sans (2015, for logo lockups); Google Sans (2018, optimized with Colophon Foundry); Google Sans Text (2020, taller and narrower, matched to Roboto proportions). The two-font system (Google Sans for display, Roboto or Text for small sizes) was called "a compromise". Google Sans grew to 20+ writing systems: "hundreds of thousands of new glyphs". Google Sans Mono failed for code because a and o were hard to tell apart ("can actually be catastrophic for code"), which led to Google Sans Code (open source, 2025). Google Sans Flex was built with Font Bureau and Pathfinders on 6 axes. Research with 3,000+ readers found taller styles "more premium". Red Dot 2024. Google Sans serves about 120 billion font requests a month — [design.google, "Making Google Sans Flex" (2025)](https://design.google/library/google-sans-flex-font)
- Flex axes: wght 1–1000, wdth 25–151, slnt −10–0, opsz 1–144, GRAD 0–100, ROND 0–100. Built from one .glyphspackage with quadratic outlines, compiled with fontc. Licensed OFL with no Reserved Font Names — [googlefonts/googlesans-flex](https://github.com/googlefonts/googlesans-flex)
- "Before November 2025 these fonts were only available for use by Google, but they are now available under the SIL Open Font License." Product Sans stays proprietary — [Google Fonts FAQ](https://fonts.google.com/faq)
- Reason for open-sourcing: a "fragmented typographic experience" between Google's own apps and third-party apps — [design.google](https://design.google/library/google-sans-flex-font)

**YouTube Sans and YouTube Display**
- YouTube chose to build in-house because "the legal issues around [licensing or open source] and the simple ownability" ruled those out. V1 took 6 months. In V3 the font "overpowered the content … always shouting 'look at me!'" and was toned down. V4 (kicked off Aug 2018) redrew every glyph from four masters, shipped static plus variable for "loading speed and decrease overall font file size", added 3 grades (standard, overlay, dark), and grew from 3 to 7 weights plus a stylistic set. Contributors included Saffron, LetterJuice and URW Type — [design.google, YouTube Sans](https://design.google/library/youtube-sans-font)
- YouTube Display by Sharp Type covers Latin, Cyrillic, Arabic, Japanese, Devanagari, Tamil, Hangul, Hebrew and Thai, with localized type teams — [Sharp Type](https://www.sharptype.co/case-studies/youtube-sans)

**Apple SF**
- SF Pro: 9 weights, variable optical sizes, 4 widths and a rounded variant, covering 150+ languages in Latin, Greek and Cyrillic. Siblings are SF Compact (watchOS), SF Mono (6 weights) and New York (serif, variable opsz) — [Apple Developer Fonts](https://developer.apple.com/fonts/)
- WWDC22 added Condensed, Compressed and Expanded. All widths share language support and vertical proportions, so styles can be swapped predictably — [WWDC22 session 110381](https://developer.apple.com/videos/play/wwdc2022/110381/)

**Microsoft Aptos and Segoe UI Variable**
- Microsoft commissioned five candidate families (Bierstadt, Grandview, Seaford, Skeena, Tenorite), placed them all in the Microsoft 365 font picker, and "let organic customer feedback choose". Each candidate needed 6 styles (regular, italic, bold, bold italic, display, display italic) plus a companion serif and mono — [Microsoft Design (2024)](https://microsoft.design/articles/behind-the-design-a-deep-dive-into-aptos/)
- Bierstadt won, became Aptos, and replaced Calibri as the default from July 2023 — [Microsoft Design (2023)](https://microsoft.design/articles/a-change-of-typeface-microsoft-s-new-default-font-has-arrived/)
- Aptos by Steve Matteson: 6 weights (Light–Black) with redrawn obliques, 2 Display and 2 Condensed weights, covering Latin, Greek, Cyrillic and Vietnamese — [Microsoft Learn](https://learn.microsoft.com/en-us/typography/font-list/aptos)
- Segoe UI Variable: wght 100–700 and an automatic opsz axis (8–36 pt) — [Microsoft Learn](https://learn.microsoft.com/bs-latn-ba/windows/apps/design/signature-experiences/typography)

**Samsung One (2016)**
- 26 writing systems, 400+ languages, 25,000+ glyphs. DNA values: "Reliable & Accessible; Contemporary & Innovative; Human & Enduring; Integrated & Expert". Principles: humanist, distinctive, universal, expert, legible/scalable — [Samsung Newsroom (2016)](https://news.samsung.com/global/design-story-samsungone-the-new-universal-typeface-for-samsung)

**Intel One and Intel One Mono**
- IntelOne by Frere-Jones Type (c.2020): 8 Text and 4 Display styles, with script specialists for Thai, Hebrew, Cyrillic and Arabic — [Fonts In Use](https://fontsinuse.com/typefaces/210377/intelone)
- Intel One Mono (VML and Frere-Jones) was designed with "a panel of low-vision developers" who used it as their default coding font and gave feedback "at each round of design". It is open source on GitHub to build developer trust — [VML](https://www.vml.com/work/the-font-that-saves-eyes)

**BBC Reith (Dalton Maag; 2015–2023; debuted on BBC Sport Aug 2017)**
- The BBC's three stated reasons:
  - distinctiveness versus Helvetica and Arial
  - legibility, since Helvetica, Arial and Gill Sans were designed for print
  - "to save money" on licensing
- Workshops included design and marketing directors, researchers, engineers and accessibility specialists. Styles are Serif, Sans and Condensed, weights Light–Extra Bold. Latin and Cyrillic serve 100+ languages — [BBC GEL (2018)](https://www.bbc.co.uk/gel/features/introducing-bbc-reith)
- Dalton Maag lists Arabic, Cyrillic and Latin, "over 800 languages", Sans, Serif, Condensed and Rounded, exclusive to the BBC — [Dalton Maag](https://www.daltonmaag.com/portfolio/custom-fonts/bbc-reith.html)
- Bruno Maag frames the project around public-sector ROI and says "recent neurological research" informed the design features — [Transform (2017)](https://www.transformmagazine.net/articles/2017/the-type-writer-bbcs-typeface-rebrand/)

**Mailchimp Means (Commercial Type; started end of 2019; debuted Sept 2020)**
- Replaced Bitstream Cooper Light, which had a limited weight range, "poor suitability for interface design" and too much ubiquity. The brief: "Smart but not stuffy. Goofy but definitely aced its SATs." Means is variable, 4 weights (Light–Bold) plus italics, with vertical proportions designed to match Graphik, the secondary face — [Commercial Type (2020)](https://commercialtype.com/news/means_for_mailchimp)
- Graphik is the supporting face for functional and UI moments. The CSS brand stack is `"Means Web", Georgia, Times, "Times New Roman", serif` — [Mailchimp Pattern Library](https://ux.mailchimp.com/patterns/typography)

**Duolingo Feather (Fontsmith, now Monotype, with Johnson Banks)**
- Feather Bold is a display face derived from the owl's wing shape. The master logotype is encoded as a typable character, and alternates are "easily accessible on any keyboard set-up". The uppercase was simplified partly because German uses capitals heavily — [Monotype (2022)](https://www.monotype.com/resources/duolingo-custom-font-inspired-their-owl-mascot-duo)

**Atlassian Charlie and Atlassian Sans**
- Charlie Display and Charlie Text are by OH no Type (James Edmondson), completed 2017 after "almost a year". Charlie Display "fell apart for text", so the x-height and widths were changed for Text. Ben Kiel did the mastering so the fonts would work "on all software and operating systems" — [OH no Type](https://ohnotype.co/custom/atlassian)
- Announced as Charlie Sans in 2017 — [Atlassian (2017)](https://www.atlassian.com/blog/development/our-bold-new-brand)
- By 2025 product UI moved to **Atlassian Sans**, a derivative of Inter Variable, and **Atlassian Mono**, a derivative of JetBrains Mono. The reason given: system fonts differ in baseline ("SF Pro … sits much higher on the baseline than Segoe UI"). Charlie is now kept for brand and marketing — [Atlassian Engineering (2025)](https://www.atlassian.com/blog/how-we-build/implementing-typography-at-scale-the-journey-behind-the-screens)
- Brand fonts can be downloaded only by authenticated users — [Atlassian Design](https://atlassian.design/foundations/typography)
- Adoption friction: "getting change-adverse company employees to install the new typeface" — [Kimball Denetso](https://www.kimballdenetso.com/work/charlie-font)

**GitHub Mona Sans and Hubot Sans (Degarism; Dec 2022; OFL)**
- Both ship as static and variable fonts. Axes: weight 200–900, width 75–125%, slant/italic. GitHub recommends variable TTF for local use and variable WOFF2 for the web. The rationale: "we don't need to be the only ones that have access" — [GitHub Blog (2022)](https://blog.github.com/news-insights/company-news/introducing-mona-sans-and-hubot-sans/)
- v2.0 (27 May 2025): remastered spacing and kerning, renamed width instances (Condensed/Expanded), and prepared for Google Fonts — [Mona Sans releases](https://github.com/github/mona-sans/releases/tag/v2.0)
- v2.0.08 added an opsz axis, Display styles and Mono companions; the design space now spans 168 instances. The README describes opsz as 1–100 with named instances at 20 and 72 — [github/mona-sans](https://github.com/github/mona-sans), [releases](https://github.com/github/mona-sans/releases)

**Vercel Geist (Basement Studio; first release 2023; OFL)**
- Brief from Vercel (late 2022): a full family including a monospace for developers, and "open-source, making it freely available". Goals: legibility at small sizes, modern, "techy", consistent. Specs: 9 weights; 825 Sans and 852 Mono glyphs; 9 stylistic sets; 368 languages. Font developer Guido Ferreyra was brought in for technical mastering — [Basement Studio (2024)](https://basement.studio/post/the-birth-of-geist-a-typeface-crafted-for-the-web)
- Later additions: Geist Pixel (ELSH axis) and Geist Serif. Distributed via npm and Google Fonts — [vercel/geist-font](https://github.com/vercel/geist-font/)

**Figma Sans (Grilli Type; Sept 2024)**
- Replaced Whyte (used since 2019). Off-the-shelf options such as Marr Sans and Agipo "didn't quite check the boxes". The anchor word in the brief was "opinionated". Grilli presented two initial directions. Axes: weight, width, optical size and slant. Families: Text, Display, Condensed Text, Condensed Display, Mono. Grilli's own retail faces take "two to three years" — [Figma Blog (2024)](https://www.figma.com/blog/the-story-of-creating-figma-sans/)
- "60 static fonts and five families across six weights", plus a **monospace variable axis** running from full mono to proportional. The wordmark was also delivered as a variable font — [Grilli Type case study](https://www.grillitype.com/case-study/figma)

**TikTok Sans (Grilli Type; 2023)**
- About a year of collaboration. Replaced Proxima Nova and Sofia Pro. Ships as TikTok Sans Display and TikTok Sans Text, with variable weight, optical size, slant and a dark-mode axis — [Fast Company (2023)](https://www.fastcompany.com/90902274/people-are-mad-about-tiktoks-great-new-font)

**Meta Optimistic (Dalton Maag with Saffron)**
- "Typography: Dalton Maag". A humanist sans that has been extended into 3D — [Saffron](https://saffron-consultants.com/work/meta)
- Text and Display optical sizes; Light, Medium and Bold; release dated Oct 2021 — [Fonts In Use](https://fontsinuse.com/typefaces/180257/optimistic)
- Third-party: the typeface originates in the 2019 FACEBOOK company brand and is used in the Horizon OS UI — [WeLoveDaily (third-party, 2026)](https://welovedaily.net/article/meta-font)

**Salesforce Sans (Monotype + Tolleson + Salesforce product team)**
- Credited in a brand director's portfolio — [Mazzarium](https://www.mazzarium.com/salesforce-sans-1) and [Tolleson](https://www.tolleson.com/work/salesforce). The year is not stated in either source.

**Stripe and Shopify (no custom face confirmed)**
- Stripe uses retail **Söhne** (Klim), adopted in a July 2020 redesign — [WeLoveDaily (third-party, citing Fonts In Use)](https://welovedaily.net/article/stripe-design-empire-beyond-payments)
- Shopify serves "Shopify-Inter", a custom build of Inter used at intermediate weights (330/420/450/550) — [Design Extractor (third-party scrape)](https://www.design-extractor.com/gallery/shopify), [Unfairly (third-party)](https://www.unfairly.ai/guides/brand-fonts/)

**Edward Jones EJ Sans (2025–26, practitioner account)**
- After the font vendor was acquired, the Whitney renewal rose by about 2,000%. "The upfront investment in a proprietary typeface was comparable to a two-year period of escalated licensing costs." The team had a one-year deadline to design, build, distribute and integrate into the AXIOM design system — [Steven Deeds (2026)](https://stevendeeds.com/articles/ej-sans/)

### Inferences
- Large enterprise projects take **12–24 months** to the first launch: Airbnb 18 months, Spotify 18, IBM about 24, and TikTok, Uber and Atlassian Charlie about 12 each. Extensions then continue for years; the Netflix and BBC projects ran 2015/2017–2023. Foundry marketing quotes (see Q2) cover the design work only, not stakeholder review, UI testing and rollout.
- The recurring "minimum viable enterprise family" is:
  - variable
  - text and display optical sizes, or two subfamilies
  - 6–9 weights with italics or obliques
  - often a condensed width
  - often a mono companion (Plex, Geist, Figma, Mona, Google Sans Code)
- Open-sourcing is used when the target audience is developers or a platform ecosystem: IBM, GitHub, Vercel, Google, Intel One Mono. Proprietary is the default for consumer brands.
- Brands repeatedly overshoot on personality and then tone it down (YouTube V3→V4, Airbnb, Atlassian). An acceptance loop needs a "content-first" check, not only a distinctiveness check.

### Gaps
- No primary source found for the Salesforce Sans year, the Samsung One foundry, Meta Optimistic's script coverage or the full Uber Move language list.
- No confirmed "Shopify Sans" exists; only third-party scrapes show a Shopify Inter build.
- No audited cost figures exist for any named enterprise project. The Netflix "millions" and IBM "$1M+/yr" figures are unverified or secondary.

---

## 2. Foundry processes for custom work: phases, discovery questions, review rounds, deliverables, timelines, prices

### Takeaway
Foundries describe a fairly uniform pipeline: discovery workshop, concept directions (2–3, or up to 5), refinement, full build, mastering/QA, delivery. They price by **masters/styles × glyph set × rights**, and exclusivity or IP transfer is a 1.75–2.5× multiplier. Published 2024–2026 ranges run from about £5k (an adaptation) through £10–16k (one master) and €26–60k (a brand family) to $100k–250k+ (a famous studio, four styles). Multi-script enterprise work runs into the millions. Quoted timelines (4–12 weeks for small jobs, 4–9 months for families) are much shorter than observed enterprise programmes (12–24 months).

### Cited Findings

**Process phases**
- Dalton Maag runs five stages: research, ideation, design concept, concept refinement, execution. The kickoff workshop covers "emotional expression, technical, linguistic and logistical requirements". Concepts for key characters of other scripts are produced early so features can carry over between scripts. Execution covers OpenType features (ligatures, proportional and tabular numerals, accents), optimization for digital environments, and "full transfer of IP" — [Bruno Maag, Creative Bloq (2017)](https://www.creativebloq.com/features/the-secrets-of-custom-font-development)
- Dalton Maag's model comparison: custom design is an "agreed fee based on time … no licence fees"; the client owns the copyright and may modify the fonts; work can usually begin within 2 weeks of agreeing scope. Modifying an existing font takes "usually <2 weeks" but stays licensed — [Dalton Maag services](https://www.daltonmaag.com/services/custom-font-design.html)
- Monotype Creative Type Services:
  - workshops "run in days"; assessments and modifications in weeks
  - a custom typeface or global script extension "runs in months, usually four to nine"
  - "fixed statement of work"
  - ownership options: "exclusive ownership, exclusive use for a defined period, or a shared arrangement"

  — [Monotype](https://www.monotype.com/services/creative-type-services)
- Monotype Studio (Carl Crossgrove) shows proposals "in their own interface and colors", not as black-and-white alphabets. A simple display face takes about 3 months; a big family takes years. Engineering failure modes: "descenders get clipped, or the Bold doesn't show up, or white gaps appear … or the font just doesn't appear in font menus" — [Monotype (2019)](https://www.monotype.com/resources/expertise/carl-crossgrove-monotype-studio)
- Fontsmith's discovery questions: "How and where are these fonts going to be used?", "What are the values of this font?", "How does it want to speak?", "What other design elements are going to sit with it?", photography style, colours. Uses mood boards and the test word "hamburgefontsiv". Beta fonts are handed to agencies to drop into design work — [Phil Garnham, typetoken (2012)](https://www.typetoken.net/theory/bespoke-process-by-phil-garnham/)
- Tiro Typeworks: scoping produces a proposal, quote, schedule and "detailed technical specification for the glyph set … and a statement of deliverables". Scoping takes several weeks, usually under NDA. Total price = development cost plus "the value of the rights granted or assigned" — [Tiro Typeworks](https://www.tiro.com/custom-fonts)
- Gallery Type: briefing (kickoff workshop), conception (reduced character set, design space mapped), iteration ("one or two presentations"), production (betas), mastering and QA with external engineers, delivery — [Gallery Type](https://gallerytype.com/custom-fonts)
- Resistenza:
  - steps: brief, competitive "typographic territory" mapping, 2–3 directions mocked up in real contexts, full build, cross-device testing, delivery
  - deliverables: WOFF2, OTF, variable files, rights documentation, usage guide
  - timelines: single weight 3–5 months; full multi-script family 9–18 months

  — [Resistenza](https://www.rsztype.com/article/custom-typeface-creation-branding)
- Jamie Clarke: six stages (design analysis, first words, refinement, building the typeface with test fonts, character expansion, final delivery with spacing, kerning, mastering and QA). "Prompt feedback and consolidated decisions at each review stage" keep dates predictable — [Jamie Clarke Type (Jul 2026)](https://jamieclarketype.com/blog/how-to-commission-a-custom-typeface/)
- Grilli Type (Figma) presented two directions. The feedback picked A's simplicity "with some of the distinct flavors of option B" — [Figma Blog (2024)](https://www.figma.com/blog/the-story-of-creating-figma-sans/)
- Production Type (Jean-Baptiste Levée):
  - "as many styles as necessary, but as few as possible"
  - 4–10 styles suffice for entry-to-mid budgets; six (Light–Black) are "ample"; 10–20 for large B2B/B2C brands or newspapers
  - "Renaming a typeface after a brand and tweaking some characters might solve 80 per cent of your challenges"
  - "By the time you're talking about a six-figure budget it can be more efficient to strike a one-off deal"

  — [Creative Review](http://www.creativereview.co.uk/how-to-find-the-right-type-design-partner/)
- Displaay's custom portfolio is "44 Projects: 33 Edits, 11 Bespoke" — [Displaay](https://displaay.net/custom)
- Twelve Moons lists five quote inputs: "names, texts and complete language list"; the "smallest, longest or most technically difficult use"; styles, weights, masters and editing needs; who installs, embeds, modifies and distributes; launch date, review team and technical handover — [Twelve Moons (Aug 2026)](https://twelvemoons.lt/insights/how-much-does-a-custom-brand-typeface-cost/)

**Prices (label: published list prices or estimates, not audited enterprise contracts)**
- Thomas Phinney (2024):
  - famous studio, 4 styles, temporary exclusivity: **$100k–250k+**, a year or more
  - established designer: **$30k–75k**
  - early-career designer: **$8k–25k per style**
  - Bruno Maag's 2013 figure of US$20–25k per weight (Western European, 3-year exclusivity; double for ownership) inflation-adjusts to about **$30–38k per style**, or **$60–76k** with permanent exclusivity
  - variable fonts: price per master, then add 25–50%

  — [Phinney on Fonts (2024)](https://www.thomasphinney.com/2024/06/custom-designed-typeface-cost/)
- Jamie Clarke (2026): adaptation from about **£5k**; fully custom single master, Western European: **£10–16k**; each extra master about **£8k**; licence quoted separately; 4–12+ weeks — [Jamie Clarke Type](https://jamieclarketype.com/blog/how-to-commission-a-custom-typeface/)
- Supertype:
  - base price **€6,500** for a sans with Latin Extended (about 450 glyphs)
  - three fonts: **€24,000** for a local, non-exclusive client vs **€53,250** for an international client with worldwide exclusivity (client factor ×2.5)
  - concept about 4 weeks; one font about 6 weeks

  — [Supertype](https://supertype.de/custom)
- Twelve Moons (2026, EU, excl. VAT):
  - audit €3–5k
  - adaptation €5–9k plus the third-party licence
  - focused display face €12–20k
  - brand family **€26–43k** (2 masters or variable, 6–9 instances, Extended Latin)
  - larger programmes **>€60k**
  - full IP transfer about **1.75–2×**

  — [Twelve Moons](https://twelvemoons.lt/insights/how-much-does-a-custom-brand-typeface-cost/)
- Gallery Type: **€30k–200k** one-time — [Gallery Type](https://gallerytype.com/custom-fonts)
- Entasis: retail customisation 3–4 weeks from €3,500; technical or linguistic extension 4–8 weeks from €6,000; bespoke 3–6 months on custom proposal — [Entasis](https://entasistype.com/custom.html)
- trulytype: flat **$50k**, delivered in 6 weeks, campaign typeface, two directions — [trulytype](https://trulytype.com/commission-fonts)
- Sharp Type (2024): a four-style custom family "might run from $100,000 to $250,000 or more"; robust from-scratch builds "can be in the millions". Uses a mutual-ownership model with a period of exclusive rights — [Freakonomics (2024)](https://freakonomics.com/podcast/fonts/)
- Fettle Foundry's "£15k per master, £45k vs £250k+ licence" for an Airbnb-sized brand is a **hypothetical illustration**, not Airbnb's actual cost — [Fettle (2025)](https://www.fettlefoundry.com/news/how-a-custom-typeface-could-save-you-money)

### Inferences
- Pipeline for an agentic lab, mirroring industry practice:
  1. Scoping spec: language list, styles/masters, OpenType features, platforms, rights.
  2. 2–3 concept directions on a reduced set ("first words", key characters such as n o H G a g, numerals), shown **in client context** (UI mock-ups, brand colours).
  3. Refinement of the chosen direction.
  4. Beta fonts for in-situ testing.
  5. Character expansion and scripts.
  6. Spacing and kerning.
  7. Mastering and QA.
  8. Delivery with documentation.
- The ratio "33 edits : 11 bespoke" and Production Type's "80%" remark suggest **semi-custom adaptation is the volume market**. An agentic lab could target it first.
- Pricing logic is consistent across sources: cost ≈ masters × glyph-set complexity × engineering scope, plus a rights premium. The lab's internal cost model should expose the same levers.

### Gaps
- **Review-round counts are rarely published.** Gallery Type says "one or two presentations" for concept iteration; otherwise rounds are set per proposal (Entasis: "Your proposal defines review rounds").
- No process or pricing pages were found for Commercial Type, Colophon, Koto, DJR, Lineto or Pangram Pangram. Pangram's FAQ only asks for budget and timetable.
- No public price for any Fortune-500 multi-script programme.

---

## 3. Enterprise acceptance criteria: coverage, styles, metrics, hinting, naming, formats, embedding, accessibility, performance, brand attributes, DS integration, governance

### Takeaway
The de facto public acceptance spec is the **Google Fonts onboarding standard**: GF glyphsets, the vertical-metrics schema, fsType, naming, hinting policy and Font Bakery/Fontspector checks. Adobe Latin 1–5 and Underware Latin Plus are the other common coverage yardsticks. Enterprise extras on top of that are:
- Office/PowerPoint embedding (fsType plus TTF flavour)
- cross-platform metric consistency, the Atlassian baseline problem
- disambiguation of I/l/1, O/0 and a/o for UI and code
- WCAG 1.4.12 robustness
- per-weight payload budgets informed by Web Almanac distributions
- static fallbacks alongside variable files
- versioned distribution (GitHub/npm) with frozen metrics

### Cited Findings

**Language and script coverage standards**
- **GF Latin Kernel**: ASCII plus English. The minimum for non-Latin-script families: 52 letters, 10 digits, 29 punctuation, 22 symbols — [googlefonts/glyphsets GLYPHSETS.md](https://github.com/googlefonts/glyphsets/blob/main/GLYPHSETS.md)
- **GF Latin Core**: "the minimal set required for all families meant to be onboarded into Google Fonts". Statically defined over 26 language codes (ca, cs, cy, da, de, en, es, fi, fr, hr, hu, is, it, lt, lv, mt, nb, nl, pl, pt, ro, sk, sq, sr, sv, tr). Contains 220 letters, 15 combining marks, 13 spacing marks, 39 punctuation, 24 symbols — [GF_Latin_Core.yaml](https://github.com/googlefonts/glyphsets/blob/main/Lib/glyphsets/definitions/GF_Latin_Core.yaml), [GLYPHSETS.md](https://github.com/googlefonts/glyphsets/blob/main/GLYPHSETS.md). The GF guide says Core covers the widely used Central and Western European languages "among ~200 others" — [gf-guide requirements](https://googlefonts.github.io/gf-guide/requirements.html). The two counts differ by method: listed language codes versus languages incidentally supported.
- **GF Latin Plus** adds numerators/denominators, superiors/inferiors, tabular figures, all in-use currencies (₹ ₺ ₽ ₿ etc.), math and arrows. "All fonts commissioned by Google should have a glyphset support up to this level: Core-Vietnamese-Plus" — [GLYPHSETS.md](https://github.com/googlefonts/glyphsets/blob/main/GLYPHSETS.md)
- **GF Latin Vietnamese**: 186 letters plus stacked-mark combinations — [GLYPHSETS.md](https://github.com/googlefonts/glyphsets/blob/main/GLYPHSETS.md)
- **GF Latin African**: dynamically computed, 621 languages, 471 letters — [GLYPHSETS.md](https://github.com/googlefonts/glyphsets/blob/main/GLYPHSETS.md)
- **GF Latin PriAfrican**: 14 high-population African languages — [GLYPHSETS.md](https://github.com/googlefonts/glyphsets/blob/main/GLYPHSETS.md)
- "GF Latin Pro" (713 glyphs) appears only in a **2017** gftools listing — [gftools 2017](https://github.com/googlefonts/gftools/tree/ead41409bfe154e170dcde47626ce2d66a59878e/Lib/gftools/encodings/GF%20Glyph%20Sets). The current GLYPHSETS.md has no Latin Pro; the Pro tier exists there only for Cyrillic.
- **Adobe Latin**:
  - AL1: Western European
  - AL2: 250 characters, "minimum for **Std** fonts"
  - AL3: adds Central European; "minimum character set for Western **Pro** fonts"
  - AL4: adds Vietnamese, Maltese, Welsh, Esperanto, many African and Pacific languages, transliteration
  - AL5: 1,746 characters, adds IPA/APA and more African languages

  — [adobe-latin-charsets](https://github.com/adobe-type-tools/adobe-latin-charsets), [AL2](http://adobe-type-tools.github.io/adobe-latin-charsets/adobe-latin-2.html), [AL5](https://adobe-type-tools.github.io/adobe-latin-charsets/adobe-latin-5.html)
- **Underware Latin Plus**: 219 languages, about 2.1 billion speakers. Underware gives 436 characters in 2014 — [Underware case study (2014)](https://underware.nl/case-studies/notes-on-latin-plus/) — and 446 on its current page — [Underware Latin Plus](https://underware.nl/latin_plus/info). It includes a validator.
- Enterprise practice examples: Netflix and BBC "800+ languages" (Dalton Maag); Plex 100+ languages plus 9 non-Latin scripts; Samsung One 26 writing systems; Google Sans 20+; SF Pro 150+; Geist 368 — see Q1 sources.

**Styles and weights**
- Production Type: 4–10 styles for most brands, 6 (Light–Black) "ample", 10–20 for large brands — [Creative Review](http://www.creativereview.co.uk/how-to-find-the-right-type-design-partner/)
- Microsoft's Office brief required 6 styles plus companion serif and mono — [Microsoft Design (2024)](https://microsoft.design/articles/behind-the-design-a-deep-dive-into-aptos/)
- Airbnb ships 6 weights with Book and Bold UI-optimized — [Eye on Design (2018)](https://eyeondesign.aiga.org/airbnbs-new-typeface-is-a-case-study-in-unified-accessible-design/)
- IBM ships 8 weights × 4 subfamilies × 2 styles — [IBM](https://www.ibm.com/design/language/typography/typeface/)

**Variable plus static fallbacks**
- GitHub ships static and variable files and recommends variable TTF for desktop and variable WOFF2 for the web — [GitHub Blog (2022)](https://blog.github.com/news-insights/company-news/introducing-mona-sans-and-hubot-sans/)
- Google Fonts: "If a VF exists and the statics are autohinted, then only the variable font is onboarded"; statics are instantiated from the VF for older browsers and the download zip. If the statics are manually hinted, both formats are onboarded — [gf-guide statics](https://googlefonts.github.io/gf-guide/statics.html)
- YouTube V4 moved to static plus variable for loading speed and file size — [design.google](https://design.google/library/youtube-sans-font)

**Vertical metrics consistency (GF schema)** — [gf-guide metrics](https://googlefonts.github.io/gf-guide/metrics.html)
1. Metrics must not be auto-calculated by the editor.
2. They must be identical across the family.
3. On update, line height must visually match the previous release: "It is essential [documents] do not reflow".
4. Set Typo, Hhea and Win.
5. USE_TYPO_METRICS (fsSelection bit 7) must be on.
6. WinAscent/WinDescent = the family's yMax/yMin.
7. Hhea should equal Typo.
8. LineGaps = 0.
9. Caps centred: typoAscender − capHeight = |typoDescender|.
10. Ascender ≥ the tallest Ắ (U+1EAE), even before Vietnamese is supported, because "once the font is published, the vertical metric values cannot be modified".
11. The sum of metrics should be 120–130% of UPM.

- Real-world reason this matters: "spacing set around an icon and text … would render differently between Mac and PC because SF Pro … sits much higher on the baseline than Segoe UI" — [Atlassian (2025)](https://www.atlassian.com/blog/how-we-build/implementing-typography-at-scale-the-journey-behind-the-screens)

**Hinting for Windows (sources disagree)**
- GF policy:
  - static fonts: latest ttfautohint; if results look poor, ship unhinted with gasp 0x000A
  - variable fonts: "GF recommend to not hint variable fonts in general"
  - VTT manual hinting only for families with "over a billion weekly views"

  — [gf-guide statics](https://googlefonts.github.io/gf-guide/statics.html), [gf-guide variable](https://googlefonts.github.io/gf-guide/variable.html)
- DirectWrite's subpixel positioning means "hinting is no longer needed to control the font's spacing". y-direction hinting still reduces blur at reading sizes on low-resolution screens. Recommended gasp: no hinting below 9 ppem, hinting plus symmetric smoothing at 9 ppem and above — [GF VTT variable-hinting guide](https://googlefonts.github.io/how-to-hint-variable-fonts/)
- Counterview (Aaron Bell, 2024): "Manually corrected hinting > No hinting (GASP set to full blur) > Autohinting > Bad hinting". He reviewed Aptos's hinting glyph by glyph, says autohinting non-Latin scripts "pretty much all … needs to be thrown out and redone by hand", and notes that screens under 150 DPI persist. John Hudson: "We mostly do autohinting these days," using semi-automated VTT where needed — [TypeDrawers (2024)](https://typedrawers.com/discussion/5050/manual-hintig-necessary)
- Enterprise practice: Airbnb received "platform specific font hinting" for its Book weight — [Saarinen (2018)](https://karrisaarinen.com/posts/developing-airbnb-cereal/)

**Naming tables**
- GF naming rules: no camelCase, no abbreviations, no all caps; ASCII A–Z, a–z, 0–9 only (no hyphens or underscores); family plus style ≤ 32 characters — [gf-guide requirements](https://googlefonts.github.io/gf-guide/requirements.html)
- Font Bakery checks include `name/mandatory_entries`, `name/version_format`, `fstype`, `use_typo_metrics`, `vertical_metrics`, `vertical_metrics_regressions` and `has_ttfautohint_params` — [Font Bakery googlefonts profile](https://fontbakery.readthedocs.io/en/latest/fontbakery/profiles/googlefonts.html)
- Passing the googlefonts profile is required for onboarding, but some FAILs are "specific to Google Fonts API, not all environments" — [gf-guide QA](https://googlefonts.github.io/gf-guide/qa.html)

**Licensing and embedding (OS/2 fsType) and Office**
- fsType values:
  - 0 = Installable
  - 2 = Restricted (no embedding without permission)
  - 4 = Preview & Print (read-only)
  - 8 = Editable
  - bit 8 = no subsetting
  - bit 9 = bitmap only
  - bits 0–3 must be mutually exclusive from OS/2 v3

  — [OpenType spec OS/2 (Microsoft Learn)](https://learn.microsoft.com/en-us/typography/opentype/spec/os2)
- GF requires fsType 0 for libre fonts — [gf-guide requirements](https://googlefonts.github.io/gf-guide/requirements.html)
- Microsoft 365 Word and PowerPoint can embed fonts on Windows and macOS. Microsoft recommends "OpenType (.OTF) or TrueType (.TTF)", avoiding PostScript, and embedding all characters if others will edit. Embeddability levels are Non-embeddable, Preview/Print, Editable and Installable — [Microsoft Support (current)](https://support.microsoft.com/en-us/office/fonts/benefits-of-embedding-custom-fonts)
- Older guidance: in 2015 Microsoft said embedding was limited to Windows desktop Word, PowerPoint and Publisher, that "most third-party fonts" are Preview/Print, and that most Office fonts are Editable — [Microsoft blog (2015)](https://www.microsoft.com/en-us/copilot/blog/2015/07/06/document-font-embedding-demystified/)
- A community answer says Mac PowerPoint embeds only TrueType-flavoured OpenType (.ttf) — [Microsoft Q&A (2019)](https://learn.microsoft.com/en-us/answers/questions/4977460/embed-fonts-powerpoint-(mac))
- Office cloud fonts are available to M365 subscribers. With custom fonts, Microsoft advises embedding to preserve layout — [Microsoft Support (2025)](https://support.microsoft.com/en-us/office/fonts/cloud-fonts-in-office)

**Accessibility and legibility criteria**
- Atkinson Hyperlegible design principles:
  - "Unambiguous Letterforms" (B8, O0)
  - "Clear Uprights" (1 I i l)
  - "Distinct Pairs" (E/F, p/q mirror forms)
  - "Open Counters"
  - "Spurs and Tails"

  — [Braille Institute](https://www.brailleinstitute.org/freefont/)
- Atkinson versions:
  - original (2019): 4 fonts, 27 languages, 335+ glyphs per style
  - **Next (Feb 2025)**: 7 weights plus italics plus variable, 150+ languages, 370 glyphs per style
  - Mono: 373 glyphs

  — [Braille Institute](https://www.brailleinstitute.org/freefont/), [Braille Institute press release (2025)](https://www.brailleinstitute.org/about-us/news/braille-institute-launches-enhanced-atkinson-hyperlegible-font-to-make-reading-easier/). PRINT gives "4,464 per font" — [PRINT (2025)](https://www.printmag.com/type-tuesday/atkinson-hyperlegible-next-applied-design/), which conflicts with the 370 glyphs per style.
- Brad Scott (Applied Design): Helvetica fails because "you can't tell the difference between an L and an I". The team used "intentional disharmony" and rule-breaking to gain legibility — [PRINT (2025)](https://www.printmag.com/type-tuesday/atkinson-hyperlegible-next-applied-design/)
- Airbnb's UI criteria:
  - distinct letterforms and wide apertures (e/c/o; "Illinois")
  - a large x-height ("fox")
  - a Book weight heavy enough not to disappear
  - a "simple and conservative" texture

  — [Saarinen (2018)](https://karrisaarinen.com/posts/developing-airbnb-cereal/)
- Code fonts: Google Sans Mono's a/o confusion "can actually be catastrophic for code" — [design.google](https://design.google/library/google-sans-flex-font). Intel One Mono was iterated with a low-vision developer panel at every round — [VML](https://www.vml.com/work/the-font-that-saves-eyes)
- WCAG 2.2 SC 1.4.12 Text Spacing (AA): no loss of content or functionality when line height is set to ≥1.5× the font size, paragraph spacing ≥2×, letter spacing ≥0.12×, word spacing ≥0.16×. The values derive from McLeish's research; about 480 languages and scripts were tested; "Changing line height did not separate diacritics from characters". This SC **binds content authors, not fonts** — [W3C Understanding 1.4.12](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html)
- Atlassian raised the minimum heading and body size from 11 px to 12 px, uses a minor-third type scale, and removed ALL CAPS for legibility — [Atlassian (2025)](https://www.atlassian.com/blog/how-we-build/implementing-typography-at-scale-the-journey-behind-the-screens)

**Performance (web)** — observed distributions, not budgets — [Web Almanac 2025 Fonts](https://almanac.httparchive.org/en/2025/fonts)
- Median font file is about 35–36 KB; p75 in the mid-70s KB; p90 about 115–116 KB; p99 in the hundreds of KB, mostly from CJK, icon or unsubsetted fonts.
- WOFF2 accounts for about 65% of font **requests** in 2025. The 2024 figure of 81% desktop / 78% mobile counted **sites** using WOFF2 — [Web Almanac 2024](https://almanac.httparchive.org/en/2024/fonts). The two metrics differ, so this is not a decline.
- Variable fonts are used on **39.4% of desktop / 41.3% of mobile** sites (2025), up from about 33–34% in 2024.
- `font-display: swap` appears on about 50% of pages. About 72% of sites self-host at least one font. In 2024, self-hosted requests were only about 58% WOFF2.

**Brand expression attributes (examples of how briefs are worded)**
- Airbnb: "human, friendly, welcoming, creative professionalism" — [Saarinen](https://karrisaarinen.com/posts/developing-airbnb-cereal/)
- Samsung One: Reliable & Accessible / Contemporary & Innovative / Human & Enduring / Integrated & Expert — [Samsung](https://news.samsung.com/global/design-story-samsungone-the-new-universal-typeface-for-samsung)
- Vercel Geist: legibility, modern aesthetic, "techy vibe", consistency — [Basement](https://basement.studio/post/the-birth-of-geist-a-typeface-crafted-for-the-web)
- Figma: "opinionated" — [Figma](https://www.figma.com/blog/the-story-of-creating-figma-sans/)
- Mailchimp: "Smart but not stuffy. Goofy but definitely aced its SATs" — [Commercial Type](https://commercialtype.com/news/means_for_mailchimp)
- Edward Jones: "Genuine and trustworthy; Approachable and familiar; Geometric with a human touch; Legible, readable, and accessible; Distinct from competitors" — [Deeds (2026)](https://stevendeeds.com/articles/ej-sans/)

**Design system integration**
- Atlassian tokenized typography first with "no visual changes", so that new fonts became "as easy as flipping a switch to a new theme". It also chose a UI and mono pair with the same baseline and similar stroke widths and x-heights — [Atlassian (2025)](https://www.atlassian.com/blog/how-we-build/implementing-typography-at-scale-the-journey-behind-the-screens)
- Airbnb's DLS references typographic styles in every component. Rollout used a feature flag, 11k screenshots and an A/B test — [Airbnb Design via Medium (2018)](https://medium.com/airbnb-design/working-type-81294544608b)
- IBM shipped a type scale for responsive displays with Plex — [Fast Company (2017)](https://www.fastcompany.com/90150350/ibms-quest-to-design-the-helvetica-of-the-21st-century)
- Edward Jones integrated EJ Sans into the AXIOM design system under a one-year licence deadline — [Deeds (2026)](https://stevendeeds.com/articles/ej-sans/)

**Governance and versioning**
- Under GF policy, vertical metrics are frozen after onboarding (`vertical_metrics_regressions` check), and updates must not reflow documents — [gf-guide metrics](https://googlefonts.github.io/gf-guide/metrics.html)
- GitHub publishes semver releases with changelogs (v2.0, v2.0.08). Instance renames such as Narrow→Condensed are documented — [Mona Sans releases](https://github.com/github/mona-sans/releases)
- IBM treats GitHub/npm as the source of truth and warns that third-party libraries lag — [IBM](https://www.ibm.com/design/language/typography/typeface/)
- Atlassian gates brand-font downloads behind authentication — [Atlassian Design](https://atlassian.design/foundations/typography)
- Mailchimp ships a fallback stack for its brand font — [Mailchimp](https://ux.mailchimp.com/patterns/typography)
- License-compliance exposure on retail fonts is real:
  - Monotype audits reported in the high six figures (anecdotal) — [Hacker News (2025)](https://news.ycombinator.com/item?id=46130187)
  - NBCU/Chalet claim of $3.5M (2012) and Production Type v. Nike (2023), as reported by a vendor blog — [Fontfabric (2026)](https://www.fontfabric.com/blog/enterprise-font-licensing-compliance-and-risk/)

### Inferences (draft acceptance criteria for the agentic custom-font lab)
Each item marks its basis: [Std] = a published standard or tool check; [Practice] = observed enterprise practice; [Inference] = derived here.
1. **Coverage gates.**
   - GF Latin Core is the floor [Std].
   - Default target: **Core + Vietnamese + Plus**, which is Google's own commission level [Std].
   - Optional tiers: GF African/PriAfrican, Adobe Latin 3 (Pro minimum) or 4, Underware Latin Plus (219 languages) [Std].
   - Validate with Font Bakery `shape_languages` and Underware's validator [Std/Practice].
2. **Family structure.**
   - Variable master source with ≥2 masters per axis.
   - Ship VF plus instantiated statics.
   - Minimum: wght (e.g. 300–800, so 6+ named instances), roman and italic/oblique, and opsz or separate Text/Display cuts [Practice: Uber, TikTok, Figma, Meta, Google, Mona].
   - Optional: wdth and a mono companion [Practice].
3. **Metrics.** Pass the full GF vertical-metrics schema: USE_TYPO_METRICS on, LineGap 0, Win = bbox, Hhea = Typo, ascender ≥ Ắ, 120–130% of UPM. Freeze metrics per major version [Std].
4. **Rendering.**
   - Static TTFs autohinted.
   - VFs unhinted with gasp set to symmetric smoothing, unless a client targets low-DPI Windows. In that case escalate to VTT or human review [Std vs Practice disagreement].
   - Run rendering snapshots in DirectWrite, Core Text and FreeType [Inference].
5. **Metadata.** GF-style naming (≤32 characters, ASCII), correct name IDs and version string, a configurable fsType per licence (0 for open source; 8 Editable for proprietary brand fonts so Office embedding works) [Std/Inference].
6. **Formats per surface.**
   - Web: WOFF2, VF plus subsets [Practice].
   - Desktop: OTF and TTF [Practice].
   - Office and PowerPoint: TTF-flavoured with fsType that allows embedding [Std/Practice].
   - Mobile apps: TTF/OTF bundled (Airbnb on iOS, Android and Web) [Practice].
7. **Legibility tests.**
   - Automated confusability checks on I/l/1/|, O/0/o, rn/m, a/o, b/d/p/q, B/8, S/5, cl/d, at small ppem and in mono [Inference, from Atkinson principles, Airbnb, Google Sans Mono].
   - x-height ratio and aperture metrics reported, with thresholds set per brief [Inference].
   - WCAG 1.4.12 stress render (line-height 1.5, +0.12em tracking, +0.16em word spacing): no glyph collisions or diacritic clipping [Inference from W3C].
8. **Performance budget.** Report KB per WOFF2 instance and per VF. Flag files above the Web Almanac p75 (~75 KB) for a single Latin style and above p90 (~115 KB) for a Latin VF. These thresholds are inferred, not a standard [Inference].
9. **Brand fit.** Score candidates in client context (UI mock-ups and colours), not alphabets. Include a "content-first" check against overpowering personality [Practice: Monotype, YouTube, Airbnb].
10. **Deliverables.**
    - Font files.
    - Specimen.
    - Usage guide with a type scale and tokens (size, line height, tracking per opsz).
    - Fallback stacks with metric-matched fallbacks.
    - Changelog/semver.
    - Licence document [Practice: IBM, Atlassian, Mailchimp, Resistenza, GitHub].

### Gaps
- **Email**: no authoritative source was retrieved on custom-font support across email clients. Mailchimp's fallback stack is the only related evidence. Needs separate research.
- **Mobile app** packaging specs (iOS/Android, Dynamic Type mapping) were not covered in the retrieved sources.
- **Empirical legibility thresholds**: no Braille Institute or peer-reviewed study with numeric thresholds (x-height ratio, aperture size) was retrieved, and Atkinson gives principles, not metrics. The BBC cites "neurological research" without detail.
- No public enterprise **governance** documents beyond the examples above: no RACI, deprecation policy or font-ops workflow.
- No authoritative KB-per-weight budget published by any enterprise.

---

## 4. What brand and enterprise design leaders say about trade-offs

### Takeaway
The conversation in 2025–2026 is dominated by three threads.
- **Licensing economics.** Metered subscriptions, Monotype's consolidation and steep renewal hikes make owning a font look cheaper within about 2 years.
- **Blanding.** The fear that every custom sans looks the same, or rests on a single "disposable" gimmick.
- **System design.** Variable fonts and optical sizes increasingly replace the old "brand display face plus neutral UI face" pairing, though many brands still run a pair: Mailchimp, Atlassian, GitHub, YouTube.

Leaders consistently advise restraint: "as few styles as possible", semi-custom when that is enough, and "avoid trends at all costs".

### Cited Findings

**Licensing cost vs owning**
- Monotype pricing (as reported):
  - $2,500/yr for 3 typefaces and 1.5M monthly page views
  - "Standard" plan **$20,500/yr**: 5 users, 5 fonts ("any variable font counts as five"), 20M page views and **10M** ad impressions
  - compared with a one-time Dinamo licence of about **$10,500** for a 5,000-employee company

  — [Elizabeth Goodspeed, It's Nice That (Oct 2025)](https://www.itsnicethat.com/articles/elizabeth-goodspeed-on-why-design-studios-are-making-fonts-graphic-design-231025)

  A second source describes the same Standard plan as 20M **monthly** page views, **100M** ad impressions and 5 apps, and quotes Monotype: you can "buy additional fonts, seats, web page views, ad impressions, and applications as needed" — [Studio Nine (Nov 2026)](https://studionine.agency/insights/font-licensing-costs). **The sources conflict, and Monotype's pricing page could not be retrieved.**
- After acquiring Fontworks, Monotype ended the $380/yr LETS game plan; the replacement costs $20,500/yr (5 apps, 25k registered users each) — [Game Developer (Dec 2025)](https://www.gamedeveloper.com/business/american-company-is-overcharging-japanese-devs-for-japanese-language-fonts)
- pixiv's contract cost rose **14.1×** a year. The company ran a year-long "de-Monotype" migration — [pixiv inside (May 2026, Japanese)](https://inside.pixiv.blog/2026/05/12/123000)
- Edward Jones faced a ~2,000% renewal increase. A custom font cost about two years of the escalated licence — [Deeds (2026)](https://stevendeeds.com/articles/ej-sans/)
- Koto (Dylan Young): "really troubling stories around subscription licenses". Jessica Walsh: custom gives "full exclusivity for a fraction of the cost". Cheaper tooling (Glyphs €299) lets studios prototype type in-house — [It's Nice That (2025)](https://www.itsnicethat.com/articles/elizabeth-goodspeed-on-why-design-studios-are-making-fonts-graphic-design-231025)
- Koto's new foundry CC Type sells a one-time licence by company size "with no subscriptions, renewal fees, traffic limits" — [Koto (Jul 2026)](https://koto.com/latest/koto-launches-cctype-typeface)
- Sharp Type's retail tiers illustrate metering: web licences $60–900/yr by pageviews, app licences $60–360/yr by downloads. "We had a big restaurant chain, they bought a $50 license … and we ended up in a Super Bowl commercial" — [Freakonomics (2024)](https://freakonomics.com/podcast/fonts/)
- JKR's Katie Ewer on Netflix Sans: "This isn't about building brand equity. It's about using design to improve the bottom line". She predicted a "rush on typography studios" if impression-based licensing spreads — [Marketing-Interactive (2018)](https://www.marketing-interactive.com/netflix-creates-new-font-to-save-millions-from-licensing-costs/)

**Personality vs neutrality and "blanding"**
- Kris Sowersby calls single-gimmick brand fonts "disposable". YouTube Sans, despite its play-button cuts, "remains a fairly generic sans". Many studio-made fonts are "undercooked … rough kerning, limited language support" or "boring". Flavia Zimbardi says semi-custom is "more beneficial to the client". Sowersby also says brands treat type like a "seasonal asset" — [It's Nice That (2025)](https://www.itsnicethat.com/articles/elizabeth-goodspeed-on-why-design-studios-are-making-fonts-graphic-design-231025)
- D&AD panel on blanding (Oct 2025):
  - Nadine Chahine: "If a common chapter in all brands' stories is that they start to look the same, then we're losing something"
  - Shaun Loftman (Landor & Fitch) blames speed and digitisation, and says clients are becoming "more understanding of the time and cost of making custom type"
  - Paul Barnes (Commercial Type): sans serifs are "like blue jeans … our best sellers", and the problem is "the kinds of sans serifs … a lot of neo-grotesques"

  — [D&AD (2025)](http://dandad.org/insights/features/beyond-sans-serif-how-type-can-move-blanding-awards-insights)
- Production Type's Levée: "There's a snowflake effect … Everyone seems to be different, but they look kind of the same". Type "can be good or interesting, but rarely both" — [Creative Review](http://www.creativereview.co.uk/how-to-find-the-right-type-design-partner/)
- Grilli Type's GT Era (Dec 2025) is "a reaction to the terribly bland branding we're surrounded by everyday" — [It's Nice That (2025)](https://www.itsnicethat.com/articles/grilli-type-gt-era-type-design-project-091225)
- Sarah Hyndman calls the 2010s "global generic" logo sans and argues "readability is not a primary requirement of a logo" — [Type Tasting (2023)](https://www.typetasting.com/blog-1/2023/4/26/once-more-with-feeling-part1)
- In-house lessons:
  - YouTube Sans "overpowered the content"
  - Airbnb "toned down some of Cereal's more expressive forms": "Type that's too decorated or playful can distract"
  - Atlassian "gradually ditched" eccentric ideas "in favor of things that were a bit more on the neutral side"

  — [design.google](https://design.google/library/youtube-sans-font), [Saarinen](https://karrisaarinen.com/posts/developing-airbnb-cereal/), [OH no Type](https://ohnotype.co/custom/atlassian)
- Spotify's Wängelin: "People … are pivoting away from things that feel too perfect", and the key to longevity is "avoiding trends at all costs" — [It's Nice That (2024)](https://www.itsnicethat.com/articles/spotify-dinamo-new-typeface-spotify-mix-project-230524), [Fast Company (2024)](https://www.fastcompany.com/91128939/heres-why-your-spotify-looks-different-today)
- Press reception can be harsh. The Verge called Netflix Sans "a knock-off Helvetica" — [The Verge (2018)](https://www.theverge.com/2018/3/21/17147170/netflix-sans-custom-font-typeface). TikTok users were "mad" at TikTok Sans on rollout — [Fast Company (2023)](https://www.fastcompany.com/90902274/people-are-mad-about-tiktoks-great-new-font)

**Single superfamily vs pairs**
- One family "from button to billboard": Airbnb — [Fast Company (2018)](https://www.fastcompany.com/90172242/exclusive-airbnbs-new-font-holds-the-secret-to-designs-future); Spotify Mix covers app, marketing and wordmark — [It's Nice That (2024)](https://www.itsnicethat.com/articles/spotify-dinamo-new-typeface-spotify-mix-project-230524)
- Google called its two-font Google Sans plus Roboto system "a compromise". It moved to Google Sans Text and then to Flex with opsz — [design.google](https://design.google/library/google-sans-flex-font)
- Pairs persist:
  - Mailchimp: Means for expression, Graphik for UI, "purposefully plain" — [Mailchimp](https://ux.mailchimp.com/patterns/typography)
  - Atlassian: Charlie for brand, an Inter derivative for UI — [Atlassian (2025)](https://www.atlassian.com/blog/how-we-build/implementing-typography-at-scale-the-journey-behind-the-screens)
  - GitHub: Mona primary, Hubot expressive — [GitHub (2022)](https://blog.github.com/news-insights/company-news/introducing-mona-sans-and-hubot-sans/)
  - YouTube Sans paired with Roboto — [design.google](https://design.google/library/youtube-sans-font)
- Production Type: a loud display face "can work in a single style when used in conjunction with another typeface that can speak more softly" — [Creative Review](http://www.creativereview.co.uk/how-to-find-the-right-type-design-partner/)

**Variable fonts adoption as a brand tool**
- Spotify: "Being able to go from condensed to extended gives you an ability to communicate so many more emotions" — [It's Nice That (2024)](https://www.itsnicethat.com/articles/spotify-dinamo-new-typeface-spotify-mix-project-230524)
- Figma: "Fonts are software". Width can be adjusted gradually for translated text to avoid bad line breaks — [Figma (2024)](https://www.figma.com/blog/the-story-of-creating-figma-sans/)
- Google Sans Flex is "a power tool for expression" with grade and roundness axes — [design.google](https://design.google/library/google-sans-flex-font)
- YouTube uses grades for dark and overlay backgrounds — [design.google](https://design.google/library/youtube-sans-font)
- TikTok has a dark-mode axis — [Fast Company (2023)](https://www.fastcompany.com/90902274/people-are-mad-about-tiktoks-great-new-font)
- Web-wide variable font usage is about 40% of sites in 2025 — [Web Almanac 2025](https://almanac.httparchive.org/en/2025/fonts)

**Open vs proprietary**
- GitHub: "we don't need to be the only ones that have access to the elements that make GitHub, GitHub" — [GitHub (2022)](https://blog.github.com/news-insights/company-news/introducing-mona-sans-and-hubot-sans/)
- IBM: "If shoe stores or coffee shops … are using it for their identity, awesome" — [Fast Company (2017)](https://www.fastcompany.com/90150350/ibms-quest-to-design-the-helvetica-of-the-21st-century)
- Google open-sourced Google Sans in 2025 to reduce cross-app fragmentation — [design.google](https://design.google/library/google-sans-flex-font)
- Intel One Mono was open-sourced to "build trust with developers" — [VML](https://www.vml.com/work/the-font-that-saves-eyes)

### Inferences
- The economic case is now framed as **payback period**. Owning beats metered licensing within about 2 years at enterprise scale (Edward Jones), and the risk is renewal shocks after foundry consolidation (Monotype–H&Co, Monotype–Fontworks). An agentic lab's value proposition should state cost and time against that ~2-year licensing benchmark.
- The quality critique (undercooked kerning, thin language support, single gimmick) is exactly what an automated pipeline risks producing at scale. Acceptance criteria should therefore weight **skeleton-level distinctiveness**, spacing/kerning QA and coverage over surface motifs.
- The industry is moving toward **one variable family with opsz, and wdth or grade axes**. Pairing remains valid when expression and UI needs diverge sharply. The lab should support both and recommend from the brief.

### Gaps
- No quantitative survey data (e.g. % of Fortune 500 with custom fonts, or average licensing spend) was found.
- Monotype's current published plan terms could not be verified from Monotype directly; the reported figures conflict.
- No Brand New/UnderConsideration written review on these specific custom fonts was retrieved; only a podcast transcript fragment of unclear attribution was found.
- No conference-talk transcripts (e.g. TYPO Labs, ATypI 2024–2026) on enterprise acceptance were retrieved.
