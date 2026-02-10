import { useState, useEffect, useRef, useCallback } from "react";

const MAX_TASKS = 3;
const SK_TODAY = "monotask-today";
const SK_STATS = "monotask-stats";

function getToday() {
  return new Date().toISOString().slice(0, 10);
}

function getYesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

function getDaysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function storageGet(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function storageSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error("Storage error:", e);
  }
}

const QUOTES = [
  "少なくやり、多くを成せ。",
  "制約は創造の母。",
  "本質だけを残せ。",
  "集中とは、断る力だ。",
  "3つで十分。それ以上は雑音。",
  "完了は完璧に勝る。",
  "今日の3つが、未来を変える。",
  "選ぶことは、捨てること。",
];

const STREAK_MESSAGES = [
  { min: 0, msg: "今日から始めよう" },
  { min: 1, msg: "いいスタート！" },
  { min: 3, msg: "習慣が芽生え始めた" },
  { min: 7, msg: "1週間達成！素晴らしい" },
  { min: 14, msg: "2週間の集中力" },
  { min: 21, msg: "習慣が定着してきた" },
  { min: 30, msg: "1ヶ月の鉄人" },
  { min: 60, msg: "止められない" },
  { min: 100, msg: "伝説の域" },
];

function getStreakMessage(streak) {
  let msg = STREAK_MESSAGES[0].msg;
  for (const s of STREAK_MESSAGES) {
    if (streak >= s.min) msg = s.msg;
  }
  return msg;
}

export default function MonoTask() {
  const [tasks, setTasks] = useState([]);
  const [input, setInput] = useState("");
  const [date, setDate] = useState(getToday());
  const [showComplete, setShowComplete] = useState(false);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [totalCompleted, setTotalCompleted] = useState(0);
  const [completedDays, setCompletedDays] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [quote] = useState(() => QUOTES[Math.floor(Math.random() * QUOTES.length)]);
  const [animatingId, setAnimatingId] = useState(null);
  const inputRef = useRef(null);

  const completedCount = tasks.filter((t) => t.done).length;
  const allDone = tasks.length === MAX_TASKS && completedCount === MAX_TASKS;
  const canAdd = tasks.length < MAX_TASKS && !allDone;

  // Load data on mount
  useEffect(() => {
    const today = getToday();
    const todayData = storageGet(SK_TODAY);
    let stats = storageGet(SK_STATS) || {
      streak: 0, bestStreak: 0, totalCompleted: 0, completedDays: [], lastCompletedDate: null,
    };

    if (todayData && todayData.date === today) {
      setTasks(todayData.tasks || []);
      const allTasksDone =
        (todayData.tasks || []).length === MAX_TASKS &&
        (todayData.tasks || []).every((t) => t.done);
      if (allTasksDone) setShowComplete(true);
    } else {
      // Day changed — check streak
      if (stats.lastCompletedDate !== getYesterday() && stats.lastCompletedDate !== today) {
        stats.streak = 0;
        storageSet(SK_STATS, stats);
      }
      setTasks([]);
      storageSet(SK_TODAY, { date: today, tasks: [] });
    }

    setStreak(stats.streak || 0);
    setBestStreak(stats.bestStreak || 0);
    setTotalCompleted(stats.totalCompleted || 0);
    setCompletedDays(stats.completedDays || []);
    setDate(today);
  }, []);

  const saveTasks = useCallback((newTasks) => {
    storageSet(SK_TODAY, { date: getToday(), tasks: newTasks });
  }, []);

  const saveStats = useCallback((newStreak, newBest, newTotal, newDays, lastDate) => {
    storageSet(SK_STATS, {
      streak: newStreak, bestStreak: newBest, totalCompleted: newTotal,
      completedDays: newDays.slice(-90), lastCompletedDate: lastDate,
    });
  }, []);

  // Check if all done
  useEffect(() => {
    if (allDone && !showComplete) {
      const today = getToday();
      const alreadyCounted = completedDays.includes(today);

      if (!alreadyCounted) {
        const newStreak = streak + 1;
        const newBest = Math.max(bestStreak, newStreak);
        const newTotal = totalCompleted + MAX_TASKS;
        const newDays = [...completedDays, today];

        setStreak(newStreak);
        setBestStreak(newBest);
        setTotalCompleted(newTotal);
        setCompletedDays(newDays);
        saveStats(newStreak, newBest, newTotal, newDays, today);
      }

      setTimeout(() => setShowComplete(true), 400);
    }
  }, [allDone]);

  function addTask() {
    if (!input.trim() || !canAdd) return;
    const newTask = { id: Date.now(), text: input.trim(), done: false, createdAt: Date.now() };
    const newTasks = [...tasks, newTask];
    setTasks(newTasks);
    saveTasks(newTasks);
    setInput("");
    inputRef.current?.focus();
  }

  function toggleTask(id) {
    setAnimatingId(id);
    setTimeout(() => {
      const newTasks = tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
      setTasks(newTasks);
      saveTasks(newTasks);
      setAnimatingId(null);
    }, 300);
  }

  function deleteTask(id) {
    setAnimatingId(id);
    setTimeout(() => {
      const newTasks = tasks.filter((t) => t.id !== id);
      setTasks(newTasks);
      saveTasks(newTasks);
      setAnimatingId(null);
    }, 250);
  }

  function resetDay() {
    setTasks([]);
    setShowComplete(false);
    saveTasks([]);
  }

  const formatDate = (dateStr) => {
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString("ja-JP", { month: "short", day: "numeric", weekday: "short" });
  };

  const formatShortDate = (dateStr) => {
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString("ja-JP", { month: "numeric", day: "numeric" });
  };

  // Heatmap for last 28 days
  const heatmapDays = [];
  for (let i = 27; i >= 0; i--) {
    const d = getDaysAgo(i);
    heatmapDays.push({ date: d, completed: completedDays.includes(d), isToday: d === getToday() });
  }

  return (
    <>
      <div style={styles.wrapper}>
        <div style={styles.grain} />
        <div style={styles.container}>

          {/* Header */}
          <header style={styles.header}>
            <div style={styles.headerTop}>
              <div style={styles.logoRow}>
                <div style={styles.logoMark}>
                  <div style={styles.logoDot1} />
                  <div style={styles.logoDot2} />
                  <div style={styles.logoDot3} />
                </div>
                <h1 style={styles.logo}>MonoTask</h1>
              </div>
              <button style={styles.historyBtn} onClick={() => setShowHistory(!showHistory)}>
                {showHistory ? "✕ 閉じる" : "📊 記録"}
              </button>
            </div>
            <p style={styles.date}>{formatDate(date)}</p>
          </header>

          {/* Stats Bar */}
          <div style={styles.statsBar}>
            <div style={styles.statItem}>
              <span style={styles.statValue}>{streak}</span>
              <span style={styles.statLabel}>連続日数</span>
            </div>
            <div style={styles.statDivider} />
            <div style={styles.statItem}>
              <span style={styles.statValue}>{bestStreak}</span>
              <span style={styles.statLabel}>最高記録</span>
            </div>
            <div style={styles.statDivider} />
            <div style={styles.statItem}>
              <span style={styles.statValue}>{totalCompleted}</span>
              <span style={styles.statLabel}>総完了数</span>
            </div>
          </div>

          {/* Streak banner */}
          {streak > 0 && (
            <div style={styles.streakBanner}>
              <span style={{ fontSize: 18 }}>🔥</span>
              <span style={styles.streakText}>{streak}日連続 — {getStreakMessage(streak)}</span>
            </div>
          )}

          {/* History Panel */}
          {showHistory && (
            <div style={styles.historyPanel}>
              <h3 style={styles.historyTitle}>過去28日間の記録</h3>
              <div style={styles.heatmap}>
                {heatmapDays.map((day) => (
                  <div key={day.date} style={{
                    ...styles.heatmapCell,
                    background: day.completed ? "#1a1a1a" : day.isToday ? "#e8e7e3" : "#f2f1ed",
                    border: day.isToday ? "2px solid #1a1a1a" : "2px solid transparent",
                  }} title={`${day.date} ${day.completed ? "✓" : ""}`} />
                ))}
              </div>
              <div style={styles.heatmapLegend}>
                <div style={styles.legendItem}>
                  <div style={{ ...styles.legendDot, background: "#1a1a1a" }} />
                  <span style={styles.legendText}>完了</span>
                </div>
                <div style={styles.legendItem}>
                  <div style={{ ...styles.legendDot, background: "#f2f1ed" }} />
                  <span style={styles.legendText}>未完了</span>
                </div>
                <div style={styles.legendItem}>
                  <div style={{ ...styles.legendDot, background: "#e8e7e3", border: "2px solid #1a1a1a" }} />
                  <span style={styles.legendText}>今日</span>
                </div>
              </div>
              {completedDays.length > 0 && (
                <div style={styles.recentDays}>
                  <p style={styles.recentTitle}>最近の達成日</p>
                  <div style={styles.recentList}>
                    {completedDays.slice(-7).reverse().map((d) => (
                      <span key={d} style={styles.recentBadge}>{formatShortDate(d)}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Quote */}
          {!showHistory && (
            <div style={styles.quoteBox}>
              <p style={styles.quote}>"{quote}"</p>
            </div>
          )}

          {/* Progress */}
          <div style={styles.progressSection}>
            <div style={styles.progressBar}>
              <div style={{ ...styles.progressFill, width: tasks.length === 0 ? "0%" : `${(completedCount / MAX_TASKS) * 100}%` }} />
            </div>
            <div style={styles.progressLabel}>
              <span style={styles.progressText}>{completedCount}/{MAX_TASKS} 完了</span>
              <span style={styles.slotsLeft}>{canAdd ? `残り${MAX_TASKS - tasks.length}枠` : allDone ? "全完了 ✓" : "枠なし"}</span>
            </div>
          </div>

          {/* Task Input */}
          {canAdd && (
            <div style={styles.inputSection}>
              <div style={styles.inputRow}>
                <input ref={inputRef} style={styles.input} type="text"
                  placeholder={`タスク${tasks.length + 1}を入力...`}
                  value={input} onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addTask()} maxLength={60}
                />
                <button style={{ ...styles.addBtn, opacity: input.trim() ? 1 : 0.3, cursor: input.trim() ? "pointer" : "default" }}
                  onClick={addTask} disabled={!input.trim()}>
                  追加
                </button>
              </div>
              <p style={styles.inputHint}>今日やるべき、本当に大事なことだけを。</p>
            </div>
          )}

          {/* Empty State */}
          {tasks.length === 0 && !showComplete && (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                  <rect x="8" y="12" width="32" height="4" rx="2" fill="#2a2a2a" opacity="0.15" />
                  <rect x="8" y="22" width="24" height="4" rx="2" fill="#2a2a2a" opacity="0.1" />
                  <rect x="8" y="32" width="28" height="4" rx="2" fill="#2a2a2a" opacity="0.07" />
                </svg>
              </div>
              <p style={styles.emptyText}>今日の3つを決めよう</p>
              <p style={styles.emptySubtext}>3つだけ。それがルール。</p>
            </div>
          )}

          {/* Task List */}
          <div style={styles.taskList}>
            {tasks.map((task, i) => (
              <div key={task.id} style={{
                ...styles.taskCard, ...(task.done ? styles.taskDone : {}),
                ...(animatingId === task.id ? styles.taskAnimating : {}),
              }}>
                <button style={{ ...styles.checkbox, ...(task.done ? styles.checkboxDone : {}) }}
                  onClick={() => toggleTask(task.id)} aria-label={task.done ? "未完了にする" : "完了にする"}>
                  {task.done && (
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M3 7.5L5.5 10L11 4" stroke="#fafaf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
                <span style={{ ...styles.taskText, ...(task.done ? styles.taskTextDone : {}) }}>{task.text}</span>
                {!task.done && (
                  <button style={styles.deleteBtn} onClick={() => deleteTask(task.id)} aria-label="削除">×</button>
                )}
                <span style={styles.taskNumber}>{String(i + 1).padStart(2, "0")}</span>
              </div>
            ))}
          </div>

          {/* All Complete Celebration */}
          {showComplete && (
            <div style={styles.celebration}>
              <div style={styles.celebInner}>
                <div style={styles.celebIcon}>✦</div>
                <h2 style={styles.celebTitle}>全タスク完了</h2>
                <p style={styles.celebText}>
                  今日やるべきことを、すべてやり切った。
                  {streak > 1 ? `\n${streak}日連続達成中！` : ""}
                </p>
                {streak >= bestStreak && streak > 1 && (
                  <p style={styles.celebRecord}>🏆 自己ベスト更新！</p>
                )}
                <button style={styles.resetBtn} onClick={resetDay}>新しいタスクを始める</button>
              </div>
            </div>
          )}

          <footer style={styles.footer}>
            <p style={styles.footerText}>3つの制約が、集中を生む。</p>
          </footer>
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@400;500;700;900&family=Noto+Serif+JP:wght@400;600&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html, body { overscroll-behavior: none; -webkit-tap-highlight-color: transparent; }
        body { background: #fafaf8; }
        input:focus { border-color: #1a1a1a !important; box-shadow: 0 0 0 3px rgba(26,26,26,0.08) !important; }
        button:active { transform: scale(0.96); }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideIn { from { opacity: 0; transform: translateX(-8px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.15); } }
        @keyframes celebReveal { from { opacity: 0; transform: scale(0.95) translateY(10px); } to { opacity: 1; transform: scale(1) translateY(0); } }
        @keyframes panelSlide { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </>
  );
}

const styles = {
  wrapper: { minHeight: "100vh", minHeight: "100dvh", background: "#fafaf8", position: "relative", fontFamily: "'Zen Kaku Gothic New', sans-serif", overflow: "hidden" },
  grain: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, opacity: 0.03, backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`, pointerEvents: "none", zIndex: 0 },
  container: { maxWidth: 480, margin: "0 auto", padding: "max(env(safe-area-inset-top, 20px), 40px) 24px calc(env(safe-area-inset-bottom, 20px) + 40px)", position: "relative", zIndex: 1 },

  header: { marginBottom: 24, animation: "fadeIn 0.6s ease-out" },
  headerTop: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  logoRow: { display: "flex", alignItems: "center", gap: 12 },
  logoMark: { display: "flex", gap: 4, alignItems: "center" },
  logoDot1: { width: 8, height: 8, borderRadius: "50%", background: "#1a1a1a" },
  logoDot2: { width: 8, height: 8, borderRadius: "50%", background: "#1a1a1a", opacity: 0.4 },
  logoDot3: { width: 8, height: 8, borderRadius: "50%", background: "#1a1a1a", opacity: 0.15 },
  logo: { fontSize: 28, fontWeight: 900, color: "#1a1a1a", letterSpacing: "-0.5px", lineHeight: 1 },
  historyBtn: { padding: "8px 14px", fontSize: 12, fontWeight: 600, background: "#f2f1ed", color: "#555", border: "none", borderRadius: 8, cursor: "pointer", fontFamily: "'Zen Kaku Gothic New', sans-serif", transition: "background 0.2s" },
  date: { fontSize: 13, color: "#999", fontWeight: 400, letterSpacing: "0.5px", marginLeft: 32 },

  statsBar: { display: "flex", alignItems: "center", justifyContent: "center", gap: 0, padding: "16px 20px", background: "#f2f1ed", borderRadius: 14, marginBottom: 16, animation: "fadeInUp 0.6s ease-out 0.1s both" },
  statItem: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 },
  statValue: { fontSize: 24, fontWeight: 900, color: "#1a1a1a", lineHeight: 1 },
  statLabel: { fontSize: 10, fontWeight: 500, color: "#999", letterSpacing: "0.5px" },
  statDivider: { width: 1, height: 32, background: "#ddd", margin: "0 8px" },

  streakBanner: { display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", background: "#1a1a1a", borderRadius: 10, marginBottom: 16, animation: "fadeInUp 0.5s ease-out 0.15s both" },
  streakText: { fontSize: 13, fontWeight: 600, color: "#fafaf8", letterSpacing: "0.3px" },

  historyPanel: { padding: "20px", background: "#fff", borderRadius: 16, border: "1.5px solid #eee", marginBottom: 20, animation: "panelSlide 0.3s ease-out both", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" },
  historyTitle: { fontSize: 14, fontWeight: 700, color: "#1a1a1a", marginBottom: 16 },
  heatmap: { display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 5, marginBottom: 12 },
  heatmapCell: { width: "100%", aspectRatio: "1", borderRadius: 6, transition: "all 0.2s" },
  heatmapLegend: { display: "flex", gap: 16, justifyContent: "center", marginBottom: 16 },
  legendItem: { display: "flex", alignItems: "center", gap: 4 },
  legendDot: { width: 12, height: 12, borderRadius: 4 },
  legendText: { fontSize: 10, color: "#999" },
  recentDays: { borderTop: "1px solid #f2f1ed", paddingTop: 12 },
  recentTitle: { fontSize: 11, fontWeight: 600, color: "#999", marginBottom: 8, letterSpacing: "0.5px" },
  recentList: { display: "flex", flexWrap: "wrap", gap: 6 },
  recentBadge: { padding: "4px 10px", fontSize: 11, fontWeight: 600, background: "#1a1a1a", color: "#fafaf8", borderRadius: 6 },

  quoteBox: { marginBottom: 20, padding: "16px 20px", background: "#f2f1ed", borderRadius: 12, borderLeft: "3px solid #1a1a1a", animation: "fadeInUp 0.6s ease-out 0.2s both" },
  quote: { fontSize: 13, color: "#555", fontFamily: "'Noto Serif JP', serif", fontWeight: 400, lineHeight: 1.7, fontStyle: "italic" },

  progressSection: { marginBottom: 28, animation: "fadeInUp 0.6s ease-out 0.25s both" },
  progressBar: { height: 6, background: "#e8e7e3", borderRadius: 3, overflow: "hidden", marginBottom: 8 },
  progressFill: { height: "100%", background: "linear-gradient(90deg, #1a1a1a, #444)", borderRadius: 3, transition: "width 0.5s cubic-bezier(0.4, 0, 0.2, 1)" },
  progressLabel: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  progressText: { fontSize: 12, fontWeight: 700, color: "#1a1a1a", letterSpacing: "0.5px" },
  slotsLeft: { fontSize: 11, color: "#aaa", fontWeight: 500 },

  inputSection: { marginBottom: 24, animation: "fadeInUp 0.6s ease-out 0.3s both" },
  inputRow: { display: "flex", gap: 8 },
  input: { flex: 1, padding: "14px 16px", fontSize: 16, border: "2px solid #e8e7e3", borderRadius: 12, background: "#fff", outline: "none", fontFamily: "'Zen Kaku Gothic New', sans-serif", color: "#1a1a1a", transition: "border-color 0.2s, box-shadow 0.2s", WebkitAppearance: "none" },
  addBtn: { padding: "14px 20px", fontSize: 14, fontWeight: 700, background: "#1a1a1a", color: "#fafaf8", border: "none", borderRadius: 12, fontFamily: "'Zen Kaku Gothic New', sans-serif", letterSpacing: "0.5px", transition: "transform 0.15s, opacity 0.2s", whiteSpace: "nowrap" },
  inputHint: { fontSize: 11, color: "#bbb", marginTop: 8, marginLeft: 4 },

  emptyState: { textAlign: "center", padding: "48px 20px", animation: "fadeIn 0.8s ease-out 0.4s both" },
  emptyIcon: { marginBottom: 16, opacity: 0.6 },
  emptyText: { fontSize: 16, fontWeight: 700, color: "#1a1a1a", marginBottom: 6 },
  emptySubtext: { fontSize: 13, color: "#aaa", fontWeight: 400 },

  taskList: { display: "flex", flexDirection: "column", gap: 10 },
  taskCard: { display: "flex", alignItems: "center", gap: 12, padding: "16px 18px", background: "#fff", borderRadius: 14, border: "1.5px solid #eee", position: "relative", transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)", animation: "slideIn 0.35s ease-out both", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" },
  taskDone: { background: "#f7f7f5", borderColor: "#e8e7e3", opacity: 0.7 },
  taskAnimating: { transform: "scale(0.97)", opacity: 0.7 },
  checkbox: { width: 24, height: 24, borderRadius: 7, border: "2px solid #ccc", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s", flexShrink: 0, padding: 0 },
  checkboxDone: { background: "#1a1a1a", borderColor: "#1a1a1a" },
  taskText: { flex: 1, fontSize: 15, color: "#1a1a1a", fontWeight: 500, lineHeight: 1.4 },
  taskTextDone: { textDecoration: "line-through", color: "#aaa" },
  deleteBtn: { width: 28, height: 28, borderRadius: "50%", border: "none", background: "transparent", color: "#ccc", fontSize: 18, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "color 0.2s, background 0.2s", flexShrink: 0, fontFamily: "sans-serif", padding: 0 },
  taskNumber: { position: "absolute", top: 6, right: 12, fontSize: 10, fontWeight: 700, color: "#ddd", letterSpacing: "1px" },

  celebration: { marginTop: 32, animation: "celebReveal 0.5s ease-out both" },
  celebInner: { textAlign: "center", padding: "40px 24px", background: "#1a1a1a", borderRadius: 20, color: "#fafaf8" },
  celebIcon: { fontSize: 36, marginBottom: 16, animation: "pulse 2s ease-in-out infinite", color: "#ffd700" },
  celebTitle: { fontSize: 22, fontWeight: 900, marginBottom: 8, letterSpacing: "-0.3px" },
  celebText: { fontSize: 13, color: "#999", fontFamily: "'Noto Serif JP', serif", marginBottom: 16, lineHeight: 1.6, whiteSpace: "pre-line" },
  celebRecord: { fontSize: 14, fontWeight: 700, color: "#ffd700", marginBottom: 20 },
  resetBtn: { padding: "12px 28px", fontSize: 13, fontWeight: 700, background: "#fafaf8", color: "#1a1a1a", border: "none", borderRadius: 10, cursor: "pointer", fontFamily: "'Zen Kaku Gothic New', sans-serif", letterSpacing: "0.5px", transition: "transform 0.15s" },

  footer: { marginTop: 48, textAlign: "center", animation: "fadeIn 0.6s ease-out 0.5s both" },
  footerText: { fontSize: 11, color: "#ccc", letterSpacing: "1px", fontWeight: 500 },
};
