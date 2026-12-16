import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/manrope";
import "./style.css";
export const metadata = {
  title: "Owamigo — Group planner",
  description:
    "Plan an outing together and try a refundable deposit on Stellar Testnet.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('owamigo-theme')==='dark')document.documentElement.dataset.theme='dark'}catch{}",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
