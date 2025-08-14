import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";

if (!process.env.REPLIT_DOMAINS) {
  throw new Error("Environment variable REPLIT_DOMAINS not provided");
}

const getOidcConfig = memoize(
  async () => {
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 }
);

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: true,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: true,
      maxAge: sessionTtl,
    },
  });
}

function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}

async function upsertUser(
  claims: any,
) {
  try {
    console.log("Upserting user with claims:", claims);
    const userData = {
      id: claims["sub"],
      email: claims["email"],
      firstName: claims["first_name"],
      lastName: claims["last_name"],
      profileImageUrl: claims["profile_image_url"],
    };
    console.log("User data to upsert:", userData);
    
    const user = await storage.upsertUser(userData);
    console.log("Successfully upserted user:", user);
    return user;
  } catch (error) {
    console.error("Error in upsertUser:", error);
    throw error;
  }
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  // Ensure ppbc.replit.app domain is included for authentication
  const originalDomains = process.env.REPLIT_DOMAINS || '';
  const additionalDomain = 'ppbc.replit.app';
  if (!originalDomains.includes(additionalDomain)) {
    process.env.REPLIT_DOMAINS = originalDomains ? `${originalDomains},${additionalDomain}` : additionalDomain;
  }
  
  console.log("Setting up authentication with domains:", process.env.REPLIT_DOMAINS);
  const config = await getOidcConfig();
  console.log("OIDC configuration loaded successfully");

  const verify: VerifyFunction = async (
    tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
    verified: passport.AuthenticateCallback
  ) => {
    try {
      console.log("Starting authentication verification for user:", tokens.claims()?.email);
      const user = {};
      updateUserSession(user, tokens);
      await upsertUser(tokens.claims());
      console.log("Authentication verification completed successfully");
      verified(null, user);
    } catch (error) {
      console.error("Error during authentication verification:", error);
      verified(error, null);
    }
  };

  for (const domain of process.env
    .REPLIT_DOMAINS!.split(",")) {
    const strategy = new Strategy(
      {
        name: `replitauth:${domain}`,
        config,
        scope: "openid email profile offline_access",
        callbackURL: `https://${domain}/api/callback`,
      },
      verify,
    );
    passport.use(strategy);
  }

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  app.get("/api/login", (req, res, next) => {
    passport.authenticate(`replitauth:${req.hostname}`, {
      prompt: "login consent",
      scope: ["openid", "email", "profile", "offline_access"],
    })(req, res, next);
  });

  app.get("/api/callback", (req, res, next) => {
    console.log("Authentication callback received for hostname:", req.hostname);
    console.log("Callback query parameters:", req.query);
    console.log("Available domains:", process.env.REPLIT_DOMAINS);
    console.log("Strategy name will be:", `replitauth:${req.hostname}`);
    
    passport.authenticate(`replitauth:${req.hostname}`, {
      successReturnToOrRedirect: "/",
      failureRedirect: "/api/login",
    })(req, res, (err) => {
      if (err) {
        console.error("Authentication callback error:", err);
        console.error("Error stack:", err.stack);
        return res.status(500).json({ 
          message: "Internal server error during authentication",
          error: process.env.NODE_ENV === 'development' ? err.message : 'Authentication failed',
          hostname: req.hostname,
          strategy: `replitauth:${req.hostname}`
        });
      }
      console.log("Authentication callback completed successfully");
      next();
    });
  });

  app.get("/api/logout", (req, res) => {
    req.logout(() => {
      res.redirect(
        client.buildEndSessionUrl(config, {
          client_id: process.env.REPL_ID!,
          post_logout_redirect_uri: `${req.protocol}://${req.hostname}`,
        }).href
      );
    });
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  try {
    console.log("Checking authentication for request to:", req.path);
    console.log("Session ID:", req.sessionID);
    console.log("Is authenticated:", req.isAuthenticated());
    console.log("User from session:", req.user);
    
    const user = req.user as any;

    if (!req.isAuthenticated() || !user?.expires_at) {
      console.log("Authentication failed - no user or token expired");
      return res.status(401).json({ message: "Unauthorized" });
    }

    const now = Math.floor(Date.now() / 1000);
    if (now <= user.expires_at) {
      return next();
    }

    const refreshToken = user.refresh_token;
    if (!refreshToken) {
      console.log("No refresh token available for user session");
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    console.log("Attempting to refresh token for user:", user.claims?.email || user.claims?.sub);
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);
    console.log("Successfully refreshed token");
    return next();
  } catch (error) {
    console.error("Error in isAuthenticated middleware:", error);
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
};
