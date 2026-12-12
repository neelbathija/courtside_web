async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}.`);
  }

  return data;
}

export function getMatchups() {
  return request("/api/matchups");
}

export function createMatchup(matchup) {
  return request("/api/matchups", {
    method: "POST",
    body: JSON.stringify(matchup),
  });
}

export function updateMatchup(id, changes) {
  return request(`/api/matchups/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}

export function deleteMatchup(id) {
  return request(`/api/matchups/${id}`, { method: "DELETE" });
}
