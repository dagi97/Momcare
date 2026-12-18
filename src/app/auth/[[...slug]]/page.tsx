import { notFound } from "next/navigation";
import MomCareAuth, { type AuthMode, type SignupAccount } from "@/components/auth/momcare-auth";

const accountTypes: SignupAccount[] = ["mother", "service-provider", "healthcare-professional", "business-owner"];

export function generateStaticParams() {
  return [
    { slug: ["login"] },
    { slug: ["signup"] },
    { slug: ["forgot-password"] },
    { slug: ["reset-password"] },
    ...accountTypes.map((accountType) => ({ slug: ["signup", accountType] })),
  ];
}

export default async function AuthPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug = [] } = await params;
  const [first, second] = slug;

  let mode: AuthMode;
  let accountType: SignupAccount | undefined;

  if (first === "login") {
    mode = "login";
  } else if (first === "forgot-password") {
    mode = "forgot-password";
  } else if (first === "reset-password") {
    mode = "reset-password";
  } else if (first === "signup") {
    mode = "signup";
    if (second !== undefined) {
      if (!accountTypes.includes(second as SignupAccount)) notFound();
      accountType = second as SignupAccount;
    }
  } else {
    notFound();
  }

  return <MomCareAuth mode={mode} accountType={accountType} />;
}
