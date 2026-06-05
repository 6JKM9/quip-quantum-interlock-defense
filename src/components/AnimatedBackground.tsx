type AnimatedBackgroundProps = {
  variant?: "intro" | "menu";
  animationsEnabled?: boolean;
};

const particles = Array.from({ length: 28 }, (_, index) => ({
  id: index,
  left: `${(index * 37) % 100}%`,
  top: `${(index * 53) % 100}%`,
  delay: `${(index % 9) * 0.36}s`,
  duration: `${7 + (index % 6)}s`,
  tone: ["cyan", "lime", "yellow", "lavender"][index % 4],
}));

const nodes = [
  { cx: 7, cy: 26, tone: "cyan" },
  { cx: 18, cy: 64, tone: "lime" },
  { cx: 30, cy: 20, tone: "lavender" },
  { cx: 42, cy: 74, tone: "yellow" },
  { cx: 56, cy: 34, tone: "cyan" },
  { cx: 70, cy: 68, tone: "lime" },
  { cx: 82, cy: 22, tone: "yellow" },
  { cx: 94, cy: 58, tone: "lavender" },
];

function AnimatedBackground({
  variant = "menu",
  animationsEnabled = true,
}: AnimatedBackgroundProps) {
  return (
    <div
      className={`animated-background background-${variant} ${
        animationsEnabled ? "" : "background-static"
      }`}
      aria-hidden="true"
    >
      <div className="soft-blob blob-cyan" />
      <div className="soft-blob blob-lime" />
      <div className="soft-blob blob-lavender" />
      <div className="hex-grid" />
      <svg className="network-field" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path className="network-line line-one" d="M7 26 L30 20 L56 34 L82 22 L94 58" />
        <path className="network-line line-two" d="M18 64 L42 74 L70 68 L94 58" />
        <path className="network-line line-three" d="M30 20 L42 74 L56 34 L70 68" />
        {nodes.map((node, index) => (
          <circle
            key={`${node.cx}-${node.cy}`}
            className={`network-node node-${node.tone}`}
            cx={node.cx}
            cy={node.cy}
            r={variant === "intro" ? 0.8 : 0.65}
            style={{ animationDelay: `${index * 0.28}s` }}
          />
        ))}
      </svg>
      <div className="circuit-lines" />
      <div className="pulse-ring ring-one" />
      <div className="pulse-ring ring-two" />
      <div className="particle-layer">
        {particles.map((particle) => (
          <span
            key={particle.id}
            className={`particle particle-${particle.tone}`}
            style={{
              left: particle.left,
              top: particle.top,
              animationDelay: particle.delay,
              animationDuration: particle.duration,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export default AnimatedBackground;
