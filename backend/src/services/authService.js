import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

// Used to keep failed logins close to the same cost as successful ones.
const DUMMY_HASH =
  "$2b$12$G5.OWnmbodRduNDSpiVP9.LPvZK/WZnQF0zNXqskGJfSd0i7KExlm";

export function toPublicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function invalidCredentials() {
  return new ApiError(
    401,
    "INVALID_CREDENTIALS",
    "Email or password is incorrect",
  );
}

function invalidToken() {
  return new ApiError(
    401,
    "INVALID_TOKEN",
    "Your session is invalid or has expired. Please sign in again.",
  );
}

export function createAuthService({
  userRepository,
  secret = env.jwtSecret,
  expiresIn = env.jwtExpiresIn,
  issuer = env.jwtIssuer,
  audience = env.jwtAudience,
  rounds = env.bcryptRounds,
} = {}) {
  if (!userRepository) {
    throw new Error("createAuthService requires a userRepository");
  }

  function signAccessToken(user) {
    return jwt.sign(
      { email: user.email, name: user.name, role: user.role },
      secret,
      {
        algorithm: "HS256",
        subject: user.id,
        expiresIn,
        issuer,
        audience,
      },
    );
  }

  async function register({ name, email, password }) {
    const existing = await userRepository.findByEmail(email);
    if (existing) {
      throw new ApiError(
        409,
        "EMAIL_IN_USE",
        "An account with this email already exists",
      );
    }

    const passwordHash = await bcrypt.hash(password, rounds);
    const now = new Date().toISOString();

    let user;
    try {
      user = await userRepository.create({
        name,
        email,
        passwordHash,
        role: "member",
        createdAt: now,
        updatedAt: now,
      });
    } catch (error) {
      if (error?.code === "23505") {
        throw new ApiError(
          409,
          "EMAIL_IN_USE",
          "An account with this email already exists",
        );
      }
      throw error;
    }

    return { user: toPublicUser(user), token: signAccessToken(user) };
  }

  async function login({ email, password }) {
    const user = await userRepository.findByEmail(email);
    const matches = await bcrypt.compare(
      password,
      user?.passwordHash || DUMMY_HASH,
    );

    if (!user || !matches) throw invalidCredentials();

    return { user: toPublicUser(user), token: signAccessToken(user) };
  }

  async function authenticateToken(token) {
    let payload;

    try {
      payload = jwt.verify(token, secret, {
        algorithms: ["HS256"],
        issuer,
        audience,
      });
    } catch {
      throw invalidToken();
    }

    if (!payload || typeof payload !== "object" || !payload.sub) {
      throw invalidToken();
    }

    const user = await userRepository.findById(payload.sub);
    if (!user) throw invalidToken();

    return toPublicUser(user);
  }

  async function getUser(userId) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new ApiError(404, "USER_NOT_FOUND", "User not found");
    }
    return toPublicUser(user);
  }

  return {
    register,
    login,
    authenticateToken,
    getUser,
  };
}
