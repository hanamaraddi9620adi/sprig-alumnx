export async function session(endpoint = process.env.ALUMNX_MCP_URL?.trim()) {
  if (
    !endpoint ||
    !/^https:\/\/api\.alumnx\.com\/mcp\/[\w-]+(\/v1\/mcp)?$/.test(endpoint)
  )
    throw Error("Connector unavailable");
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  };
  let id = 0;
  async function rpc(method, params) {
    const notification = method.startsWith("notifications/");
    if (
      method === "tools/call" &&
      !["search_jobs_by_keyword", "search_jobs_by_resume"].includes(params.name)
    )
      throw Error("Read only");
    const resp = await fetch(endpoint, {
      method: "POST",
      headers,
      redirect: "error",
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: notification ? undefined : ++id,
        method,
        params,
      }),
    });
    if (!resp.ok) throw Error("Jobs HTTP " + resp.status);
    if (resp.headers.has("mcp-session-id"))
      headers["mcp-session-id"] = resp.headers.get("mcp-session-id");
    if (notification) {
      await resp.body?.cancel();
      return;
    }
    const text = await resp.text();
    const data = text.match(/^data: *(\{.*\})/m)?.[1] || text;
    const result = JSON.parse(data);
    if (result.error || result.result?.isError)
      throw Error("Jobs request declined");
    return result.result;
  }
  const init = await rpc("initialize", {
    protocolVersion: "2025-03-26",
    capabilities: {},
    clientInfo: { name: "sprig", version: "1.0.0" },
  });
  headers["MCP-Protocol-Version"] = init.protocolVersion;
  await rpc("notifications/initialized", {});
  return rpc;
}
