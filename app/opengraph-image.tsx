import { ImageResponse } from "next/og"

// Shared-link preview for the appointment picker. Colours are the light
// tokens from globals.css (--wall, --sheet, --ink, --muted, --open).
// Generated at build time; static export has no image server.
export const dynamic = "force-static"
export const alt = "Choose a time: an appointment time picker from healthcare-ui"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

const times = [
  { time: "8:30 am", state: "Open" },
  { time: "9:00 am", state: "Unavailable" },
  { time: "9:30 am", state: "Selected" },
]

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#c9d7d0",
          padding: 64,
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            justifyContent: "space-between",
            background: "#f3f6f4",
            color: "#14241c",
            padding: 64,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 28, color: "#3d5248" }}>healthcare-ui</div>
              <div style={{ fontSize: 84, fontWeight: 700, marginTop: 24 }}>Choose a time</div>
              <div style={{ fontSize: 32, color: "#3d5248", marginTop: 16 }}>
                Appointment time picker for patients
              </div>
            </div>
            <div style={{ fontSize: 24, color: "#3d5248" }}>Fictional clinic. Mock data only.</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", width: 340, marginTop: 8 }}>
            {times.map(({ time, state }) => (
              <div
                key={time}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: 28,
                  padding: "22px 20px",
                  borderBottom: "2px solid #c5d2cb",
                  background: state === "Selected" ? "#0f5c3c" : state === "Unavailable" ? "#e6eeea" : "transparent",
                  color: state === "Selected" ? "#ffffff" : "#14241c",
                }}
              >
                <span>{time}</span>
                <span style={{ fontSize: 22 }}>{state}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  )
}
