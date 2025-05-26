import { Handlers } from "$fresh/server.ts";
import { deleteCookie } from "$std/http/cookie.ts";

export const handler: Handlers = {
  GET(_req, _ctx) {
    const headers = new Headers();
    deleteCookie(headers, "session");
    headers.set("Location", "/");
    
    return new Response("", {
      status: 302,
      headers,
    });
  },
};
