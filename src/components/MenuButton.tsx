import type { ButtonHTMLAttributes, ReactNode } from "react";

type MenuButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  delay?: number;
};

function MenuButton({ children, delay = 0, ...buttonProps }: MenuButtonProps) {
  return (
    <button
      {...buttonProps}
      className={`menu-button ${buttonProps.className ?? ""}`}
      style={{ animationDelay: `${0.45 + delay * 0.1}s`, ...buttonProps.style }}
      type={buttonProps.type ?? "button"}
    >
      <span className="button-sweep" />
      <span className="button-label">{children}</span>
    </button>
  );
}

export default MenuButton;
