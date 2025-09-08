import express from "express";
import db from "../db/index.js";
import { usersTable, usersession } from "../db/schema.js";
import { eq } from "drizzle-orm";
import { randomBytes, createHmac } from "node:crypto";
import jwt from "jsonwebtoken";
import 'dotenv/config';

const router = express.Router();

// Test route (get logged-in user from session ID)
router.get("/", async (req, res) => {
  let sessionId = req.headers["session-id"];
  if (!sessionId) {
    return res
      .status(401)
      .json({ error: "Missing session ID, you are not logged in" });
  }

  // Convert to number if DB column is numeric
  sessionId = parseInt(sessionId, 10);

  const [session] = await db
    .select({
      id: usersession.id,
      userId: usersession.userId,
      createdAt: usersession.createdAt,
    })
    .from(usersession)
    .where(eq(usersession.id, sessionId));

  if (!session) {
    return res.status(401).json({ error: "Invalid session ID" });
  }

  return res.status(200).json({
    message: "You are logged in",
    session,
  });
});

// Signup route
router.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;

  // Check if user already exists
  const [existingUser] = await db
    .select({
      id: usersTable.id,
      email: usersTable.email,
      salt: usersTable.salt,
      password: usersTable.password,
    })
    .from(usersTable)
    .where(eq(usersTable.email, email));

  if (existingUser) {
    return res
      .status(400)
      .json({ error: `User with email ${email} already exists` });
  }

  // Generate salt + hash password
  const salt = randomBytes(16).toString("hex");
  const hashedPassword = createHmac("sha256", salt)
    .update(password)
    .digest("hex");

  // Insert user
  const [user] = await db
    .insert(usersTable)
    .values({
      name,
      email,
      password: hashedPassword,
      salt,
    })
    .returning({ id: usersTable.id });

  return res
    .status(201)
    .json({ status: "success", data: { userId: user.id } });
});

// Login route
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  // Find user
  const [user] = await db
    .select({
      id: usersTable.id,
      email: usersTable.email,
      password: usersTable.password,
      salt: usersTable.salt,
    })
    .from(usersTable)
    .where(eq(usersTable.email, email));

  if (!user) {
    return res.status(400).json({ error: "Invalid email or password" });
  }

  // Hash input password with stored salt
  const hashedInputPassword = createHmac("sha256", user.salt)
    .update(password)
    .digest("hex");

  // Compare hashes
  if (hashedInputPassword !== user.password) {
    return res.status(400).json({ error: "Invalid email or password" });
  }

  const payload = {
   id : existingUser.id,
    email : existingUser.email,
    name : existingUser.name
  };

const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

  return res.status(200).json({ status: "success", token });

});

export default router;
