import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Startup from '../src/models/Startup.js';
import Shark from '../src/models/Shark.js';
import Event from '../src/models/Event.js';
import Pitch from '../src/models/Pitch.js';
import Poll from '../src/models/Poll.js';
import Scorecard from '../src/models/Scorecard.js';

dotenv.config();

const accountDefinitions = [
  { name: 'Arena Administrator', email: 'admin@demo.com', password: 'Admin@123', role: 'ADMIN' },
  { name: 'Demo Host One', email: 'host@demo.com', password: 'Host@123', role: 'HOST' },
  { name: 'Demo Host Two', email: 'host2@demo.com', password: 'Host@123', role: 'HOST' },
  { name: 'Demo Founder One', email: 'founder@demo.com', password: 'Founder@123', role: 'FOUNDER' },
  { name: 'Demo Founder Two', email: 'founder2@demo.com', password: 'Founder@123', role: 'FOUNDER' },
  { name: 'Demo Founder Three', email: 'founder3@demo.com', password: 'Founder@123', role: 'FOUNDER' },
  { name: 'Demo Founder Four', email: 'founder4@demo.com', password: 'Founder@123', role: 'FOUNDER' }
];

const sharkDefinitions = [
  {
    key: 'mira-vale',
    name: 'Mira Vale',
    avatar: '/avatars/mira-vale.png',
    personaPrompt: 'A thoughtful climate and supply-chain investor who values resilient unit economics.',
    sectors: ['Climate', 'Supply Chain', 'Energy'],
    riskAppetite: 3,
    valuationDiscipline: 5,
    maxSingleDeal: 500000,
    defaultBudget: 1200000,
    tone: 'measured',
    voiceId: 'mira-vale'
  },
  {
    key: 'orin-pike',
    name: 'Orin Pike',
    avatar: '/avatars/orin-pike.png',
    personaPrompt: 'A bold software investor focused on distribution, retention, and founder velocity.',
    sectors: ['SaaS', 'AI', 'Developer Tools'],
    riskAppetite: 5,
    valuationDiscipline: 3,
    maxSingleDeal: 750000,
    defaultBudget: 1800000,
    tone: 'energetic',
    voiceId: 'orin-pike'
  },
  {
    key: 'selene-ross',
    name: 'Selene Ross',
    avatar: '/avatars/selene-ross.png',
    personaPrompt: 'A careful consumer and wellness investor who prioritizes trust and repeat purchases.',
    sectors: ['Wellness', 'Consumer', 'Food'],
    riskAppetite: 2,
    valuationDiscipline: 5,
    maxSingleDeal: 400000,
    defaultBudget: 950000,
    tone: 'direct',
    voiceId: 'selene-ross'
  },
  {
    key: 'dax-arden',
    name: 'Dax Arden',
    avatar: '/avatars/dax-arden.png',
    personaPrompt: 'A pragmatic fintech and marketplace investor who probes contribution margins.',
    sectors: ['Fintech', 'Marketplaces', 'Commerce'],
    riskAppetite: 4,
    valuationDiscipline: 4,
    maxSingleDeal: 600000,
    defaultBudget: 1400000,
    tone: 'analytical',
    voiceId: 'dax-arden'
  },
  {
    key: 'tavi-quill',
    name: 'Tavi Quill',
    avatar: '/avatars/tavi-quill.png',
    personaPrompt: 'A patient education and future-of-work investor who backs durable impact.',
    sectors: ['Education', 'Future of Work', 'Accessibility'],
    riskAppetite: 3,
    valuationDiscipline: 4,
    maxSingleDeal: 450000,
    defaultBudget: 1100000,
    tone: 'curious',
    voiceId: 'tavi-quill'
  }
];

const pitchExamples = [
  {
    name: 'Verdant Grid',
    sector: 'Climate',
    stage: 'Seed',
    metrics: { monthlyRevenue: 42000, grossMarginPct: 54, users: 1200, growthPct: 18, cac: 42, ltv: 390 },
    ask: { amount: 250000, equityPct: 12 },
    outcome: 'DEAL',
    summary: 'A strong climate operations pitch with a clear path to recurring revenue.',
    improvements: ['Show customer retention by cohort', 'Add a detailed deployment timeline']
  },
  {
    name: 'Kindred Cart',
    sector: 'Consumer',
    stage: 'Pre-seed',
    metrics: { monthlyRevenue: 18000, grossMarginPct: 48, users: 2400, growthPct: 22, cac: 19, ltv: 145 },
    ask: { amount: 150000, equityPct: 10 },
    outcome: 'NO_DEAL',
    summary: 'The customer insight is promising, though unit economics need more validation.',
    improvements: ['Improve repeat purchase rate', 'Validate contribution margin after fulfilment']
  },
  {
    name: 'BrightPath Labs',
    sector: 'Education',
    stage: 'Seed',
    metrics: { monthlyRevenue: 31000, grossMarginPct: 72, users: 8600, growthPct: 14, cac: 12, ltv: 210 },
    ask: { amount: 300000, equityPct: 15 },
    outcome: 'DEAL',
    summary: 'A differentiated learning product with efficient acquisition and measurable outcomes.',
    improvements: ['Expand evidence across additional school districts', 'Clarify annual contract renewal assumptions']
  }
];

const seed = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required to seed demo data');
  }

  await mongoose.connect(process.env.MONGO_URI);

  const demoEmails = accountDefinitions.map(({ email }) => email);
  const existingUsers = await User.find({ email: { $in: demoEmails } }).select('_id');
  const existingUserIds = existingUsers.map((user) => user._id);
  const existingStartups = await Startup.find({ ownerId: { $in: existingUserIds } }).select('_id');
  const existingStartupIds = existingStartups.map((startup) => startup._id);
  const existingEvents = await Event.find({
    $or: [{ hostId: { $in: existingUserIds } }, { audienceCode: 'ARENA-DEMO-26' }]
  }).select('_id');
  const existingEventIds = existingEvents.map((event) => event._id);
  const existingPitches = await Pitch.find({
    $or: [
      { startupId: { $in: existingStartupIds } },
      { eventId: { $in: existingEventIds } }
    ]
  }).select('_id');
  const existingPitchIds = existingPitches.map((pitch) => pitch._id);

  await Scorecard.deleteMany({ pitchId: { $in: existingPitchIds } });
  await Poll.deleteMany({ pitchId: { $in: existingPitchIds } });
  await Pitch.deleteMany({ _id: { $in: existingPitchIds } });
  await Event.deleteMany({ _id: { $in: existingEventIds } });
  await Startup.deleteMany({ _id: { $in: existingStartupIds } });
  await User.deleteMany({ _id: { $in: existingUserIds } });
  await Shark.deleteMany({ key: { $in: sharkDefinitions.map(({ key }) => key) } });

  const users = await User.create(await Promise.all(accountDefinitions.map(async (account) => ({
    name: account.name,
    email: account.email,
    role: account.role,
    passwordHash: await bcrypt.hash(account.password, 12)
  }))));
  const userByEmail = new Map(users.map((user) => [user.email, user]));

  const sharks = await Shark.create(sharkDefinitions);
  const host = userByEmail.get('host@demo.com');
  const event = await Event.create({
    hostId: host._id,
    name: 'Shark Tank Arena: Demo Night',
    season: 1,
    panel: sharks.map((shark) => ({ sharkKey: shark.key, budgetLeft: shark.defaultBudget })),
    audienceCode: 'ARENA-DEMO-26',
    pitches: []
  });

  const founders = ['founder@demo.com', 'founder2@demo.com', 'founder3@demo.com'];
  const createdPitches = [];

  for (let index = 0; index < pitchExamples.length; index += 1) {
    const example = pitchExamples[index];
    const founder = userByEmail.get(founders[index]);
    const startup = await Startup.create({
      ownerId: founder._id,
      name: example.name,
      sector: example.sector,
      stage: example.stage,
      metrics: example.metrics,
      ask: example.ask,
      aiProfileConfirmed: true
    });
    const pitch = await Pitch.create({
      startupId: startup._id,
      eventId: event._id,
      mode: 'LIVE',
      phase: example.outcome,
      transcript: [
        { speaker: 'FOUNDER', text: `Introducing ${example.name}.` },
        { speaker: 'HOST', text: 'Thank you. Tell us about your traction.' }
      ],
      questionsAsked: 2,
      outcome: { status: example.outcome, valuation: example.ask.amount / (example.ask.equityPct / 100) }
    });
    await Scorecard.create({
      pitchId: pitch._id,
      perShark: sharks.slice(0, 3).map((shark, sharkIndex) => ({
        sharkKey: shark.key,
        scores: { market: 7 + (sharkIndex % 3), team: 8, traction: 7 },
        feedback: `The ${example.sector.toLowerCase()} opportunity is worth exploring further.`
      })),
      summary: example.summary,
      improvements: example.improvements
    });
    createdPitches.push(pitch);
  }

  event.pitches = createdPitches.map((pitch) => pitch._id);
  await event.save();
  console.log('Demo data seeded successfully: 7 accounts, 5 sharks, 1 event, 3 pitches and scorecards.');
};

seed()
  .catch((error) => {
    console.error('Demo seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
