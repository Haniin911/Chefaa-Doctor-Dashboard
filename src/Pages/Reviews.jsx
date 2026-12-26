import React, { useState } from "react";
import { useSelector } from "react-redux";
import { Star, AlertTriangle, X, Trash2, Loader2 } from "lucide-react";
import { useGetReviewsQuery, useGetDoctorProfileQuery } from "../store/api";
import "../PageCss/Tokens.css";
import "../PageCss/Reviews.css";

const API = import.meta.env.VITE_API_URL?.replace("/auth", "") || "https://shefaa-backend.vercel.app/api";

// ─── Stars ─────────────────────────────────────────────────────────────────────
const STAR_POINTS = "12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26";

function StarIcon({ filled, half, size = 18, gradientId = "half-grad", on = true }) {
  return (
    <svg className={`rvw-star${on ? " rvw-star--on" : ""}`} width={size} height={size} viewBox="0 0 24 24">
      {half ? (
        <>
          <defs>
            <linearGradient id={gradientId}>
              <stop offset="50%" stopColor="currentColor" />
              <stop offset="50%" stopColor="transparent" />
            </linearGradient>
          </defs>
          <polygon points={STAR_POINTS} fill={`url(#${gradientId})`} stroke="currentColor" strokeWidth="1.5" />
        </>
      ) : (
        <polygon points={STAR_POINTS} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" />
      )}
    </svg>
  );
}

function StarRating({ value, size = 16 }) {
  return (
    <div className="rvw-stars">
      {[1, 2, 3, 4, 5].map((s) => (
        <StarIcon
          key={s}
          size={size}
          gradientId={`half-grad-${s}-${value}`}
          filled={s <= Math.floor(value)}
          half={s === Math.ceil(value) && value % 1 > 0 && s > Math.floor(value)}
          on={s <= Math.ceil(value)}
        />
      ))}
    </div>
  );
}

// teal / green / blue range so avatars stay on-palette
function avatarBg(name = "") {
  const sum = name.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return `hsl(${160 + (sum % 50)}, 45%, 36%)`;
}

function Avatar({ name, size = 44 }) {
  const initials = name?.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
  return (
    <div className="rvw-avatar" style={{ width: size, height: size, fontSize: size * 0.34, background: avatarBg(name) }}>
      {initials}
    </div>
  );
}

function RatingBar({ star, count, total, active, onClick }) {
  const pct = total ? Math.round((count / total) * 100) : 0;
  return (
    <button
      className={`rvw-bar${active ? " rvw-bar--active" : ""}`}
      onClick={onClick}
      title={active ? "Clear filter" : `Show ${star}-star reviews`}
    >
      <span className="rvw-bar__star">{star}</span>
      <Star size={12} fill="currentColor" strokeWidth={0} className="rvw-bar__icon" />
      <div className="rvw-bar__track"><div className="rvw-bar__fill" style={{ width: `${pct}%` }} /></div>
      <span className="rvw-bar__count">{count}</span>
    </button>
  );
}

function ratingLabel(val) {
  if (val >= 4.5) return "Excellent";
  if (val >= 3.5) return "Very Good";
  if (val >= 2.5) return "Good";
  if (val >= 1.5) return "Fair";
  return "Poor";
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function DoctorReviews() {
  const { token } = useSelector((state) => state.auth);

  // ── Fetch doctor profile first to get doctorId ────────────────────────────
  const { data: doctorProfile, isLoading: profileLoading } = useGetDoctorProfileQuery();
  const doctorId = doctorProfile?._id;

  // ── Fetch reviews only after doctorId is available ────────────────────────
  const {
    data: rawReviews,
    isLoading: reviewsLoading,
    isError,
    error: queryError,
  } = useGetReviewsQuery(doctorId, {
    skip: !doctorId,
  });

  // Combine both loading states so we don't flash an empty UI
  const loading = profileLoading || reviewsLoading;

  // Map the API data
  const reviews = React.useMemo(() => {
    if (!rawReviews) return [];
    return rawReviews.map((r) => ({
      id: r._id,
      rating: r.rating,
      comment: r.comment || "",
      date: r.date || r.createdAt,
      patientName: r.patientId?.userId?.name || "Anonymous",
    }));
  }, [rawReviews]);

  const error = isError ? (queryError?.data?.message || "Failed to load reviews.") : "";

  // ── Local state for delete only ───────────────────────────────────────────
  const [deletedIds, setDeletedIds] = useState(new Set());
  const [deleting, setDeleting] = useState(null);
  const [deleteErr, setDeleteErr] = useState("");

  const activeReviews = React.useMemo(
    () => reviews.filter((r) => !deletedIds.has(r.id)),
    [reviews, deletedIds]
  );

  // ── Summary ───────────────────────────────────────────────────────────────
  const summary = React.useMemo(() => {
    if (!activeReviews.length) return null;
    const total = activeReviews.length;
    const avg = activeReviews.reduce((s, r) => s + r.rating, 0) / total;
    const dist = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: activeReviews.filter((r) => r.rating === star).length,
    }));
    return { average: avg, total, distribution: dist };
  }, [activeReviews]);

  // ── Sort / filter ─────────────────────────────────────────────────────────
  const [sort, setSort] = useState("newest");
  const [filter, setFilter] = useState(0);

  const sorted = React.useMemo(() => {
    let list = filter ? activeReviews.filter((r) => r.rating === filter) : [...activeReviews];
    if (sort === "newest") list.sort((a, b) => new Date(b.date) - new Date(a.date));
    if (sort === "oldest") list.sort((a, b) => new Date(a.date) - new Date(b.date));
    if (sort === "highest") list.sort((a, b) => b.rating - a.rating);
    if (sort === "lowest") list.sort((a, b) => a.rating - b.rating);
    return list;
  }, [activeReviews, sort, filter]);

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!window.confirm("Remove this review permanently?")) return;
    setDeleting(id);
    setDeleteErr("");
    try {
      const res = await fetch(`${API}/reviews/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d?.message || `Error ${res.status}`);
      }
      setDeletedIds((prev) => new Set([...prev, id]));
    } catch (err) {
      setDeleteErr(err.message || "Delete failed.");
    } finally {
      setDeleting(null);
    }
  };

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="rvw-page">
        <div className="rvw-loading"><Loader2 className="rvw-spin" size={22} /> Loading reviews…</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rvw-page">
        <div className="rvw-notice"><AlertTriangle size={18} /> {error}</div>
      </div>
    );
  }

  // ── Main render ───────────────────────────────────────────────────────────
  return (
    <div className="rvw-page">

      {/* Header */}
      <div className="rvw-header">
        <div>
          <h1 className="rvw-title">Patient Reviews</h1>
          <p className="rvw-subtitle">Honest feedback from your patients</p>
        </div>

        {summary && (
          <div className="rvw-score">
            <span className="rvw-score__num">{summary.average.toFixed(1)}</span>
            <StarRating value={summary.average} size={16} />
            <span className="rvw-score__label">
              {ratingLabel(summary.average)} · {summary.total} review{summary.total !== 1 ? "s" : ""}
            </span>
          </div>
        )}
      </div>

      {deleteErr && <div className="rvw-notice"><AlertTriangle size={18} /> {deleteErr}</div>}

      <div className="rvw-layout">

        {/* Left: breakdown */}
        <div className="rvw-left">
          {summary && (
            <div className="rvw-panel">
              <p className="rvw-caption">Rating Breakdown</p>
              {summary.distribution.map((d) => (
                <RatingBar
                  key={d.star} star={d.star} count={d.count} total={summary.total}
                  active={filter === d.star}
                  onClick={() => setFilter((f) => (f === d.star ? 0 : d.star))}
                />
              ))}
              {filter > 0 && (
                <button className="rvw-clear" onClick={() => setFilter(0)}>
                  <X size={14} /> Clear filter
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: list */}
        <div className="rvw-right">
          <div className="rvw-toolbar">
            <span className="rvw-count">
              {filter
                ? <>{sorted.length} <span className="rvw-count__of">of {activeReviews.length}</span></>
                : activeReviews.length
              } review{activeReviews.length !== 1 ? "s" : ""}
              {filter > 0 && (
                <span className="rvw-filterbadge"><Star size={11} fill="currentColor" strokeWidth={0} /> {filter}</span>
              )}
            </span>
            <select className="rvw-select" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="highest">Highest rated</option>
              <option value="lowest">Lowest rated</option>
            </select>
          </div>

          {sorted.length === 0 ? (
            <div className="rvw-empty">
              <span className="rvw-empty__ring"><Star size={26} strokeWidth={1.6} /></span>
              <p>{filter ? `No ${filter}-star reviews yet.` : "No reviews yet."}</p>
            </div>
          ) : (
            <div className="rvw-list">
              {sorted.map((r, i) => (
                <div key={r.id} className="rvw-card" style={{ "--i": i }}>
                  <div className="rvw-card__top">
                    <Avatar name={r.patientName} />
                    <div className="rvw-card__who">
                      <span className="rvw-card__name">{r.patientName}</span>
                      <span className="rvw-card__date">
                        {new Date(r.date).toLocaleDateString("en-GB", {
                          day: "numeric", month: "short", year: "numeric",
                        })}
                      </span>
                    </div>
                    <StarRating value={r.rating} size={15} />
                  </div>

                  {r.comment && <p className="rvw-card__comment">{r.comment}</p>}

                  <div className="rvw-card__foot">
                    <button className="rvw-remove" onClick={() => handleDelete(r.id)} disabled={deleting === r.id}>
                      {deleting === r.id
                        ? <><Loader2 className="rvw-spin" size={14} /> Removing…</>
                        : <><Trash2 size={14} /> Remove</>}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}