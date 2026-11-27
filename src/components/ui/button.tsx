import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "ink" | "outline" | "accent";
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "ink", type = "button", ...props },
  ref,
) {
  return <button ref={ref} className={cn("button", `button--${variant}`, className)} type={type} {...props} />;
});
