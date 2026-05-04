const users = [
  {
    id: "u1",
    name: "Aman Srivastava",
    email: "aryan0606@skillswap.com",
    password: "aryan123",
    canTeach: ["React", "Public Speaking", "Excel Automation"],
    wantsToLearn: ["Video Editing", "System Design"],
    timezone: "Asia/Kolkata",
  },
  {
    id: "u2",
    name: "Shivansh Panwar",
    email: "arnav1208@skillswap.com",
    password: "arnav123",
    canTeach: ["Branding", "UI Design", "Figma"],
    wantsToLearn: ["Node.js", "SQL"],
    timezone: "Asia/Kolkata",
  },
  {
    id: "u3",
    name: "Adarsh Mishra",
    email: "shikhar1710@skillswap.com",
    password: "shikhar123",
    canTeach: ["Python", "Data Storytelling"],
    wantsToLearn: ["React", "Negotiation"],
    timezone: "Asia/Kolkata",
  },
];

const sessions = new Map();

const skills = [
  "React",
  "Node.js",
  "Public Speaking",
  "Video Editing",
  "Branding",
  "UI Design",
  "Python",
  "Data Storytelling",
  "Negotiation",
  "Excel Automation",
];

const swaps = [
  {
    id: "s1",
    fromUserId: "u2",
    toUserId: "u1",
    offerSkill: "Branding",
    wantSkill: "React",
    message: "Can we do 2 sessions this week?",
    status: "pending",
    createdAt: new Date().toISOString(),
  },
];

module.exports = {
  users,
  skills,
  swaps,
  swapMessages: {},
  sessions,
};
