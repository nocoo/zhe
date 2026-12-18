import { LoginBadge, LoginProviderButton, LoginScreen } from "@nocoo/basalt/components/login-badge";
import { Zap } from "@nocoo/basalt/icons";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { localIdentityEnabled } from "@/lib/local-identity";
import { resolvePublicOriginFromHeaders } from "@/lib/url";
import { TopRightControls } from "./page-parts/badge-content";

function todayDateStr(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}${String(
    now.getDate(),
  ).padStart(2, "0")}`;
}

async function signInWithGoogle(): Promise<void> {
  "use server";
  const h = await headers();
  // Helper defaults to `http` for the absent-proto case (preserves the
  // legacy bare-`host` behavior) but rejects invalid proto values like
  // `javascript`, falling through to PUBLIC_ORIGIN. The literal
  // localhost is only a final guard for completely empty environments.
  const origin = resolvePublicOriginFromHeaders(h) || "http://localhost:7006";
  const redirectTo = `${origin}/dashboard/overview`;
  if (localIdentityEnabled()) {
    await signIn("local-fixture", { token: process.env.ZHE_LOCAL_AUTH_TOKEN, redirectTo });
    return;
  }
  await signIn("google", { redirectTo });
}

export default async function Home() {
  const session = await auth();
  if (session?.user) {
    redirect("/dashboard/overview");
  }

  const badgeId = `ID ${todayDateStr()}`;
  const localIdentity = localIdentityEnabled();

  return (
    <LoginScreen actions={<TopRightControls />}>
      <LoginBadge
        brandName="zhe."
        brandLogo={<Zap className="size-4 text-basalt-primary-foreground" strokeWidth={1.5} />}
        roleLabel="Visitor"
        badgeId={badgeId}
        mark={
          <img
            src="/logo-80.png"
            alt="Zhe"
            width={80}
            height={80}
            className="size-12 object-contain"
          />
        }
        title="就是这"
        subtitle="登录以管理您的短链接"
        status={localIdentity ? "Local Fixture" : "Google OAuth"}
      >
        <form action={signInWithGoogle} className="w-full">
          <LoginProviderButton type="submit" provider="google">
            {localIdentity ? "Local sign in" : "Continue with Google"}
          </LoginProviderButton>
        </form>
      </LoginBadge>
    </LoginScreen>
  );
}
