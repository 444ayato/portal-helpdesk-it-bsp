function StatCard({
  icon,
  title,
  value,
  color = "blue",
  subtitle,
}) {
  return (
    <div className={`stat-card stat-${color}`}>
      <div className="stat-card-top">
        <div className="stat-icon">{icon}</div>
        <div className="stat-value">{value}</div>
      </div>

      <div className="stat-title">{title}</div>

      {subtitle && (
        <div className="stat-subtitle">
          {subtitle}
        </div>
      )}
    </div>
  );
}

export default StatCard;