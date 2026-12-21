"use client";

import { useRouter } from "next/navigation";
import LandingPage from "./landing-page";

export default function MomCareLanding() {
  const router = useRouter();
  return (
    <LandingPage
      onEnter={() => router.push("/auth/signup")}
      onSignIn={() => router.push("/auth/login")}
      onSignUp={() => router.push("/auth/signup")}
    />
  );
}
