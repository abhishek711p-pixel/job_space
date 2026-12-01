import type { CmsConfig } from "@/lib/cms/types";

export const DEFAULT_CMS_CONFIG: CmsConfig = {
  levels: [
    {
      level: 1,
      name: "Entry",
      minScore: 40,
      passMarkMode: "at_least",
      salaryMaxInr: 350_000,
      stipendMaxInr: 10_000,
      roundMinutes: 60,
      online: true,
      where: "Online or PW centre",
      paySummary: "Up to ₹3.5 LPA · stipend up to ₹10k",
      rolesSummary: "Entry roles and internships",
      salaryLabel: "Up to ₹3.5 LPA",
      stipendLabel: "Up to ₹10k a month",
      drivesLabel: "Level 1 drives",
      perks: ["Entry level roles and internships", "Partner company drives at Level 1"],
    },
    {
      level: 2,
      name: "Intermediate",
      minScore: 40,
      passMarkMode: "at_least",
      salaryMaxInr: 600_000,
      stipendMaxInr: 20_000,
      roundMinutes: 60,
      online: true,
      where: "Online or PW centre",
      paySummary: "₹3.5–6 LPA · stipend up to ₹20k",
      rolesSummary: "Roles up to ₹6 LPA",
      salaryLabel: "₹3.5–6 LPA",
      stipendLabel: "₹10k–20k a month",
      drivesLabel: "Level 1 and 2 drives",
      perks: ["Roles up to ₹6 LPA", "Partner company drives at Level 1 and 2"],
    },
    {
      level: 3,
      name: "Advanced",
      minScore: 61,
      passMarkMode: "more_than",
      salaryMaxInr: null,
      stipendMaxInr: null,
      roundMinutes: 90,
      online: false,
      where: "PW centre only",
      paySummary: "Above ₹6 LPA · stipend above ₹20k",
      rolesSummary: "Every role, any salary",
      salaryLabel: "Above ₹6 LPA",
      stipendLabel: "Above ₹20k a month",
      drivesLabel: "Every drive",
      perks: [
        "Every partner company drive",
        "Premium interview pipelines",
        "Top-tier roles at any salary",
      ],
    },
  ],
  rules: {
    reattemptDays: 14,
    passportValidMonths: 3,
    applicationsPerPassport: 3,
    areaLabels: ["Aptitude", "Role skills", "Problem solving", "Communication"],
    onlineRound: {
      title: "Online from home",
      questions: 20,
      minutes: 60,
      seatsPerSlot: 150,
      slots: ["10:00", "12:00", "15:00", "17:00", "19:00"],
    },
    centreRound: {
      title: "At a PW centre",
      questions: 28,
      minutes: 90,
      seatsPerSlot: 30,
      slots: ["10:00", "14:00"],
    },
    bookingWindowDays: 7,
    bookingLeadMinutes: 120,
    linkOpensEarlyMinutes: 10,
    salaryFilterStepsLpa: [3, 5, 8, 12, 20],
    freshJobsCount: 6,
    landingPreviewCount: 5,
  },
  content: {
    hero: {
      announcementEnabled: false,
      announcementText: "",
      announcementHref: "/jobs",
      promoPillVisible: true,
      promoPillText: "New: add skills to your PW Job Passport",
      headlinePrimary: "Jobs that hire on proof.",
      headlineMobileAccent: "Qualify once.",
      headlineSecondary: "Qualify once, then skip the screening call.",
      trustPoints: ["Every employer verified by PW", "Salary on every job", "No sign-up to search"],
      freshHeading: "Fresh for you",
      freshSeeAllLabel: "See all",
      freshEmptyTitle: "New openings land here every week",
      freshEmptyBody:
        "Verified companies are adding jobs. Get your PW Job Passport now and apply the day they open.",
      freshEmptyCta: "Get your PW Job Passport",
      browseHeading: "Browse by type",
      howMobileHeading: "How Job Space works",
      howMobileSteps: [
        { title: "Find a job", text: "Salary and the round shown upfront" },
        { title: "Take the Qualification round", text: "Pass at the level the job needs" },
        { title: "Apply with your PW Job Passport", text: "See each result here" },
      ],
      howMobileCta: "See what a passport looks like",
      verifiedCardTitle: "Verified employers only",
      verifiedCardBody:
        "Every company is checked before it can post. We never ask you to pay to apply or interview.",
      verifiedCardReportLabel: "Report a suspicious job",
    },
    jobs: {
      jobsPageTitle: "Find your next job.",
      jobsPageSubtitle:
        "Every job is verified by PW. Search freely, apply with your PW Job Passport.",
      jobsEmptyFilteredTitle: "No jobs found",
      jobsEmptyFilteredBody: "Try changing your search or filters.",
      jobsEmptyFilteredCta: "Clear all filters",
      savedTitle: "Saved jobs",
      savedEmptyTitle: "No saved jobs yet",
      savedEmptyBody: "Tap the bookmark on any job to keep it here.",
      savedErrorBody: "We couldn't load your saved jobs. Check your connection and try again.",
      appliedTitle: "Applied",
      appliedEmptyTitle: "No applications yet",
      appliedEmptyBody:
        "Find a job you like and apply. You'll see when it's reviewed, shortlisted or moved to interview.",
      appliedSentBannerBody:
        "They see your profile, resume and passport scores. Status updates show up here.",
      detailApplyCta: "Apply",
      detailAppliedLabel: "Applied",
      statusHelp: {
        APPLIED: "Sent with your passport. The company hasn't opened it yet.",
        IN_REVIEW: "The company is looking at your profile and scores.",
        SHORTLISTED: "You're on the shortlist. Expect a call or email from the company.",
        INTERVIEW: "The company wants to interview you. Check your email and phone.",
        SELECTED: "You got the job. The company will share the offer with you.",
        NOT_SELECTED: "Not this time. Your passport still works for other jobs.",
      },
    },
    passport: {
      sampleHeading: "Passport",
      sampleBadge: "Sample",
      sampleSubtitle:
        "This is what you get after one Qualification round. Employers see your level, scores and skills, not just a resume.",
      sampleCtaTitle: "Get your own passport",
      sampleCtaBody:
        "Sign in and pass one proctored round, online or at a PW centre, at the level your job needs.",
      sampleCtaButton: "Sign in to get yours",
      unissuedEmptyTitle: "Take your first Qualification round",
      unissuedEmptyBody:
        "One proctored round, online or at a PW centre. Clear it and your passport appears here with your level, scores and skills. It stays valid for {{validMonths}} months.",
      unissuedCtaLabel: "Book your round",
      awaitingResultTitle: "Your test results are yet to be announced",
      upcomingBookingTitle: "Your Qualification round is booked",
      addSkillRowLabel: "Add a skill to your passport",
      levelsGuideHeading: "How levels work",
      bookingHeading: "Book your Qualification round",
      bookingFailureNote: "Below the pass mark the round doesn't qualify.",
      profileAsideLockNote:
        "Employers see your profile only for jobs you apply to. Your resume is never public.",
    },
    recruiters: {
      valueProps: [
        {
          title: "Search without an account",
          text: "Browse, filter and read every job. Sign in only when you apply.",
        },
        {
          title: "Qualify once, apply with proof",
          text: "One Qualification round earns a PW Job Passport employers trust.",
        },
        {
          title: "A clear way back",
          text: "Not cleared? See exactly where, and reattempt free after {{reattemptDays}} days.",
        },
      ],
      levelsTitle: "Three levels.",
      levelsRest: "Your score decides what you can apply to.",
      passportTitle: "What you earn.",
      passportRest: "The PW Job Passport.",
      passportSubtitle:
        "One verified ID with your scores. Your level shows employers exactly which roles you're ready for.",
      passportEarns: [
        {
          title: "One round per level",
          text: "The job sets the level. Pass its round, earn that level on your passport.",
        },
        {
          title: "Upgrade in place",
          text: "Higher roles upgrade the same Hunter ID with a fresh {{validMonths}} months and {{applicationsPerPassport}} applications.",
        },
        {
          title: "Employers check it first",
          text: "Sent with your resume on every application, so teams skip the first call.",
        },
      ],
      hiringTitle: "Hiring?",
      hiringRest: "Start with proof.",
      hiringBody:
        "Every candidate arrives with a verified PW Job Passport, proctored scores against your role's pass mark, and a locked resume snapshot, so your team can move straight to technical interviews.",
      hiringPoints: [
        {
          title: "Pre-filtered by compensation level",
          detail:
            "Pay sets the job level automatically. Only candidates who cleared the required pass mark can apply.",
        },
        {
          title: "Core + role-specific scores",
          detail: "Compare core assessment areas alongside custom checks added for your role.",
        },
        {
          title: "Frozen resume and passport snapshot",
          detail:
            "Each application locks the candidate's Hunter ID, level, score, and resume file at submission so records never drift.",
        },
      ],
      faqTitle: "Questions,",
      faqRest: "answered.",
      faqSubtitle: "Everything about the PW Job Passport, levels and scoring.",
      faqs: [
        {
          q: "Do I need an account to search?",
          a: "No. Search, filter and read every job freely. You sign in only when you apply.",
        },
        {
          q: "What is the PW Job Passport?",
          a: "One verified ID with your Qualification round scores, level and skills. Employers check it instead of a screening call. It lasts {{validMonths}} months.",
        },
        {
          q: "How do the levels work?",
          a: "Each job sets its level based on compensation. Online rounds cover eligible levels, while centre-only tiers run at a PW centre. Moving up a level upgrades the same passport with a fresh {{validMonths}} months. You can apply to jobs at your level or below.",
        },
        {
          q: "Can I add skills later?",
          a: "Yes. Update the skills on your career profile any time. Your next round adds the ones you prove to your passport.",
        },
        {
          q: "What if I don't clear the round?",
          a: "You see your score in each area, so you know what to work on. Book again after {{reattemptDays}} days.",
        },
      ],
      finalCtaHeadline: "Your next job is one search away.",
      finalCtaMuted: "Prove it once.",
      finalCtaSecondaryButton: "About the passport",
    },
    footer: {
      brandName: "Job Space",
      taglinePrefix: "Search freely.",
      taglineStrong: "Prove it once.",
      taglineSuffix: "Get hired on evidence.",
      copyrightOwner: "PW Skills",
      rightNote: "Proctored qualification rounds",
      supportEmail: "support@pwskills.com",
    },
    legal: {
      privacyTitle: "Privacy Policy",
      privacyUpdated: "1 October 2026",
      privacyNote: "Prototype text for design review. Final text needs legal approval.",
      privacySections: [
        {
          heading: "What we collect",
          points: [
            "Account details: name, phone, email.",
            "Profile and resume content you add.",
            "Round data: answers, scores, and proctoring video and logs.",
            "Usage: searches, saved jobs, applications.",
          ],
        },
        {
          heading: "How we use it",
          points: [
            "To show jobs that fit and send applications you choose to make.",
            "To score rounds and issue passports.",
            "To suggest courses for gaps in your report.",
          ],
        },
        {
          heading: "Who sees it",
          body: "Employers see your profile and resume only for jobs you apply to. They also see your passport number, scores and verified skills. They never see attempts you didn't clear or proctoring video.",
        },
        {
          heading: "How long we keep it",
          body: "Proctoring video is deleted 90 days after scoring. Account data is kept until you delete your account.",
        },
        {
          heading: "Your choices",
          points: [
            "Download or delete your data from My space.",
            "Withdraw an application any time.",
            "Turn off course suggestions.",
          ],
        },
      ],
      termsTitle: "Terms of Service",
      termsUpdated: "1 October 2026",
      termsNote: "Prototype text for design review. Final text needs legal approval.",
      termsSections: [
        {
          heading: "Who we are",
          body: "Job Space is a job search and skills verification service run by PW Skills. These terms apply when you search, create an account, take a HUNTER Qualification round or skill round, or apply to a job.",
        },
        {
          heading: "Your account",
          points: [
            "Keep your profile and resume accurate.",
            "Keep your sign-in private. You're responsible for activity on your account.",
            "You must be 18 or older, or have a parent or guardian's consent.",
          ],
        },
        {
          heading: "HUNTER Qualification rounds",
          points: [
            "Online rounds are proctored by camera, microphone and screen sharing. Centre rounds are supervised in person.",
            "Outside help, sharing questions or impersonation voids the attempt and may close your account.",
            "Each round is for one level, set by the job. A PW Job Passport is issued when your overall score reaches that level's pass mark. A learner holds one passport: passing a higher level upgrades it in place, with a fresh {{validMonths}} months and {{applicationsPerPassport}} new applications from that day.",
            "Every passport allows {{applicationsPerPassport}} applications and is valid for {{validMonths}} months, whichever ends first. It covers jobs at its level and below. A job's level is set from its pay.",
            "You can reattempt {{reattemptDays}} days after an attempt. Reattempts never require a purchase.",
          ],
        },
        {
          heading: "Skill rounds",
          body: "Skills you clear in a skill round are added to your passport as verified. A skill round can be reattempted after {{reattemptDays}} days.",
        },
        {
          heading: "Jobs and employers",
          body: "Every job on Job Space is listed by an employer verified by PW Skills. We don't guarantee interviews, offers or employment.",
        },
        {
          heading: "Courses",
          body: "Course suggestions are optional. Buying one doesn't change results or guarantee a job.",
        },
      ],
    },
  },
};
