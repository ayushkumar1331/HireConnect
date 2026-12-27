import crypto from 'node:crypto'
import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from '../config/db.js'
import Job from '../models/Job.js'
import User from '../models/User.js'

const DEMO_RECRUITER_EMAIL = 'demo.recruiter@hireconnect.example'

function daysFromNow(days) {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() + days)
  date.setUTCHours(23, 59, 59, 0)
  return date
}

function daysAgo(days) {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() - days)
  date.setUTCHours(10, 0, 0, 0)
  return date
}

const DEMO_JOBS = [
  {
    title: 'Frontend Developer Intern',
    company: 'PixelCraft Labs (Demo)',
    location: 'Remote',
    jobType: 'Internship',
    workMode: 'Remote',
    salaryRange: '₹15,000 - ₹20,000 / month',
    requiredSkills: ['HTML5', 'CSS3', 'JavaScript', 'React', 'Tailwind CSS'],
    experienceLevel: 'Fresher',
    deadlineDays: 45,
    postedDaysAgo: 1,
    description:
      '[Demo Listing — Not a real vacancy] Join PixelCraft Labs to build responsive, accessible web interfaces with React and Tailwind CSS. You will collaborate with designers, implement reusable UI components, fix visual bugs, and participate in weekly code reviews. Ideal for final-year students and recent graduates.',
  },
  {
    title: 'Backend Developer Intern',
    company: 'CloudStack Systems (Demo)',
    location: 'Noida',
    jobType: 'Internship',
    workMode: 'Hybrid',
    salaryRange: '₹18,000 - ₹25,000 / month',
    requiredSkills: ['Node.js', 'Express.js', 'MongoDB', 'REST APIs', 'Git'],
    experienceLevel: 'Fresher',
    deadlineDays: 40,
    postedDaysAgo: 2,
    description:
      '[Demo Listing — Not a real vacancy] Work with the platform engineering team at CloudStack Systems to design RESTful APIs, write MongoDB aggregation queries, and add automated tests. You will learn production debugging, authentication best practices, and API performance tuning.',
  },
  {
    title: 'MERN Stack Developer',
    company: 'LaunchPad Digital (Demo)',
    location: 'Bangalore',
    jobType: 'Full-time',
    workMode: 'Hybrid',
    salaryRange: '₹6 - ₹9 LPA',
    requiredSkills: ['MongoDB', 'Express.js', 'React', 'Node.js', 'JWT'],
    experienceLevel: 'Entry-level',
    deadlineDays: 50,
    postedDaysAgo: 3,
    description:
      '[Demo Listing — Not a real vacancy] Build end-to-end features across our customer portal using the MERN stack. Responsibilities include designing Mongoose schemas, creating secure Express APIs, and shipping responsive React views. Candidates with 1–2 years of experience or strong full-stack projects are encouraged to apply.',
  },
  {
    title: 'React Developer',
    company: 'BrightWave Tech (Demo)',
    location: 'Pune',
    jobType: 'Full-time',
    workMode: 'On-site',
    salaryRange: '₹5.5 - ₹8.5 LPA',
    requiredSkills: ['React', 'JavaScript', 'TypeScript', 'Redux', 'REST APIs'],
    experienceLevel: 'Entry-level',
    deadlineDays: 55,
    postedDaysAgo: 4,
    description:
      '[Demo Listing — Not a real vacancy] BrightWave Tech is looking for a React Developer with 1–2 years of experience building modern single-page applications. You will optimize component rendering, integrate backend APIs, maintain clean state management, and improve Core Web Vitals.',
  },
  {
    title: 'Node.js Developer',
    company: 'FinEdge Solutions (Demo)',
    location: 'Hyderabad',
    jobType: 'Full-time',
    workMode: 'Hybrid',
    salaryRange: '₹7 - ₹11 LPA',
    requiredSkills: ['Node.js', 'Express.js', 'MongoDB', 'Redis', 'Docker'],
    experienceLevel: 'Mid-level',
    deadlineDays: 60,
    postedDaysAgo: 5,
    description:
      '[Demo Listing — Not a real vacancy] Develop scalable backend microservices for FinEdge Solutions. Experience (1–2 years) with Node.js, asynchronous workflows, database indexing, and secure API design is preferred. You will own API reliability and mentor junior interns.',
  },
  {
    title: 'Java Developer',
    company: 'CoreAxis Software (Demo)',
    location: 'Delhi',
    jobType: 'Full-time',
    workMode: 'On-site',
    salaryRange: '₹6 - ₹10 LPA',
    requiredSkills: ['Java', 'Spring Boot', 'SQL', 'REST APIs', 'Maven'],
    experienceLevel: 'Entry-level',
    deadlineDays: 48,
    postedDaysAgo: 6,
    description:
      '[Demo Listing — Not a real vacancy] Join CoreAxis Software to build enterprise web services using Java and Spring Boot. You will design relational database schemas, write unit tests with JUnit, and troubleshoot production issues. Suitable for candidates with 0–2 years of experience.',
  },
  {
    title: 'Python Developer',
    company: 'DataNova Analytics (Demo)',
    location: 'Mumbai',
    jobType: 'Full-time',
    workMode: 'Hybrid',
    salaryRange: '₹6.5 - ₹9.5 LPA',
    requiredSkills: ['Python', 'Django', 'FastAPI', 'PostgreSQL', 'Git'],
    experienceLevel: 'Entry-level',
    deadlineDays: 52,
    postedDaysAgo: 7,
    description:
      '[Demo Listing — Not a real vacancy] Build automation pipelines and backend APIs in Python using FastAPI and Django. You will work with data scientists to serve model outputs reliably and write clean, well-documented code. Open to candidates with 1–2 years of hands-on Python experience.',
  },
  {
    title: 'Data Analyst',
    company: 'InsightGrid Corp (Demo)',
    location: 'Bangalore',
    jobType: 'Full-time',
    workMode: 'Remote',
    salaryRange: '₹5 - ₹7.5 LPA',
    requiredSkills: ['SQL', 'Excel', 'Python', 'Power BI', 'Statistics'],
    experienceLevel: 'Entry-level',
    deadlineDays: 42,
    postedDaysAgo: 8,
    description:
      '[Demo Listing — Not a real vacancy] Transform raw business data into actionable dashboards and weekly reports for product teams at InsightGrid Corp. Strong SQL querying skills, spreadsheet modeling, and curiosity about user behavior are essential. Fresher and 1–2 years profiles welcome.',
  },
  {
    title: 'Software Engineer',
    company: 'NexaSphere Systems (Demo)',
    location: 'Hyderabad',
    jobType: 'Full-time',
    workMode: 'Hybrid',
    salaryRange: '₹8 - ₹12 LPA',
    requiredSkills: ['Data Structures', 'Algorithms', 'JavaScript', 'Node.js', 'SQL'],
    experienceLevel: 'Entry-level',
    deadlineDays: 65,
    postedDaysAgo: 9,
    description:
      '[Demo Listing — Not a real vacancy] Work across web services, developer tooling, and internal platforms at NexaSphere Systems. You should be comfortable solving algorithmic problems, collaborating in agile sprints, and writing maintainable code. Ideal for freshers and engineers with up to 2 years of experience.',
  },
  {
    title: 'UI/UX Designer',
    company: 'CanvasMint Studio (Demo)',
    location: 'Mumbai',
    jobType: 'Full-time',
    workMode: 'Remote',
    salaryRange: '₹5 - ₹8 LPA',
    requiredSkills: ['Figma', 'Wireframing', 'Prototyping', 'Design Systems', 'User Research'],
    experienceLevel: 'Entry-level',
    deadlineDays: 47,
    postedDaysAgo: 10,
    description:
      '[Demo Listing — Not a real vacancy] Design intuitive user flows, interactive Figma prototypes, and cohesive design systems for SaaS web and mobile products at CanvasMint Studio. You will partner closely with frontend engineers to ensure pixel-accurate implementation. 1–2 years experience or strong portfolio required.',
  },
  {
    title: 'Full Stack Developer',
    company: 'VelocityWorks (Demo)',
    location: 'Noida',
    jobType: 'Full-time',
    workMode: 'Hybrid',
    salaryRange: '₹7 - ₹10.5 LPA',
    requiredSkills: ['React', 'Node.js', 'MongoDB', 'TypeScript', 'Docker'],
    experienceLevel: 'Mid-level',
    deadlineDays: 58,
    postedDaysAgo: 11,
    description:
      '[Demo Listing — Not a real vacancy] Own features from database schema design to React UI delivery at VelocityWorks. Ideal for developers with 1–2 years of experience shipping production web applications, writing tests, and collaborating with product managers.',
  },
  {
    title: 'Web Development Intern',
    company: 'StartSpark Media (Demo)',
    location: 'Remote',
    jobType: 'Internship',
    workMode: 'Remote',
    salaryRange: '₹10,000 - ₹15,000 / month',
    requiredSkills: ['HTML', 'CSS', 'JavaScript', 'React', 'Responsive Design'],
    experienceLevel: 'Fresher',
    deadlineDays: 35,
    postedDaysAgo: 12,
    description:
      '[Demo Listing — Not a real vacancy] Assist StartSpark Media in building landing pages, campaign microsites, and interactive blog components. A great starter internship for students looking to gain real-world Git workflows and responsive layout experience.',
  },
  {
    title: 'React Native Intern',
    company: 'PocketLoop Apps (Demo)',
    location: 'Pune',
    jobType: 'Internship',
    workMode: 'Hybrid',
    salaryRange: '₹16,000 - ₹22,000 / month',
    requiredSkills: ['React Native', 'JavaScript', 'REST APIs', 'Git', 'Mobile UI'],
    experienceLevel: 'Fresher',
    deadlineDays: 44,
    postedDaysAgo: 13,
    description:
      '[Demo Listing — Not a real vacancy] Contribute to cross-platform mobile features for Android and iOS at PocketLoop Apps. You will integrate API endpoints, debug layout issues on different screen sizes, and learn mobile release pipelines.',
  },
  {
    title: 'Part-time Frontend Developer',
    company: 'EduBridge Learning (Demo)',
    location: 'Delhi',
    jobType: 'Part-time',
    workMode: 'Remote',
    salaryRange: '₹20,000 - ₹28,000 / month',
    requiredSkills: ['React', 'Tailwind CSS', 'JavaScript', 'Accessibility', 'Vite'],
    experienceLevel: 'Entry-level',
    deadlineDays: 38,
    postedDaysAgo: 14,
    description:
      '[Demo Listing — Not a real vacancy] Flexible 20-hour/week role helping EduBridge Learning build interactive course pages and quiz components. Great fit for senior students or freelancers with React experience.',
  },
  {
    title: 'QA & Automation Intern',
    company: 'TestOrbit Labs (Demo)',
    location: 'Noida',
    jobType: 'Internship',
    workMode: 'On-site',
    salaryRange: '₹12,000 - ₹18,000 / month',
    requiredSkills: ['Manual Testing', 'Selenium', 'JavaScript', 'Postman', 'API Testing'],
    experienceLevel: 'Fresher',
    deadlineDays: 41,
    postedDaysAgo: 15,
    description:
      '[Demo Listing — Not a real vacancy] Learn software quality engineering by writing test cases, verifying REST APIs with Postman, and automating regression flows. Strong attention to detail and curiosity about how web apps break are valued.',
  },
  {
    title: 'Junior DevOps Engineer',
    company: 'SkyBridge Cloud (Demo)',
    location: 'Bangalore',
    jobType: 'Full-time',
    workMode: 'Hybrid',
    salaryRange: '₹6.5 - ₹9 LPA',
    requiredSkills: ['Linux', 'Docker', 'GitHub Actions', 'AWS', 'Networking'],
    experienceLevel: 'Entry-level',
    deadlineDays: 62,
    postedDaysAgo: 16,
    description:
      '[Demo Listing — Not a real vacancy] Help SkyBridge Cloud maintain CI/CD pipelines, containerized staging environments, and uptime monitoring dashboards. Candidates with 1–2 years of experience or hands-on homelab/cloud projects are encouraged to apply.',
  },
  {
    title: 'Part-time UI/UX Design Intern',
    company: 'LoopCraft Design (Demo)',
    location: 'Remote',
    jobType: 'Part-time',
    workMode: 'Remote',
    salaryRange: '₹12,000 - ₹16,000 / month',
    requiredSkills: ['Figma', 'UI Design', 'Typography', 'Prototyping', 'Design Thinking'],
    experienceLevel: 'Fresher',
    deadlineDays: 33,
    postedDaysAgo: 17,
    description:
      '[Demo Listing — Not a real vacancy] Support product designers at LoopCraft Design in polishing component libraries, running quick usability checks, and preparing clickable prototypes. Flexible part-time schedule suitable for college students.',
  },
  {
    title: 'Data Analytics Intern',
    company: 'MetricPulse AI (Demo)',
    location: 'Hyderabad',
    jobType: 'Internship',
    workMode: 'On-site',
    salaryRange: '₹18,000 - ₹24,000 / month',
    requiredSkills: ['SQL', 'Python', 'Pandas', 'Excel', 'Data Visualization'],
    experienceLevel: 'Fresher',
    deadlineDays: 49,
    postedDaysAgo: 18,
    description:
      '[Demo Listing — Not a real vacancy] Work with MetricPulse AI to clean event datasets, write SQL reports, and visualize growth metrics for internal teams. Ideal for students with strong analytical skills and familiarity with Python or spreadsheets.',
  },
  {
    title: 'Junior Software Engineer (Java)',
    company: 'FinStack India (Demo)',
    location: 'Pune',
    jobType: 'Full-time',
    workMode: 'On-site',
    salaryRange: '₹5.5 - ₹8 LPA',
    requiredSkills: ['Java', 'OOP', 'Spring Boot', 'MySQL', 'Git'],
    experienceLevel: 'Fresher',
    deadlineDays: 54,
    postedDaysAgo: 19,
    description:
      '[Demo Listing — Not a real vacancy] Start your backend career at FinStack India working on payment reconciliation services and API integrations. Structured mentorship, code reviews, and clear growth milestones provided for fresh graduates.',
  },
  {
    title: 'Part-time Python Automation Developer',
    company: 'FlowSync Tools (Demo)',
    location: 'Mumbai',
    jobType: 'Part-time',
    workMode: 'Remote',
    salaryRange: '₹22,000 - ₹30,000 / month',
    requiredSkills: ['Python', 'APIs', 'Scripting', 'Pandas', 'Git'],
    experienceLevel: 'Entry-level',
    deadlineDays: 46,
    postedDaysAgo: 20,
    description:
      '[Demo Listing — Not a real vacancy] Build internal Python scripts to automate CSV reporting, webhook syncing, and data validation at FlowSync Tools. Flexible remote hours suited for developers with 1–2 years of scripting experience.',
  },
]

async function getOrCreateDemoRecruiter() {
  const existing = await User.findOne({ email: DEMO_RECRUITER_EMAIL })
  if (existing) {
    if (existing.role !== 'Recruiter') {
      throw new Error(
        `Existing account ${DEMO_RECRUITER_EMAIL} does not have Recruiter role. Aborting without modifying it.`,
      )
    }
    return { recruiter: existing, created: false }
  }

  const randomPassword = crypto.randomBytes(24).toString('hex')
  const recruiter = await User.create({
    fullName: 'HireConnect Demo Recruiter',
    email: DEMO_RECRUITER_EMAIL,
    password: randomPassword,
    role: 'Recruiter',
    companyName: 'HireConnect Demo Showcase',
    headline: 'Curated sample job listings for testing HireConnect',
    bio: 'Automated demo recruiter account used solely to own fictional sample job listings.',
  })

  return { recruiter, created: true }
}

async function seedJobs() {
  await connectDB()

  const { recruiter, created } = await getOrCreateDemoRecruiter()
  console.log(
    created
      ? `[Seed] Created demo recruiter account (${DEMO_RECRUITER_EMAIL}).`
      : `[Seed] Reusing existing demo recruiter account (${DEMO_RECRUITER_EMAIL}).`,
  )

  let insertedCount = 0
  let skippedCount = 0

  for (const jobData of DEMO_JOBS) {
    const existing = await Job.findOne({
      title: jobData.title,
      company: jobData.company,
      recruiter: recruiter._id,
    })

    if (existing) {
      skippedCount += 1
      continue
    }

    const postedAt = daysAgo(jobData.postedDaysAgo)

    await Job.create({
      title: jobData.title,
      company: jobData.company,
      description: jobData.description,
      location: jobData.location,
      jobType: jobData.jobType,
      workMode: jobData.workMode,
      salaryRange: jobData.salaryRange,
      requiredSkills: jobData.requiredSkills,
      experienceLevel: jobData.experienceLevel,
      applicationDeadline: daysFromNow(jobData.deadlineDays),
      recruiter: recruiter._id,
      isDemo: true,
      createdAt: postedAt,
      updatedAt: postedAt,
    })

    insertedCount += 1
  }

  const totalJobs = await Job.countDocuments()
  const totalDemoJobs = await Job.countDocuments({ isDemo: true })

  console.log(
    `[Seed] Demo jobs complete: inserted=${insertedCount}, skipped(existing)=${skippedCount}, totalDemoJobs=${totalDemoJobs}, totalJobsInDB=${totalJobs}`,
  )

  await mongoose.disconnect()
}

seedJobs().catch(async (error) => {
  console.error('[Seed Error] Failed to seed demo jobs:', error.message)
  await mongoose.disconnect().catch(() => {})
  process.exit(1)
})
