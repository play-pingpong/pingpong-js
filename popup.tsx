import { useState } from "react"

function IndexPopup() {
  const [url, setUrl] = useState("")
  const [response, setResponse] = useState("")

  const sendRequest = async () => {
    try {
      const res = await fetch(url)
      const text = await res.text()
      setResponse(`${res.status} ${res.statusText}\n\n${text}`)
    } catch (error) {
      setResponse(`Error: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  return (
    <div style={{ width: 400, height: 600, padding: 16, backgroundColor: "#1f2937", color: "white" }}>
      <h1>0xReqRes</h1>
      <input
        type="text"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="Enter URL"
        style={{ width: "100%", padding: 8, marginBottom: 16, backgroundColor: "#374151", border: "1px solid #4b5563", color: "white" }}
      />
      <button
        onClick={sendRequest}
        style={{ width: "100%", padding: 12, backgroundColor: "#3b82f6", color: "white", border: "none", borderRadius: 4, marginBottom: 16, cursor: "pointer" }}
      >
        Send Request
      </button>
      <pre style={{ backgroundColor: "#111827", padding: 12, height: 400, overflow: "auto", fontSize: 12, whiteSpace: "pre-wrap" }}>
        {response || "No response yet"}
      </pre>
    </div>
  )
}

export default IndexPopup