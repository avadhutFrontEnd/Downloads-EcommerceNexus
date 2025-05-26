import { Handlers } from "$fresh/server.ts";
import { setCookie } from "$std/http/cookie.ts";
import { storage } from "../../../server/storage.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const { email, password } = await req.json();

      if (!email || !password) {
        return new Response(
          JSON.stringify({ error: "Email and password are required" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      const user = await storage.validateUser(email, password);
      
      if (!user) {
        return new Response(
          JSON.stringify({ error: "Invalid email or password" }),
          { status: 401, headers: { "Content-Type": "application/json" } }
        );
      }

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
        { status: 200, headers }
      );
    } catch (error) {
      console.error("Login API error:", error);
      return new Response(
        JSON.stringify({ error: "An error occurred during login" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  },
};
