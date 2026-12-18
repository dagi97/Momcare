import type { ReactNode } from "react";
import Cloudscape from "@/components/ui/cloudscape";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mc-auth-screen">
      <div className="mc-cloudscape-wrap" aria-hidden="true">
        <Cloudscape
          className="fixed inset-0 z-0"
          height="100%"
          speed={0.35}
          colorBottom="#F9A8D4"
          colorMid="#FCE7F3"
          colorTop="#FFF5F9"
          colorBottom2="#93C5FD"
          colorMid2="#DBEAFE"
          colorTop2="#F5F9FF"
          split={0.5}
          style={{ background: "linear-gradient(180deg, #fbd0e4 0%, #e8f0fd 55%, #fdf3f6 100%)" }}
        />
      </div>
      {children}
    </main>
  );
}
