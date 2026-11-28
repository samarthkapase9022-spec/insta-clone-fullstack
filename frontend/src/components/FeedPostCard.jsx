import React, { useState } from "react";
import { API_URL, formatTimeAgo } from "../utils/helpers";
import { Icons } from "./Icons";
import Avatar from "./Avatar";

export default function FeedPostCard({
  post,
  currentUser,
  meObj,
  allUsers,
  authHeaders,
  onOpenProfile,
  onRefreshFeed,
  onRefreshMe,
}) {
  const [commentText, setCommentText] = useState("");
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const [showLikesModal, setShowLikesModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareSearch, setShareSearch] = useState("");
  const [sharedSentTo, setSharedSentTo] = useState([]);

  // Carousel & Three-dots Menu States
  const [mediaIdx, setMediaIdx] = useState(0);
  const [showMenu, setShowMenu] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption || "");
  const [editLocation, setEditLocation] = useState(post.location || "");

  const isLiked = post.likes?.includes(currentUser);
  const isSaved = meObj?.saved_posts?.includes(post._id);
  const isMyPost = post.username?.trim().toLowerCase() === currentUser?.trim().toLowerCase();
  const postAuthorObj = allUsers?.find((u) => u.username === post.username);

  const handleToggleLike = async () => {
    await fetch(`${API_URL}/posts/${post._id}/like`, {
      method: "POST",
      headers: authHeaders,
    });
    onRefreshFeed();
  };

  const handleDoubleTap = () => {
    setShowHeartBurst(true);
    setTimeout(() => setShowHeartBurst(false), 750);
    if (!isLiked) handleToggleLike();
  };

  const handleToggleSave = async () => {
    await fetch(`${API_URL}/posts/${post._id}/save`, {
      method: "POST",
      headers: authHeaders,
    });
    onRefreshMe();
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    await fetch(`${API_URL}/posts/${post._id}/comment`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({ text: commentText }),
    });
    setCommentText("");
    onRefreshFeed();
  };

  const handleVotePoll = async (optionIndex) => {
    await fetch(`${API_URL}/posts/${post._id}/vote/${optionIndex}`, {
      method: "POST",
      headers: authHeaders,
    });
    onRefreshFeed();
  };

  const handleEditPostSubmit = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/posts/${post._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({ caption: editCaption, location: editLocation }),
    });
    if (res.ok) {
      setShowEditModal(false);
      onRefreshFeed();
    } else {
      const err = await res.json();
      alert(err.detail || "Failed to update post");
    }
  };

  const handleDeletePost = async () => {
    setShowMenu(false);
    if (!window.confirm("Delete this post?")) return;
    await fetch(`${API_URL}/posts/${post._id}`, {
      method: "DELETE",
      headers: authHeaders,
    });
    onRefreshFeed();
  };

  const handleNotInterested = async () => {
    setShowMenu(false);
    await fetch(`${API_URL}/posts/${post._id}/not-interested`, {
      method: "POST",
      headers: authHeaders,
    });
    onRefreshFeed();
  };

  const handleReportPost = async () => {
    setShowMenu(false);
    const reason = window.prompt("Why are you reporting this post? (e.g. Spam, Inappropriate)");
    if (!reason) return;
    const res = await fetch(`${API_URL}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({ target_type: "post", target_id: post._id, reason }),
    });
    if (res.ok) alert("Thank you. Report submitted.");
  };

  const handleSendPostInDM = async (targetUsername) => {
    const res = await fetch(`${API_URL}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({
        receiver: targetUsername,
        text: `Shared a post by @${post.username}`,
        shared_post: {
          _id: post._id,
          username: post.username,
          media_url: post.media_url,
          media_type: post.media_type,
          caption: post.caption || "",
        },
      }),
    });
    if (res.ok) {
      setSharedSentTo((prev) => [...prev, targetUsername]);
    } else {
      const err = await res.json();
      alert(err.detail || "Could not share post");
    }
  };

  const shareableUsers = (allUsers || []).filter(
    (u) =>
      u.username !== currentUser &&
      (u.followers?.includes(currentUser) || u.following?.includes(currentUser)) &&
      u.username.toLowerCase().includes(shareSearch.toLowerCase())
  );

  const mediaList =
    post.media && post.media.length > 0
      ? post.media
      : [{ url: post.media_url, type: post.media_type }];
  const currentMedia = mediaList[mediaIdx] || mediaList[0];

  return (
    <article className="ig-post-card">
      {/* Post Header */}
      <div className="ig-post-header">
        <div
          style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}
          onClick={() => onOpenProfile(post.username)}
        >
          <Avatar
            user={postAuthorObj}
            username={post.username}
            src={post.user_pic}
            size={34}
          />
          <div>
            <div style={{ fontWeight: "600", fontSize: "14px", display: "flex", alignItems: "center" }}>
              <span>{post.username}</span>
              <span className="ig-verified-badge">✓</span>
              <span style={{ fontWeight: "400", fontSize: "12px", color: "var(--text-muted)", marginLeft: "5px" }}>
                • {formatTimeAgo(post.created_at)}
              </span>
            </div>
            {post.location && (
              <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>{post.location}</div>
            )}
            {post.music_title && (
              <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>🎵 {post.music_title}</div>
            )}
          </div>
        </div>

        {/* THREE-DOTS MENU */}
        <div style={{ position: "relative" }}>
          <button
            className="ig-svg-btn"
            onClick={() => setShowMenu((prev) => !prev)}
            title="More options"
            style={{ fontWeight: "700", letterSpacing: "1px", fontSize: "15px" }}
          >
            •••
          </button>

          {showMenu && (
            <div
              style={{
                position: "absolute",
                right: 0,
                top: "32px",
                background: "var(--bg-card)",
                border: "1px solid var(--border-line)",
                borderRadius: "12px",
                boxShadow: "0 6px 20px rgba(0,0,0,0.22)",
                zIndex: 50,
                minWidth: "155px",
                overflow: "hidden",
              }}
            >
              {isMyPost ? (
                <>
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      setEditCaption(post.caption || "");
                      setEditLocation(post.location || "");
                      setShowEditModal(true);
                    }}
                    style={{
                      width: "100%",
                      padding: "11px 14px",
                      background: "none",
                      border: "none",
                      borderBottom: "1px solid var(--border-line)",
                      color: "var(--text-main)",
                      textAlign: "left",
                      fontSize: "13.5px",
                      fontWeight: "600",
                      cursor: "pointer",
                    }}
                  >
                    ✏️ Edit Post
                  </button>
                  <button
                    onClick={handleDeletePost}
                    style={{
                      width: "100%",
                      padding: "11px 14px",
                      background: "none",
                      border: "none",
                      color: "#ff3040",
                      textAlign: "left",
                      fontSize: "13.5px",
                      fontWeight: "600",
                      cursor: "pointer",
                    }}
                  >
                    🗑️ Delete Post
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={handleNotInterested}
                    style={{
                      width: "100%",
                      padding: "11px 14px",
                      background: "none",
                      border: "none",
                      borderBottom: "1px solid var(--border-line)",
                      color: "var(--text-main)",
                      textAlign: "left",
                      fontSize: "13.5px",
                      cursor: "pointer",
                    }}
                  >
                    🙈 Not Interested
                  </button>
                  <button
                    onClick={handleReportPost}
                    style={{
                      width: "100%",
                      padding: "11px 14px",
                      background: "none",
                      border: "none",
                      color: "#ff3040",
                      textAlign: "left",
                      fontSize: "13.5px",
                      fontWeight: "600",
                      cursor: "pointer",
                    }}
                  >
                    🚩 Report
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Post Media (Carousel + Double-Tap to Like) */}
      <div className="ig-post-media-wrap" onDoubleClick={handleDoubleTap}>
        {currentMedia?.type === "video" ? (
          <video src={currentMedia.url} controls playsInline className="ig-post-media" />
        ) : (
          <img src={currentMedia?.url} alt="Post" className="ig-post-media" />
        )}

        {mediaList.length > 1 && (
          <>
            {mediaIdx > 0 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setMediaIdx(mediaIdx - 1);
                }}
                style={{
                  position: "absolute",
                  left: "10px",
                  background: "rgba(0,0,0,0.6)",
                  color: "#fff",
                  border: "none",
                  borderRadius: "50%",
                  width: "28px",
                  height: "28px",
                  cursor: "pointer",
                  fontWeight: "700",
                }}
              >
                ‹
              </button>
            )}
            {mediaIdx < mediaList.length - 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setMediaIdx(mediaIdx + 1);
                }}
                style={{
                  position: "absolute",
                  right: "10px",
                  background: "rgba(0,0,0,0.6)",
                  color: "#fff",
                  border: "none",
                  borderRadius: "50%",
                  width: "28px",
                  height: "28px",
                  cursor: "pointer",
                  fontWeight: "700",
                }}
              >
                ›
              </button>
            )}
            <div style={{ position: "absolute", bottom: "10px", display: "flex", gap: "5px" }}>
              {mediaList.map((_, idx) => (
                <span
                  key={idx}
                  style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    background: idx === mediaIdx ? "#0095f6" : "rgba(255,255,255,0.6)",
                  }}
                />
              ))}
            </div>
          </>
        )}

        {showHeartBurst && <div className="heart-burst-overlay">❤️</div>}
      </div>

      {/* Action Buttons Row */}
      <div className="ig-post-actions">
        <div className="ig-post-actions-left">
          <button className="ig-svg-btn" onClick={handleToggleLike} title="Like">
            <Icons.Heart filled={isLiked} />
          </button>
          <button
            className="ig-svg-btn"
            onClick={() => document.getElementById(`cmt-${post._id}`)?.focus()}
            title="Comment"
          >
            <Icons.Comment />
          </button>
          <button
            className="ig-svg-btn"
            onClick={() => {
              setSharedSentTo([]);
              setShowShareModal(true);
            }}
            title="Share in DM"
          >
            <Icons.Share />
          </button>
        </div>
        <button className="ig-svg-btn" onClick={handleToggleSave} title="Save">
          <Icons.Bookmark filled={isSaved} />
        </button>
      </div>

      {/* Likes Count */}
      <div style={{ padding: "0 14px" }}>
        <span
          style={{ fontWeight: "700", fontSize: "14px", cursor: "pointer" }}
          onClick={() => post.likes?.length > 0 && setShowLikesModal(true)}
        >
          {post.likes?.length || 0} likes
        </span>
      </div>

      {/* Caption */}
      {post.caption && (
        <div style={{ padding: "4px 14px", fontSize: "14px" }}>
          <span
            style={{ fontWeight: "700", marginRight: "6px", cursor: "pointer" }}
            onClick={() => onOpenProfile(post.username)}
          >
            {post.username}
          </span>
          <span>{post.caption}</span>
        </div>
      )}

      {/* Interactive Poll */}
      {post.poll_question && post.poll_options?.length > 0 && (
        <div
          style={{
            margin: "8px 14px",
            padding: "10px",
            borderRadius: "10px",
            background: "var(--bg-input)",
            border: "1px solid var(--border-line)",
          }}
        >
          <div style={{ fontWeight: "600", fontSize: "13px", marginBottom: "8px" }}>
            📊 {post.poll_question}
          </div>
          {post.poll_options.map((opt, idx) => {
            const totalVotes = post.poll_options.reduce((acc, o) => acc + (o.votes?.length || 0), 0);
            const pct = totalVotes > 0 ? Math.round(((opt.votes?.length || 0) / totalVotes) * 100) : 0;
            const votedMe = opt.votes?.includes(currentUser);
            return (
              <div
                key={idx}
                onClick={() => handleVotePoll(idx)}
                style={{
                  padding: "7px 10px",
                  marginBottom: "6px",
                  borderRadius: "8px",
                  border: votedMe ? "1px solid #0095f6" : "1px solid var(--border-line)",
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "13px",
                  background: votedMe ? "rgba(0,149,246,0.12)" : "transparent",
                }}
              >
                <span>{opt.text} {votedMe && "✓"}</span>
                <span style={{ fontWeight: "600" }}>{pct}%</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Comments List with Reply Button */}
      <div style={{ padding: "4px 14px" }}>
        {post.comments?.map((c, idx) => (
          <div
            key={idx}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: "13.5px",
              marginBottom: "4px",
            }}
          >
            <div>
              <span
                style={{ fontWeight: "700", marginRight: "6px", cursor: "pointer" }}
                onClick={() => onOpenProfile(c.username)}
              >
                {c.username}
              </span>
              <span>{c.text}</span>
              {c.created_at && (
                <span style={{ fontSize: "11px", color: "var(--text-muted)", marginLeft: "6px" }}>
                  {formatTimeAgo(c.created_at)}
                </span>
              )}
            </div>
            <span
              style={{ fontSize: "11px", color: "var(--text-muted)", cursor: "pointer", marginLeft: "8px" }}
              onClick={() => {
                setCommentText(`@${c.username} `);
                document.getElementById(`cmt-${post._id}`)?.focus();
              }}
            >
              Reply
            </span>
          </div>
        ))}
      </div>

      {/* Uppercase Timestamp */}
      <div
        style={{
          padding: "2px 14px 6px",
          fontSize: "10px",
          color: "var(--text-muted)",
          textTransform: "uppercase",
          letterSpacing: "0.3px",
        }}
      >
        {formatTimeAgo(post.created_at)} AGO
      </div>

      {/* Add Comment Input */}
      <form
        onSubmit={handleAddComment}
        style={{
          display: "flex",
          alignItems: "center",
          padding: "8px 14px 2px",
          borderTop: "1px solid var(--border-line)",
          marginTop: "4px",
        }}
      >
        <input
          id={`cmt-${post._id}`}
          placeholder="Add a comment..."
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          style={{
            flex: 1,
            border: "none",
            background: "transparent",
            color: "var(--text-main)",
            outline: "none",
            fontSize: "13px",
          }}
        />
        {commentText.trim() && (
          <button type="submit" className="ig-link-btn">
            Post
          </button>
        )}
      </form>

      {/* MODAL 1: Edit Post Modal */}
      {showEditModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.65)",
            zIndex: 999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={() => setShowEditModal(false)}
        >
          <form
            onSubmit={handleEditPostSubmit}
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-line)",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "380px",
              padding: "18px",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontWeight: "700", fontSize: "16px" }}>Edit Post</span>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                style={{ background: "none", border: "none", color: "var(--text-main)", fontSize: "18px", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>
            <input
              className="ig-input"
              placeholder="Caption..."
              value={editCaption}
              onChange={(e) => setEditCaption(e.target.value)}
            />
            <input
              className="ig-input"
              placeholder="Location..."
              value={editLocation}
              onChange={(e) => setEditLocation(e.target.value)}
            />
            <button type="submit" className="ig-btn-blue">
              Save Changes
            </button>
          </form>
        </div>
      )}

      {/* MODAL 2: Liked By List */}
      {showLikesModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.65)",
            zIndex: 999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={() => setShowLikesModal(false)}
        >
          <div
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-line)",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "360px",
              maxHeight: "420px",
              overflowY: "auto",
              padding: "16px",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <span style={{ fontWeight: "700", fontSize: "16px" }}>Likes</span>
              <button
                onClick={() => setShowLikesModal(false)}
                style={{ background: "none", border: "none", color: "var(--text-main)", fontSize: "18px", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>
            {post.likes.map((uname) => (
              <div
                key={uname}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "8px 0",
                  cursor: "pointer",
                }}
                onClick={() => {
                  setShowLikesModal(false);
                  onOpenProfile(uname);
                }}
              >
                <Avatar user={allUsers?.find((u) => u.username === uname)} username={uname} size={32} />
                <span style={{ fontWeight: "600", fontSize: "14px" }}>{uname}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL 3: Share Post Directly in DM */}
      {showShareModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.65)",
            zIndex: 999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={() => setShowShareModal(false)}
        >
          <div
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-line)",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "380px",
              maxHeight: "460px",
              display: "flex",
              flexDirection: "column",
              padding: "16px",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <span style={{ fontWeight: "700", fontSize: "16px" }}>Share to</span>
              <button
                onClick={() => setShowShareModal(false)}
                style={{ background: "none", border: "none", color: "var(--text-main)", fontSize: "18px", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>
            <input
              className="ig-input"
              placeholder="Search people..."
              value={shareSearch}
              onChange={(e) => setShareSearch(e.target.value)}
              style={{ marginBottom: "10px" }}
            />
            <div style={{ flex: 1, overflowY: "auto" }}>
              {shareableUsers.length === 0 ? (
                <p style={{ fontSize: "13px", color: "var(--text-muted)", textAlign: "center", marginTop: "20px" }}>
                  Follow people to share posts directly with them.
                </p>
              ) : (
                shareableUsers.map((u) => {
                  const isSent = sharedSentTo.includes(u.username);
                  return (
                    <div
                      key={u._id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "8px 0",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <Avatar user={u} size={32} />
                        <span style={{ fontWeight: "600", fontSize: "14px" }}>{u.username}</span>
                      </div>
                      <button
                        className={isSent ? "ig-btn-gray" : "ig-btn-blue"}
                        disabled={isSent}
                        onClick={() => handleSendPostInDM(u.username)}
                      >
                        {isSent ? "Sent ✓" : "Send"}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </article>
  );
}