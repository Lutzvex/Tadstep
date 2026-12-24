import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  landingCopy,
  type MascotChoice,
  type PlanInterest,
} from "@/content/landingCopy";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 254;
const VALID_MASCOTS = new Set<MascotChoice>(["squirrel", "capybara"]);
const VALID_PLANS = new Set<PlanInterest>(["monthly", "annual"]);

interface WaitlistPayload {
  email?: unknown;
  voted_mascot?: unknown;
  selected_plan_interest?: unknown;
}

function parseOptionalMascot(
  value: unknown
): { valid: true; value: MascotChoice | null } | { valid: false } {
  if (value === undefined || value === null || value === "") {
    return { valid: true, value: null };
  }
  if (typeof value === "string" && VALID_MASCOTS.has(value as MascotChoice)) {
    return { valid: true, value: value as MascotChoice };
  }
  return { valid: false };
}

function parseOptionalPlan(
  value: unknown
): { valid: true; value: PlanInterest | null } | { valid: false } {
  if (value === undefined || value === null || value === "") {
    return { valid: true, value: null };
  }
  if (typeof value === "string" && VALID_PLANS.has(value as PlanInterest)) {
    return { valid: true, value: value as PlanInterest };
  }
  return { valid: false };
}

export async function POST(request: Request) {
  let body: WaitlistPayload;

  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }
    body = parsed as WaitlistPayload;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const normalizedEmail =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  if (
    !normalizedEmail ||
    normalizedEmail.length > MAX_EMAIL_LENGTH ||
    !EMAIL_PATTERN.test(normalizedEmail)
  ) {
    return NextResponse.json(
      {
        error:
          "Please enter a valid email address (for example, you@example.com).",
      },
      { status: 400 }
    );
  }

  const parsedMascot = parseOptionalMascot(body.voted_mascot);
  if (!parsedMascot.valid) {
    return NextResponse.json(
      { error: "Invalid mascot selection." },
      { status: 400 }
    );
  }

  const parsedPlan = parseOptionalPlan(body.selected_plan_interest);
  if (!parsedPlan.valid) {
    return NextResponse.json(
      { error: "Invalid plan selection." },
      { status: 400 }
    );
  }

  // Instantiate lazily so builds succeed before .env.local is populated.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json(
      {
        error:
          "Waitlist signups are temporarily unavailable. Please try again in a moment.",
      },
      { status: 503 }
    );
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  // Omit .select() so the INSERT-only anon RLS policy succeeds without SELECT access.
  const { error } = await supabase.from("waitlist_signups").insert({
    email: normalizedEmail,
    voted_mascot: parsedMascot.value,
    selected_plan_interest: parsedPlan.value,
  });

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        {
          ok: true,
          alreadyJoined: true,
          message:
            "You’re already on the Founding waitlist. We’ve got your spot saved!",
        },
        { status: 200 }
      );
    }

    console.error("Waitlist signup insert failed:", error.code ?? "unknown");
    return NextResponse.json(
      {
        error:
          "We could not save your spot right now. Please try again in a moment.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      alreadyJoined: false,
      message: landingCopy.closingAndFooter.successMessage,
    },
    { status: 201 }
  );
}
