Client: SWAN Public Health Awareness and Research Trust (Registration No. 123/2026), Patamata Lanka, Vijayawada - 520010, Andhra Pradesh, India. Trust phone 7995979999. WhatsApp enquiry number 8309841129 (must be editable from admin).
Tagline: Serving Humanity, Promoting Health, Creating Awareness.
Output: a single-page public website plus a separate admin dashboard at /admin. Demo-grade, but built like a real product.

HARD CONSTRAINTS
- React 18 + Vite + TypeScript (strict). React Router with HashRouter so it works on any static host. Framer Motion for animation. lucide-react for icons. Zustand for state. @fontsource-variable packages for self-hosted fonts. Keep dependencies minimal and justified.
- No backend, no API calls, no database server, no payments, no analytics, no third-party embeds. Everything runs in the browser.
- NO emojis anywhere: UI, content, code comments, commit messages, README. Use line icons or custom SVG. Add an npm script "check:emoji" that fails if an emoji is found in src/ or docs/.
- Images will be added later into public/images/. Never hardcode a dependency on an image existing. Every image must go through one <SmartImage> component that shows a refined neutral placeholder if the file is missing.
- All site content lives in one typed content model, never hardcoded in components.

CONTENT TO SEED (use plain, warm, specific language, no marketing filler)
- About: non-profit serving people in need, promoting health awareness, accessible healthcare, support in crises. Belief: healthcare and education are fundamental to a dignified life.
- Mission: to serve, educate and empower communities through free medical care, health awareness, preventive healthcare, educational programmes, disaster relief, food and essential support, and community welfare.
- Vision: "A healthier, better-informed and more compassionate society where every individual has access to basic healthcare, awareness and humanitarian support."
- Founder 1: Dr. Swapna Sri Boppana, Chairperson and Director. Internal Medicine physician, 20 years of experience. Founder and Consultant Physician of Swapna Hospitals, Vijayawada. Earlier Swapna Clinic and reputed Vijayawada hospitals; Al Tai Medical Centre, Doha (Internal Medicine and Cardiology). Cared for large numbers of patients during COVID-19. Vision quote: "To make healthcare, health education and humanitarian support accessible to every person, especially those who are underserved and in need."
- Founder 2: Mr. Boppana Nageswara Rao, Trustee and Philanthropist. Entrepreneur who has supported the education of many economically disadvantaged students and families; believes education transforms lives.
- Services (6): Free Medical Camps; Health Awareness and Education; Humanitarian and Disaster Relief (food and medicines during the 2024 Vijayawada floods); Summer Support (buttermilk and drinking water); Winter Support (blankets and sweaters for people on the roadside); Educational Awareness (health, hygiene, preventive care, healthy lifestyles in schools).
- Camps: (1) Kodhanda Ramalayam, Thadigadapa, 21 June 2026, 76 beneficiaries, team arrived about 8:45 AM; services: general medicine, orthopaedic and physiotherapy consultations, BP, GRBS (random blood sugar), Hb%, free medicines. (2) Zilla Parishad Primary School, Manthena, Kankipadu Mandal, 5 July 2026, 9:30 AM to 3:30 PM, 71 beneficiaries; blood sugar, BP, haemoglobin, ECG, bone mineral density, general medicine and orthopaedic consultations, free medicines; haemoglobin levels generally good. (3) ZPHS Penamanuru, 9:00 AM to 4:00 PM, date and count not yet provided (show as "To be announced" and editable); general medicine consultation, free medicines per prescription.
- Outreach (8): Siddhartha Educational Institutions Poranki; Krishna Veni School Patamata Lanka; Durga Malleswari Mahila Kalasala Vuyyuru; Chaitanya Schools; Lawyers' associations; Retired Officers' associations; Siddhartha walkers' association; Polytechnic college walkers' association.
- Testimonials: two seeds (Thadigadapa patient; Manthena villager). Mark the Manthena one with a visible "sample" flag in the data model so the admin can see it needs real consent.
- Impact stats: 3 camps, 147 people benefited (76 + 71), 8 schools and associations reached. All editable.

DESIGN DIRECTION (applies to every stage)
- Calm, trustworthy, human. Palette from the logo, softened: ink #10233F, navy #0B2D6B, leaf green #4A8F2A, sky #2F80C4, mist #EEF4F8, paper #FBFCFD, line #D8E2EA. Define as CSS variables. Neutrals do most of the work; colour accents are used sparingly.
- Typography: Fraunces (headings, use optical size axis) + Public Sans (body). Define a fluid type scale with clamp(). Body line length under 70ch.
- Must NOT look AI-generated. Avoid: identical rounded-card grids everywhere, gradient text, glassmorphism, blurred colour blobs, heavy drop shadows, all-caps eyebrow labels above every heading, numbered 01/02/03 markers on non-sequences, generic copy. Use varied section layouts, editorial hierarchy, hairline dividers, generous whitespace, at most two border radii (4px and 12px), and a consistent 4/8px spacing scale.
- Motion: smooth and restrained. Easing cubic-bezier(0.22, 1, 0.36, 1), 400 to 600ms, 12 to 16px reveal distance. One orchestrated hero entrance, subtle scroll reveals, hover and focus transitions only on interactive elements, animated route transitions in admin. Respect prefers-reduced-motion everywhere.
- Quality floor: responsive from 320px up, visible keyboard focus, semantic HTML, WCAG AA contrast, no layout shift.

Publishing: the admin's browser talks directly to the GitHub REST API (api.github.com) using a fine-grained GitHub key stored encrypted on the admin's device and unlocked with a PIN. No backend. The public site reads content from content/site.json built into the site. Content and uploads are changed only through the admin dashboard, never by hand in code branches.
