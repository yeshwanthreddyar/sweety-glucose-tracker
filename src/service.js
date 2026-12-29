async function request(path, body, method = body ? "POST" : "GET") {
  const res = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const message = (await res.json()).error.message;
    if (res.status === 401 && path !== "login" && path !== "me")
      window.dispatchEvent(new Event("expired"));
    throw new Error(
      res.status === 404 ? "Reading no longer available." : message,
    );
  }
  return res.json();
}
export const session = () => request("me");
export const authenticate = (register, details) =>
  request(register ? "register" : "login", details);
export const passwordAction = (action, data) =>
  request(action + "-password", data);
export const weekly = () => request("reports/weekly");
export const exportURL = (from, to) =>
  "/api/reports/export?from=" + from + "&to=" + to;
export const logout = () => request("logout", {});
export const report = (day, period) =>
  request("reports?day=" + day + "&period=" + period);
export const saveReading = (id, data) =>
  id ? request("readings/" + id, data, "PUT") : request("readings", data);
export const deleteReading = (id) => request("readings/" + id, {}, "DELETE");
