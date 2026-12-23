import bestBuyLogo from '@/assets/best_buy.png'
import affinsysLogo from '@/assets/affinsys.png'
import treevedLogo from '@/assets/treeved.png'

export interface Experience {
  title: string;
  company: string;
  companyUrl: string;
  logo?: string;
  role: string;
  type: string;
  duration: string;
  description: string[];
  skills: string[];
  apps?: { label: string; href: string }[];
  nativeBridge?: boolean;
  contributionGroups?: { title: string; indices: number[] }[];
}

export interface Project {
  title: string;
  description: string;
  year?: string;
  part: string;
  problem: string;
  approach: string;
  outcome: string;
  highlights: string[];
  techStack: string[];
  github?: string;
  note?: string;
}

// The one source for both views. Facts here match public/resume.pdf.
export const personalInfo = {
  name: 'Vishal Singh',
  firstName: 'Vishal',
  title: 'React Native & Mobile Engineer',
  proof: 'I work on the Best Buy app, which serves more than 50 million users. Before that, I spent three years on React Native apps at Affinsys AI.',
  email: 'work.vishal.dev@gmail.com',
  location: 'Bengaluru, India',
  replies: 'Bengaluru (IST), usually replies within 24 hours',
  bio: [
    'I work on the Best Buy app, which serves more than 50 million users. I’ve added Live Activities, native calendar events and faster loading.',
    'Before that, at Affinsys AI, I worked on Project Autogen, a form builder that cut development time by 60%.',
    'I’ve been building mobile apps for more than four years, in React Native, Flutter, and native Android and iOS.',
  ],
  resume: '/resume.pdf',
  resumeFile: 'Vishal_Singh_Resume.pdf',
  social: {
    github: 'https://github.com/vishalsingh17-web2',
    linkedin: 'https://linkedin.com/in/vishal-singh-1703',
    x: 'https://x.com/vishal_17_',
    leetcode: 'https://leetcode.com/Vishal_Singh_17/',
  },
};

// Grouped by where each was used, so the depth is clear.
export const skillGroups = [
  { label: 'In my current job', items: ['React Native', 'TypeScript', 'JavaScript', 'GraphQL', 'Swift', 'Kotlin'] },
  { label: 'Shipped in earlier jobs', items: ['Flutter', 'React', 'Redux', 'Firebase', 'Jest', 'GitHub Actions', 'Fastlane'] },
  { label: 'From projects and study', items: ['Python', 'Flask', 'Jetpack Compose', 'C', 'C++'] },
];

export const experiences: Experience[] = [
  {
    title: 'Best Buy',
    company: 'Best Buy',
    companyUrl: 'https://www.bestbuy.com/?intl=nosplash',
    logo: bestBuyLogo,
    role: 'Software Engineer',
    type: 'Full time',
    apps: [
      { label: 'App Store', href: 'https://apps.apple.com/us/app/best-buy/id314855255' },
      { label: 'Google Play', href: 'https://play.google.com/store/apps/details?id=com.bestbuy.android' },
    ],
    nativeBridge: true,
    contributionGroups: [
      { title: 'Features and native code', indices: [0, 1, 2, 3] },
      { title: 'Performance and data', indices: [4, 5, 6] },
      { title: 'Tooling and AI', indices: [7, 8, 9] },
      { title: 'Working across teams', indices: [10] },
    ],
    description: [
      'Engineered notification systems for a flagship app serving 50M+ users.',
      'Implemented Dynamic Island and Live Activities for “Drops and Deals” to enhance real-time engagement.',
      'Developed custom native calendar handlers for cross-platform event synchronization on iOS and Android.',
      'Worked on Android Widgets and deep links to maximize user retention and app entry points.',
      'Drove performance improvements across the app, reducing load times and optimizing render and re-render behavior, along with memory, CPU and battery use.',
      'Wrote and optimized GraphQL queries to improve data-fetching efficiency and reduce over-fetching.',
      'Fixed stale session data between native code and JavaScript, so guest and signed-in users see the correct data after signing in or out.',
      'Managed a complex Nx monorepo ecosystem consisting of 163+ reusable components.',
      'Built internal dependency analysis tools to streamline impact assessment in large-scale environments.',
      'Designed and deployed AI agents and agentic workflows to automate developer tooling, troubleshooting and day-to-day engineering tasks.',
      'Highlighted problems and worked through them with product, QA and backend teams.',
    ],
    duration: 'Sept 2025 – Present',
    skills: [
  // Mobile & Frontend
      "React Native",
      "TypeScript",
      "JavaScript",
      "GraphQL",
      "TanStack Query",
      "RxJS",
      "Nx Monorepo",
      "AI Agents",

      // Native Mobile
      "Swift",
      "Kotlin",
      "Android (Java)",
      "iOS Development",
      "Live Activities",
      "Android Widgets",
    ],
  },
  {
    title: 'Affinsys AI',
    company: 'Affinsys AI',
    companyUrl: 'https://www.affinsys.com/',
    logo: affinsysLogo,
    role: 'Android Developer',
    type: 'Internship, then full time',
    duration: 'Oct 2022 – Sept 2025',
    description: [
      'Led React Native app development from scratch in TypeScript, shaping architecture, feature delivery, and release readiness across multiple client projects.',
      'Worked on Project Autogen, a backend-driven form builder using JSON rendering, which reduced development time by 60%.',
      'Designed payment processors with the Strategy pattern and state-based retry handling to make payment failures explicit, recoverable, and easier to extend.',
      'Automated Android delivery with GitHub Actions and Fastlane, replacing manual release steps with a repeatable CI/CD pipeline.',
      'Implemented Native Modules and Turbo Modules to bridge React Native with platform-specific APIs when JavaScript alone was not enough.',
      'Added Frida detection and SSL pinning to harden production builds against reverse engineering and traffic interception.',
      'Rolled out internationalization support for multilingual apps, making the product usable across multiple language regions.',
      'Integrated Vision Camera and ML Kit features for QR scanning and face detection in real mobile use cases.',
      'Added OTA updates plus Firebase Crashlytics and Sentry to speed up fixes and improve crash visibility after release.',
      'Implemented deep linking and push notifications to improve user acquisition flows and re-engagement inside the app.',
    ],
    skills: [
      'React Native',
      'React',
      'TypeScript',
      'Redux',
      'RTK Query',
      'Firebase',
      'Jest',
      'Android/iOS',

      // Architecture & Patterns
      'Strategy Pattern',
      'State Observer Pattern',
      'Backend-driven UI',
      'JSON-based Form Rendering',

      // Mobile Platform & Native
      'Native Modules',
      'Turbo Modules',
      'Android SDK',
      'iOS SDK',

      // CI/CD & DevOps
      'GitHub Actions',
      'Fastlane',
      'CI/CD Pipelines',

      // Security
      'SSL Pinning',
      'Frida Detection',
      'Mobile App Security',

      // ML & Camera
      'React Native Vision Camera',
      'ML Kit',
      'QR Code Scanning',
      'Face Detection',

      // Reliability & Updates
      'OTA Updates',
      'Firebase Crashlytics',
      'Sentry',

      // App Features
      'Deep Linking',
      'Push Notifications',
      'Internationalization (i18n)',

      // Payments
      'Payment Processing',
      'Retry & Failure Handling',
    ],
  },
  {
    title: 'TreeVed',
    company: 'TreeVed',
    companyUrl: 'https://www.treeved.com/',
    logo: treevedLogo,
    role: 'Flutter Developer',
    type: 'Internship',
    duration: 'Jan 2022 – Apr 2022',
    description: [
      'Delivered new Flutter screens and fixes across a 4-month internship while learning to ship against an existing codebase.',
      'Strengthened app architecture with Provider and Bloc-based state management patterns for more maintainable feature work.',
      'Used method channels for native API access and implemented the repository pattern to keep data and UI concerns separated.',
    ],
    skills: ['Flutter', 'Dart', 'Bloc', 'Provider', 'Firebase'],
  },
]

// Years come from the dates of the public repositories.
export const projects: Project[] = [
  {
    title: 'Personal Server',
    description: 'A private cloud that runs on an Android phone',
    part: 'Everything: server, web app and deployment',
    problem: 'Keeping your own files online usually means buying a NAS.',
    approach: 'A spare Android phone runs a Flask API and a React web app. Cloudflare Tunnels makes it public, Tailscale keeps a private way in, and GitHub Actions ships each update without downtime.',
    outcome: 'Files, media and spending in one private app, with 30+ tools that let an AI assistant answer questions about my transactions.',
    highlights: [
      'Built a Flask REST API with JWT authentication, Google OAuth, per-user storage quotas and configurable rate limiting.',
      'Built a React and TypeScript PWA with drag-and-drop uploads, video streaming, image preview, shareable directory links, and dark and light themes.',
      'Managed server processes with PM2 and automated zero-downtime releases with a GitHub Actions webhook.',
      'Read bank emails from Gmail, sorted each expense with rules, and charted the spending.',
      'Added a Gemini chat assistant with streaming replies, and an MCP server that exposes 30+ transaction tools.',
      'Added dashboards for movies, music and TV shows, a process monitor and code snippet sharing.',
    ],
    techStack: ['Flask', 'Python', 'React', 'TypeScript', 'PM2', 'Cloudflare Tunnels', 'Tailscale', 'GitHub Actions', 'Google OAuth', 'Gmail API', 'Gemini', 'MCP'],
    note: 'It started on a spare Android phone and later moved to a VPS. You can install it on your phone as an app.',
  },
  {
    title: 'Fall Detection',
    description: 'Recognises a fall from a phone’s motion sensors',
    year: '2022',
    part: 'Dataset, models and Flutter app',
    problem: 'A phone has to tell a real fall from everyday movement, using only its own sensors.',
    approach: 'I recorded my own dataset with a Flutter app that reads the accelerometer, gyroscope and magnetometer, then trained models on it and served them from Django.',
    outcome: '99.25% accuracy with a Random Forest.',
    highlights: [
      'Created the dataset with a Flutter app that reads the accelerometer, gyroscope and magnetometer.',
      'Reached 99.25% accuracy with a Random Forest classifier.',
      'Served the model from Django and connected it to the Flutter app.',
      'The app predicts falls and daily activities: walking, sitting, standing and running.',
    ],
    techStack: ['Flutter', 'Python', 'Django', 'Machine Learning', 'TensorFlow'],
    github: 'https://github.com/vishalsingh17-web2/IoT-domain',
  },
  {
    title: 'IoT Smart Farming',
    description: 'Checks the soil and runs the water pump from an app',
    year: '2021–2022',
    part: 'Sensor board, Firebase and Flutter app',
    problem: 'You can’t tell whether a field needs water without going to look.',
    approach: 'A Node-MCU board reads temperature, humidity and soil moisture and sends them to Firebase, and a Flutter app shows them live.',
    outcome: 'The app sends alerts from the readings and switches the water pump on and off remotely.',
    highlights: [
      'Built the system with Node-MCU, Flutter and Firebase.',
      'Collected live readings from DHT11 and soil moisture sensors.',
      'Sent alerts based on the sensor readings.',
      'Controlled the water pump from the Flutter app.',
    ],
    techStack: ['Flutter', 'Firebase', 'Node-MCU', 'DHT11', 'Arduino'],
    github: 'https://github.com/vishalsingh17-web2/IoT-Project',
  },
];

export const education = [
  {
    degree: 'B.Tech in Electronics and Communication Engineering',
    institution: 'Vellore Institute of Technology (VIT), Vellore',
    duration: '2019 – 2023',
    gpa: '9.09 / 10',
  },
]
