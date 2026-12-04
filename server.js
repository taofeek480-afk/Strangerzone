
const express = require("express");
const { AccessToken } = require("livekit-server-sdk");
const crypto = require("crypto");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static(__dirname));

const PORT = process.env.PORT || 3000;

let waitingRoom = null;

app.get("/health", (req, res) => {
  res.json({ status: "StrangerZone server is running" });
});

app.post("/token", async (req, res) => {
  try {
    const livekitUrl = process.env.LIVEKIT_URL;
    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;

    if (!livekitUrl || !apiKey || !apiSecret) {
      return res.status(500).json({
        error: "Video service is not configured yet."
      });
    }

    let roomName;

    if (waitingRoom) {
      roomName = waitingRoom;
      waitingRoom = null;
    } else {
      roomName = "stranger-" + crypto.randomUUID();
      waitingRoom = roomName;
    }

    const identity = "guest-" + crypto.randomUUID();

    const token = new AccessToken(apiKey, apiSecret, {
      identity,
      ttl: "1h"
    });

    token.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true
    });

    const jwt = await token.toJwt();

    res.json({
      url: livekitUrl,
      token: jwt,
      room: roomName
    });

  } catch (error) {
    console.error("Token error:", error);
    res.status(500).json({
      error: "Could not start video chat."
    });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, () => {
  console.log(`StrangerZone running on port ${PORT}`);
});
