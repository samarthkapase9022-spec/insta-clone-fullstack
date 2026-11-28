import React from "react";

export default function Avatar({ user, username, src, size = 32, style = {} }) {
  const name = (user?.username || username || "?").trim();
  const pic = src || user?.profile_pic || user?.user_pic || "";
  const className = size >= 40 ? "ig-avatar-44" : "ig-avatar-32";

  const customStyle = {
    width: `${size}px`,
    height: `${size}px`,
    fontSize: `${Math.max(11, Math.round(size * 0.42))}px`,
    overflow: "hidden",
    ...style,
  };

  if (pic) {
    return (
      <img
        src={pic}
        alt={name}
        className={className}
        style={customStyle}
      />
    );
  }

  return (
    <div className={className} style={customStyle}>
      {name[0]}
    </div>
  );
}