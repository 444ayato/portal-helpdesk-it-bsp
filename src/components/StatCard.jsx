function StatCard({
  icon,
  title,
  value,
  color = "blue",
  subtitle,
}) {
  const normalizedColor = String(color || "blue")
    .trim()
    .toLowerCase();

  return (
    <div className={`stat-card stat-${normalizedColor}`}>
      <div className="stat-card-top">
        <div className="stat-icon" aria-hidden="true">
          {icon}
        </div>

        <div className="stat-value">
          {value}
        </div>
      </div>

      <div className="stat-title">
        {title}
      </div>

      {subtitle ? (
        <div className="stat-subtitle">
          {subtitle}
        </div>
      ) : null}
    </div>
  );
}

export default StatCard;