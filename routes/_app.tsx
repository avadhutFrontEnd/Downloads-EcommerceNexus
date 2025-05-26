import { type PageProps } from "$fresh/server.ts";
import { Head } from "$fresh/runtime.ts";
import Layout from "@components/Layout.tsx";

export default function App({ Component }: PageProps) {
  return (
    <html>
      <Head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>E-Commerce Cart Service</title>
        <link rel="stylesheet" href="/styles.css" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
        <link 
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" 
          rel="stylesheet" 
        />
        <link 
          rel="stylesheet" 
          href="https://cdnjs.cloudflare.com/ajax/libs/feather-icons/4.29.0/feather.min.css" 
        />
      </Head>
      <body>
        <Layout>
          <Component />
        </Layout>
      </body>
    </html>
  );
}
