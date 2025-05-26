import { ComponentChildren } from "preact";
import Header from "./Header.tsx";

interface LayoutProps {
  children: ComponentChildren;
}

export default function Layout({ children }: LayoutProps) {
  return (
    <div class="min-h-screen bg-gray-50">
      <Header />
      <main>
        {children}
      </main>
      <footer class="bg-white border-t">
        <div class="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div class="text-center text-gray-500">
            <p>&copy; 2024 E-Commerce Cart Service. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
