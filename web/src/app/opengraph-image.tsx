/* eslint-disable @next/next/no-img-element */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { landingCopy } from "@/content/landingCopy";

// Next.js 16 with cacheComponents runs on the Node.js runtime by default and disallows exporting `runtime`.
export const alt =
  "Tadstep: ADHD body doubling with Hazel on your phone";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const logoBase64 = readFileSync(
  join(process.cwd(), "public", "tadstep-logo.png")
).toString("base64");
const logoDataUri = `data:image/png;base64,${logoBase64}`;

const hazelBase64 = readFileSync(
  join(process.cwd(), "public", "images", "mascot-squirrel.jpeg")
).toString("base64");
const hazelDataUri = `data:image/jpeg;base64,${hazelBase64}`;

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FFFFFF",
          color: "#2E2620",
          padding: "48px 56px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            borderBottom: "1px solid #E8DFD3",
            paddingBottom: "20px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <img
              src={logoDataUri}
              alt="Tadstep logo"
              width={44}
              height={44}
              style={{ objectFit: "contain" }}
            />
            <span
              style={{
                fontSize: "34px",
                fontWeight: 700,
                letterSpacing: "-0.02em",
                color: "#2E2620",
              }}
            >
              Tadstep
            </span>
          </div>

          <span
            style={{
              fontSize: "18px",
              fontWeight: 600,
              color: "#6B5E54",
            }}
          >
            Android Early Access
          </span>
        </div>

        {/* Main 2-column crisp white + warm Hazel showcase */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "44px",
            flex: 1,
            paddingTop: "24px",
            paddingBottom: "20px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              gap: "18px",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: "54px",
                fontWeight: 700,
                lineHeight: 1.08,
                letterSpacing: "-0.025em",
                color: "#2E2620",
              }}
            >
              {landingCopy.hero.headline}
            </div>

            <div
              style={{
                display: "flex",
                fontSize: "22px",
                lineHeight: 1.5,
                color: "#6B5E54",
              }}
            >
              {landingCopy.hero.subheadline}
            </div>
          </div>

          {/* Large warm Hazel artwork card */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              width: "380px",
              backgroundColor: "#FAF6F0",
              border: "1px solid #E8DFD3",
              borderRadius: "28px",
              padding: "18px",
            }}
          >
            <div
              style={{
                display: "flex",
                width: "344px",
                height: "286px",
                borderRadius: "20px",
                overflow: "hidden",
                backgroundColor: "#F9F5EA",
              }}
            >
              <img
                src={hazelDataUri}
                alt="Hazel the Squirrel at a wooden desk"
                width={344}
                height={286}
                style={{ objectFit: "cover" }}
              />
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                width: "100%",
                marginTop: "14px",
                paddingLeft: "6px",
                paddingRight: "6px",
              }}
            >
              <span
                style={{
                  fontSize: "20px",
                  fontWeight: 700,
                  color: "#2E2620",
                }}
              >
                Hazel at your desk
              </span>
              <span
                style={{
                  fontSize: "15px",
                  fontWeight: 600,
                  color: "#4B6E56",
                }}
              >
                2m, 15m, or 25m
              </span>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <span
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: "#4B6E56",
                color: "#FFFFFF",
                borderRadius: "999px",
                padding: "10px 22px",
                fontSize: "18px",
                fontWeight: 700,
              }}
            >
              14-day free trial
            </span>
            <span
              style={{
                fontSize: "18px",
                fontWeight: 600,
                color: "#2E2620",
              }}
            >
              US$29.99/yr or US$4.99/mo
            </span>
          </div>

          <span
            style={{
              fontSize: "17px",
              color: "#6B5E54",
            }}
          >
            Camera-off focus beside Hazel &amp; Bara
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
