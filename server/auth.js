import { rateLimit } from "express-rate-limit";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { schemas as s, check, problem } from "./validation.js";
const digest = (token) => createHash("sha256").update(token).digest("hex");
const invalid = () => problem(401, "Please sign in again.", "UNAUTHORIZED");
export function auth(api, rows, secret) {
  const limit = rateLimit({
    windowMs: 900000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, next) =>
      next(
        problem(
          429,
          "Too many attempts. Try again in 15 minutes.",
          "RATE_LIMIT",
        ),
      ),
  });
  function sign(res, user) {
    res
      .cookie(
        "session",
        jwt.sign({ id: user.id, v: user.version }, secret, { expiresIn: "2h" }),
        {
          httpOnly: true,
          sameSite: "strict",
          secure: process.env.NODE_ENV === "production",
          maxAge: 7200000,
        },
      )
      .json({ name: user.name });
  }
  api.post("/register", limit, check(s.register), async (req, res) => {
    const { email, name, password } = req.data;
    const [user] = await rows(
      "insert into users(name,email,hash) values($1,$2,$3) on conflict do nothing returning *",
      name,
      email,
      await bcrypt.hash(password, 12),
    );
    if (!user) throw problem(409, "Email already registered.", "CONFLICT");
    sign(res, user);
  });
  api.post("/login", limit, check(s.login), async (req, res) => {
    const [user] = await rows(
      "select * from users where email=$1",
      req.data.email,
    );
    if (!user || !(await bcrypt.compare(req.data.password, user.hash)))
      throw problem(401, "Incorrect email or password.", "LOGIN_FAILED");
    sign(res, user);
  });
  api.post("/logout", check(), (req, res) =>
    res.clearCookie("session").json({}),
  );
  api.post("/forgot-password", limit, check(s.forgot), async (req, res) => {
    const token = randomBytes(32).toString("hex");
    const found = await rows(
      "update users set reset_hash=$1,reset_expires=now()+interval '30 minutes' where email=$2 returning id",
      digest(token),
      req.data.email,
    );
    if (found.length && process.env.NODE_ENV === "development")
      console.info(
        "Development reset link:",
        (process.env.APP_URL || "http://localhost:3000") + "/#reset=" + token,
      );
    res.json({ ok: true });
  });
  const rotate =
    "update users set hash=$1,version=version+1,reset_hash=null,reset_expires=null where ";
  api.post("/reset-password", limit, check(s.reset), async (req, res) => {
    const result = await rows(
      rotate + "reset_hash=$2 and reset_expires>now() returning id",
      await bcrypt.hash(req.data.password, 12),
      digest(req.data.token),
    );
    if (!result.length) throw problem(400, "Invalid or expired reset link.");
    res.clearCookie("session").json({});
  });
  api.use(async (req, res, next) => {
    let payload;
    try {
      payload = jwt.verify(req.cookies.session, secret, {
        algorithms: ["HS256"],
      });
    } catch {
      throw invalid();
    }
    const [user] = await rows(
      "select id,name,version from users where id=$1 and version=$2",
      payload.id,
      payload.v,
    );
    if (!user) throw invalid();
    req.uid = user.id;
    req.user = user;
    next();
  });
  api.get("/me", check(), (req, res) => res.json({ name: req.user.name }));
  api.post("/change-password", limit, check(s.change), async (req, res) => {
    const [user] = await rows("select hash from users where id=$1", req.uid);
    if (!(await bcrypt.compare(req.data.currentPassword, user.hash)))
      throw problem(400, "Current password is incorrect.");
    const [updated] = await rows(
      rotate + "id=$2 and version=$3 returning *",
      await bcrypt.hash(req.data.password, 12),
      req.uid,
      req.user.version,
    );
    if (!updated) throw invalid();
    sign(res, updated);
  });
}
