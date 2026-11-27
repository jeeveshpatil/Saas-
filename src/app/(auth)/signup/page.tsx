import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui";
import { PLANS } from "@/lib/plans";
import { AuthForm } from "../auth-form";
import { signup } from "../actions";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <Card className="p-6 sm:p-8">
      <h1 className="text-xl font-semibold tracking-tight">Create your account</h1>
      <p className="mt-1 text-sm text-muted">
        {PLANS.free.analysesPerMonth} free AI analyses every month. No card required.
      </p>
      <div className="mt-6">
        <AuthForm mode="signup" action={signup} />
      </div>
      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-accent hover:underline">
          Log in
        </Link>
      </p>
    </Card>
  );
}
