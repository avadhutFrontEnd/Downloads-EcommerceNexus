import { Handlers } from "$fresh/server.ts";
import { setCookie } from "$std/http/cookie.ts";
import { storage } from "../../../server/storage.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const { email, password, fullName, phoneNumber } = await req.json();

      // Validation
      if (!email || !password || !fullName) {
        return new Response(
          JSON.stringify({ error: "Email, password, and full name are required" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      if (password.length < 6) {
        return new Response(
          JSON.stringify({ error: "Password must be at least 6 characters long" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // Email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return new Response(
          JSON.stringify({ error: "Please enter a valid email address" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return new Response(
          JSON.stringify({ error: "An account with this email already exists" }),
          { status: 409, headers: { "Content-Type": "application/json" } }
        );
      }

      // Create new user
      const user = await storage.createUser({
        email,
        password,
        fullName,
        phoneNumber: phoneNumber || null,
      });

      const headers = new Headers({ "Content-Type": "application/json" });
      setCookie(headers, {
        name: "session",
        value: user.id.toString(),
        httpOnly: true,
        secure: true,
        sameSite: "Lax",
        maxAge: 60 * 60 * 24 * 7, // 1 week
      });

      return new Response(
        JSON.stringify({ 
          success: true,
          user: { id: user.id, email: user.email, fullName: user.fullName }
        }),
        { status: 201, headers }
      );
    } catch (error) {
      console.error("Registration API error:", error);
      return new Response(
        JSON.stringify({ error: "An error occurred during registration" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  },
};
