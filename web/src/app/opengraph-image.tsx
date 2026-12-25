/* eslint-disable @next/next/no-img-element */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { landingCopy } from "@/content/landingCopy";

// Next.js 16 with cacheComponents runs on the Node.js runtime by default and disallows exporting `runtime`.
export const alt =
  "Tadstep: camera-off ADHD body doubling and 2-minute focus companion with Hazel";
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
          backgroundColor: "#FAF6F0",
          color: "#2E2620",
          padding: "52px 60px",
          fontFamily: "Georgia, serif",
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
            paddingBottom: "22px",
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
                fontWeight: 600,
                letterSpacing: "-0.02em",
                color: "#2E2620",
              }}
            >
              Tadstep
            </span>
          </div>

          <span
            style={{
              fontFamily: "sans-serif",
              fontSize: "18px",
              fontWeight: 600,
              color: "#6B5E54",
            }}
          >
            Android Early Access
          </span>
        </div>

        {/* Main 2-column warm editorial content */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "44px",
            flex: 1,
            paddingTop: "28px",
            paddingBottom: "24px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              gap: "20px",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: "52px",
                fontWeight: 600,
                lineHeight: 1.1,
                letterSpacing: "-0.025em",
                color: "#2E2620",
              }}
            >
              {landingCopy.hero.headline}
            </div>

            <div
              style={{
                display: "flex",
                fontFamily: "sans-serif",
                fontSize: "22px",
                lineHeight: 1.5,
                color: "#6B5E54",
              }}
            >
              Tiny 2-minute starts and camera-off body doubling beside Hazel or
              Bara, built for ADHD brains.
            </div>
          </div>

          {/* Tier 2 Warm Paper Hazel card */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              width: "340px",
              backgroundColor: "#FFFFFF",
              border: "1px solid #E8DFD3",
              borderRadius: "28px",
              padding: "22px",
              boxShadow: "0 10px 24px rgba(46, 38, 32, 0.08)",
            }}
          >
            <div
              style={{
                display: "flex",
                width: "260px",
                height: "240px",
                borderRadius: "20px",
                overflow: "hidden",
                backgroundColor: "#F9F5EA",
                border: "1px solid #E8DFD3",
              }}
            >
              <img
                src={hazelDataUri}
                alt="Hazel the Squirrel at a wooden desk"
                width={260}
                height={240}
                style={{ objectFit: "cover" }}
              />
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                marginTop: "16px",
                gap: "4px",
              }}
            >
              <span
                style={{
                  fontSize: "22px",
                  fontWeight: 600,
                  color: "#2E2620",
                }}
              >
                Hazel at your desk
              </span>
              <span
                style={{
                  fontFamily: "sans-serif",
                  fontSize: "15px",
                  color: "#6B5E54",
                }}
              >
                2m, 15m, or 25m quiet focus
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
            fontFamily: "sans-serif",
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
                fontWeight: 600,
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
