import type { MascotChoice, PlanInterest } from "@/content/landingCopy";

export type WaitlistSubmitResult =
  | {
      ok: true;
      alreadyJoined: boolean;
      message: string;
    }
  | {
      ok: false;
      error: string;
    };

export async function submitWaitlistSignup(params: {
  email: string;
  votedMascot: MascotChoice | null;
  selectedPlanInterest: PlanInterest | null;
}): Promise<WaitlistSubmitResult> {
  try {
    const response = await fetch("/api/waitlist", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: params.email,
        voted_mascot: params.votedMascot,
        selected_plan_interest: params.selectedPlanInterest,
      }),
    });

    const data: unknown = await response.json().catch(() => null);
    const payload =
      data && typeof data === "object"
        ? (data as {
            ok?: boolean;
            alreadyJoined?: boolean;
            message?: string;
            error?: string;
          })
        : null;

    if (!response.ok) {
      return {
        ok: false,
        error:
          payload?.error ??
          "We could not save your spot right now. Please try again in a moment.",
      };
    }

    return {
      ok: true,
      alreadyJoined: Boolean(payload?.alreadyJoined),
      message:
        payload?.message ??
        "You’re on the list! We’ll only email you when early access opens. No spam, ever.",
    };
  } catch {
    return {
      ok: false,
      error:
        "We could not reach the waitlist right now. Check your connection and try again.",
    };
  }
}
