import {
  AgentLogEntry,
  AppNotification,
  ChatMessage,
  FinderRewardProfile,
  FoundItem,
  HandoverPoint,
  HelpDesk,
  Language,
  LostReport,
  MatchRecord,
  Role,
} from '../types';
import { NAMED_ZONES } from '../utils/geo';

const STORAGE_KEY = 'findit_app_state_v1';
const CHANNEL_NAME = 'findit_realtime_sync_v1';

export interface FindItDatabase {
  lostReports: LostReport[];
  foundItems: FoundItem[];
  matches: MatchRecord[];
  handoverPoints: HandoverPoint[];
  helpDesks: HelpDesk[];
  chatMessages: ChatMessage[];
  notifications: AppNotification[];
  agentLogs: AgentLogEntry[];
  finderProfiles: Record<string, FinderRewardProfile>;
  preferences: {
    role: Role;
    language: Language;
    darkMode: boolean;
    activeOwnerAlias: string;
    activeFinderAlias: string;
  };
}

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 3600_000).toISOString();
}

function createSeedDatabase(): FindItDatabase {
  const z = Object.fromEntries(NAMED_ZONES.map((zone) => [zone.zoneName, zone]));

  const helpDesks: HelpDesk[] = [
    {
      id: 'desk-1',
      name: 'Central Student Union Help Desk',
      staffLead: 'Ananya Deshmukh',
      phone: '+91 40 2300 4110',
      email: 'helpdesk-central@findit-campus.org',
      hours: 'Mon–Sun, 08:00 – 21:00',
      location: { lat: 17.4453, lng: 78.3486, zoneName: 'Student Union' },
      deskCode: 'HD-CENTRAL-01',
    },
    {
      id: 'desk-2',
      name: 'Main Gate Security & Property Office',
      staffLead: 'Rajesh Kulkarni',
      phone: '+91 40 2300 4199',
      email: 'security-gate@findit-campus.org',
      hours: 'Open 24/7',
      location: { lat: 17.4432, lng: 78.3474, zoneName: 'Main Gate' },
      deskCode: 'HD-GATE-24X7',
    },
  ];

  const handoverPoints: HandoverPoint[] = [
    {
      id: 'hp-1',
      name: 'Student Union Help Desk',
      type: 'Help Desk',
      location: { lat: 17.4453, lng: 78.3486, zoneName: 'Student Union' },
      hours: '08:00 – 21:00 Daily',
      description: 'Ground floor glass atrium, Counter B with CCTV coverage.',
      contactPhone: '+91 40 2300 4110',
      contactEmail: 'helpdesk-central@findit-campus.org',
    },
    {
      id: 'hp-2',
      name: 'Main Gate Security Cabin',
      type: 'Security Office',
      location: { lat: 17.4432, lng: 78.3474, zoneName: 'Main Gate' },
      hours: '24 Hours / 7 Days',
      description: 'Adjacent to shuttle bay; verified ID log and safe locker storage.',
      contactPhone: '+91 40 2300 4199',
      contactEmail: 'security-gate@findit-campus.org',
    },
    {
      id: 'hp-3',
      name: 'Central Library Info Counter',
      type: 'Info Counter',
      location: { lat: 17.4458, lng: 78.3495, zoneName: 'Library' },
      hours: '07:30 – 22:30 (Mon–Sat)',
      description: 'Just inside the north turnstiles at the circulation desk.',
      contactPhone: '+91 40 2300 4125',
      contactEmail: 'library-desk@findit-campus.org',
    },
    {
      id: 'hp-4',
      name: 'Auditorium Lobby Concierge',
      type: 'Info Counter',
      location: { lat: 17.4469, lng: 78.3481, zoneName: 'Auditorium' },
      hours: '09:00 – 20:00 Event Days',
      description: 'East foyer cloakroom & event guest services window.',
      contactPhone: '+91 40 2300 4142',
      contactEmail: 'events-desk@findit-campus.org',
    },
  ];

  const lostReports: LostReport[] = [
    {
      id: 'lost-wallet-smooth',
      alias: 'Owner #A7F2',
      contact: { realName: 'Karthik Reddy', phone: '+91 98490 11234', email: 'karthik.r@campus.edu' },
      title: 'Black Smooth Leather Bifold Wallet (Scuffed Corner)',
      description:
        'Worn black smooth leather bifold wallet left on an oak table in the 2nd floor Library reading hall. Top-right corner has a noticeable tan leather scuff.',
      category: 'wallet',
      brand: 'Fossil',
      color: 'Black',
      material: 'Smooth Leather',
      condition: 'Worn, corner scuff',
      distinguishingMarks: ['Top-right tan leather scuff', 'Subtle crease down center fold', 'No outer clasp'],
      visibleText: '',
      imageUrl: '/src/assets/images/seed_wallet_1_1796896958993.jpg',
      privacyShieldActive: false,
      redactedRegions: [],
      location: { lat: 17.4459, lng: 78.3494, zoneName: 'Library' },
      lostAt: hoursAgoIso(6),
      createdAt: hoursAgoIso(5.5),
      secretQuestions: [
        {
          id: 'sq-w1-1',
          question: 'What transit or metro card color is inside the front transparent slot?',
          expectedAnswer: 'Green and white Hyderabad Metro card',
        },
        {
          id: 'sq-w1-2',
          question: 'What folded paper item is tucked behind the cash compartment?',
          expectedAnswer: 'Handwritten guitar chord sheet / bookstore receipt from Oct',
        },
      ],
      status: 'Possible Match',
    },
    {
      id: 'lost-wallet-pebbled',
      alias: 'Owner #M42P',
      contact: { realName: 'Meera Nair', phone: '+91 98850 33412', email: 'meera.n@campus.edu' },
      title: 'Black Pebbled Leather Snap Cardholder (White Stitching)',
      description:
        'Compact black pebbled grain leather wallet with crisp white contrast stitching and a matte brass snap-button strap. Dropped near Canteen stone benches.',
      category: 'wallet',
      brand: 'Bellroy',
      color: 'Black',
      material: 'Pebbled Leather',
      condition: 'Like new',
      distinguishingMarks: ['White contrast edge stitching', 'Brass snap button clasp', 'Pebbled grain'],
      visibleText: '',
      imageUrl: '/src/assets/images/seed_wallet_2_1796896959015.jpg',
      privacyShieldActive: false,
      redactedRegions: [],
      location: { lat: 17.4447, lng: 78.3508, zoneName: 'Canteen' },
      lostAt: hoursAgoIso(9),
      createdAt: hoursAgoIso(8.5),
      secretQuestions: [
        {
          id: 'sq-w2-1',
          question: 'What metal emblem or initials are embossed inside the snap flap?',
          expectedAnswer: 'Gold foil MN initials',
        },
        {
          id: 'sq-w2-2',
          question: 'How many silver coins are zipped inside the side pocket?',
          expectedAnswer: 'Two 5-rupee coins',
        },
      ],
      status: 'Possible Match',
    },
    {
      id: 'lost-headphones',
      alias: 'Owner #A7F2',
      contact: { realName: 'Karthik Reddy', phone: '+91 98490 11234', email: 'karthik.r@campus.edu' },
      title: 'Sony Silver Wireless Over-Ear Headphones',
      description:
        'Matte silver Sony noise-canceling over-ear headphones left at the Library study desk near the window. Has a small round blue sticker on the earcup hinge.',
      category: 'accessories',
      brand: 'Sony',
      color: 'Silver',
      material: 'Matte Plastic & Leatherette',
      condition: 'Good, light wear',
      distinguishingMarks: ['Small blue circular sticker on left hinge', 'Black earpads'],
      visibleText: 'SONY',
      imageUrl: '/src/assets/images/seed_headphones_1796896960455.jpg',
      privacyShieldActive: false,
      redactedRegions: [],
      location: { lat: 17.4457, lng: 78.3496, zoneName: 'Library' },
      lostAt: hoursAgoIso(14),
      createdAt: hoursAgoIso(13),
      secretQuestions: [
        {
          id: 'sq-hp-1',
          question: 'What Bluetooth device name appears when these headphones pair?',
          expectedAnswer: "Karthik's Studio Cans",
        },
        {
          id: 'sq-hp-2',
          question: 'What small symbol is drawn on the blue circular sticker?',
          expectedAnswer: 'A tiny black music note / treble mark',
        },
      ],
      status: 'Verified',
    },
    {
      id: 'lost-backpack',
      alias: 'Owner #R91C',
      contact: { realName: 'Rohan Verma', phone: '+91 97011 55209', email: 'rohan.v@campus.edu' },
      title: 'Dark Navy Canvas Backpack with Brass Carabiner',
      description:
        'Dark navy heavy canvas commuter backpack with leather trim, brass carabiner clipped to the right strap, and stainless steel bottle in side pocket.',
      category: 'bag',
      brand: 'Herschel',
      color: 'Navy Blue',
      material: 'Waxed Canvas & Leather',
      condition: 'Good',
      distinguishingMarks: ['Brass carabiner on shoulder strap', 'Silver insulated bottle in left pocket'],
      visibleText: '',
      imageUrl: '/src/assets/images/seed_backpack_1796896960697.jpg',
      privacyShieldActive: true,
      redactedRegions: [{ label: 'Student ID Tag', ymin: 480, xmin: 760, ymax: 560, xmax: 805 }],
      location: { lat: 17.4452, lng: 78.3485, zoneName: 'Student Union' },
      lostAt: hoursAgoIso(18),
      createdAt: hoursAgoIso(17),
      secretQuestions: [
        {
          id: 'sq-bp-1',
          question: 'What hardcover notebook color is inside the main laptop sleeve?',
          expectedAnswer: 'Mustard yellow dotted notebook',
        },
        {
          id: 'sq-bp-2',
          question: 'What USB cable brand/color is in the top front zippered pocket?',
          expectedAnswer: 'Red braided Anker USB-C cable',
        },
      ],
      status: 'Possible Match',
    },
    {
      id: 'lost-keys',
      alias: 'Owner #T30E',
      contact: { realName: 'Tanya Kapoor', phone: '+91 99123 77880', email: 'tanya.k@campus.edu' },
      title: 'Toyota Key Fob & Two Yale Brass Keys on Crimson Lanyard',
      description:
        'Braided dark red nylon wrist lanyard holding a black Toyota 3-button fob, two brass Yale keys, and a small steel bottle opener.',
      category: 'keys',
      brand: 'Toyota / Yale',
      color: 'Crimson & Brass',
      material: 'Braided Nylon & Brass',
      condition: 'Good',
      distinguishingMarks: ['Mini steel bottle opener', 'Crimson braided lanyard', 'Yale brass keys'],
      visibleText: 'TOYOTA, YALE',
      imageUrl: '/src/assets/images/seed_keys_1796896959954.jpg',
      privacyShieldActive: false,
      redactedRegions: [],
      location: { lat: 17.4430, lng: 78.3502, zoneName: 'Parking' },
      lostAt: hoursAgoIso(30),
      createdAt: hoursAgoIso(29),
      secretQuestions: [
        {
          id: 'sq-k-1',
          question: 'What small tag or scratch is on the back of the Toyota fob?',
          expectedAnswer: 'A tiny green parking sticker number 42',
        },
      ],
      status: 'Returned',
    },
    {
      id: 'lost-phone',
      alias: 'Owner #P55N',
      contact: { realName: 'Nikhil Sharma', phone: '+91 91210 66341', email: 'nikhil.s@campus.edu' },
      title: 'iPhone 15 Pro in Sage Silicone MagSafe Case',
      description:
        'Left near the Auditorium east row seats after the afternoon keynote. Screen protector has a hairline crack near the bottom-left speaker.',
      category: 'phone',
      brand: 'Apple',
      color: 'Sage Green',
      material: 'Titanium / Silicone Case',
      condition: 'Hairline crack on screen protector',
      distinguishingMarks: ['Hairline crack bottom-left glass', 'Matte sage silicone case'],
      visibleText: '',
      privacyShieldActive: false,
      redactedRegions: [],
      location: { lat: 17.4468, lng: 78.3482, zoneName: 'Auditorium' },
      lostAt: hoursAgoIso(4),
      createdAt: hoursAgoIso(3.5),
      secretQuestions: [
        {
          id: 'sq-ph-1',
          question: 'What photo or image is set as the lock-screen wallpaper?',
          expectedAnswer: 'Golden retriever puppy on grass',
        },
        {
          id: 'sq-ph-2',
          question: 'What sticky note or card is tucked inside the MagSafe case?',
          expectedAnswer: 'Emergency contact card with locker number 18B',
        },
      ],
      status: 'Lost',
    },
    {
      id: 'lost-book',
      alias: 'Owner #B88L',
      contact: { realName: 'Divya Menon', phone: '+91 96661 20944', email: 'divya.m@campus.edu' },
      title: 'Annotated "Designing Data-Intensive Applications" Paperback',
      description:
        'Paperback tech book with blue sticky tabs sticking out of Chapters 5 and 7, left on a Canteen booth seat.',
      category: 'book',
      brand: "O'Reilly",
      color: 'White & Red Spine',
      material: 'Paperback',
      condition: 'Annotated with sticky tabs',
      distinguishingMarks: ['Blue sticky tabs on chapters 5 and 7', 'Dog-eared page 214'],
      visibleText: 'Designing Data-Intensive Applications',
      privacyShieldActive: false,
      redactedRegions: [],
      location: { lat: 17.4445, lng: 78.3510, zoneName: 'Canteen' },
      lostAt: hoursAgoIso(22),
      createdAt: hoursAgoIso(21),
      secretQuestions: [
        {
          id: 'sq-bk-1',
          question: 'What quote or initials are written inside the front cover?',
          expectedAnswer: 'DM - Distributed Systems Fall 2026',
        },
      ],
      status: 'Lost',
    },
    {
      id: 'lost-id',
      alias: 'Owner #D19V',
      contact: { realName: 'Siddharth Rao', phone: '+91 95502 88103', email: 'siddharth.r@campus.edu' },
      title: 'Campus Smart Access ID Card in Clear Sleeve',
      description:
        'Plastic smart campus card inside a clear rigid vertical badge holder attached to a silver retractable reel. Dropped near Main Gate.',
      category: 'id_card',
      brand: 'CampusTech',
      color: 'White & Blue',
      material: 'PVC Card + Acrylic Sleeve',
      condition: 'Good',
      distinguishingMarks: ['Silver metal retractable belt reel', 'Small star hole-punch at top'],
      visibleText: 'CAMPUS PASS',
      privacyShieldActive: true,
      redactedRegions: [],
      location: z['Main Gate'],
      lostAt: hoursAgoIso(11),
      createdAt: hoursAgoIso(10.5),
      secretQuestions: [
        {
          id: 'sq-id-1',
          question: 'What department code or graduation year is printed on the card?',
          expectedAnswer: 'CSE-2027',
        },
      ],
      status: 'Lost',
    },
  ];

  const foundItems: FoundItem[] = [
    {
      id: 'found-wallet-smooth',
      alias: 'Finder #K91D',
      contact: { realName: 'Priya Nair', phone: '+91 98112 44091', email: 'priya.nair@campus.edu' },
      title: 'Black Smooth Leather Bifold Wallet Found in Library',
      description:
        'Found a black smooth leather bifold wallet on the wooden reading table near the north windows. Noticeable tan scuff on the top-right corner.',
      category: 'wallet',
      brand: 'Fossil',
      color: 'Black',
      material: 'Smooth Leather',
      condition: 'Worn corner scuff',
      distinguishingMarks: ['Top-right tan leather scuff', 'Vertical wear crease'],
      visibleText: '',
      hiddenDetails: 'Contains a green/white Hyderabad Metro card in clear window and a folded guitar chord paper slip behind the billfold.',
      imageUrl: '/src/assets/images/seed_wallet_1_1796896958993.jpg',
      privacyShieldActive: true,
      redactedRegions: [{ label: 'Handwritten Date Note', ymin: 710, xmin: 810, ymax: 840, xmax: 950 }],
      location: { lat: 17.4458, lng: 78.3496, zoneName: 'Library' },
      foundAt: hoursAgoIso(4.5),
      createdAt: hoursAgoIso(4.4),
      status: 'Possible Match',
    },
    {
      id: 'found-wallet-pebbled',
      alias: 'Finder #V48B',
      contact: { realName: 'Vikram Joshi', phone: '+91 90004 12789', email: 'vikram.j@campus.edu' },
      title: 'Black Pebbled Leather Snap Wallet with White Stitching',
      description:
        'Picked up a slim black pebbled leather cardholder with white perimeter stitching and brass snap closure from the Canteen outdoor stone bench.',
      category: 'wallet',
      brand: 'Bellroy',
      color: 'Black',
      material: 'Pebbled Leather',
      condition: 'Clean / Like new',
      distinguishingMarks: ['White stitching around edges', 'Matte brass snap strap'],
      visibleText: '',
      hiddenDetails: 'Inside flap has gold foil initials MN stamped and two 5-rupee coins in the zip pocket.',
      imageUrl: '/src/assets/images/seed_wallet_2_1796896959015.jpg',
      privacyShieldActive: false,
      redactedRegions: [],
      location: { lat: 17.4446, lng: 78.3507, zoneName: 'Canteen' },
      foundAt: hoursAgoIso(7.5),
      createdAt: hoursAgoIso(7.3),
      status: 'Possible Match',
    },
    {
      id: 'found-headphones',
      alias: 'Finder #K91D',
      contact: { realName: 'Priya Nair', phone: '+91 98112 44091', email: 'priya.nair@campus.edu' },
      title: 'Silver Sony Over-Ear Headphones with Blue Earcup Sticker',
      description:
        'Found left on a Library oak study desk next to power outlets. Matte silver finish with a small blue circular sticker on the left earcup.',
      category: 'accessories',
      brand: 'Sony',
      color: 'Silver',
      material: 'Plastic & Faux Leather',
      condition: 'Good',
      distinguishingMarks: ['Blue circular sticker on earcup', 'Black mesh grill'],
      visibleText: 'SONY',
      hiddenDetails: 'Pairs under Bluetooth name "Karthik\'s Studio Cans" and the blue sticker has a tiny black music note drawn on it.',
      imageUrl: '/src/assets/images/seed_headphones_1796896960455.jpg',
      privacyShieldActive: false,
      redactedRegions: [],
      location: { lat: 17.4458, lng: 78.3495, zoneName: 'Library' },
      foundAt: hoursAgoIso(12),
      createdAt: hoursAgoIso(11.8),
      status: 'Verified',
    },
    {
      id: 'found-backpack',
      alias: 'Finder #S22Q',
      contact: { realName: 'Sneha Iyer', phone: '+91 98401 77310', email: 'sneha.i@campus.edu' },
      title: 'Navy Canvas Backpack with Brass Carabiner & Bottle',
      description:
        'Left unattended for 2 hours on a concrete bench outside the Student Union. Has a hanging ID badge (blurred for privacy) and a steel water bottle.',
      category: 'bag',
      brand: 'Herschel',
      color: 'Navy Blue',
      material: 'Canvas & Leather',
      condition: 'Good',
      distinguishingMarks: ['Brass carabiner on right strap', 'Steel bottle in left side pocket'],
      visibleText: '',
      hiddenDetails: 'Main sleeve holds a mustard yellow dotted hardcover notebook and a red braided Anker USB-C cable in the front pocket.',
      imageUrl: '/src/assets/images/seed_backpack_1796896960697.jpg',
      privacyShieldActive: true,
      redactedRegions: [{ label: 'Hanging Campus ID Photo & Name', ymin: 465, xmin: 755, ymax: 565, xmax: 812 }],
      location: { lat: 17.4453, lng: 78.3487, zoneName: 'Student Union' },
      foundAt: hoursAgoIso(15),
      createdAt: hoursAgoIso(14.9),
      status: 'Possible Match',
    },
    {
      id: 'found-keys',
      alias: 'Finder #L64M',
      contact: { realName: 'Arjun Patel', phone: '+91 94408 29110', email: 'arjun.p@campus.edu' },
      title: 'Toyota Fob & Two Brass Keys on Crimson Braided Lanyard',
      description:
        'Found near the East Parking shuttle bollard. Red braided lanyard with black Toyota fob, two Yale keys, and mini bottle opener.',
      category: 'keys',
      brand: 'Toyota / Yale',
      color: 'Crimson & Brass',
      material: 'Nylon & Brass',
      condition: 'Good',
      distinguishingMarks: ['Mini steel bottle opener', 'Braided crimson lanyard'],
      visibleText: 'TOYOTA, YALE',
      hiddenDetails: 'Back of key fob has a small green parking sticker marked 42.',
      imageUrl: '/src/assets/images/seed_keys_1796896959954.jpg',
      privacyShieldActive: false,
      redactedRegions: [],
      location: { lat: 17.4431, lng: 78.3503, zoneName: 'Parking' },
      foundAt: hoursAgoIso(28),
      createdAt: hoursAgoIso(27.5),
      status: 'Returned',
      archived: true,
    },
    {
      id: 'found-umbrella',
      alias: 'Finder #W12G',
      contact: { realName: 'Neha Gupta', phone: '+91 93910 55421', email: 'neha.g@campus.edu' },
      title: 'Forest Green Compact Umbrella with Bamboo Handle',
      description: 'Foldable automatic umbrella left in the Auditorium coat rack after morning orientation.',
      category: 'other',
      brand: 'Uniqlo',
      color: 'Forest Green',
      material: 'Polyester & Bamboo',
      condition: 'Like new',
      distinguishingMarks: ['Curved bamboo handle', 'Velcro wrist strap'],
      visibleText: '',
      hiddenDetails: 'Name initials "A.S." written in silver marker inside the canopy.',
      privacyShieldActive: false,
      redactedRegions: [],
      location: z['Auditorium'],
      foundAt: hoursAgoIso(19),
      createdAt: hoursAgoIso(18.5),
      status: 'Lost',
    },
    {
      id: 'found-glasses',
      alias: 'Finder #K91D',
      contact: { realName: 'Priya Nair', phone: '+91 98112 44091', email: 'priya.nair@campus.edu' },
      title: 'Tortoiseshell Eyeglasses in Matte Black Hard Case',
      description: 'Prescription eyeglasses inside a rigid matte black clamshell case found at Canteen counter 3.',
      category: 'accessories',
      brand: 'Ray-Ban',
      color: 'Tortoiseshell',
      material: 'Acetate Frame',
      condition: 'Mint',
      distinguishingMarks: ['Microfiber blue cleaning cloth inside'],
      visibleText: 'Ray-Ban',
      hiddenDetails: 'Microfiber cloth has a local optician stamp "VisionCraft Jubilee Hills".',
      privacyShieldActive: false,
      redactedRegions: [],
      location: { lat: 17.4445, lng: 78.3511, zoneName: 'Canteen' },
      foundAt: hoursAgoIso(5),
      createdAt: hoursAgoIso(4.9),
      status: 'Lost',
    },
    {
      id: 'found-charger',
      alias: 'Finder #H77Z',
      contact: { realName: 'Karan Mehta', phone: '+91 98201 30019', email: 'karan.m@campus.edu' },
      title: '65W USB-C GaN Laptop Charger with White Cable',
      description: 'Compact 2-port GaN wall adapter plugged into the Main Gate waiting lounge.',
      category: 'accessories',
      brand: 'Anker',
      color: 'Matte Black',
      material: 'Plastic',
      condition: 'Used, slight scuffs',
      distinguishingMarks: ['Small green electrical tape band near USB-C plug'],
      visibleText: 'Anker 65W',
      hiddenDetails: 'Serial sticker partially peeled on underside; green tape wrapped twice.',
      privacyShieldActive: false,
      redactedRegions: [],
      location: z['Main Gate'],
      foundAt: hoursAgoIso(10),
      createdAt: hoursAgoIso(9.8),
      status: 'Lost',
    },
  ];

  const matches: MatchRecord[] = [
    {
      id: 'match-wallet-smooth',
      lostId: 'lost-wallet-smooth',
      foundId: 'found-wallet-smooth',
      stage1Score: 92,
      aiProbability: 96,
      textSimilarity: 91,
      timeScore: 95,
      distanceScore: 98,
      distanceMeters: 24,
      timeDiffMinutes: 90,
      finalScore: 95,
      matchingFeatures: [
        'Smooth black leather bifold construction',
        'Distinctive tan scuff on the top-right corner',
        'No exterior snap clasp or contrast stitching',
      ],
      conflictingFeatures: [],
      distinguishingMarks: ['Top-right tan leather corner scuff', 'Center vertical fold crease'],
      explanation:
        'Same smooth leather bifold silhouette and identical top-right corner scuff, 24 m apart in Library, found 1.5 hours later. (Excluded near-duplicate pebbled snap wallet due to stitching & clasp mismatch.)',
      status: 'Possible Match',
      finderVerification: {
        attempts: 0,
        maxAttempts: 3,
        passed: false,
        locked: false,
        history: [],
      },
      ownerVerification: {
        generatedQuestions: [
          {
            id: 'oq-w1-1',
            question: 'Which city transit card is visible inside the clear ID slot?',
            expectedConcept: 'Green and white Hyderabad Metro card',
          },
          {
            id: 'oq-w1-2',
            question: 'What handwritten paper note is folded behind the cash pocket?',
            expectedConcept: 'Guitar chord sheet or October bookstore receipt',
          },
        ],
        attempts: 0,
        maxAttempts: 3,
        passed: false,
        locked: false,
        history: [],
      },
      suspiciousFlags: [],
      createdAt: hoursAgoIso(4.2),
      updatedAt: hoursAgoIso(4.2),
    },
    {
      id: 'match-wallet-pebbled',
      lostId: 'lost-wallet-pebbled',
      foundId: 'found-wallet-pebbled',
      stage1Score: 90,
      aiProbability: 94,
      textSimilarity: 89,
      timeScore: 92,
      distanceScore: 97,
      distanceMeters: 16,
      timeDiffMinutes: 90,
      finalScore: 93,
      matchingFeatures: [
        'Pebbled black leather cardholder texture',
        'White contrast edge stitching',
        'Matte brass snap-button closure strap',
      ],
      conflictingFeatures: [],
      distinguishingMarks: ['White perimeter stitching', 'Brass snap clasp'],
      explanation:
        'Exact match on pebbled grain, white contrast stitching, and brass snap strap; 16 m apart near Canteen, found 90 minutes later.',
      status: 'Possible Match',
      finderVerification: {
        attempts: 0,
        maxAttempts: 3,
        passed: false,
        locked: false,
        history: [],
      },
      ownerVerification: {
        generatedQuestions: [
          {
            id: 'oq-w2-1',
            question: 'What initials are embossed in gold foil inside the snap flap?',
            expectedConcept: 'MN',
          },
        ],
        attempts: 0,
        maxAttempts: 3,
        passed: false,
        locked: false,
        history: [],
      },
      suspiciousFlags: [],
      createdAt: hoursAgoIso(7.1),
      updatedAt: hoursAgoIso(7.1),
    },
    {
      id: 'match-headphones',
      lostId: 'lost-headphones',
      foundId: 'found-headphones',
      stage1Score: 94,
      aiProbability: 97,
      textSimilarity: 93,
      timeScore: 94,
      distanceScore: 99,
      distanceMeters: 14,
      timeDiffMinutes: 120,
      finalScore: 96,
      matchingFeatures: [
        'Matte silver Sony over-ear wireless frame',
        'Small blue circular sticker on left earcup hinge',
        'Black earpads and acoustic grill',
      ],
      conflictingFeatures: [],
      distinguishingMarks: ['Blue circular sticker on left hinge'],
      explanation:
        'Same Sony matte silver model with matching blue earcup sticker, 14 m apart in Library, found 2 hours later.',
      status: 'Verified',
      finderVerification: {
        attempts: 1,
        maxAttempts: 3,
        passed: true,
        lastScore: 92,
        feedback: 'Finder accurately confirmed Bluetooth pairing name and blue sticker music note.',
        locked: false,
        history: [
          {
            timestamp: hoursAgoIso(10),
            score: 92,
            passed: true,
            summary: 'Matched Bluetooth name and tiny drawn music note.',
            answers: ['Karthiks Studio Cans', 'A tiny black music note drawn on the blue sticker'],
          },
        ],
      },
      ownerVerification: {
        generatedQuestions: [
          {
            id: 'oq-hp-1',
            question: 'What exact device name shows up when pairing via Bluetooth?',
            expectedConcept: "Karthik's Studio Cans",
          },
          {
            id: 'oq-hp-2',
            question: 'What small symbol is inked on the blue earcup sticker?',
            expectedConcept: 'A tiny black music note',
          },
        ],
        attempts: 1,
        maxAttempts: 3,
        passed: true,
        lastScore: 95,
        feedback: 'Owner confirmed both hidden Bluetooth and sticker details.',
        locked: false,
        history: [
          {
            timestamp: hoursAgoIso(9.5),
            score: 95,
            passed: true,
            summary: 'Exact semantic match on pairing name and ink symbol.',
            answers: ["Karthik's Studio Cans", 'Small black music note'],
          },
        ],
      },
      suspiciousFlags: [],
      createdAt: hoursAgoIso(11.5),
      updatedAt: hoursAgoIso(9.5),
    },
    {
      id: 'match-backpack',
      lostId: 'lost-backpack',
      foundId: 'found-backpack',
      stage1Score: 89,
      aiProbability: 93,
      textSimilarity: 88,
      timeScore: 90,
      distanceScore: 96,
      distanceMeters: 24,
      timeDiffMinutes: 180,
      finalScore: 91,
      matchingFeatures: [
        'Dark navy waxed canvas backpack with leather trim',
        'Brass carabiner clipped to front right strap',
        'Steel water bottle in left side pocket',
      ],
      conflictingFeatures: [],
      distinguishingMarks: ['Brass carabiner clip', 'ID badge redacted by Privacy Shield'],
      explanation:
        'Same navy canvas backpack with brass carabiner and steel bottle, 24 m apart near Student Union, found 3 hours later.',
      status: 'Possible Match',
      finderVerification: {
        attempts: 0,
        maxAttempts: 3,
        passed: false,
        locked: false,
        history: [],
      },
      ownerVerification: {
        generatedQuestions: [
          {
            id: 'oq-bp-1',
            question: 'What color hardcover notebook is inside the laptop sleeve?',
            expectedConcept: 'Mustard yellow dotted notebook',
          },
          {
            id: 'oq-bp-2',
            question: 'What color braided charging cable is in the front zippered pocket?',
            expectedConcept: 'Red braided Anker USB-C cable',
          },
        ],
        attempts: 0,
        maxAttempts: 3,
        passed: false,
        locked: false,
        history: [],
      },
      suspiciousFlags: [],
      createdAt: hoursAgoIso(14.5),
      updatedAt: hoursAgoIso(14.5),
    },
    {
      id: 'match-keys',
      lostId: 'lost-keys',
      foundId: 'found-keys',
      stage1Score: 95,
      aiProbability: 98,
      textSimilarity: 94,
      timeScore: 96,
      distanceScore: 98,
      distanceMeters: 15,
      timeDiffMinutes: 120,
      finalScore: 97,
      matchingFeatures: [
        'Braided crimson nylon wrist lanyard',
        'Black Toyota 3-button key fob + two brass Yale keys',
        'Small steel bottle opener attachment',
      ],
      conflictingFeatures: [],
      distinguishingMarks: ['Mini steel bottle opener', 'Green sticker 42 on fob back'],
      explanation: 'Same crimson braided lanyard, Toyota fob, and Yale brass keys, 15 m apart in Parking.',
      status: 'Returned',
      finderVerification: {
        attempts: 1,
        maxAttempts: 3,
        passed: true,
        lastScore: 96,
        feedback: 'Verified parking sticker #42.',
        locked: false,
        history: [],
      },
      ownerVerification: {
        generatedQuestions: [
          {
            id: 'oq-k-1',
            question: 'What sticker number is on the back of the Toyota fob?',
            expectedConcept: 'Green sticker 42',
          },
        ],
        attempts: 1,
        maxAttempts: 3,
        passed: true,
        lastScore: 98,
        feedback: 'Owner confirmed sticker 42.',
        locked: false,
        history: [],
      },
      handover: {
        pointId: 'hp-2',
        pointName: 'Main Gate Security Cabin',
        timeSlot: 'Yesterday, 17:30 – 18:00',
        otpCode: '482910',
        qrPayload: 'FINDIT:HANDOVER:match-keys:482910',
        scheduledAt: hoursAgoIso(25),
        collectedAt: hoursAgoIso(23),
        verifiedBy: 'admin_scanner',
      },
      suspiciousFlags: [],
      createdAt: hoursAgoIso(27),
      updatedAt: hoursAgoIso(23),
    },
  ];

  const chatMessages: ChatMessage[] = [
    {
      id: 'msg-1',
      matchId: 'match-headphones',
      senderAlias: 'System',
      senderRole: 'admin',
      text: 'Two-way verification passed! Anonymous chat is now unlocked. Personal phone numbers and emails are automatically masked.',
      timestamp: hoursAgoIso(9.4),
      isSystem: true,
    },
    {
      id: 'msg-2',
      matchId: 'match-headphones',
      senderAlias: 'Finder #K91D',
      senderRole: 'finder',
      text: 'Hi! I dropped the headphones off at the Library Info Counter for safekeeping, or I can meet you at the Student Union Help Desk this afternoon.',
      timestamp: hoursAgoIso(9.2),
    },
    {
      id: 'msg-3',
      matchId: 'match-headphones',
      senderAlias: 'Owner #A7F2',
      senderRole: 'owner',
      text: 'Thank you so much! Student Union Help Desk around 16:00 works great for me—I will schedule the handover point now.',
      timestamp: hoursAgoIso(9.0),
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: 'notif-1',
      title: 'Possible Match Found (95%): Black Leather Bifold Wallet',
      body: 'Matching Agent linked your smooth black wallet with a Library submission (24 m apart). Complete verification to unlock chat.',
      category: 'match',
      targetRole: 'owner',
      matchId: 'match-wallet-smooth',
      emailSubject: '[FindIt] Possible Match (95%) for Black Smooth Leather Bifold Wallet',
      emailBody:
        'Hello Owner #A7F2,\n\nOur Matching Agent detected a 95% match for your lost Black Smooth Leather Bifold Wallet near the Library.\nReason: Same smooth leather bifold silhouette and identical top-right corner scuff, 24 m apart.\n\nNext step: Complete two-way verification in FindIt before chat unlocks.',
      read: false,
      createdAt: hoursAgoIso(4.2),
    },
    {
      id: 'notif-2',
      title: 'Two-Way Verification Passed: Sony Silver Headphones',
      body: 'Both Finder #K91D and Owner #A7F2 passed ownership checks. Anonymous chat is unlocked and ready to schedule handover.',
      category: 'verification',
      targetRole: 'all',
      matchId: 'match-headphones',
      emailSubject: '[FindIt] Verification Complete — Choose a Safe Handover Point',
      emailBody:
        'Verification passed for Sony Silver Wireless Over-Ear Headphones (95% confidence).\nYou can now coordinate anonymously in FindIt Chat and pick a staffed Handover Point to generate your QR/OTP code.',
      read: false,
      createdAt: hoursAgoIso(9.4),
    },
    {
      id: 'notif-3',
      title: 'Item Returned & Closed: Toyota Key Fob',
      body: 'Main Gate Security confirmed QR/OTP handover. Finder #L64M earned +100 Good Samaritan points.',
      category: 'return',
      targetRole: 'all',
      matchId: 'match-keys',
      emailSubject: '[FindIt] Handover Confirmed — Toyota Key Fob Returned',
      emailBody:
        'Handover code 482910 was verified at Main Gate Security Cabin. The lost report is closed and Finder #L64M received the Trusted Returner badge.',
      read: true,
      createdAt: hoursAgoIso(23),
    },
  ];

  const agentLogs: AgentLogEntry[] = [
    {
      id: 'log-1',
      agent: 'Intake Agent',
      action: 'Redacted hanging student ID tag on Navy Backpack photo',
      reason: 'Detected face & ID card region [465, 755, 565, 812]; blurred on canvas before public storage.',
      status: 'completed',
      timestamp: hoursAgoIso(14.9),
    },
    {
      id: 'log-2',
      agent: 'Matching Agent',
      action: 'Disambiguated two black leather wallets (95% vs 29%)',
      reason: 'Matched smooth bifold + top-right tan scuff with Library report; rejected pebbled snap cardholder due to white stitching and brass clasp conflict.',
      status: 'completed',
      timestamp: hoursAgoIso(4.2),
    },
    {
      id: 'log-3',
      agent: 'Verification Agent',
      action: 'Approved two-way verification for Sony Silver Headphones',
      reason: 'Finder scored 92% on Step A; Owner scored 95% on Step B (threshold 70%).',
      status: 'completed',
      timestamp: hoursAgoIso(9.5),
    },
    {
      id: 'log-4',
      agent: 'Notification Agent',
      action: 'Dispatched match alert & email preview to Owner #A7F2',
      reason: 'Triggered on new 95% Possible Match for Black Smooth Leather Wallet.',
      status: 'completed',
      timestamp: hoursAgoIso(4.2),
    },
    {
      id: 'log-5',
      agent: 'Handover Agent',
      action: 'Confirmed physical collection via QR scan (OTP 482910)',
      reason: 'Main Gate Security scanned handover QR; closed lost report & awarded +100 pts to Finder #L64M.',
      status: 'completed',
      timestamp: hoursAgoIso(23),
    },
  ];

  const finderProfiles: Record<string, FinderRewardProfile> = {
    'Finder #K91D': {
      alias: 'Finder #K91D',
      points: 150,
      badges: ['Verified Helper', 'Quick Responder'],
      returnsCompleted: 1,
    },
    'Finder #L64M': {
      alias: 'Finder #L64M',
      points: 200,
      badges: ['Trusted Returner', 'Zero-Conflict Handover'],
      returnsCompleted: 2,
    },
  };

  return {
    lostReports,
    foundItems,
    matches,
    handoverPoints,
    helpDesks,
    chatMessages,
    notifications,
    agentLogs,
    finderProfiles,
    preferences: {
      role: 'owner',
      language: 'en',
      darkMode: false,
      activeOwnerAlias: 'Owner #A7F2',
      activeFinderAlias: 'Finder #K91D',
    },
  };
}

type Listener = (db: FindItDatabase) => void;

class StorageService {
  private db: FindItDatabase;
  private listeners = new Set<Listener>();
  private channel: BroadcastChannel | null = null;

  constructor() {
    this.db = this.load();
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.onmessage = (ev) => {
        if (ev.data?.type === 'STATE_UPDATED') {
          this.db = this.load();
          this.emit();
        }
      };
    }
  }

  private load(): FindItDatabase {
    if (typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          return JSON.parse(raw) as FindItDatabase;
        }
      } catch {
        // ignore corrupted storage and reseed
      }
    }
    const seed = createSeedDatabase();
    this.saveRaw(seed);
    return seed;
  }

  private saveRaw(next: FindItDatabase) {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      try {
        // handle quota exceeded gracefully by trimming old logs
        const trimmed: FindItDatabase = {
          ...next,
          agentLogs: next.agentLogs.slice(0, 40),
          notifications: next.notifications.slice(0, 30),
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      } catch {
        // ignore if storage is completely unavailable
      }
    }
  }

  private emit() {
    for (const cb of this.listeners) {
      cb(this.db);
    }
  }

  getState(): FindItDatabase {
    return this.db;
  }

  subscribe(cb: Listener): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  update(mutator: (draft: FindItDatabase) => FindItDatabase | void) {
    const cloned = structuredClone(this.db);
    const result = mutator(cloned);
    this.db = result || cloned;
    this.saveRaw(this.db);
    this.emit();
    this.channel?.postMessage({ type: 'STATE_UPDATED', ts: Date.now() });
  }

  resetDemoData() {
    const seed = createSeedDatabase();
    this.db = seed;
    this.saveRaw(seed);
    this.emit();
    this.channel?.postMessage({ type: 'STATE_UPDATED', ts: Date.now() });
  }
}

export const storageService = new StorageService();
