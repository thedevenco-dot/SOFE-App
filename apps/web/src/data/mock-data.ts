/**
 * SOFE Realistic Mock Data Store
 * Dedicated mock data for the Web App Prototype.
 * Separated from future API clients and backend services.
 */

export interface Lesson {
  id: string;
  title: string;
  duration: string;
  type: 'video' | 'quiz' | 'reading';
  completed?: boolean;
  videoDurationSec?: number;
  description?: string;
  quizQuestionsCount?: number;
}

export interface Module {
  id: string;
  title: string;
  description: string;
  lessons: Lesson[];
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  level: 'Foundational' | 'Executive' | 'Mastery';
  category: 'Strategy' | 'Venture Economics' | 'Growth' | 'Leadership';
  duration: string;
  totalModules: number;
  totalLessons: number;
  instructor: {
    name: string;
    role: string;
    company: string;
    avatar: string;
    bio: string;
  };
  featured: boolean;
  tag: string;
  description: string;
  outcomes: string[];
  prerequisites: string[];
  curriculum: Module[];
  progressPercent?: number;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: 'Fundraising' | 'Product' | 'Governance' | 'Execution' | 'Strategy';
  author: {
    name: string;
    role: string;
    avatar: string;
  };
  readTime: string;
  publishedAt: string;
  excerpt: string;
  takeaways: string[];
  contentParagraphs: string[];
}

export interface Book {
  id: string;
  slug: string;
  title: string;
  author: string;
  originalYear: number;
  category: 'Classic Strategy' | 'Operating Systems' | 'Venture Architecture';
  readTime: string;
  pages: number;
  summary: string;
  keyInsights: string[];
  chapters: { title: string; summary: string }[];
}

export interface LearnerUser {
  id: string;
  name: string;
  title: string;
  email: string;
  phone: string;
  avatar: string;
  currentStreakDays: number;
  totalHoursLearned: number;
  completedLessonsCount: number;
  activeCertificates: number;
  enrolledCourses: {
    courseSlug: string;
    courseTitle: string;
    progressPercent: number;
    lastLessonId: string;
    lastLessonTitle: string;
    category: string;
  }[];
  recentActivity: {
    id: string;
    action: string;
    target: string;
    timestamp: string;
  }[];
}

// ==========================================
// COURSES MOCK DATA
// ==========================================
export const MOCK_COURSES: Course[] = [
  {
    id: 'course-1',
    slug: 'zero-to-one-foundations',
    title: 'Zero to One: Founder Foundations',
    subtitle:
      'The essential operating doctrine for navigating uncertainty, validating demand, and formulating conviction.',
    level: 'Foundational',
    category: 'Strategy',
    duration: '6 Weeks · 18 Modules',
    totalModules: 3,
    totalLessons: 9,
    featured: true,
    tag: 'Core Track',
    instructor: {
      name: 'Dr. Marcus Vance',
      role: 'Founding Partner & Former Operator',
      company: 'Acro Vangaurd Capital',
      avatar:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
      bio: 'Serial enterprise founder with 2 public market exits. Lectured on competitive strategy and market architecture at Stanford GSB.',
    },
    description:
      'Building an enduring company is not a matter of luck or relentless iteration without thesis. This foundational masterclass deconstructs the first principles of non-consensus thinking, structural moat building, and asymmetric founder positioning.',
    outcomes: [
      'Deconstruct competitive moats into 4 defensible vectors: network effects, scale economies, IP, and brand trust.',
      'Formulate high-conviction non-consensus market hypotheses.',
      'Construct a customer discovery engine that bypasses polite feedback to reveal true willingness to pay.',
      'Engineer early distribution flywheels with zero paid marketing reliance.',
    ],
    prerequisites: [
      'Early stage idea or active venture',
      'Basic understanding of financial metrics',
    ],
    curriculum: [
      {
        id: 'mod-1',
        title: 'Module 1: Non-Consensus Problem Formulation',
        description: 'Why the best ideas look like terrible ideas to consensus capital.',
        lessons: [
          {
            id: 'lesson-1-1',
            title: '1.1 The Non-Consensus Matrix & Contrarian Truths',
            duration: '18 min',
            type: 'video',
            completed: true,
            videoDurationSec: 1080,
            description:
              'In this opening lesson, we explore Peter Thiel’s contrarian question and map out how defensible venture value is created at the intersection of non-consensus and correct.',
          },
          {
            id: 'lesson-1-2',
            title: '1.2 Identifying Asymmetric Inflection Points',
            duration: '22 min',
            type: 'video',
            completed: true,
            videoDurationSec: 1320,
            description:
              'Examining regulatory shocks, macro platform shifts, and technological unlock moments that create 10x market windows.',
          },
          {
            id: 'lesson-1-3',
            title: '1.3 Assessment: Testing Your Core Thesis',
            duration: '15 min',
            type: 'quiz',
            completed: false,
            quizQuestionsCount: 8,
            description: 'Evaluate your venture thesis against the 5 non-consensus criteria.',
          },
        ],
      },
      {
        id: 'mod-2',
        title: 'Module 2: Customer Discovery & Truth Extraction',
        description:
          'How to discover what customers actually value before writing a single line of code.',
        lessons: [
          {
            id: 'lesson-2-1',
            title: '2.1 The Anti-Pitch: Extracting Unvarnished Reality',
            duration: '24 min',
            type: 'video',
            completed: false,
            videoDurationSec: 1440,
            description:
              'Why pitching in discovery conversations ruins data fidelity, and how to conduct forensic problem interviews.',
          },
          {
            id: 'lesson-2-2',
            title: '2.2 Pricing Before Product: Willingness-to-Pay Probing',
            duration: '20 min',
            type: 'video',
            completed: false,
            videoDurationSec: 1200,
            description:
              'Techniques for securing pre-commitments, letters of intent, and design partner deposits.',
          },
          {
            id: 'lesson-2-3',
            title: '2.3 Reading: Discovery Interview Protocol Guide',
            duration: '12 min',
            type: 'reading',
            completed: false,
            description:
              'The complete SOFE template for enterprise and consumer discovery interrogations.',
          },
        ],
      },
      {
        id: 'mod-3',
        title: 'Module 3: Defensible Moats & Unit Economics',
        description: 'Architecting defensibility from day zero.',
        lessons: [
          {
            id: 'lesson-3-1',
            title: '3.1 The 4 Structural Moats in Digital Businesses',
            duration: '28 min',
            type: 'video',
            completed: false,
            videoDurationSec: 1680,
            description:
              'Network effects, economies of scale, counter-positioning, and proprietary data loops.',
          },
          {
            id: 'lesson-3-2',
            title: '3.2 Contribution Margin Architecture',
            duration: '25 min',
            type: 'video',
            completed: false,
            videoDurationSec: 1500,
            description:
              'Modeling gross margins, CAC payback curves, and customer lifetime value decay.',
          },
          {
            id: 'lesson-3-3',
            title: '3.3 Module 3 Comprehensive Diagnostic Exam',
            duration: '25 min',
            type: 'quiz',
            completed: false,
            quizQuestionsCount: 12,
            description: 'Test your grasp of unit economics and defensibility mechanics.',
          },
        ],
      },
    ],
    progressPercent: 33,
  },
  {
    id: 'course-2',
    slug: 'venture-economics-and-cap-table-architecture',
    title: 'Venture Economics & Capital Architecture',
    subtitle:
      'Master term sheets, cap table engineering, valuation dynamics, and defensive founder equity preservation.',
    level: 'Executive',
    category: 'Venture Economics',
    duration: '4 Weeks · 12 Modules',
    totalModules: 2,
    totalLessons: 6,
    featured: true,
    tag: 'Executive Track',
    instructor: {
      name: 'Elena Rostova',
      role: 'Managing Director & General Counsel',
      company: 'Novus Institutional Partners',
      avatar:
        'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80',
      bio: 'Former senior partner at a Tier-1 venture law practice with over $4B in transaction volume across seed to pre-IPO rounds.',
    },
    description:
      'Fundraising is not validation—it is an exchange of equity governance. Understand the mathematical mechanics of dilution, liquidation preferences, pro-rata rights, and protective provisions before signing your next term sheet.',
    outcomes: [
      'Model seed, Series A, and Series B dilution with post-money SAFEs and option pools.',
      'Deconstruct toxic term sheet clauses including participating preferred and full-ratchet anti-dilution.',
      'Negotiate board control, protective provisions, and founder vesting schedules.',
      'Build institutional investor materials that align with venture fund return power-law dynamics.',
    ],
    prerequisites: ['Basic accounting and spreadsheet modeling competency'],
    curriculum: [
      {
        id: 'mod-v1',
        title: 'Module 1: The Mathematics of Dilution',
        description: 'How SAFEs, convertible notes, and price rounds actually dilute founders.',
        lessons: [
          {
            id: 'lesson-v1-1',
            title: '1.1 Post-Money SAFE Mechanics & Option Pool Shuffle',
            duration: '22 min',
            type: 'video',
            completed: true,
            videoDurationSec: 1320,
            description:
              'The hidden mathematical traps of uncalculated SAFE stacking and pre-round option pool expansion.',
          },
          {
            id: 'lesson-v1-2',
            title: '1.2 Cap Table Simulation Workshop',
            duration: '30 min',
            type: 'video',
            completed: false,
            videoDurationSec: 1800,
            description: 'Step-by-step spreadsheet breakdown of multiple funding rounds.',
          },
        ],
      },
      {
        id: 'mod-v2',
        title: 'Module 2: Governance, Control & Liquidation Economics',
        description: 'Ensuring founder alignment through changing ownership stakes.',
        lessons: [
          {
            id: 'lesson-v2-1',
            title: '2.1 Liquidation Preferences & Waterfall Distribution',
            duration: '26 min',
            type: 'video',
            completed: false,
            videoDurationSec: 1560,
            description:
              '1x non-participating vs 2x participating: who gets paid what during an acquisition.',
          },
          {
            id: 'lesson-v2-2',
            title: '2.2 Board Composition & Founder Protective Vetoes',
            duration: '20 min',
            type: 'video',
            completed: false,
            videoDurationSec: 1200,
            description: 'Maintaining operational freedom and avoiding boardroom deadlock.',
          },
        ],
      },
    ],
    progressPercent: 25,
  },
  {
    id: 'course-3',
    slug: 'distribution-flywheels-and-product-led-growth',
    title: 'Distribution Flywheels & Category Creation',
    subtitle:
      'Architect repeatable acquisition engines, zero-CAC loops, and narrative positioning that dominates markets.',
    level: 'Mastery',
    category: 'Growth',
    duration: '5 Weeks · 15 Modules',
    totalModules: 2,
    totalLessons: 6,
    featured: true,
    tag: 'Growth Track',
    instructor: {
      name: 'Rohan Mehta',
      role: 'Chief Growth Officer',
      company: 'Foundry Scale Systems',
      avatar:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
      bio: 'Architected product-led growth flywheels from $1M to $80M ARR without aggressive outbound SDR overhead.',
    },
    description:
      'Product excellence without distribution is commercial failure. Learn how market leaders build intrinsic viral loops, high-velocity onboarding ramps, and positioning narratives that force incumbent competitors onto defense.',
    outcomes: [
      'Design product-led viral loops where active usage directly attracts new qualified accounts.',
      'Construct high-conversion freemium and free-trial monetization gates.',
      'Position category narratives that change how buyers calculate value and budget.',
      'Optimize retention cohorts to achieve net revenue retention exceeding 120%.',
    ],
    prerequisites: ['Active product with initial users or qualified beta testers'],
    curriculum: [
      {
        id: 'mod-g1',
        title: 'Module 1: The Zero-CAC Flywheel Architecture',
        description: 'Building intrinsic user growth into product architecture.',
        lessons: [
          {
            id: 'lesson-g1-1',
            title: '1.1 The Anatomy of Product-Led Flywheels',
            duration: '24 min',
            type: 'video',
            completed: false,
            videoDurationSec: 1440,
            description:
              'Case studies of Figma, Slack, and Notion: analyzing why their growth did not decay with scale.',
          },
          {
            id: 'lesson-g1-2',
            title: '1.2 Time-to-Value (TTV) Compression',
            duration: '18 min',
            type: 'video',
            completed: false,
            videoDurationSec: 1080,
            description:
              'Eliminating onboarding friction and guiding learners to the aha moment within 3 minutes.',
          },
        ],
      },
      {
        id: 'mod-g2',
        title: 'Module 2: Category Positioning & Strategic Narrative',
        description: 'How to define the game before competitors enter the arena.',
        lessons: [
          {
            id: 'lesson-g2-1',
            title: '2.1 Creating the Enemy: The Strategic Narrative Script',
            duration: '27 min',
            type: 'video',
            completed: false,
            videoDurationSec: 1620,
            description:
              'Why you should never position yourself as an improvement, but rather as an inevitable paradigm shift.',
          },
        ],
      },
    ],
    progressPercent: 0,
  },
  {
    id: 'course-4',
    slug: 'founder-psychology-and-high-output-leadership',
    title: 'Founder Psychology & High-Output Leadership',
    subtitle:
      'Navigating cognitive strain, executive delegation, decision cadence, and institutional resilience.',
    level: 'Foundational',
    category: 'Leadership',
    duration: '3 Weeks · 9 Modules',
    totalModules: 1,
    totalLessons: 4,
    featured: false,
    tag: 'Leadership',
    instructor: {
      name: 'Sarah Chen, M.D.',
      role: 'Executive Coach & Behavioral Strategist',
      company: 'Founder Resilience Lab',
      avatar:
        'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=300&q=80',
      bio: 'Advises unicorn founders through high-pressure leadership transitions, scale fatigue, and executive alignment.',
    },
    description:
      'The emotional psychology of the founder is the ultimate bottleneck of enterprise velocity. This track addresses decision fatigue, stress response regulation, high-cadence executive communication, and high-trust hiring.',
    outcomes: [
      'Establish a personal operating cadence that protects high-leverage strategic thinking time.',
      'Master difficult executive compensation, termination, and performance conversations.',
      'Diagnose cognitive biases during crisis moments.',
    ],
    prerequisites: ['None'],
    curriculum: [
      {
        id: 'mod-l1',
        title: 'Module 1: Mental Models for High-Stakes Decision Making',
        description: 'Frameworks for asymmetric choices under incomplete information.',
        lessons: [
          {
            id: 'lesson-l1-1',
            title: '1.1 Type 1 vs Type 2 Decisions in High-Velocity Environments',
            duration: '20 min',
            type: 'video',
            completed: false,
            videoDurationSec: 1200,
            description:
              'Calibrating reversal costs and accelerating organizational decision cadence.',
          },
        ],
      },
    ],
    progressPercent: 0,
  },
];

// ==========================================
// ARTICLES MOCK DATA
// ==========================================
export const MOCK_ARTICLES: Article[] = [
  {
    id: 'art-1',
    slug: 'the-anatomy-of-first-round-dilution',
    title: 'The Anatomy of First-Round Dilution: Post-Money SAFEs Deconstructed',
    subtitle:
      'Why founders unknowingly give away 30% of their company before their Series A price round.',
    category: 'Fundraising',
    author: {
      name: 'Elena Rostova',
      role: 'Managing Director, Novus Partners',
      avatar:
        'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80',
    },
    readTime: '8 min read',
    publishedAt: 'Oct 24, 2026',
    excerpt:
      'The post-money SAFE was introduced to bring transparency to early-stage capitalization. Yet, when stacked without mathematical discipline, it creates catastrophic dilution traps for unadvised founding teams.',
    takeaways: [
      'Post-money SAFEs dilute existing equity holders, never new incoming SAFE investors.',
      'Stacking three SAFEs with different valuation caps compounds founder dilution non-linearly.',
      'Always model post-money conversion alongside unissued employee incentive option pools.',
    ],
    contentParagraphs: [
      'In 2018, Y Combinator shifted the standard convertible instrument from a pre-money SAFE to a post-money SAFE. The intention was commendable: allow angel and seed investors to immediately compute their exact ownership percentage at the time of wiring capital, rather than awaiting an ambiguous future price round.',
      'However, what most first-time founders fail to recognize is that the word "post" places all the dilution burden squarely on the common stock holders. Every SAFE issued under post-money terms dilutes the founding team, but does not dilute previous SAFE investors who closed within the same syndicate window.',
      'Consider a practical scenario: You issue $1M at an $8M post-money cap (12.5%). Three months later, needing runway, you take an additional $1M at a $10M post-money cap (10%). Before even raising a priced Series A round, you have sold 22.5% of your capitalization. When the Series A lead requests a 15% unallocated option pool created prior to their investment, founders often wake up holding less than 50% of their company before their second operational year.',
      'To defend your cap table, implement a strict cap-table simulation protocol before signing any convertible instrument. Maintain a single live model calculating ownership under worst-case conversion scenarios.',
    ],
  },
  {
    id: 'art-2',
    slug: 'counter-positioning-the-asymmetric-founder-moat',
    title: 'Counter-Positioning: The Asymmetric Founder Moat Against Incumbents',
    subtitle:
      'How startups force market giants into strategic paralysis using business model incompatibility.',
    category: 'Strategy',
    author: {
      name: 'Dr. Marcus Vance',
      role: 'Founding Partner, Acro Vanguard',
      avatar:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    },
    readTime: '11 min read',
    publishedAt: 'Nov 02, 2026',
    excerpt:
      'Incumbent leaders rarely fail because they lack engineering capability or capital. They fail because copying your breakthrough product would cannibalize their existing high-margin cash cow.',
    takeaways: [
      'Counter-positioning occurs when an incumbent recognizes your model but cannot copy it without severe self-harm.',
      'The greatest startup moat is not technical complexity, but incumbent economic disincentive.',
      'Identify your competitors core profit center and build an offering that renders that specific tollbooth obsolete.',
    ],
    contentParagraphs: [
      'Hamilton Helmer defines Counter-Positioning in 7 Powers as a situation where a challenger adopts a new, superior business model which the incumbent does not mimic due to anticipated damage to their existing business.',
      'When Netflix pioneered subscription DVD-by-mail with zero late fees, Blockbuster could have technically duplicated the software and logistics overnight. Why didnt they? Because late fees accounted for roughly 16% of Blockbusters total operational revenue. For Blockbuster executives to match Netflix meant voluntarily obliterating their quarterly profitability and triggering debt covenant defaults.',
      'As a founder, look for areas where the market leader is economically trapped. If your product requires them to destroy their margin structure or alienate their top enterprise accounts to compete with you, you have established a durable counter-positioning moat.',
    ],
  },
  {
    id: 'art-3',
    slug: 'the-rule-of-10x-customer-discovery',
    title: 'Forensic Discovery: Extracting Truth from Polite Customer Feedback',
    subtitle:
      'Why most customer interviews produce false validation and how to uncover genuine economic pain.',
    category: 'Product',
    author: {
      name: 'Rohan Mehta',
      role: 'Chief Growth Officer, Foundry',
      avatar:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    },
    readTime: '7 min read',
    publishedAt: 'Nov 10, 2026',
    excerpt:
      'Humans are socialized to be polite. When you pitch an early concept, people will tell you it sounds fantastic. Learn how to interrogate past behavior rather than hypothetical future interest.',
    takeaways: [
      'Never ask if a customer would buy your product; ask what they currently pay to solve the problem today.',
      'Complaints without budget or active search indicate mild friction, not a venture-scale opportunity.',
      'Pre-orders and signed pilot contracts are the only reliable validators of enterprise demand.',
    ],
    contentParagraphs: [
      'The biggest killer of pre-seed startups is not aggressive rejection; it is tepid politeness. When a prospective customer smiles, nods, and remarks, "That sounds really interesting, keep me updated," unadvised founders celebrate a validation win. In truth, they just received a polite brush-off.',
      'To extract reality, your discovery process must be forensic. Focus 90% of the conversation on the past: When was the last time this problem occurred? How much time and capital did your team expend trying to resolve it? What software did you evaluate, and why did you abandon it?',
      'If the prospect has not actively attempted to solve the problem with existing tools or budget, the pain is not severe enough to drive adoption velocity for a new, unproven startup.',
    ],
  },
];

// ==========================================
// BOOKS MOCK DATA
// ==========================================
export const MOCK_BOOKS: Book[] = [
  {
    id: 'book-1',
    slug: 'high-output-management',
    title: 'High Output Management',
    author: 'Andrew S. Grove',
    originalYear: 1983,
    category: 'Operating Systems',
    readTime: '22 min summary',
    pages: 272,
    summary:
      'The foundational operational handbook of Silicon Valley. Grove establishes the principle that the output of a manager is the output of the organizational units under their supervision or influence.',
    keyInsights: [
      'Managerial Leverage: Dedicate time to activities that yield high compounding returns across teams (training, hiring, strategic clarity).',
      'Production Principles: Treat administrative and engineering workflows as manufacturing pipelines with bottleneck diagnostics.',
      'One-on-Ones: The highest-leverage 60 minutes a leader spends, designed for the direct report to articulate raw priorities.',
    ],
    chapters: [
      {
        title: 'The Basics of Production',
        summary:
          'Delivering a boiled egg: mapping lead times, limiting steps, and continuous quality monitoring.',
      },
      {
        title: 'Managerial Leverage',
        summary:
          'How an hour of preparation by a leader influences two hundred hours of team execution.',
      },
      {
        title: 'Meetings & Decisions',
        summary: 'Process-oriented versus mission-oriented meeting structures.',
      },
    ],
  },
  {
    id: 'book-2',
    slug: 'seven-powers-foundations-of-business-strategy',
    title: '7 Powers: The Foundations of Business Strategy',
    author: 'Hamilton Helmer',
    originalYear: 2016,
    category: 'Classic Strategy',
    readTime: '25 min summary',
    pages: 210,
    summary:
      'A rigorous mathematical and strategic framework breaking business defensibility into seven mutually exclusive, collectively exhaustive powers that produce persistent economic rents.',
    keyInsights: [
      'Power requires both Benefit (augmented cash flows) and Barrier (preventing competitors from arbitrage).',
      'The 7 Powers: Scale Economies, Network Economies, Counter-Positioning, Switching Costs, Branding, Cornered Resource, and Process Power.',
      'Statics vs Dynamics: Power must be established during the flux of product-market take-off, not after market equilibrium is achieved.',
    ],
    chapters: [
      {
        title: 'Scale Economies & Network Effects',
        summary: 'When unit costs plunge with volume or value compounds with user density.',
      },
      {
        title: 'Counter-Positioning & Switching Costs',
        summary: 'Economic straitjackets on incumbents and frictional lock-in on customers.',
      },
      {
        title: 'The Power Progression',
        summary: 'Which powers are accessible at Origination, Take-off, and Stability stages.',
      },
    ],
  },
  {
    id: 'book-3',
    slug: 'the-innovators-dilemma',
    title: "The Innovator's Dilemma",
    author: 'Clayton M. Christensen',
    originalYear: 1997,
    category: 'Venture Architecture',
    readTime: '20 min summary',
    pages: 288,
    summary:
      'Why well-managed market leaders consistently fail when confronted with disruptive technological innovations that initially underperform incumbent benchmarks.',
    keyInsights: [
      'Disruptive vs Sustaining Tech: Disruptive technologies are cheaper, simpler, and appeal initially only to fringe or low-margin segments.',
      'Resource Dependence: Customers and investors dictate resource allocation; incumbents cannot justify allocating capital to tiny, low-margin nascent markets.',
      'The March Upmarket: As disruptive tech improves along standard metrics, it overtakes legacy incumbents from beneath.',
    ],
    chapters: [
      {
        title: 'How Can Great Firms Fail?',
        summary:
          'The disk drive industry case study: textbook management leading to complete displacement.',
      },
      {
        title: 'Value Networks & Disruptive Economics',
        summary:
          'Why established cost structures prevent incumbents from attacking low-end disruptors.',
      },
    ],
  },
];

// ==========================================
// LEARNER PROFILE MOCK DATA
// ==========================================
export const MOCK_LEARNER_USER: LearnerUser = {
  id: 'learner-101',
  name: 'Alexander Wright',
  title: 'Founder & CEO, Meridian Software',
  email: 'alexander@meridiansoftware.io',
  phone: '+1 (555) 234-8901',
  avatar:
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
  currentStreakDays: 14,
  totalHoursLearned: 38.5,
  completedLessonsCount: 16,
  activeCertificates: 1,
  enrolledCourses: [
    {
      courseSlug: 'zero-to-one-foundations',
      courseTitle: 'Zero to One: Founder Foundations',
      progressPercent: 33,
      lastLessonId: 'lesson-1-3',
      lastLessonTitle: '1.3 Assessment: Testing Your Core Thesis',
      category: 'Strategy',
    },
    {
      courseSlug: 'venture-economics-and-cap-table-architecture',
      courseTitle: 'Venture Economics & Capital Architecture',
      progressPercent: 25,
      lastLessonId: 'lesson-v1-2',
      lastLessonTitle: '1.2 Cap Table Simulation Workshop',
      category: 'Venture Economics',
    },
  ],
  recentActivity: [
    {
      id: 'act-1',
      action: 'Completed lesson',
      target: '1.2 Identifying Asymmetric Inflection Points',
      timestamp: 'Today at 09:14 AM',
    },
    {
      id: 'act-2',
      action: 'Maintained learning streak',
      target: '14-Day Founder Streak Milestone',
      timestamp: 'Yesterday at 11:30 PM',
    },
    {
      id: 'act-3',
      action: 'Completed diagnostic quiz',
      target: 'SAFE Stack Dilution Test (Score: 92%)',
      timestamp: '3 days ago',
    },
  ],
};
