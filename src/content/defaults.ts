import type { SiteContent } from './schema';

export const CONTENT_SCHEMA_VERSION = 9;

export const DEFAULT_SITE_CONTENT: SiteContent = {
  version: CONTENT_SCHEMA_VERSION,
  updatedAt: '2026-07-05T12:00:00.000Z',
  settings: {
    trustName: 'SWAN Public Health Awareness and Research Trust',
    shortName: 'SWAN Trust',
    registrationNumber: '123/2026',
    tagline: 'Serving Humanity, Promoting Health, Creating Awareness.',
    phone: '7995979999',
    whatsappNumber: '917995979999',
    whatsappDefaultMessage:
      'Hello SWAN Trust, I would like to connect regarding your community health programmes.',
    email: '',
    googleMapsUrl: '',
    socialLinks: [],
    navCtaLabel: 'Contact Us',
    navCtaTarget: 'contact',
    address: {
      line1: 'Patamata Lanka',
      city: 'Vijayawada',
      postalCode: '520010',
      state: 'Andhra Pradesh',
      country: 'India',
    },
    logoImage: {
      src: '/images/Trust Logo.jpeg',
      alt: 'SWAN Public Health Awareness and Research Trust emblem',
      caption: 'SWAN Trust official emblem',
    },
  },
  theme: {
    ink: '#3A4258',
    navy: '#0B2D6B',
    midnight: '#081A3D',
    leaf: '#E0B341',
    darkGold: '#8A6A12',
    sky: '#081A3D',
    ctaText: '#F7F3EA',
    ctaHoverBg: '#E0B341',
    ctaHoverText: '#081A3D',
    mist: '#EFE5CF',
    paper: '#F7F3EA',
    line: '#D8CEB8',
    headingFont: 'fraunces',
    bodyFont: 'inter',
  },
  navigation: [
    { id: 'nav-about', label: 'About', targetSectionId: 'about', visible: true, order: 1 },
    { id: 'nav-services', label: 'Services', targetSectionId: 'services', visible: true, order: 2 },
    { id: 'nav-camps', label: 'Camps', targetSectionId: 'camps', visible: true, order: 3 },
    { id: 'nav-outreach', label: 'Outreach', targetSectionId: 'outreach', visible: true, order: 4 },
    { id: 'nav-contact', label: 'Contact', targetSectionId: 'contact', visible: true, order: 5 },
  ],
  sectionOrder: [
    'hero',
    'moments',
    'about',
    'founders',
    'services',
    'camps',
    'outreach',
    'testimonials',
    'gallery',
    'getInvolved',
    'contact',
  ],
  sections: [
    { id: 'hero', label: 'Hero', visible: true, order: 1 },
    { id: 'moments', label: 'Moments of care', visible: true, order: 2 },
    { id: 'about', label: 'About, Mission and Vision', visible: true, order: 3 },
    { id: 'founders', label: 'Founders and Trustees', visible: true, order: 4 },
    { id: 'services', label: 'Core Services', visible: true, order: 5 },
    { id: 'camps', label: 'Medical Camps', visible: true, order: 6 },
    { id: 'outreach', label: 'Community Outreach', visible: true, order: 7 },
    { id: 'testimonials', label: 'Community Voices', visible: true, order: 8 },
    { id: 'gallery', label: 'Field Gallery', visible: true, order: 9 },
    { id: 'getInvolved', label: 'Get Involved', visible: true, order: 10 },
    { id: 'contact', label: 'Contact', visible: true, order: 11 },
    { id: 'stats', label: 'Impact Summary', visible: false, order: 12 },
  ],
  hero: {
    headline: 'SWAN Public Health Awareness and Research Trust',
    subheadline:
      'A non-profit charitable trust in Vijayawada bringing free medical consultations, preventive health awareness, and timely humanitarian relief to communities in need.',
    primaryCtaLabel: 'Our Medical Camps',
    primaryCtaTarget: 'camps',
    secondaryCtaLabel: 'Contact Us',
    secondaryCtaTarget: 'contact',
    highlightNote: 'Registration No. 123/2026',
    scrollCueLabel: 'Scroll to explore',
    image: {
      src: '/images/brand/hero-community.jpg',
      alt: 'SWAN Trust medical team consulting with community members during a village health camp',
      caption: 'Community healthcare outreach in Krishna district',
    },
  },
  moments: {
    heading: 'Moments of care',
    subtitle: 'Scenes from our medical camps, school outreach, and seasonal community drives.',
    speed: 'normal',
    direction: 'left',
    items: [
      {
        id: 'moment-1',
        caption: 'Free health check-ups in rural villages',
        image: {
          src: '/images/gallery/scroll-1.webp',
          alt: 'Free health check-ups in rural villages',
        },
      },
      {
        id: 'moment-2',
        caption: 'Health and hygiene awareness in schools',
        image: {
          src: '/images/gallery/scroll-2.webp',
          alt: 'Health and hygiene awareness in schools',
        },
      },
      {
        id: 'moment-3',
        caption: 'Free medicines for those who need them',
        image: {
          src: '/images/gallery/scroll-3.webp',
          alt: 'Free medicines for those who need them',
        },
      },
      {
        id: 'moment-4',
        caption: 'Buttermilk and water through the summer',
        image: {
          src: '/images/gallery/scroll-4.webp',
          alt: 'Buttermilk and water through the summer',
        },
      },
      {
        id: 'moment-5',
        caption: 'Blankets and warmth through the winter',
        image: {
          src: '/images/gallery/scroll-5.webp',
          alt: 'Blankets and warmth through the winter',
        },
      },
      {
        id: 'moment-6',
        caption: 'Food and medicines in times of crisis',
        image: {
          src: '/images/gallery/scroll-6.webp',
          alt: 'Food and medicines in times of crisis',
        },
      },
    ],
  },
  statsSection: {
    heading: 'Community reach to date',
    statementTitle: 'Continuous relief beyond camp days',
    statementBody:
      'Emergency food and medicines during the 2024 Vijayawada floods, summer buttermilk and water points, and winter roadside blankets.',
  },
  stats: [
    {
      id: 'stat-camps',
      value: '3',
      numericValue: 3,
      label: 'Medical camps',
      detail: 'Thadigadapa and Manthena completed; Penamaluru scheduled next.',
    },
    {
      id: 'stat-beneficiaries',
      value: '147',
      numericValue: 147,
      label: 'People benefited',
      detail: '76 patients at Thadigadapa and 71 villagers at Manthena.',
    },
    {
      id: 'stat-outreach',
      value: '8',
      numericValue: 8,
      label: 'Schools and associations reached',
      detail: 'Schools, colleges, walkers groups, and civic associations.',
    },
  ],
  about: {
    heading: 'Healthcare and education as the foundation of a dignified life',
    summary:
      'SWAN Public Health Awareness and Research Trust is a non-profit organisation serving people in need, promoting public health awareness, expanding access to basic healthcare, and standing beside communities during crises.',
    belief:
      'We hold a simple conviction: healthcare and education are fundamental to a dignified life, and no family should be left without basic medical guidance or essential support.',
    missionHeading: 'Our Mission',
    missionStatement:
      'To serve, educate and empower communities through free medical care, health awareness, preventive healthcare, educational programmes, disaster relief, food and essential support, and community welfare.',
    visionHeading: 'Our Vision',
    visionQuote:
      'A healthier, better-informed and more compassionate society where every individual has access to basic healthcare, awareness and humanitarian support.',
    pillars: [
      {
        id: 'pillar-care',
        title: 'Accessible clinical care',
        description:
          'Doctor-led medical camps offering consultations, essential diagnostics, and free medicines directly in neighbourhoods and villages.',
      },
      {
        id: 'pillar-prevention',
        title: 'Preventive health education',
        description:
          'Practical sessions in schools, colleges, and community associations focused on hygiene, nutrition, and early screening.',
      },
      {
        id: 'pillar-relief',
        title: 'Timely humanitarian support',
        description:
          'Direct distribution of food, clean drinking water, medicines, and seasonal protection during floods, extreme heat, and winter.',
      },
    ],
  },
  foundersSection: {
    heading: 'Trust Leadership',
    intro: 'Guided by clinical experience and long-standing community philanthropy in Vijayawada.',
  },
  founders: [
    {
      id: 'founder-swapna',
      name: 'Dr. Swapna Sri Boppana',
      role: 'Chairperson and Director',
      credentials: 'Internal Medicine Physician | 20 years of clinical experience',
      bio: 'Dr. Swapna Sri Boppana is an Internal Medicine physician with two decades of experience in primary and hospital care. She is the Founder and Consultant Physician of Swapna Hospitals in Vijayawada, having earlier served at Swapna Clinic, reputed hospitals across Vijayawada, and Al Tai Medical Centre in Doha across Internal Medicine and Cardiology. During the COVID-19 pandemic, she cared for large numbers of patients through sustained clinical service.',
      highlights: [
        'Founder and Consultant Physician, Swapna Hospitals, Vijayawada',
        'Former physician at Al Tai Medical Centre, Doha (Internal Medicine and Cardiology)',
        '20 years in Internal Medicine, preventive care, and pandemic response',
      ],
      visionQuote:
        'To make healthcare, health education and humanitarian support accessible to every person, especially those who are underserved and in need.',
      image: {
        src: '/images/founders/dr-swapna-sri-boppana.jpg',
        alt: 'Portrait of Dr. Swapna Sri Boppana, Chairperson and Director of SWAN Trust',
      },
    },
    {
      id: 'founder-nageswara-rao',
      name: 'Mr. Boppana Nageswara Rao',
      role: 'Trustee and Philanthropist',
      credentials: 'Entrepreneur and Education Supporter',
      bio: 'Mr. Boppana Nageswara Rao is an entrepreneur and philanthropist who has quietly supported the education of many economically disadvantaged students and families. Guided by the belief that education transforms lives over generations, he anchors the trust’s community welfare and student-focused initiatives.',
      highlights: [
        'Long-standing support for economically disadvantaged students and families',
        'Advocate for community-level education alongside preventive health',
        'Trustee guiding humanitarian relief and seasonal welfare drives',
      ],
      image: {
        src: '/images/founders/mr-boppana-nageswara-rao.jpg',
        alt: 'Portrait of Mr. Boppana Nageswara Rao, Trustee and Philanthropist of SWAN Trust',
      },
    },
  ],
  servicesSection: {
    heading: 'What we do',
    intro:
      'Six practical areas of community care spanning free clinical camps, preventive health sessions, and seasonal or emergency relief.',
  },
  services: [
    {
      id: 'svc-medical-camps',
      title: 'Free Medical Camps',
      category: 'medical',
      iconName: 'stethoscope',
      summary:
        'Multi-specialty screening camps bringing doctors, diagnostic checks, and free prescribed medicines to villages and urban neighbourhoods.',
      details:
        'Consultations in general medicine, orthopaedics, and physiotherapy, paired with blood pressure, blood sugar, haemoglobin, ECG, and bone mineral density checks where needed.',
    },
    {
      id: 'svc-health-awareness',
      title: 'Health Awareness and Education',
      category: 'awareness',
      iconName: 'book-open',
      summary:
        'Plain-language guidance on managing chronic conditions, recognising early warning signs, and building everyday preventive habits.',
      details:
        'Delivered in partnership with local associations, senior citizen networks, and walkers groups across Vijayawada and nearby mandals.',
    },
    {
      id: 'svc-disaster-relief',
      title: 'Humanitarian and Disaster Relief',
      category: 'relief',
      iconName: 'heart-handshake',
      summary:
        'Rapid response with food packets, clean essentials, and emergency medicines when families face sudden displacement or crisis.',
      details:
        'During the 2024 Vijayawada floods, the trust team reached affected areas to supply food and essential medicines to stranded residents.',
      featuredNote: 'Active response during the 2024 Vijayawada floods',
    },
    {
      id: 'svc-summer-support',
      title: 'Summer Support',
      category: 'seasonal',
      iconName: 'sun',
      summary:
        'Seasonal hydration points offering cool buttermilk and safe drinking water to commuters, daily-wage workers, and pedestrians.',
      details:
        'Set up during peak summer heat waves to reduce dehydration and heat stress among people working outdoors.',
    },
    {
      id: 'svc-winter-support',
      title: 'Winter Support',
      category: 'seasonal',
      iconName: 'cloud-snow',
      summary:
        'Distribution of warm blankets and sweaters for people sleeping or working along roadsides during cold winter nights.',
      details:
        'Organised directly across Vijayawada streets to reach elderly residents and families without adequate winter shelter.',
    },
    {
      id: 'svc-educational-awareness',
      title: 'Educational Awareness',
      category: 'education',
      iconName: 'graduation-cap',
      summary:
        'Interactive sessions in schools and colleges covering personal hygiene, preventive healthcare, nutrition, and healthy daily routines.',
      details:
        'Designed for students and teachers to foster lifelong health literacy alongside academic growth.',
    },
  ],
  campsSection: {
    heading: 'Medical camps',
    intro:
      'Neighbourhood and village camps led by physicians and volunteers, offering consultations, screening diagnostics, and free prescribed medicines.',
    readStoryLabel: 'Read the full story',
    tbaLabel: 'To be announced',
    homeLimit: 3,
    viewAllLabel: 'View all camps',
  },
  camps: [
    {
      id: 'camp-thadigadapa',
      title: 'Kodhanda Ramalayam Medical Camp',
      venue: 'Kodhanda Ramalayam',
      location: 'Thadigadapa',
      dateDisplay: '21 June 2026',
      isoDate: '2026-06-21',
      timeWindow: 'Team arrived around 8:45 AM',
      beneficiariesCount: 76,
      beneficiariesDisplay: '76 beneficiaries',
      status: 'completed',
      servicesProvided: [
        'General medicine consultation',
        'Orthopaedic consultation',
        'Physiotherapy consultation',
        'Blood pressure (BP)',
        'GRBS (random blood sugar)',
        'Haemoglobin (Hb%) testing',
        'Free medicines',
      ],
      clinicalNotes:
        'The medical team arrived around 8:45 AM and served 76 residents with multispecialty consultations, basic metabolic screening, and free medicines.',
      published: true,
      photos: [
        {
          src: '/images/gallery/kodanda ramalayam.jpeg',
          alt: 'Medical camp at Kodhanda Ramalayam in Thadigadapa on 21 June 2026',
          caption: 'Thadigadapa camp, 21 June 2026',
        },
      ],
    },
    {
      id: 'camp-manthena',
      title: 'Zilla Parishad Primary School Camp',
      venue: 'Zilla Parishad Primary School',
      location: 'Manthena, Kankipadu Mandal',
      dateDisplay: '5 July 2026',
      isoDate: '2026-07-05',
      timeWindow: '9:30 AM to 3:30 PM',
      beneficiariesCount: 71,
      beneficiariesDisplay: '71 beneficiaries',
      status: 'completed',
      servicesProvided: [
        'General medicine consultation',
        'Orthopaedic consultation',
        'Blood sugar testing',
        'Blood pressure (BP)',
        'Haemoglobin testing',
        'ECG screening',
        'Bone mineral density testing',
        'Free medicines',
      ],
      clinicalNotes:
        'Conducted from 9:30 AM to 3:30 PM for 71 villagers. Screening included ECG and bone mineral density alongside general checks; haemoglobin levels among participants were generally good.',
      published: true,
      photos: [
        {
          src: '/images/gallery/manthena village.jpeg',
          alt: 'Health screening at Zilla Parishad Primary School in Manthena on 5 July 2026',
          caption: 'Manthena camp, 5 July 2026',
        },
      ],
    },
    {
      id: 'camp-penamaluru',
      title: 'ZPHS Penamaluru Medical Camp',
      venue: 'ZPHS Penamaluru',
      location: 'Penamaluru',
      dateDisplay: 'To be announced',
      isoDate: null,
      timeWindow: '9:00 AM to 4:00 PM',
      beneficiariesCount: null,
      beneficiariesDisplay: 'To be announced',
      status: 'tba',
      servicesProvided: ['General medicine consultation', 'Free medicines per prescription'],
      clinicalNotes:
        'Scheduled for 9:00 AM to 4:00 PM with general medicine consultations and free medicines distributed per doctor prescription. Date and final beneficiary count will be updated once confirmed.',
      published: true,
      photos: [
        {
          src: '/images/gallery/zphs penamaluru.jpeg',
          alt: 'Medical camp team at ZPHS Penamaluru',
          caption: 'ZPHS Penamaluru planned camp',
        },
      ],
    },
  ],
  outreachSection: {
    heading: 'Community outreach',
    intro:
      'Health education and preventive screening sessions conducted alongside local schools, colleges, and neighbourhood associations.',
    institutionsHeading: 'Schools and colleges',
    associationsHeading: 'Professional and walkers associations',
  },
  outreach: [
    {
      id: 'outreach-siddhartha-poranki',
      name: 'Siddhartha Educational Institutions',
      location: 'Poranki',
      category: 'college',
      focus: 'Student health awareness and preventive care sessions',
    },
    {
      id: 'outreach-krishna-veni',
      name: 'Krishna Veni School',
      location: 'Patamata Lanka',
      category: 'school',
      focus: 'School hygiene, nutrition, and healthy lifestyle workshops',
    },
    {
      id: 'outreach-durga-malleswari',
      name: 'Durga Malleswari Mahila Kalasala',
      location: 'Vuyyuru',
      category: 'college',
      focus: 'Women’s health awareness and anaemia prevention guidance',
    },
    {
      id: 'outreach-chaitanya-schools',
      name: 'Chaitanya Schools',
      location: 'Vijayawada region',
      category: 'school',
      focus: 'Preventive healthcare and everyday hygiene education for students',
    },
    {
      id: 'outreach-lawyers',
      name: "Lawyers' Associations",
      location: 'Vijayawada',
      category: 'association',
      focus: 'Work-life preventive health check-ups and lifestyle counselling',
    },
    {
      id: 'outreach-retired-officers',
      name: "Retired Officers' Associations",
      location: 'Vijayawada',
      category: 'association',
      focus: 'Senior health monitoring, blood pressure, and cardiac awareness',
    },
    {
      id: 'outreach-siddhartha-walkers',
      name: "Siddhartha Walkers' Association",
      location: 'Vijayawada',
      category: 'association',
      focus: 'Morning community health talks and routine screening support',
    },
    {
      id: 'outreach-polytechnic-walkers',
      name: "Polytechnic College Walkers' Association",
      location: 'Vijayawada',
      category: 'association',
      focus: 'Active ageing, blood sugar awareness, and mobility guidance',
    },
  ],
  testimonialsSection: {
    heading: 'Community voices',
    intro: 'Reflections from patients and community members who attended our camps.',
  },
  testimonials: [
    {
      id: 'test-thadigadapa',
      quote:
        'Having doctors check our blood pressure and sugar right near the temple saved many elderly residents a difficult trip into town, and we received our medicines on the spot.',
      attribution: 'Camp participant',
      context: 'Thadigadapa medical camp (21 June 2026)',
      campRefId: 'camp-thadigadapa',
      isSample: false,
      consentNote: 'Verified community feedback from the Thadigadapa camp.',
    },
    {
      id: 'test-manthena',
      quote:
        'The team spent the whole day at our school, checked haemoglobin and bone strength carefully, and explained how to take each medicine clearly.',
      attribution: 'Village resident',
      context: 'Manthena medical camp (5 July 2026)',
      campRefId: 'camp-manthena',
      isSample: true,
      consentNote:
        'Sample placeholder entry: replace with consented villager quote before final release.',
    },
  ],
  gallerySection: {
    heading: 'Field gallery',
    intro:
      'Moments from medical camps, flood relief, school awareness programmes, and seasonal community drives.',
    emptyTitle: 'Field photographs will appear here',
    emptyDescription:
      'Photographs from recent camps and community drives can be added directly into public/images/gallery/ or via the admin console.',
  },
  gallery: [
    {
      id: 'gal-flood-relief',
      title: '2024 Vijayawada Flood Relief',
      caption:
        'Distribution of food packets and essential medicines to flood-affected families in Vijayawada.',
      category: 'relief',
      dateLabel: '2024',
      image: {
        src: '/images/gallery/flood relief.webp',
        alt: 'SWAN Trust volunteers distributing food and medicines during the 2024 Vijayawada floods',
      },
    },
    {
      id: 'gal-school-awareness',
      title: 'School Health and Hygiene Programme',
      caption: 'Interactive preventive healthcare and hygiene session with school students.',
      category: 'awareness',
      dateLabel: '2026',
      image: {
        src: '/images/gallery/school hygine.webp',
        alt: 'Students attending a preventive health and hygiene session led by SWAN Trust',
      },
    },
    {
      id: 'gal-summer-buttermilk',
      title: 'Summer Hydration Drive',
      caption: 'Offering cool buttermilk and drinking water during peak summer afternoons.',
      category: 'seasonal',
      dateLabel: 'Summer',
      image: {
        src: '/images/gallery/hydration.webp',
        alt: 'Distribution of buttermilk and clean drinking water in summer heat',
      },
    },
    {
      id: 'gal-winter-blankets',
      title: 'Winter Blanket Distribution',
      caption: 'Providing blankets and sweaters to roadside residents during cold nights.',
      category: 'seasonal',
      dateLabel: 'Winter',
      image: {
        src: '/images/gallery/winter (1).webp',
        alt: 'Warm blankets and sweaters distributed to people along the roadside in winter',
      },
    },
  ],
  getInvolved: {
    heading: 'Get involved',
    intro:
      'Communities, schools, volunteer doctors, and civic groups make each camp and awareness session possible. Choose how you would like to connect.',
    onlineGivingNote: 'Online giving is coming soon.',
    ways: [
      {
        id: 'involve-volunteer',
        title: 'Volunteer',
        description:
          'Physicians, nurses, pharmacists, and community volunteers help conduct screenings, guide patients, and distribute prescribed medicines.',
        actionLabel: 'Offer to volunteer',
        whatsappPrefill:
          'Hello SWAN Trust, I would like to volunteer for upcoming medical camps or community relief drives.',
      },
      {
        id: 'involve-partner',
        title: 'Partner with us',
        description:
          'Associations, civic groups, and healthcare supporters can collaborate on diagnostic equipment, medicines, and seasonal relief drives.',
        actionLabel: 'Discuss a partnership',
        whatsappPrefill:
          'Hello SWAN Trust, our organisation would like to explore partnering on an upcoming medical camp or relief programme.',
      },
      {
        id: 'involve-invite',
        title: 'Invite us to your area',
        description:
          'Schools, colleges, panchayats, and local communities in and around Vijayawada can invite the trust for a medical camp or awareness session.',
        actionLabel: 'Invite the trust',
        whatsappPrefill:
          'Hello SWAN Trust, we would like to invite the trust to conduct a medical camp or awareness session in our area.',
      },
    ],
  },
  contact: {
    heading: 'Reach SWAN Trust',
    intro:
      'For medical camp enquiries, institutional awareness sessions, or community support requests, contact the trust office directly or send a WhatsApp enquiry.',
    friendlyLine:
      'Whether you wish to invite a camp to your neighbourhood or volunteer a few hours, we welcome your note.',
    officeHours: 'Monday to Saturday, 9:30 AM to 6:00 PM',
    mapsLabel: 'View on Google Maps',
    enquiryPrompt: 'Trust telephone',
    volunteerPrompt: 'WhatsApp enquiry desk',
    formHeading: 'Send a WhatsApp enquiry',
    formSubmitLabel: 'Send via WhatsApp',
    confirmationTitle: 'Enquiry prepared for WhatsApp',
    confirmationBody:
      'Your enquiry details were formatted and opened in WhatsApp. You may submit another message at any time.',
    popupFallbackLabel: 'Continue to WhatsApp',
  },
  footer: {
    summary:
      'SWAN Public Health Awareness and Research Trust works in Vijayawada and surrounding communities to make basic healthcare, preventive education, and humanitarian aid accessible.',
    registrationLine: 'Registered Public Charitable Trust | Registration No. 123/2026',
    copyrightLine: 'Copyright 2026 SWAN Public Health Awareness and Research Trust',
    copyrightHolder: 'SWAN Public Health Awareness and Research Trust',
    quickLinks: [
      { id: 'fl-about', label: 'About', targetSectionId: 'about' },
      { id: 'fl-founders', label: 'Founders', targetSectionId: 'founders' },
      { id: 'fl-services', label: 'Services', targetSectionId: 'services' },
      { id: 'fl-camps', label: 'Camps', targetSectionId: 'camps' },
      { id: 'fl-contact', label: 'Contact', targetSectionId: 'contact' },
    ],
  },
  seo: {
    title: 'SWAN Public Health Awareness and Research Trust | Vijayawada',
    description:
      'Serving Humanity, Promoting Health, Creating Awareness. Free medical camps, health education, and humanitarian relief in Vijayawada, Andhra Pradesh.',
    ogTitle: 'SWAN Public Health Awareness and Research Trust',
    ogDescription:
      'Registered non-profit trust (Reg. No. 123/2026) providing free medical camps, health awareness, and disaster relief in Vijayawada.',
    ogImage: {
      src: '/images/Trust Logo.jpeg',
      alt: 'SWAN Public Health Awareness and Research Trust emblem',
    },
  },
};
