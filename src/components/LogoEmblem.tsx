type LogoEmblemProps = {
  size?: "hero" | "menu";
  floating?: boolean;
  pulse?: boolean;
};

function LogoEmblem({ size = "menu", floating = false, pulse = false }: LogoEmblemProps) {
  return (
    <div
      className={`logo-emblem logo-${size} ${floating ? "logo-floating" : ""} ${
        pulse ? "logo-pulse" : ""
      }`}
    >
      {pulse && <span className="logo-ring" />}
      <div className="logo-tile">
        <span className="logo-scan" />
        <img src="/quip-logo.png" alt="Quip Network Logo" />
      </div>
    </div>
  );
}

export default LogoEmblem;
