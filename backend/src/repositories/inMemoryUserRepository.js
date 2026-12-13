import { randomUUID } from "node:crypto";
import { createDemoUsers } from "../data/demoUsers.js";

function cloneUser(user) {
  return { ...user };
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function isWithinDays(isoDate, days) {
  const time = new Date(isoDate).getTime();
  return Number.isFinite(time) && Date.now() - time <= days * 86_400_000;
}

export function createInMemoryUserRepository() {
  let users = createDemoUsers();

  function reset(nextUsers = createDemoUsers()) {
    users = nextUsers.map(cloneUser);
  }

  function findByEmail(email) {
    const target = normalizeEmail(email);
    const user = users.find(
      (item) => item.email.toLowerCase() === target,
    );
    return user ? cloneUser(user) : null;
  }

  function findById(id) {
    const user = users.find((item) => item.id === id);
    return user ? cloneUser(user) : null;
  }

  function create(input) {
    const now = new Date().toISOString();
    const stored = {
      ...input,
      id: input.id ?? randomUUID(),
      email: normalizeEmail(input.email),
      role: input.role ?? "member",
      createdAt: input.createdAt ?? now,
      updatedAt: input.updatedAt ?? now,
    };
    users.unshift(stored);
    return cloneUser(stored);
  }

  function updateRole(id, role) {
    const index = users.findIndex((item) => item.id === id);
    if (index === -1) return null;

    users[index] = {
      ...users[index],
      role,
      updatedAt: new Date().toISOString(),
    };
    return cloneUser(users[index]);
  }

  function remove(id) {
    const index = users.findIndex((item) => item.id === id);
    if (index === -1) return false;
    users.splice(index, 1);
    return true;
  }

  function list({ search = "", role, limit = 20, offset = 0 } = {}) {
    const query = search.trim().toLowerCase();
    const filtered = users.filter((user) => {
      if (role && user.role !== role) return false;
      if (!query) return true;
      return `${user.name} ${user.email}`.toLowerCase().includes(query);
    });

    const sorted = [...filtered].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    return {
      users: sorted.slice(offset, offset + limit).map(cloneUser),
      total: sorted.length,
    };
  }

  function stats() {
    return {
      total: users.length,
      admins: users.filter((user) => user.role === "admin").length,
      members: users.filter((user) => user.role === "member").length,
      newThisWeek: users.filter((user) => isWithinDays(user.createdAt, 7))
        .length,
    };
  }

  return {
    findByEmail,
    findById,
    create,
    updateRole,
    remove,
    list,
    stats,
    reset,
  };
}
