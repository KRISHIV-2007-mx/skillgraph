import { ButtonHTMLAttributes, forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../../lib/utils";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "gold" | "crimson" | "ghost" | "outline";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "gold", size = "md", loading = false, disabled, children, ...props }, ref) => {
    const base =
      "inline-flex items-center justify-center gap-2 font-medium rounded-full transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B44C] disabled:opacity-50 disabled:cursor-not-allowed";
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      gold: "gold-gradient text-[#0B0B0F] font-semibold hover:brightness-105 shadow-[0_0_24px_rgba(233,180,76,0.25)]",
      crimson: "bg-[#B3263F] text-white hover:bg-[#c72d49] shadow-[0_0_20px_rgba(179,38,63,0.3)]",
      ghost: "bg-transparent text-[#F4F4F6] hover:bg-white/10",
      outline: "bg-white/[0.04] border border-white/15 text-[#F4F4F6] hover:bg-white/10 hover:border-white/25",
    };
    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "px-3.5 py-1.5 text-xs",
      md: "px-5 py-2.5 text-sm",
      lg: "px-6 py-3 text-base",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(base, variants[variant], sizes[size], className)}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
