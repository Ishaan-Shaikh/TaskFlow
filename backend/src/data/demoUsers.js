export const DEMO_USER_IDS = {
  member: "20000000-0000-4000-8000-000000000001",
  admin: "20000000-0000-4000-8000-000000000002",
};

export const DEMO_CREDENTIALS = {
  member: { email: "alex@taskflow.dev", password: "Password123!" },
  admin: { email: "admin@taskflow.dev", password: "Admin12345!" },
};

const demoUsers = [
  {
    id: DEMO_USER_IDS.member,
    name: "Alex Morgan",
    email: "alex@taskflow.dev",
    passwordHash:
      "$2b$12$G5.OWnmbodRduNDSpiVP9.LPvZK/WZnQF0zNXqskGJfSd0i7KExlm",
    role: "member",
  },
  {
    id: DEMO_USER_IDS.admin,
    name: "Avery Stone",
    email: "admin@taskflow.dev",
    passwordHash:
      "$2b$12$bKGLPMzOfhtL8wVUQV.hfeMKhkHg0f3aoFsqpmnm730x7UyMvphfy",
    role: "admin",
  },
];

function daysAgo(days) {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

export function createDemoUsers() {
  return demoUsers.map((user, index) => {
    const createdAt = daysAgo(5 - index * 2);
    return { ...user, createdAt, updatedAt: createdAt };
  });
}
