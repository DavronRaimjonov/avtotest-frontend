import { cn } from "@/lib/helpers";

// Profil sozlamalari qatori: chapda nom, o'ngda qiymat va amal
export const Row = ({
  label,
  htmlFor,
  id,
  children,
}: {
  label: string;
  htmlFor?: string;
  id?: string;
  children: React.ReactNode;
}) => (
  <li id={id} className="flex min-h-13 scroll-mt-24 flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b border-line py-2.5">
    {htmlFor ? (
      <label htmlFor={htmlFor} className="text-sm font-extrabold text-ink">
        {label}
      </label>
    ) : (
      <span className="text-sm font-extrabold text-ink">{label}</span>
    )}
    <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 text-sm">{children}</span>
  </li>
);

export const ActionButton = ({
  danger,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { danger?: boolean }) => (
  <button
    type="button"
    className={cn(
      "flex flex-none items-center gap-1.5 rounded-lg py-1 font-extrabold hover:underline disabled:opacity-60",
      danger ? "text-bad-text" : "text-navy-2",
      className,
    )}
    {...props}
  />
);
