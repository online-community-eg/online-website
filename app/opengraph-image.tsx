import { ImageResponse } from "next/og";

export const alt = "ONLINE — Learn. Build. Connect.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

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
          padding: "72px 84px",
          background:
            "radial-gradient(circle at 88% 18%, rgba(77,170,227,0.34), transparent 46%), linear-gradient(135deg, #0B2239 0%, #12456E 100%)",
          color: "#FFFFFF",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            fontSize: "24px",
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "#4DAAE3",
            fontWeight: 700,
          }}
        >
          <div
            style={{
              width: "12px",
              height: "12px",
              borderRadius: "999px",
              background: "#4DAAE3",
            }}
          />
          <span>ONLINE Community</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "104px",
              fontWeight: 800,
              lineHeight: 0.95,
              letterSpacing: "-0.03em",
              color: "#FFFFFF",
            }}
          >
            ONLINE
          </div>
          <div
            style={{
              fontSize: "38px",
              fontWeight: 500,
              color: "#EAF6FD",
              letterSpacing: "-0.01em",
            }}
          >
            Learn. Build. Connect.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "22px",
            color: "#C3E3F7",
            borderTop: "1px solid rgba(77,170,227,0.28)",
            paddingTop: "24px",
          }}
        >
          <span>Faculty of Computers and Artificial Intelligence, Capital University</span>
          <span>online-community.dev</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
