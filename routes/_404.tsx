import { Head } from "$fresh/runtime.ts";
import Layout from "../components/Layout.tsx";

export default function Error404() {
  return (
    <>
      <Head>
        <title>404 - Page not found</title>
      </Head>
      <Layout>
        <div class="min-h-screen flex items-center justify-center bg-gray-50">
          <div class="max-w-md w-full bg-white rounded-lg shadow-md p-8 text-center">
            <div class="mb-8">
              <h1 class="text-6xl font-bold text-gray-300 mb-4">404</h1>
              <h2 class="text-2xl font-semibold text-gray-800 mb-2">Page Not Found</h2>
              <p class="text-gray-600 mb-8">
                Sorry, the page you are looking for doesn't exist or has been moved.
              </p>
            </div>
            
            <div class="space-y-4">
              <a
                href="/"
                class="inline-block w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition duration-200"
              >
                Go Home
              </a>
              
              <a
                href="/products"
                class="inline-block w-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium py-3 px-4 rounded-lg transition duration-200"
              >
                Browse Products
              </a>
            </div>
            
            <div class="mt-8 text-sm text-gray-500">
              <p>If you believe this is an error, please contact support.</p>
            </div>
          </div>
        </div>
      </Layout>
    </>
  );
}