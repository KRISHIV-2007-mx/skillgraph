import { forwardRef, InputHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, ...props }, ref) => {
    const inputId = id ?? props.name;
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-medium text-[#9A9AA5]">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "w-full rounded-xl bg-white/[0.04] border px-3.5 py-2.5 text-sm text-[#F4F4F6] placeholder:text-[#9A9AA5]/70 transition",
            "focus:outline-none focus:ring-2 focus:ring-[#E9B44C]/60 focus:border-[#E9B44C]",
            error ? "border-[#EF4444]" : "border-white/10 hover:border-white/20",
            className
          )}
          {...props}
        />
        {error && (
          <p role="alert" className="text-xs text-[#EF4444]">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
