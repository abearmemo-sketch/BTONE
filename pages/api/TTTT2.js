export default async function handler(req, res) {
  const token = process.env.TTTT_TOKEN;
  if (!token) return res.status(500).json({ error: "環境變數 TTTT_TOKEN 沒有設定" });

  const authHeader = "Basic " + Buffer.from(`${token}:api_token`).toString("base64");

  try {
    if (req.method === "GET") {
      // 讀取使用者資料 + 當前計時
      const [userRes, timerRes] = await Promise.all([
        fetch("https://api.track.toggl.com/api/v9/me", { headers: { Authorization: authHeader } }),
        fetch("https://api.track.toggl.com/api/v9/me/time_entries/current", { headers: { Authorization: authHeader } })
      ]);
      const [userData, timerData] = await Promise.all([userRes.json(), timerRes.json()]);
      return res.status(200).json({ user: userData, current_timer: timerData });

    } else if (req.method === "POST") {
      // 開始新任務
      const { description } = req.body;
      if (!description) return res.status(400).json({ error: "需要提供描述" });

      const startRes = await fetch("https://api.track.toggl.com/api/v9/me/time_entries", {
        method: "POST",
        headers: { Authorization: authHeader, "Content-Type": "application/json" },
        body: JSON.stringify({ description })
      });
      const startData = await startRes.json();
      return res.status(200).json(startData);

    } else if (req.method === "PATCH") {
      // 修改描述
      const { id, description } = req.body;
      if (!id || !description) return res.status(400).json({ error: "需要提供 id 與 description" });

      const patchRes = await fetch(`https://api.track.toggl.com/api/v9/me/time_entries/${id}`, {
        method: "PATCH",
        headers: { Authorization: authHeader, "Content-Type": "application/json" },
        body: JSON.stringify({ description })
      });
      const patchData = await patchRes.json();
      return res.status(200).json(patchData);

    } else if (req.method === "DELETE") {
      // 結束當前任務
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: "需要提供 id" });

      const stopRes = await fetch(`https://api.track.toggl.com/api/v9/me/time_entries/${id}/stop`, {
        method: "PATCH",
        headers: { Authorization: authHeader }
      });
      const stopData = await stopRes.json();
      return res.status(200).json(stopData);

    } else {
      return res.status(405).json({ error: "Method Not Allowed" });
    }

  } catch (err) {
    return res.status(500).json({ error: "伺服器錯誤", details: err.message });
  }
}
