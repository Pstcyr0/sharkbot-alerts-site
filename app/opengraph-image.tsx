import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#090b11",
          backgroundImage:
            "radial-gradient(circle at 82% 18%, rgba(0,240,138,0.16), rgba(0,240,138,0) 55%)",
          padding: "72px 80px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width="54" height="54" viewBox="0 0 32 32">
            <rect width="32" height="32" rx="7" fill="#10131c" />
            <path
              d="M8 23 C10 15 13 9.5 17 7.5 C16 11.5 17 15.5 20 19 C21.7 21 23.8 22.3 26 22.9 C22 23.9 17.5 23.4 14.5 24.7 C12.3 25.6 10.2 25.5 7.6 24.9 C6.7 24.7 6.9 24.2 8 23 Z"
              fill="#00f08a"
            />
          </svg>
          <span
            style={{
              fontSize: 30,
              fontWeight: 700,
              letterSpacing: 2,
              color: "#eef1fb",
            }}
          >
            SHARKBOT ALERTS
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              fontSize: 76,
              fontWeight: 700,
              color: "#f6f7fc",
              lineHeight: 1.05,
              letterSpacing: -2,
              display: "flex",
            }}
          >
            Strike fast. In, out, gone.
          </div>
          <div style={{ fontSize: 28, color: "#a7adc2", maxWidth: 820, display: "flex" }}>
            Live scalp signal alerts for BTC, ETH and SOL on Kalshi.
          </div>
        </div>

        <div style={{ display: "flex", gap: 56 }}>
          {[
            ["BTC", "80.8%"],
            ["ETH", "78.4%"],
            ["SOL", "84.8%"],
          ].map(([label, value]) => (
            <div key={label} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontSize: 20, color: "#6b7286", letterSpacing: 1, display: "flex" }}>
                {label}
              </span>
              <span style={{ fontSize: 44, fontWeight: 700, color: "#00f08a", display: "flex" }}>
                {value}
              </span>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
