import { cn } from "@/lib/helpers";
import { authPrimaryBtn } from "../styles";

// Forma tugmasi: yuborilayotganda bosilmaydi va matni almashadi
export const SubmitButton = ({
  pending,
  pendingText,
  children,
  icon,
  className,
}: {
  pending: boolean;
  pendingText: string;
  children: React.ReactNode;
  // Matn oldidagi ikonka (yuborilayotganda ham qoladi)
  icon?: React.ReactNode;
  className?: string;
}) => (
  <button type="submit" disabled={pending} aria-busy={pending || undefined} className={cn(authPrimaryBtn, "mt-1", className)}>
    {icon}
    {pending ? pendingText : children}
  </button>
);
