import { useEffect, useState } from "react";
import { createMatchup, deleteMatchup, getMatchups, updateMatchup } from "./api.js";

const teams = [
  { abbreviation: "ATL", espnId: "1", name: "Atlanta Hawks", color: "#c8102e" },
  { abbreviation: "BOS", espnId: "2", name: "Boston Celtics", color: "#008348" },
  { abbreviation: "BKN", espnId: "17", name: "Brooklyn Nets", color: "#111111" },
  { abbreviation: "CHA", espnId: "30", name: "Charlotte Hornets", color: "#00788c" },
  { abbreviation: "CHI", espnId: "4", name: "Chicago Bulls", color: "#ce1141" },
  { abbreviation: "CLE", espnId: "5", name: "Cleveland Cavaliers", color: "#860038" },
  { abbreviation: "DAL", espnId: "6", name: "Dallas Mavericks", color: "#00538c" },
  { abbreviation: "DEN", espnId: "7", name: "Denver Nuggets", color: "#0e2240" },
  { abbreviation: "DET", espnId: "8", name: "Detroit Pistons", color: "#c8102e" },
  { abbreviation: "GSW", espnId: "9", name: "Golden State Warriors", color: "#1d428a" },
  { abbreviation: "HOU", espnId: "10", name: "Houston Rockets", color: "#ce1141" },
  { abbreviation: "IND", espnId: "11", name: "Indiana Pacers", color: "#002d62" },
  { abbreviation: "LAC", espnId: "12", name: "LA Clippers", color: "#c8102e" },
  { abbreviation: "LAL", espnId: "13", name: "Los Angeles Lakers", color: "#552583" },
  { abbreviation: "MEM", espnId: "29", name: "Memphis Grizzlies", color: "#5d76a9" },
  { abbreviation: "MIA", espnId: "14", name: "Miami Heat", color: "#98002e" },
  { abbreviation: "MIL", espnId: "15", name: "Milwaukee Bucks", color: "#00471b" },
  { abbreviation: "MIN", espnId: "16", name: "Minnesota Timberwolves", color: "#0c2340" },
  { abbreviation: "NOP", espnId: "3", name: "New Orleans Pelicans", color: "#0c2340" },
  { abbreviation: "NYK", espnId: "18", name: "New York Knicks", color: "#006bb6" },
  { abbreviation: "OKC", espnId: "25", name: "Oklahoma City Thunder", color: "#007ac1" },
  { abbreviation: "ORL", espnId: "19", name: "Orlando Magic", color: "#0077c0" },
  { abbreviation: "PHI", espnId: "20", name: "Philadelphia 76ers", color: "#006bb6" },
  { abbreviation: "PHX", espnId: "21", name: "Phoenix Suns", color: "#1d1160" },
  { abbreviation: "POR", espnId: "22", name: "Portland Trail Blazers", color: "#e03a3e" },
  { abbreviation: "SAC", espnId: "23", name: "Sacramento Kings", color: "#5a2d81" },
  { abbreviation: "SAS", espnId: "24", name: "San Antonio Spurs", color: "#c4ced4" },
  { abbreviation: "TOR", espnId: "28", name: "Toronto Raptors", color: "#ce1141" },
  { abbreviation: "UTA", espnId: "26", name: "Utah Jazz", color: "#002b5c" },
  { abbreviation: "WAS", espnId: "27", name: "Washington Wizards", color: "#002b5c" },
];

const season = 2027;

function emptyTeamData(team) {
  return {
    ...team,
    record: "—",
    pointsScored: "—",
    rebounds: "—",
    recentResults: [],
  };
}

function TeamSelector({ label, team, selectedAbbreviation, onChange, disabled }) {
  return (
    <label>
      <span className="field-label">{label}</span>
      <span className="team-select-wrap" style={{ "--team-color": team.color }}>
        <select
          className="team-select"
          aria-label={label}
          value={selectedAbbreviation}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
        >
          {teams.map((option) => (
            <option value={option.abbreviation} key={option.abbreviation}>
              {option.name}
            </option>
          ))}
        </select>
        <img src="/assets/chevron-down.svg" alt="" />
      </span>
    </label>
  );
}

function StatCard({ team }) {
  return (
    <article className="stat-card">
      <span className="field-label">Season record</span>
      <strong>{team.record}</strong>
    </article>
  );
}

function ComparisonRow({ left, label, right }) {
  return (
    <div className="comparison-row">
      <strong>{left}</strong>
      <span>{label}</span>
      <strong>{right}</strong>
    </div>
  );
}

function RecentForm({ team }) {
  return (
    <div className="recent-team-row">
      <span className="team-abbreviation" style={{ "--team-color": team.color }}>
        {team.abbreviation}
      </span>
      {team.recentResults.length > 0 ? (
        <div className="result-chips" aria-label={`${team.name} last five games`}>
          {team.recentResults.map((result, index) => (
            <span className={`result-chip ${result === "L" ? "loss" : "win"}`} key={`${team.abbreviation}-${index}`}>
              {result}
            </span>
          ))}
        </div>
      ) : (
        <span>—</span>
      )}
    </div>
  );
}

function findStatValue(data, statName) {
  const stats = [];
  const categories = data.results?.stats?.categories ?? [];
  categories.forEach((category) => {
    (category.stats ?? []).forEach((stat) => stats.push(stat));
  });
  const stat = stats.find((item) =>
    [item.name, item.abbreviation, item.shortDisplayName].some((value) =>
      typeof value === "string" && value.toLowerCase() === statName.toLowerCase(),
    ),
  );

  if (!stat) {
    return "—";
  }

  return stat.displayValue ?? (Number.isFinite(Number(stat.value)) ? Number(stat.value).toFixed(1) : "—");
}

function getCompletedGames(scheduleData, team) {
  return (scheduleData.events ?? [])
    .map((event) => ({ event, competition: event.competitions?.[0] }))
    .filter(({ event, competition }) => {
      const teamIsInGame = (competition?.competitors ?? []).some(
        (competitor) => String(competitor.id ?? competitor.team?.id) === team.espnId,
      );
      return teamIsInGame && (competition?.status?.type?.completed ?? event.status?.type?.completed);
    })
    .sort((first, second) => new Date(first.event.date) - new Date(second.event.date));
}

function getRecord(completedGames, team) {
  let wins = 0;
  let losses = 0;

  completedGames.forEach(({ competition }) => {
    const competitor = competition.competitors.find(
      (item) => String(item.id ?? item.team?.id) === team.espnId,
    );
    if (competitor?.winner) {
      wins += 1;
    } else if (competitor) {
      losses += 1;
    }
  });

  return wins + losses > 0 ? `${wins}–${losses}` : "—";
}

async function fetchTeamData(team) {
  const statsUrl = `https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/${team.espnId}/statistics?season=${season}&seasontype=2`;
  const scheduleUrl = `https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/${team.espnId}/schedule?season=${season}`;
  const statsResponse = await fetch(statsUrl);
  if (!statsResponse.ok) {
    throw new Error(`Could not load ${team.name} statistics.`);
  }
  const statsData = await statsResponse.json();

  const scheduleResponse = await fetch(scheduleUrl);
  if (!scheduleResponse.ok) {
    throw new Error(`Could not load ${team.name} schedule.`);
  }
  const scheduleData = await scheduleResponse.json();
  const completedGames = getCompletedGames(scheduleData, team);
  const recentResults = completedGames.slice(-5).map(({ competition }) => {
    const competitor = competition.competitors.find(
      (item) => String(item.id ?? item.team?.id) === team.espnId,
    );
    return competitor?.winner ? "W" : "L";
  });

  return {
    teamData: {
      ...emptyTeamData(team),
      record: getRecord(completedGames, team),
      pointsScored: findStatValue(statsData, "avgPoints"),
      rebounds: findStatValue(statsData, "avgRebounds"),
      recentResults,
    },
    scheduleData,
  };
}

function getPreviousMeeting(scheduleData, teamA, teamB) {
  const meetings = (scheduleData.events ?? [])
    .map((event) => ({ event, competition: event.competitions?.[0] }))
    .filter(({ event, competition }) => {
      const competitors = competition?.competitors ?? [];
      const includesTeams = [teamA, teamB].every((team) =>
        competitors.some((competitor) => String(competitor.id ?? competitor.team?.id) === team.espnId),
      );
      return includesTeams && (competition?.status?.type?.completed ?? event.status?.type?.completed);
    })
    .sort((first, second) => new Date(first.event.date) - new Date(second.event.date));

  const meeting = meetings[meetings.length - 1];
  if (!meeting) {
    return null;
  }

  const competitors = meeting.competition.competitors;
  const scoreFor = (team) => {
    const competitor = competitors.find(
      (item) => String(item.id ?? item.team?.id) === team.espnId,
    );
    const score = competitor?.score;

    if (score && typeof score === "object") {
      return score.displayValue ?? score.value ?? "—";
    }

    return score ?? "—";
  };
  const meetingDate = new Date(meeting.event.date);

  return {
    left: `${teamA.abbreviation} ${scoreFor(teamA)}`,
    right: `${teamB.abbreviation} ${scoreFor(teamB)}`,
    label: meetingDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
  };
}

function App() {
  const [selectedTeamA, setSelectedTeamA] = useState("BOS");
  const [selectedTeamB, setSelectedTeamB] = useState("LAL");
  const [teamA, setTeamA] = useState(emptyTeamData(teams.find((team) => team.abbreviation === "BOS")));
  const [teamB, setTeamB] = useState(emptyTeamData(teams.find((team) => team.abbreviation === "LAL")));
  const [previousMeeting, setPreviousMeeting] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [savedMatchups, setSavedMatchups] = useState([]);
  const [isLoadingSavedMatchups, setIsLoadingSavedMatchups] = useState(true);
  const [savedMatchupError, setSavedMatchupError] = useState("");
  const [savedMatchupNotice, setSavedMatchupNotice] = useState("");
  const [isSavingMatchup, setIsSavingMatchup] = useState(false);
  const [editingMatchupId, setEditingMatchupId] = useState(null);
  const [editedTitle, setEditedTitle] = useState("");
  const hasDifferentTeams = selectedTeamA !== selectedTeamB;
  const selectedA = teams.find((team) => team.abbreviation === selectedTeamA);
  const selectedB = teams.find((team) => team.abbreviation === selectedTeamB);

  useEffect(() => {
    getMatchups()
      .then(setSavedMatchups)
      .catch((error) => setSavedMatchupError(error.message))
      .finally(() => setIsLoadingSavedMatchups(false));
  }, []);

  function handleTeamChange(side, abbreviation) {
    const selectedTeam = teams.find((team) => team.abbreviation === abbreviation);
    if (!selectedTeam) {
      return;
    }

    const nextTeamA = side === "A" ? selectedTeam : selectedA;
    const nextTeamB = side === "B" ? selectedTeam : selectedB;
    setSelectedTeamA(nextTeamA.abbreviation);
    setSelectedTeamB(nextTeamB.abbreviation);
    setTeamA(emptyTeamData(nextTeamA));
    setTeamB(emptyTeamData(nextTeamB));
    setPreviousMeeting(null);
    setErrorMessage("");
    setSavedMatchupNotice("");
  }

  async function handleCompareTeams() {
    if (!hasDifferentTeams || isLoading) {
      return;
    }

    setIsLoading(true);
    setErrorMessage("");
    setSavedMatchupNotice("");

    try {
      const nextTeamA = await fetchTeamData(selectedA);
      const nextTeamB = await fetchTeamData(selectedB);
      setTeamA(nextTeamA.teamData);
      setTeamB(nextTeamB.teamData);
      setPreviousMeeting(getPreviousMeeting(nextTeamA.scheduleData, selectedA, selectedB));
    } catch (error) {
      setErrorMessage(error.message || "Unable to load team data. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSaveMatchup() {
    setIsSavingMatchup(true);
    setSavedMatchupError("");

    try {
      const savedMatchup = await createMatchup({
        title: `${selectedA.name} vs ${selectedB.name}`,
        teamAAbbreviation: selectedA.abbreviation,
        teamAName: selectedA.name,
        teamBAbbreviation: selectedB.abbreviation,
        teamBName: selectedB.name,
      });
      setSavedMatchups([savedMatchup, ...savedMatchups]);
    } catch (error) {
      setSavedMatchupError(error.message || "Could not save this matchup.");
    } finally {
      setIsSavingMatchup(false);
    }
  }

  async function handleUpdateMatchup(id) {
    const title = editedTitle.trim();
    if (!title) {
      setSavedMatchupError("Enter a title for the saved matchup.");
      return;
    }

    setSavedMatchupError("");
    try {
      const updatedMatchup = await updateMatchup(id, { title });
      setSavedMatchups(savedMatchups.map((matchup) =>
        matchup.id === id ? updatedMatchup : matchup,
      ));
      setEditingMatchupId(null);
      setEditedTitle("");
    } catch (error) {
      setSavedMatchupError(error.message || "Could not update this matchup.");
    }
  }

  async function handleDeleteMatchup(id) {
    setSavedMatchupError("");
    try {
      await deleteMatchup(id);
      setSavedMatchups(savedMatchups.filter((matchup) => matchup.id !== id));
    } catch (error) {
      setSavedMatchupError(error.message || "Could not delete this matchup.");
    }
  }

  function handleLoadMatchup(matchup) {
    const savedTeamA = teams.find((team) => team.abbreviation === matchup.teamAAbbreviation);
    const savedTeamB = teams.find((team) => team.abbreviation === matchup.teamBAbbreviation);

    if (!savedTeamA || !savedTeamB) {
      setSavedMatchupError("This saved matchup contains a team that is no longer available.");
      return;
    }

    setSavedMatchupError("");
    setSavedMatchupNotice("Saved teams selected. Choose Compare Teams to load their current data.");
    setSelectedTeamA(savedTeamA.abbreviation);
    setSelectedTeamB(savedTeamB.abbreviation);
    setTeamA(emptyTeamData(savedTeamA));
    setTeamB(emptyTeamData(savedTeamB));
    setPreviousMeeting(null);
    setErrorMessage("");
    document.getElementById("team-selection")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div>
      <header>
        <div className="header-inner">
          <a className="brand" href="#top" aria-label="CourtSide home">
            <img src="/assets/courtside-basketball.svg" alt="" />
            <span>CourtSide</span>
          </a>
        </div>
      </header>

      <main className="page-content" id="top">
        <section className="hero-panel">
          <div>
            <span className="eyebrow"><i /> NBA Matchup Explorer</span>
            <h1>Compare NBA teams</h1>
            <p>Size up two teams before tip-off.</p>
          </div>
          <img className="court-diagram" src="/assets/basketball-court.svg" alt="Basketball court illustration" />
        </section>

        <section className="team-selection" id="team-selection" aria-labelledby="selection-title">
          <h2 id="selection-title">Choose your teams</h2>
          <div className="selection-controls">
            <TeamSelector
              label="Team A"
              team={selectedA}
              selectedAbbreviation={selectedTeamA}
              onChange={(abbreviation) => handleTeamChange("A", abbreviation)}
              disabled={isLoading}
            />
            <TeamSelector
              label="Team B"
              team={selectedB}
              selectedAbbreviation={selectedTeamB}
              onChange={(abbreviation) => handleTeamChange("B", abbreviation)}
              disabled={isLoading}
            />
            <button
              className="button button-primary"
              type="button"
              onClick={handleCompareTeams}
              disabled={!hasDifferentTeams || isLoading}
            >
              {isLoading ? "Loading…" : "Compare Teams"}
            </button>
          </div>
          {!hasDifferentTeams && (
            <p className="data-message error-message" role="status">
              Choose two different teams to compare.
            </p>
          )}
          {savedMatchupNotice && <p className="data-message" role="status">{savedMatchupNotice}</p>}
          {errorMessage && <p className="data-message error-message" role="alert">{errorMessage}</p>}
          {isLoading && <p className="data-message" role="status">Loading team stats and recent results…</p>}
        </section>

        <section className="comparison-section" aria-labelledby="comparison-title">
          <div className="section-heading">
            <h2 id="comparison-title">Head to head</h2>
            <button
              className="button button-secondary"
              type="button"
              onClick={handleSaveMatchup}
              disabled={isSavingMatchup || !hasDifferentTeams}
            >
              {isSavingMatchup ? "Saving…" : "Save Matchup"}
            </button>
          </div>

          <div className="matchup-scoreboard">
            <div className="scoreboard-team">
              <span style={{ color: teamA.color }}>{teamA.abbreviation}</span>
              <strong>{teamA.name}</strong>
            </div>
            <span className="versus">VS</span>
            <div className="scoreboard-team">
              <span style={{ color: teamB.color }}>{teamB.abbreviation}</span>
              <strong>{teamB.name}</strong>
            </div>
          </div>

          <div className="comparison-grid">
            <section className="panel" aria-labelledby="season-title">
              <h3 id="season-title">Season snapshot</h3>
              <p className="panel-subtitle">2026–27 regular season averages and records</p>
              <div className="team-labels">
                <span className="team-abbreviation" style={{ "--team-color": teamA.color }}>{teamA.abbreviation}</span>
                <span className="team-abbreviation" style={{ "--team-color": teamB.color }}>{teamB.abbreviation}</span>
              </div>
              <div className="stat-cards">
                <StatCard team={teamA} />
                <StatCard team={teamB} />
              </div>
              <div className="comparison-table">
                <ComparisonRow left={teamA.pointsScored} label="Points scored / game" right={teamB.pointsScored} />
                <ComparisonRow left={teamA.rebounds} label="Rebounds / game" right={teamB.rebounds} />
              </div>
            </section>

            <div className="history-column">
              <section className="panel" aria-labelledby="recent-title">
                <h3 id="recent-title">Recent form</h3>
                <p className="panel-subtitle">Last 5 completed games · oldest to newest</p>
                <div className="recent-rows">
                  <RecentForm team={teamA} />
                  <RecentForm team={teamB} />
                </div>
              </section>

              <section className="panel" aria-labelledby="previous-title">
                <h3 id="previous-title">Previous meeting</h3>
                <p className="panel-subtitle">{previousMeeting?.label ?? "No completed meeting found this season"}</p>
                {previousMeeting ? (
                  <ComparisonRow left={previousMeeting.left} label="Final" right={previousMeeting.right} />
                ) : (
                  <ComparisonRow left="—" label="Final" right="—" />
                )}
              </section>
            </div>
          </div>
        </section>

        <section className="saved-section" aria-labelledby="saved-title">
          <div className="saved-heading">
            <h2 id="saved-title">Saved Matchups</h2>
            <span className="saved-count">{savedMatchups.length} saved</span>
          </div>
          {savedMatchupError && <p className="data-message error-message" role="alert">{savedMatchupError}</p>}
          {isLoadingSavedMatchups ? (
            <p className="data-message" role="status">Loading saved matchups…</p>
          ) : savedMatchups.length === 0 ? (
            !savedMatchupError && <p className="empty-saved-message">No saved matchups yet. Use “Save Matchup” to add one.</p>
          ) : (
            <div className="saved-matchup-list">
              {savedMatchups.map((matchup) => (
                <article className="saved-matchup-card" key={matchup.id}>
                  <div className="saved-matchup-details">
                    {editingMatchupId === matchup.id ? (
                      <input
                        className="saved-title-input"
                        aria-label="Saved matchup title"
                        value={editedTitle}
                        onChange={(event) => setEditedTitle(event.target.value)}
                      />
                    ) : (
                      <h3>{matchup.title}</h3>
                    )}
                    <p>{matchup.teamAAbbreviation} vs. {matchup.teamBAbbreviation}</p>
                    <span>Saved {new Date(matchup.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="saved-matchup-actions">
                    <button
                      className="text-button"
                      type="button"
                      onClick={() => handleLoadMatchup(matchup)}
                      disabled={isLoading}
                    >
                      Load
                    </button>
                    {editingMatchupId === matchup.id ? (
                      <>
                        <button className="text-button" type="button" onClick={() => handleUpdateMatchup(matchup.id)}>Save title</button>
                        <button className="text-button" type="button" onClick={() => setEditingMatchupId(null)}>Cancel</button>
                      </>
                    ) : (
                      <button
                        className="text-button"
                        type="button"
                        onClick={() => {
                          setEditingMatchupId(matchup.id);
                          setEditedTitle(matchup.title);
                        }}
                      >
                        Rename
                      </button>
                    )}
                    <button className="text-button" type="button" onClick={() => handleDeleteMatchup(matchup.id)}>
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer>
        <div>
          <div>
            <span>CourtSide / NBA matchup explorer</span>
            <span>ESPN data · 2026–27 regular season</span>
          </div>
          <p>CourtSide is for sports information and entertainment only. Statistics and past results are not betting advice and should not be used to guide wagering decisions.</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
