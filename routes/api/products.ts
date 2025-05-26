import { Handlers } from "$fresh/server.ts";
import { storage } from "../../server/storage.ts";

export const handler: Handlers = {
  async GET(req) {
    try {
      const url = new URL(req.url);
      const category = url.searchParams.get("category") || undefined;
      const priceMin = url.searchParams.get("priceMin") 
        ? parseFloat(url.searchParams.get("priceMin")!) 
        : undefined;
      const priceMax = url.searchParams.get("priceMax") 
        ? parseFloat(url.searchParams.get("priceMax")!) 
        : undefined;
      const limit = url.searchParams.get("limit")
        ? parseInt(url.searchParams.get("limit")!)
        : undefined;

      let products = await storage.getProducts(category, priceMin, priceMax);
      
      if (limit) {
        products = products.slice(0, limit);
      }

      return new Response(
        JSON.stringify({ products }),
        { 
          status: 200, 
          headers: { "Content-Type": "application/json" } 
        }
      );
    } catch (error) {
      console.error("Products API error:", error);
      return new Response(
        JSON.stringify({ error: "Failed to fetch products" }),
        { 
          status: 500, 
          headers: { "Content-Type": "application/json" } 
        }
      );
    }
  },
};
